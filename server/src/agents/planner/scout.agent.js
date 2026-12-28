const PlacesService = require('../../services/places.service');
const { runDiscoveryAgent, isWithinCityBounds, MAX_CITY_RADIUS_KM } = require('./discovery.agent');

const UNBRANDED_GENERIC_VENUE_REGEX =
  /\b(Central Quarter Kitchen|Old Town Traditional Eatery|Garden Courtyard Midday Kitchen|Heritage Market Food Hall|Lantern Riverside Bistro|Night Quarter Heritage Table|Chef Terrace Evening Dining|Old Town Supper Club|Morning Bakery & Espresso|Local Noodle Breakfast House|Street Breakfast & Drip Coffee|Artisan Courtyard Breakfast|Evening Food Pavilion|Traditional Heritage Dining Bistro|Morning Noodle & Coffee Breakfast Stall|Central Morning Market & Local Lunch|Artisan Coffee Roastery & Tea House)\b/i;

function isUnbrandedGenericVenue(name = '') {
  const clean = String(name || '').trim();
  if (!clean) return false;
  return UNBRANDED_GENERIC_VENUE_REGEX.test(clean);
}

const INDOOR_CATEGORIES = new Set([
  'food',
  'drinks',
  'restaurant',
  'cafe',
  'coffee',
  'museum',
  'stay',
  'shopping',
  'mall',
  'spa',
  'culture',
]);

function parsePreferencesConstraints(preferencesNote = '') {
  const note = String(preferencesNote || '').trim();
  const dietaryRestrictions = [];
  const mobilityConstraints = [];
  const styleFocus = [];

  if (/\b(vegetarian|vegan|chay|plant[- ]based)\b/i.test(note)) {
    dietaryRestrictions.push('vegetarian');
  }
  if (/(no seafood|without seafood|seafood allergy|allergic to seafood|không hải sản|di ung hai san|kiêng hải sản)/i.test(note)) {
    dietaryRestrictions.push('no_seafood');
  }
  if (/\b(halal|muslim)\b/i.test(note)) {
    dietaryRestrictions.push('halal');
  }
  if (/(no pork|without pork|không thịt heo)/i.test(note)) {
    dietaryRestrictions.push('no_pork');
  }
  if (/(avoid steep|no stairs|wheelchair|elderly|senior|stroller|less walking|accessible|người già|ít đi bộ|trẻ nhỏ)/i.test(note)) {
    mobilityConstraints.push('low_walking_accessible');
  }
  if (/(photo|photography|sunrise|sunset|chụp ảnh|săn ảnh)/i.test(note)) {
    styleFocus.push('photography');
  }
  if (/(luxury|fine dining|resort|cao cấp|sang trọng)/i.test(note)) {
    styleFocus.push('luxury');
  }
  if (/(budget|cheap|backpacker|tiết kiệm|giá rẻ)/i.test(note)) {
    styleFocus.push('budget');
  }

  return {
    rawNote: note,
    dietaryRestrictions,
    mobilityConstraints,
    styleFocus,
  };
}

function inferIndoor(place) {
  if (typeof place.isIndoor === 'boolean') return place.isIndoor;
  const cat = String(place.category || '').toLowerCase();
  const name = String(place.name || '').toLowerCase();
  if (INDOOR_CATEGORIES.has(cat)) return true;
  if (
    /museum|bảo tàng|cafe|coffee|cà phê|nhà hàng|restaurant|quán|chợ|market|pagoda|temple|chùa|thánh thất|bửu tòa|nhà thờ|church|cathedral|gallery|mall/.test(
      name
    )
  ) {
    return true;
  }
  return false;
}

function inferEstimatedCost(place) {
  if (typeof place.estimatedCost === 'number' && place.estimatedCost >= 0) {
    return place.estimatedCost;
  }
  const cat = String(place.category || '').toLowerCase();
  if (cat === 'food' || cat === 'restaurant') return 150000;
  if (cat === 'drinks' || cat === 'cafe') return 70000;
  if (cat === 'adventure') return 250000;
  if (cat === 'nature' || cat === 'beach') return 50000;
  return 100000;
}

function normalizeCandidate(p, idx, fallbackCity, mustInclude = false, cityCenter = null) {
  const durMins =
    typeof p.recommendedDurationMinutes === 'number' && p.recommendedDurationMinutes > 0
      ? Math.round(p.recommendedDurationMinutes)
      : typeof p.duration === 'number'
      ? Math.round(p.duration * 60)
      : 90;
  const durationVal =
    typeof p.duration === 'number'
      ? `${p.duration}h`
      : p.suggestedDuration || (typeof p.duration === 'string' ? p.duration : `${Number((durMins / 60).toFixed(1))}h`);
  const verifiedRecently = Boolean(
    p.lastVerifiedAt &&
      Date.now() - new Date(p.lastVerifiedAt).getTime() <= 90 * 24 * 60 * 60 * 1000
  );
  const baseRank =
    Number(p.rankScore) ||
    (mustInclude ? 10 : Number(((Number(p.rating) || 4.5) * 1.9).toFixed(1)));
  const boostedRank = verifiedRecently ? Number(Math.min(10, baseRank + 0.5).toFixed(1)) : baseRank;
  const rawLat = Number(p.lat ?? p.coordinates?.lat ?? p.location?.coordinates?.lat);
  const rawLng = Number(p.lng ?? p.coordinates?.lng ?? p.location?.coordinates?.lng);
  const hasRealCoords =
    Number.isFinite(rawLat) && Number.isFinite(rawLng) && !(rawLat === 0 && rawLng === 0);
  const fallbackLat = Number.isFinite(Number(cityCenter?.lat)) ? Number(cityCenter.lat) : 16.0678;
  const fallbackLng = Number.isFinite(Number(cityCenter?.lng)) ? Number(cityCenter.lng) : 108.2208;
  const resolvedLat = hasRealCoords ? rawLat : fallbackLat;
  const resolvedLng = hasRealCoords ? rawLng : fallbackLng;
  return {
    id: String(p.id || `place-${idx + 1}`),
    name: String(p.name || p.title || 'Travel Stop').trim(),
    city: p.city || fallbackCity,
    category: p.category || 'Sights',
    lat: resolvedLat,
    lng: resolvedLng,
    coordinates: { lat: resolvedLat, lng: resolvedLng },
    address: p.address || '',
    rating: Number(p.rating) || 4.5,
    rankScore: boostedRank,
    bestTimeToVisit: p.bestTimeToVisit || null,
    bestTimeReason: p.bestTimeReason || '',
    openingHours: p.openingHours || '',
    closedDays: Array.isArray(p.closedDays) ? p.closedDays : [],
    insiderTip: p.insiderTip || '',
    recommendedOrderOrHighlight: p.recommendedOrderOrHighlight || '',
    reservationRequired: Boolean(p.reservationRequired),
    recommendedDurationMinutes: durMins,
    estimatedCost: inferEstimatedCost(p),
    isIndoor: inferIndoor(p),
    suggestedDuration: durationVal,
    image: p.image || (Array.isArray(p.verifiedPhotos) && p.verifiedPhotos[0]?.url) || null,
    lastVerifiedAt: p.lastVerifiedAt || null,
    verifiedRecently,
    source: p.source || (mustInclude ? 'USER_WIZARD' : 'LOCAL_DB'),
    mustInclude: Boolean(mustInclude || p.mustInclude),
  };
}

async function runScoutAgent(state, { placesService = null, discoveryFn = null } = {}) {
  const service = placesService || new PlacesService();
  const {
    city,
    country = '',
    daysCount = 2,
    selectedSpots = [],
    cityCoords = null,
    preferencesNote = '',
    language = 'en',
  } = state.input;
  const isVi = String(language || 'en').toLowerCase() === 'vi';

  state.parsedPreferences = parsePreferencesConstraints(preferencesNote);

  let geocodedMeta = null;
  let cityCenter =
    cityCoords && Number.isFinite(Number(cityCoords.lat)) && Number.isFinite(Number(cityCoords.lng))
      ? { lat: Number(cityCoords.lat), lng: Number(cityCoords.lng) }
      : null;
  if (!cityCenter && typeof service.geocodeCity === 'function') {
    try {
      const geo = await service.geocodeCity(city, country);
      if (geo && Number.isFinite(Number(geo.lat)) && Number.isFinite(Number(geo.lng))) {
        cityCenter = { lat: Number(geo.lat), lng: Number(geo.lng) };
        geocodedMeta = geo;
      }
    } catch (_) {}
  }

  // Only allow selectedSpots centroid to rescue cityCenter when geocoder had zero/unpopulated fallback
  const trustedCityGeo =
    geocodedMeta &&
    (geocodedMeta.source === 'CURATED_GLOBAL' ||
      geocodedMeta.source === 'WORLD_CITIES_INDEX' ||
      geocodedMeta.isCapital ||
      Number(geocodedMeta.population || 0) >= 10000);
  if (!cityCoords && !trustedCityGeo && Array.isArray(selectedSpots) && selectedSpots.length >= 2) {
    const validSelected = selectedSpots
      .map((s) => ({
        lat: Number(s.lat ?? s.coordinates?.lat ?? s.location?.coordinates?.lat),
        lng: Number(s.lng ?? s.coordinates?.lng ?? s.location?.coordinates?.lng),
      }))
      .filter((pt) => Number.isFinite(pt.lat) && Number.isFinite(pt.lng) && !(pt.lat === 0 && pt.lng === 0));
    if (validSelected.length >= 2) {
      const avgLat = validSelected.reduce((sum, pt) => sum + pt.lat, 0) / validSelected.length;
      const avgLng = validSelected.reduce((sum, pt) => sum + pt.lng, 0) / validSelected.length;
      const centroid = { lat: Number(avgLat.toFixed(5)), lng: Number(avgLng.toFixed(5)) };
      const tightlyClustered = validSelected.every((pt) =>
        isWithinCityBounds(pt.lat, pt.lng, centroid, MAX_CITY_RADIUS_KM)
      );
      if (
        tightlyClustered &&
        (!cityCenter || !isWithinCityBounds(cityCenter.lat, cityCenter.lng, centroid, MAX_CITY_RADIUS_KM))
      ) {
        cityCenter = centroid;
      }
    }
  }

  if (cityCenter) {
    state.cityCenter = cityCenter;
  }

  const collected = [];
  const seenKeys = new Set();

  const pushUnique = (list, mustInclude = false) => {
    for (const item of list || []) {
      if (!item) continue;
      const idKey = item.id ? String(item.id).toLowerCase().trim() : '';
      const nameKey = item.name ? String(item.name).toLowerCase().trim() : '';
      if (!idKey && !nameKey) continue;
      if ((idKey && seenKeys.has(`id:${idKey}`)) || (nameKey && seenKeys.has(`name:${nameKey}`))) {
        continue;
      }

      let safeItem = item;
      const rawLat = Number(item.lat ?? item.coordinates?.lat ?? item.location?.coordinates?.lat);
      const rawLng = Number(item.lng ?? item.coordinates?.lng ?? item.location?.coordinates?.lng);
      const hasCoords = Number.isFinite(rawLat) && Number.isFinite(rawLng) && !(rawLat === 0 && rawLng === 0);
      if (hasCoords && cityCenter && !isWithinCityBounds(rawLat, rawLng, cityCenter, MAX_CITY_RADIUS_KM)) {
        if (!mustInclude) {
          continue;
        }
        // Re-center out-of-continent mustInclude stops onto target cityCenter (blocks New York fallback contamination)
        const angle = (collected.length * 72 * Math.PI) / 180;
        const offsetLat = Number((cityCenter.lat + Math.sin(angle) * 0.008).toFixed(5));
        const offsetLng = Number((cityCenter.lng + Math.cos(angle) * 0.008).toFixed(5));
        safeItem = {
          ...item,
          lat: offsetLat,
          lng: offsetLng,
          coordinates: { lat: offsetLat, lng: offsetLng },
          location: {
            ...(item.location || {}),
            name: item.name || item.location?.name || city,
            coordinates: { lat: offsetLat, lng: offsetLng },
          },
        };
      }

      if (idKey) seenKeys.add(`id:${idKey}`);
      if (nameKey) seenKeys.add(`name:${nameKey}`);
      collected.push(normalizeCandidate(safeItem, collected.length, city, mustInclude, cityCenter));
    }
  };

  // Priority 0: Spots explicitly selected by the user in Trip Wizard / Saved Favorites (mustInclude = true)
  if (Array.isArray(selectedSpots) && selectedSpots.length > 0) {
    pushUnique(selectedSpots, true);
  }

  // Priority 1: Open-World AI Discovery & Ranking Agent
  const shouldRunDiscovery =
    typeof discoveryFn === 'function' ||
    (Boolean(process.env.GEMINI_API_KEY) && process.env.NODE_ENV !== 'test');
  if (shouldRunDiscovery) {
    try {
      const fn = typeof discoveryFn === 'function' ? discoveryFn : (s) => runDiscoveryAgent(s);
      const aiDiscovered = await fn(state);
      pushUnique(aiDiscovered || [], false);
    } catch (_) {}
  }

  // Priority 2: Supplement with 3-Tier Local Curated DB + External Places
  try {
    const tiered = await service.searchPlacesTiered({ city, category: 'all', language });
    pushUnique(tiered?.places || []);
  } catch (_) {}

  const minNeeded = Math.max(12, daysCount * 5);
  if (collected.length < minNeeded) {
    try {
      const searched = await service.searchPlaces({ city, category: 'all', language });
      pushUnique(searched || []);
    } catch (_) {}
  }

  // Filter transit/military airfield noise & unbranded generic dining names unless explicitly pinned by user
  const mustIncludeSet = new Set(state.parsedPreferences?.mustInclude || []);
  const noiseVenueRegex = /\b(airport|airfield|airbase|helipad|military base|landing strip)\b/i;
  let cleaned = collected.filter(
    (item) =>
      Boolean(item.mustInclude) ||
      mustIncludeSet.has(String(item.name || '').toLowerCase()) ||
      (!noiseVenueRegex.test(String(item.name || '')) && !isUnbrandedGenericVenue(item.name))
  );

  // Last-resort safeguard if external placesService returns fewer than hardFloor verified venues
  const hardFloor = Math.max(6, daysCount * 3);
  if (cleaned.length < hardFloor && cityCenter) {
    const cLat = Number(cityCenter.lat || 0);
    const cLng = Number(cityCenter.lng || 0);
    const localSeen = new Set(cleaned.map((c) => String(c.name || '').toLowerCase().trim()));
    const emergencySeeds = isVi
      ? [
          { title: `Quảng trường lịch sử ${city}`, category: 'landmark', desc: `Quảng trường trung tâm và không gian lịch sử tại ${city}.` },
          { title: `Vườn thực vật ${city}`, category: 'nature', desc: 'Khu vườn cây xanh thoáng mát và lối dạo ven hồ.' },
          { title: `Đường dạo ven sông ${city}`, category: 'nature', desc: 'Tuyến dạo bộ ven sông và điểm ngắm hoàng hôn đẹp.' },
          { title: `Bảo tàng di sản ${city}`, category: 'culture', desc: 'Bảo tàng lịch sử, nghệ thuật và văn hóa địa phương.' },
          { title: `Đền & Nhà thờ trung tâm ${city}`, category: 'culture', desc: 'Công trình kiến trúc cổ kính và khuôn viên yên tĩnh.' },
          { title: `Điểm ngắm toàn cảnh ${city}`, category: 'attraction', desc: 'Điểm ngắm toàn cảnh thành phố từ trên cao.' },
        ]
      : [
          { title: `${city} Historic Plaza`, category: 'landmark', desc: 'Historic town core and civic square.' },
          { title: `${city} Botanical Garden`, category: 'nature', desc: 'Shaded green garden and lakeside footpath.' },
          { title: `${city} Riverside Promenade`, category: 'nature', desc: 'Scenic waterside promenade and golden-hour viewpoint.' },
          { title: `${city} Regional Heritage Museum`, category: 'culture', desc: 'Local history, art, and cultural museum.' },
          { title: `${city} Central Cathedral & Temple`, category: 'culture', desc: 'Historic architectural landmark and quiet courtyard.' },
          { title: `${city} Panoramic Viewpoint`, category: 'attraction', desc: 'Elevated scenic overlook across the city.' },
        ];
    for (let idx = 0; idx < emergencySeeds.length && cleaned.length < hardFloor; idx++) {
      const seed = emergencySeeds[idx];
      const key = seed.title.toLowerCase().trim();
      if (localSeen.has(key)) continue;
      localSeen.add(key);
      const angle = (idx * Math.PI) / 4;
      const delta = 0.008 + (idx % 3) * 0.004;
      const normalized = normalizeCandidate(
        {
          id: `scout-seed-${idx + 1}`,
          name: seed.title,
          category: seed.category,
          lat: Number((cLat + Math.sin(angle) * delta).toFixed(5)),
          lng: Number((cLng + Math.cos(angle) * delta).toFixed(5)),
          rating: 4.5,
          description: seed.desc,
          address: isVi ? `Trung tâm ${city}` : `${city} Center`,
          estimatedDuration: 75,
          estimatedCost: 100000,
        },
        cleaned.length,
        city,
        false,
        cityCenter
      );
      if (normalized) cleaned.push(normalized);
    }
  }

  // Keep balanced room so live landmark lists never evict guaranteed meal slots
  const daysTarget = Math.max(1, Number(daysCount || 1));
  const reservedMealSlots = Math.min(12, daysTarget * 3);
  if (cleaned.length > 36 - reservedMealSlots) {
    cleaned = cleaned.slice(0, 36 - reservedMealSlots);
  }

  // Supplement dining slots strictly from real branded/curated restaurants (NEVER synthesize unbranded fake templates)
  try {
    const curatedFood = await service.searchPlacesTiered({ city, category: 'Restaurant' });
    if (Array.isArray(curatedFood?.places) && curatedFood.places.length > 0) {
      const existingNames = new Set(cleaned.map((c) => String(c.name || '').toLowerCase().trim()));
      for (const dp of curatedFood.places) {
        const k = String(dp?.name || '').toLowerCase().trim();
        if (!k || existingNames.has(k) || isUnbrandedGenericVenue(dp.name)) continue;
        existingNames.add(k);
        cleaned.push(normalizeCandidate(dp, cleaned.length, city, false, cityCenter));
      }
    }
  } catch (_) {}

  // Ensure remaining slots preserve high-rating branded venues first
  cleaned.sort((a, b) => {
    if (Boolean(a.mustInclude) !== Boolean(b.mustInclude)) return a.mustInclude ? -1 : 1;
    return Number(b.rankScore || b.rating || 0) - Number(a.rankScore || a.rating || 0);
  });

  return cleaned.slice(0, 36);
}

module.exports = {
  runScoutAgent,
  normalizeCandidate,
  parsePreferencesConstraints,
  isUnbrandedGenericVenue,
};
