const PlacesProvider = require('../providers/places.provider');
const googlePlacesProvider = require('../providers/google.provider');
const cacheService = require('./cache.service');
const placeUgcRepository = require('../repositories/placeUgc.repository');
const favoritePlacesRepository = require('../repositories/favoritePlaces.repository');
const gamificationService = require('./gamification.service');
const { calculateHaversineDistance } = require('../utils/geo.util');

const GENERIC_PLACE_FILTER =
  /\b(Central Quarter Kitchen|Old Town Traditional Eatery|Garden Courtyard Midday Kitchen|Heritage Market Food Hall|Lantern Riverside Bistro|Night Quarter Heritage Table|Chef Terrace Evening Dining|Old Town Supper Club|Morning Bakery & Espresso|Local Noodle Breakfast House|Street Breakfast & Drip Coffee|Artisan Courtyard Breakfast|Evening Food Pavilion|Traditional Heritage Dining Bistro|Morning Noodle & Coffee Breakfast Stall|Central Morning Market & Local Lunch|Artisan Coffee Roastery & Tea House)\b/i;

function normPlaceTitle(val) {
  return String(val || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function fallbackImageForCategory(category = '') {
  const c = String(category || '').toLowerCase();
  if (c.includes('restaurant') || c.includes('food') || c.includes('meal')) {
    return 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80';
  }
  if (c.includes('drink') || c.includes('cafe') || c.includes('coffee')) {
    return 'https://images.unsplash.com/photo-1511920170033-f8396924c348?w=800&q=80';
  }
  if (c.includes('beach') || c.includes('coast')) {
    return 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80';
  }
  if (c.includes('nature') || c.includes('park')) {
    return 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80';
  }
  if (c.includes('museum') || c.includes('culture')) {
    return 'https://images.unsplash.com/photo-1555921015-5532091f6026?w=800&q=80';
  }
  return 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&q=80';
}

function defaultCostForCategory(category = '', isHotelMeal = false) {
  if (isHotelMeal) return 0;
  const c = String(category || '').toLowerCase();
  if (c.includes('restaurant') || c.includes('food')) return 150000;
  if (c.includes('drink') || c.includes('cafe') || c.includes('coffee')) return 60000;
  if (c.includes('beach') || c.includes('park') || c.includes('nature')) return 0;
  if (c.includes('museum') || c.includes('temple') || c.includes('culture')) return 60000;
  return 80000;
}

function enrichPlaceVisualsAndCost(place) {
  if (!place || typeof place !== 'object') return place;
  const img = String(place.image || place.imageUrl || place.photoUrl || '').trim();
  const resolvedImg = /^https?:\/\//i.test(img) ? img : fallbackImageForCategory(place.category || place.categoryName);
  const rawCost = place.estimatedCost ?? place.estimatedCostVnd ?? place.cost;
  const hasCost = rawCost !== undefined && rawCost !== null && Number.isFinite(Number(rawCost));
  const resolvedCost = hasCost ? Math.max(0, Number(rawCost)) : defaultCostForCategory(place.category || place.categoryName);
  return {
    ...place,
    image: resolvedImg,
    imageUrl: resolvedImg,
    estimatedCost: resolvedCost,
  };
}

class PlacesService {
  constructor(options = {}) {
    this.provider = options.provider || new PlacesProvider();
    this.hasCustomProvider = Boolean(options.provider);
    this.cache = options.cache || cacheService;
    this.defaultTtl = 86400; // 24 hours
  }

  /**
   * Global city autocomplete backed by 135k+ GeoNames Index + Open-Meteo + Mapbox Geocoding with Redis cache-aside.
   */
  async searchGlobalCities({ q = '', limit = 12, country = '' } = {}) {
    const cleanQ = String(q || '').trim();
    const cleanCountry = String(country || '').trim();
    const maxItems = Math.min(50, Math.max(1, Number(limit) || 12));
    const cacheKey = `nomadix:v2:cities:q:${cleanQ.toLowerCase()}:${cleanCountry.toLowerCase()}:${maxItems}`;

    const cached = await this.cache.get(cacheKey);
    if (Array.isArray(cached) && cached.length > 0) {
      return cached;
    }

    const cities = await this.provider.searchGlobalCities(cleanQ, maxItems, {
      countryHint: cleanCountry,
    });
    if (Array.isArray(cities) && cities.length > 0) {
      await this.cache.set(cacheKey, cities, this.defaultTtl);
    }
    return cities;
  }

  getSupportedCountries() {
    if (typeof this.provider.getSupportedCountries === 'function') {
      return this.provider.getSupportedCountries();
    }
    return [];
  }

  async geocodeCity(cityName, countryHint = '') {
    if (typeof this.provider.geocodeCity !== 'function') return null;
    return this.provider.geocodeCity(cityName, countryHint);
  }

  /**
   * Search places for a city with Cache-Aside pattern
   * @param {{ city: string, category?: string, query?: string }} params 
   * @returns {Promise<Array>} List of UnifiedPlace objects
   */
  async searchPlaces({ city = 'Da Nang', category = 'all', query = '', language = 'en' } = {}) {
    const c = city.toLowerCase().trim();
    const cat = (category || 'all').toLowerCase().trim();
    const langCode = String(language || 'en').toLowerCase() === 'vi' ? 'vi' : 'en';
    const cacheKey = `nomadix:v3:places:${c}:${cat}:${langCode}`;

    const filterAndSort = (list) => {
      let filtered = (Array.isArray(list) ? list : []).filter(
        (p) => p?.name && !GENERIC_PLACE_FILTER.test(String(p.name))
      );
      if (cat && cat !== 'all') {
        filtered = filtered.filter((p) => {
          const pCat = `${p.category || ''} ${p.categoryName || ''}`.toLowerCase();
          if (cat === 'landmark' || cat === 'sights') {
            return /sight|landmark|monument|temple|bridge|tower|palace|pagoda|museum/.test(pCat);
          }
          if (cat === 'food' || cat === 'restaurant') {
            return /food|restaurant|drink|cafe|coffee|bakery|dining/.test(pCat);
          }
          return pCat.includes(cat);
        });
      }
      const qLower = query && query.trim() !== '' ? query.toLowerCase().trim() : '';
      if (qLower) {
        filtered = filtered.filter(
          (p) =>
            p.name.toLowerCase().includes(qLower) ||
            (p.address && p.address.toLowerCase().includes(qLower))
        );
      }
      return filtered.map(enrichPlaceVisualsAndCost);
    };

    // 1. Check Cache
    const cachedPlaces = await this.cache.get(cacheKey);
    if (cachedPlaces && Array.isArray(cachedPlaces)) {
      return filterAndSort(cachedPlaces);
    }

    // 2. Merge Curated Local Branded Catalog + Google Places API (when configured) + External Provider
    const curatedHits = !this.hasCustomProvider
      ? placeUgcRepository.searchCurated({ city, category: 'all', query: '' }) || []
      : [];
    let googleHits = [];
    if (
      !this.hasCustomProvider &&
      process.env.GOOGLE_PLACES_API_KEY &&
      typeof googlePlacesProvider.searchCityPlaces === 'function'
    ) {
      try {
        googleHits = await googlePlacesProvider.searchCityPlaces({ city, category: 'all', limit: 15 });
      } catch (_) {}
    }

    const providerPlaces = await this.provider.searchPlaces({
      city,
      category,
      query: '', // fetch complete category dataset for effective caching
    });

    const mergedByKey = new Map();
    for (const item of [...curatedHits, ...googleHits, ...(Array.isArray(providerPlaces) ? providerPlaces : [])]) {
      const name = String(item?.name || '').trim();
      const k = normPlaceTitle(name);
      if (!name || !k || GENERIC_PLACE_FILTER.test(name)) continue;
      if (mergedByKey.has(k)) {
        // Enrich existing entry if curated hit lacked image/cost/description present on secondary hit
        const prev = mergedByKey.get(k);
        const secondaryImg = item.image || item.imageUrl || item.photoUrl;
        if (!prev.image && secondaryImg) prev.image = secondaryImg;
        if (!prev.imageUrl && secondaryImg) prev.imageUrl = secondaryImg;
        if ((prev.estimatedCost === undefined || prev.estimatedCost === null) && Number.isFinite(Number(item.estimatedCost))) {
          prev.estimatedCost = Number(item.estimatedCost);
        }
        if (!prev.address && item.address) prev.address = item.address;
        continue;
      }
      mergedByKey.set(k, { ...item });
    }
    const merged = Array.from(mergedByKey.values()).map(enrichPlaceVisualsAndCost);

    // Rank Google-Maps-branded & high-rated (>= 4.2) venues consistently across Web & Mobile
    merged.sort((a, b) => {
      const srcWeight = (s) =>
        s === 'GOOGLE_PLACES' ? 3 : s === 'CURATED_LOCAL_DB' ? 2 : s === 'CURATED_CITY_CATALOG' ? 1 : 0;
      const wa = srcWeight(a?.source);
      const wb = srcWeight(b?.source);
      if (wb !== wa) return wb - wa;
      const ra = Number(a?.rating || 4.4);
      const rb = Number(b?.rating || 4.4);
      if (rb !== ra) return rb - ra;
      return Number(b?.checkInCount || 0) - Number(a?.checkInCount || 0);
    });

    // Prefer verified high-rated venues (>= 4.2) whenever sufficient quality candidates exist
    const highRated = merged.filter((p) => Number(p?.rating ?? 4.5) >= 4.2);
    const qualityList = highRated.length >= 6 ? highRated : merged;

    // 3. Populate Cache
    await this.cache.set(cacheKey, qualityList, this.defaultTtl);

    return filterAndSort(qualityList);
  }

  /**
   * 3-Tier OnDetour Places Search Engine:
   * Priority 1: Curated Local Vietnam DB (0ms, zero API cost, includes Dish tags)
   * Priority 2: Community UGC Crowdsourced Check-in DB (ranked by popularity)
   * Priority 3: Previously On-Demand Cached External Places
   * Priority 4: External Places API (only on complete miss, auto-cached for reuse)
   */
  async searchPlacesTiered({ city = 'Da Nang', category = 'all', query = '', language = 'en' } = {}) {
    const _langCode = String(language || 'en').toLowerCase() === 'vi' ? 'vi' : 'en';
    const curatedHits = placeUgcRepository.searchCurated({ city, category, query });
    const ugcHits = await placeUgcRepository.searchUgc({ city, category, query });
    const cachedExternalHits = await placeUgcRepository.searchCachedExternal({ city, category, query });

    const localCombined = [...curatedHits, ...ugcHits, ...cachedExternalHits];

    const hasTextQuery = Boolean(query && String(query).trim());
    const enoughLocalResults = hasTextQuery ? localCombined.length > 0 : localCombined.length >= 3;

    if (enoughLocalResults) {
      const primaryTier =
        curatedHits.length > 0
          ? 'CURATED_LOCAL_DB'
          : ugcHits.length > 0
          ? 'COMMUNITY_UGC'
          : 'ON_DEMAND_CACHED';
      return {
        places: localCombined.map(enrichPlaceVisualsAndCost),
        meta: {
          tierUsed: primaryTier,
          externalApiCalled: false,
          counts: {
            curated: curatedHits.length,
            ugc: ugcHits.length,
            cachedExternal: cachedExternalHits.length,
            external: 0,
          },
        },
      };
    }

    // Sparse or empty local coverage -> enrich via external provider + auto-cache
    let externalResults = [];
    try {
      externalResults = await this.searchPlaces({ city, category, query });
    } catch (_) {
      externalResults = [];
    }
    const mergedByKey = new Map();
    const registerPlace = (item) => {
      if (!item || !item.name) return;
      const key = normPlaceTitle(item.name);
      if (!key || mergedByKey.has(key)) return;
      mergedByKey.set(key, item);
    };
    localCombined.forEach(registerPlace);
    const tagged = await Promise.all(
      (externalResults || []).map((p) =>
        placeUgcRepository.cacheExternalPlace({
          ...p,
          city: p.city || city,
        })
      )
    );
    tagged.forEach(registerPlace);
    const finalPlaces = Array.from(mergedByKey.values()).map(enrichPlaceVisualsAndCost);

    return {
      places: finalPlaces,
      meta: {
        tierUsed: localCombined.length > 0 ? 'HYBRID_ENRICHED' : 'EXTERNAL_ON_DEMAND',
        externalApiCalled: true,
        counts: {
          curated: curatedHits.length,
          ugc: ugcHits.length,
          cachedExternal: cachedExternalHits.length,
          external: tagged.length,
        },
      },
    };
  }

  async createUgcPlace(payload) {
    if (!payload?.name || !String(payload.name).trim()) {
      const err = new Error('Place name is required');
      err.code = 'VALIDATION_ERROR';
      err.statusCode = 400;
      throw err;
    }
    const created = await placeUgcRepository.createUgcPlace(payload);
    if (payload.createdBy) {
      gamificationService.awardSocialXp(payload.createdBy, 'UGC_PLACE_CONTRIBUTED').catch(() => {});
    }
    return { ...created, xpAwarded: 150 };
  }

  async checkInPlace(placeId) {
    const updated = await placeUgcRepository.incrementCheckIn(placeId);
    if (!updated) {
      const err = new Error('Place not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    return updated;
  }

  async cacheSelectedExternalPlace(payload) {
    if (!payload?.name || !String(payload.name).trim()) {
      const err = new Error('Place name is required');
      err.code = 'VALIDATION_ERROR';
      err.statusCode = 400;
      throw err;
    }
    return placeUgcRepository.cacheExternalPlace(payload);
  }

  /**
   * Resolve unified Location Detail Card for any tapped Explore photo or Locate card.
   * Prioritizes anonymous traveler-contributed photos (UgcPlace.verifiedPhotos); falls back to Locate search photos.
   */
  async resolveLocationCard({
    name = '',
    city = '',
    lat = null,
    lng = null,
    fallbackPhotoUri = '',
  } = {}) {
    const cleanName = String(name || '').trim();
    const cleanCity = String(city || '').trim();
    if (!cleanName && !cleanCity) {
      const err = new Error('Location name or city is required');
      err.code = 'VALIDATION_ERROR';
      err.statusCode = 400;
      throw err;
    }

    const searchTargetName = cleanName || cleanCity;
    const normTarget = normPlaceTitle(searchTargetName);
    const numLat = Number.isFinite(Number(lat)) ? Number(lat) : null;
    const numLng = Number.isFinite(Number(lng)) ? Number(lng) : null;

    const [ugcAll, cachedExternal, curatedMatches] = await Promise.all([
      placeUgcRepository.searchUgc({ city: cleanCity || 'all' }),
      placeUgcRepository.searchCachedExternal({ city: cleanCity || 'all' }),
      Promise.resolve(placeUgcRepository.searchCurated({ city: cleanCity || 'all' })),
    ]);

    const matchCandidate = (list = []) =>
      list.find((item) => {
        if (!item) return false;
        const n = normPlaceTitle(item.name);
        if (normTarget && (n === normTarget || n.includes(normTarget) || normTarget.includes(n))) {
          return true;
        }
        if (numLat !== null && numLng !== null && item.lat && item.lng) {
          const distKm = calculateHaversineDistance(
            { lat: numLat, lng: numLng },
            { lat: Number(item.lat), lng: Number(item.lng) }
          );
          return distKm <= 0.35;
        }
        return false;
      }) || null;

    const matchedUgc = matchCandidate(ugcAll);
    const matchedCurated = matchCandidate(curatedMatches);
    const matchedCached = matchCandidate(cachedExternal);

    const userContributedPhotos = [];
    const locatePhotos = [];
    const seenUrls = new Set();

    const pushPhoto = (bucket, raw) => {
      const url = String(raw?.url || '').trim();
      if (!url || seenUrls.has(url)) return;
      seenUrls.add(url);
      bucket.push({
        url,
        source: raw.source || 'LOCATE',
        provider: raw.provider || null,
        verifiedAt: raw.verifiedAt || null,
        caption: raw.caption || cleanName,
      });
    };

    if (Array.isArray(matchedUgc?.verifiedPhotos)) {
      for (const vp of matchedUgc.verifiedPhotos) {
        pushPhoto(userContributedPhotos, {
          url: vp?.url,
          verifiedAt: vp?.verifiedAt || null,
          source: 'USER_CONTRIBUTED',
          provider: 'Anonymous Verified Traveler',
        });
      }
    }

    if (userContributedPhotos.length === 0) {
      let locateResults = [];
      try {
        const providerSpots = await this.searchPlaces({
          city: cleanCity || 'Da Nang',
          query: cleanName,
        });
        const matchedSpot = matchCandidate(providerSpots);
        if (matchedSpot?.image) {
          pushPhoto(locatePhotos, {
            url: matchedSpot.image,
            source: 'LOCATE',
            provider: 'OpenTripMap / Locate',
            caption: matchedSpot.name,
          });
        }
        locateResults = matchedSpot ? [matchedSpot] : [];
      } catch (_) {}

      if (locatePhotos.length === 0 && typeof this.provider?.searchLocatePhotosByQuery === 'function') {
        const liveLocate = await this.provider.searchLocatePhotosByQuery({
          name: searchTargetName,
          city: cleanCity,
          lat: numLat ?? matchedUgc?.lat ?? matchedCurated?.lat,
          lng: numLng ?? matchedUgc?.lng ?? matchedCurated?.lng,
        });
        for (const lp of liveLocate || []) {
          pushPhoto(locatePhotos, { ...lp, source: 'LOCATE' });
        }
      }

      if (fallbackPhotoUri) {
        pushPhoto(locatePhotos, {
          url: fallbackPhotoUri,
          source: 'LOCATE',
          provider: 'Traveler Blueprint Reference',
        });
      }

      const firstMatchedLocate = locateResults[0];
      const base = matchedCurated || matchedCached || firstMatchedLocate || {};
      const resolvedPlace = {
        id: base.id || favoritePlacesRepository.buildPlaceKey({ name: searchTargetName, city: cleanCity }),
        placeKey: favoritePlacesRepository.buildPlaceKey({ name: searchTargetName, city: cleanCity }),
        name: base.name || searchTargetName,
        city: base.city || cleanCity || 'Global',
        country: base.country || '',
        category: base.category || 'Sights',
        address: base.address || (cleanCity ? `${searchTargetName}, ${cleanCity}` : searchTargetName),
        lat: numLat ?? base.lat ?? null,
        lng: numLng ?? base.lng ?? null,
        rating: Number(base.rating || 4.7),
        description: base.description || '',
        signatureDishes: base.signatureDishes || [],
        checkInCount: Number(base.checkInCount || 0),
        image: locatePhotos[0]?.url || fallbackPhotoUri || base.image || null,
        photoOrigin: 'LOCATE',
      };

      return {
        place: resolvedPlace,
        photos: [...locatePhotos],
        userContributedPhotos: [],
        locatePhotos,
      };
    }

    if (fallbackPhotoUri) {
      pushPhoto(userContributedPhotos, {
        url: fallbackPhotoUri,
        source: 'USER_CONTRIBUTED',
        provider: 'Blueprint Traveler Photo',
      });
    }

    const base = matchedUgc || matchedCurated || matchedCached || {};
    const resolvedPlace = {
      id: base.id || favoritePlacesRepository.buildPlaceKey({ name: searchTargetName, city: cleanCity }),
      placeKey: favoritePlacesRepository.buildPlaceKey({ name: searchTargetName, city: cleanCity }),
      name: base.name || searchTargetName,
      city: base.city || cleanCity || 'Global',
      country: base.country || '',
      category: base.category || 'Sights',
      address: base.address || (cleanCity ? `${searchTargetName}, ${cleanCity}` : searchTargetName),
      lat: numLat ?? base.lat ?? null,
      lng: numLng ?? base.lng ?? null,
      rating: Number(base.rating || 4.8),
      description: base.description || '',
      signatureDishes: matchedCurated?.signatureDishes || base.signatureDishes || [],
      checkInCount: Number(matchedUgc?.checkInCount || base.checkInCount || 1),
      image: userContributedPhotos[0]?.url || fallbackPhotoUri || null,
      photoOrigin: 'USER_CONTRIBUTED',
    };

    return {
      place: resolvedPlace,
      photos: [...userContributedPhotos, ...locatePhotos],
      userContributedPhotos,
      locatePhotos,
    };
  }

  async listFavoritePlaces(userId, { city = '' } = {}) {
    return favoritePlacesRepository.listFavorites(userId, { city });
  }

  async toggleFavoritePlace(userId, payload = {}) {
    return favoritePlacesRepository.toggleFavorite(userId, payload);
  }

  async removeFavoritePlace(userId, idOrKey) {
    return favoritePlacesRepository.removeFavorite(userId, idOrKey);
  }

  /**
   * AI-driven geographic clustering to organize selected places into multi-day itinerary
   * Uses Hierarchical Agglomerative Clustering (HAC) with Haversine distance
   * and Nearest-Neighbor TSP to minimize transit time between stops.
   * 
   * @param {Array} places - Array of selected place objects with lat/lng
   * @param {number} durationDays - Number of days in the trip
   * @returns {{ days: Object }} Itinerary days map with clustered stops
   */
  clusterPlacesIntoDays(places = [], durationDays = 1) {
    const totalDays = Math.max(1, parseInt(durationDays, 10) || 1);
    const days = {};
    for (let d = 1; d <= totalDays; d++) {
      days[d] = [];
    }

    if (!places || places.length === 0) {
      return { days };
    }

    // Clone items
    const items = places.map((p, index) => ({
      ...p,
      originalIndex: index,
      lat: Number(p.lat) || 0,
      lng: Number(p.lng) || 0,
    }));

    // If places count <= durationDays, allocate 1 place per day
    if (items.length <= totalDays) {
      items.forEach((item, idx) => {
        days[idx + 1] = [
          {
            ...item,
            orderIndex: 1,
            transitKm: 0,
            timeSlot: '09:00 - 12:00',
          },
        ];
      });
      return { days };
    }

    // Hierarchical Agglomerative Clustering
    // Initialize each place as an individual cluster
    let clusters = items.map((item) => [item]);

    // Average-linkage distance between two clusters
    const computeClusterDistance = (c1, c2) => {
      let sum = 0;
      let count = 0;
      for (const p1 of c1) {
        for (const p2 of c2) {
          sum += calculateHaversineDistance(
            { lat: p1.lat, lng: p1.lng },
            { lat: p2.lat, lng: p2.lng }
          );
          count++;
        }
      }
      return count > 0 ? sum / count : Infinity;
    };

    const maxPerDay = Math.ceil(items.length / totalDays) + 1;

    while (clusters.length > totalDays) {
      let minDistance = Infinity;
      let bestI = -1;
      let bestJ = -1;

      // Pass 1: Prefer merging closest clusters that stay within balanced daily capacity
      for (let i = 0; i < clusters.length; i++) {
        for (let j = i + 1; j < clusters.length; j++) {
          if (clusters[i].length + clusters[j].length > maxPerDay) continue;
          const dist = computeClusterDistance(clusters[i], clusters[j]);
          if (dist < minDistance) {
            minDistance = dist;
            bestI = i;
            bestJ = j;
          }
        }
      }

      // Pass 2: Fallback if every remaining pair exceeds maxPerDay
      if (bestI === -1 || bestJ === -1) {
        for (let i = 0; i < clusters.length; i++) {
          for (let j = i + 1; j < clusters.length; j++) {
            const dist = computeClusterDistance(clusters[i], clusters[j]);
            if (dist < minDistance) {
              minDistance = dist;
              bestI = i;
              bestJ = j;
            }
          }
        }
      }

      if (bestI === -1 || bestJ === -1) break;

      const mergedCluster = [...clusters[bestI], ...clusters[bestJ]];
      clusters = clusters.filter((_, idx) => idx !== bestI && idx !== bestJ);
      clusters.push(mergedCluster);
    }

    // Final geo-aware balance pass: guarantee no day has severe skew (diff <= 2)
    if (clusters.length > 1 && items.length >= clusters.length * 2) {
      let guard = 0;
      while (guard < 15) {
        guard += 1;
        let maxIdx = 0;
        let minIdx = 0;
        for (let i = 1; i < clusters.length; i++) {
          if (clusters[i].length > clusters[maxIdx].length) maxIdx = i;
          if (clusters[i].length < clusters[minIdx].length) minIdx = i;
        }
        if (clusters[maxIdx].length - clusters[minIdx].length <= 2) break;

        const targetCentroid = {
          lat: clusters[minIdx].reduce((s, p) => s + p.lat, 0) / clusters[minIdx].length,
          lng: clusters[minIdx].reduce((s, p) => s + p.lng, 0) / clusters[minIdx].length,
        };
        let pickIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < clusters[maxIdx].length; i++) {
          const d = calculateHaversineDistance(clusters[maxIdx][i], targetCentroid);
          if (d < bestDist) {
            bestDist = d;
            pickIdx = i;
          }
        }
        const [moved] = clusters[maxIdx].splice(pickIdx, 1);
        if (moved) clusters[minIdx].push(moved);
      }
    }

    // Sort clusters by the earliest original index to maintain natural user selection order
    clusters.sort((a, b) => {
      const minA = Math.min(...a.map((x) => x.originalIndex));
      const minB = Math.min(...b.map((x) => x.originalIndex));
      return minA - minB;
    });

    const timeSlots = [
      '08:30 - 11:30',
      '13:30 - 16:30',
      '17:30 - 20:00',
      '20:00 - 22:00',
    ];

    clusters.forEach((cluster, clusterIdx) => {
      const dayNumber = clusterIdx + 1;
      const ordered = this._orderStopsNearestNeighbor(cluster);

      days[dayNumber] = ordered.map((stop, idx) => {
        let transitKm = 0;
        if (idx > 0) {
          transitKm = calculateHaversineDistance(
            { lat: ordered[idx - 1].lat, lng: ordered[idx - 1].lng },
            { lat: stop.lat, lng: stop.lng }
          );
        }

        const cleanStop = { ...stop };
        delete cleanStop.originalIndex;

        return {
          ...cleanStop,
          orderIndex: idx + 1,
          transitKm,
          timeSlot: timeSlots[idx] || `${String(9 + idx * 2).padStart(2, '0')}:00 - ${String(11 + idx * 2).padStart(2, '0')}:00`,
        };
      });
    });

    return { days };
  }

  /**
   * Nearest-Neighbor TSP heuristic to sequence stops within each day
   * @private
   */
  _orderStopsNearestNeighbor(stops) {
    if (stops.length <= 1) return stops;
    const unvisited = [...stops];
    const ordered = [unvisited.shift()];

    while (unvisited.length > 0) {
      const current = ordered[ordered.length - 1];
      let nearestIdx = 0;
      let minDistance = Infinity;

      for (let i = 0; i < unvisited.length; i++) {
        const d = calculateHaversineDistance(
          { lat: current.lat, lng: current.lng },
          { lat: unvisited[i].lat, lng: unvisited[i].lng }
        );
        if (d < minDistance) {
          minDistance = d;
          nearestIdx = i;
        }
      }

      ordered.push(unvisited.splice(nearestIdx, 1)[0]);
    }

    return ordered;
  }
}

module.exports = PlacesService;
