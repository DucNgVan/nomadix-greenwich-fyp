/**
 * Google Places API (New) Provider for Hotel Discovery
 * Integrates with Google Places SearchText v1 API
 */
class GooglePlacesProvider {
  constructor(apiKey = process.env.GOOGLE_PLACES_API_KEY) {
    this.apiKey = apiKey;
    this.baseUrl = 'https://places.googleapis.com/v1/places:searchText';
  }

  /**
   * Search hotels via Google Places (New) Text Search
   * @param {Object} query
   * @param {string} query.city
   * @param {string} [query.checkIn]
   * @param {string} [query.checkOut]
   * @param {number} [query.guests]
   */
  async searchHotels({ city, checkIn, checkOut, guests = 2 }) {
    if (!this.apiKey) {
      throw new Error('GOOGLE_PLACES_API_KEY is not configured');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': this.apiKey,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount',
        },
        body: JSON.stringify({
          textQuery: `khách sạn hotel ở ${city}`,
          languageCode: 'vi',
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Google Places API returned ${response.status}: ${errorBody}`);
      }

      const json = await response.json();
      const rawPlaces = json.places || [];
      return this._mapGooglePlaces(rawPlaces, city);
    } catch (err) {
      clearTimeout(timeout);
      throw err;
    }
  }

  /**
   * Map Google Places payload to UnifiedHotel schema
   */
  _mapGooglePlaces(places, city) {
    return places.map((place, idx) => {
      const rating = place.rating || 4.2;
      const starRating = rating >= 4.5 ? 5 : rating >= 4.0 ? 4 : 3;
      const reviewScore = parseFloat((rating * 2).toFixed(1)); // Convert 5-star to 10-point scale
      const basePrice = starRating === 5 ? 2800000 : starRating === 4 ? 1450000 : 750000;

      return {
        id: place.id || `google-place-${idx}`,
        provider: 'GOOGLE_PLACES',
        name: place.displayName?.text || 'Khách sạn',
        city,
        address: place.formattedAddress || `${city}, Việt Nam`,
        starRating,
        reviewScore,
        pricePerNight: basePrice,
        currency: 'VND',
        userRatingCount: place.userRatingCount || 0,
      };
    });
  }

  /**
   * Search high-rated branded attractions, cafes, and restaurants via Google Places (New) SearchText v1
   */
  async searchCityPlaces({ city, category = 'all', limit = 15 } = {}) {
    if (!this.apiKey || !city) return [];
    const cat = String(category || 'all').toLowerCase().trim();
    const textQuery =
      cat === 'food' || cat === 'restaurant'
        ? `best famous high rated restaurants in ${city}`
        : cat === 'drinks' || cat === 'cafe'
        ? `best popular specialty coffee cafes in ${city}`
        : `top rated famous attractions landmarks and restaurants in ${city}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    if (typeof timeout.unref === 'function') timeout.unref();
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': this.apiKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.types,places.regularOpeningHours',
        },
        body: JSON.stringify({
          textQuery,
          minRating: 4.3,
          maxResultCount: Math.min(20, Math.max(5, Number(limit) || 15)),
        }),
        signal: controller.signal,
      });
      if (!response.ok) return [];
      const json = await response.json();
      const raw = Array.isArray(json?.places) ? json.places : [];
      return raw
        .filter((p) => Number(p?.rating || 0) >= 4.2 && p?.displayName?.text && Number.isFinite(Number(p?.location?.latitude)))
        .map((p, idx) => {
          const types = Array.isArray(p.types) ? p.types : [];
          const isDining = types.some((t) => /restaurant|food|meal_takeaway|bakery/i.test(t));
          const isCafe = types.some((t) => /cafe|coffee/i.test(t));
          const isMuseum = types.some((t) => /museum/i.test(t));
          const mappedCategory = isDining ? 'Restaurant' : isCafe ? 'Drinks' : isMuseum ? 'Museum' : 'Sights';
          return {
            id: p.id || `gmaps-${idx}`,
            name: String(p.displayName.text).trim(),
            city,
            category: mappedCategory,
            categoryName: mappedCategory,
            address: p.formattedAddress || city,
            lat: Number(p.location.latitude),
            lng: Number(p.location.longitude),
            rating: Number(p.rating),
            userRatingCount: Number(p.userRatingCount || 0),
            openingHours: p.regularOpeningHours?.weekdayDescriptions?.[0] || '08:00 - 21:30',
            isIndoor: isDining || isCafe || isMuseum,
            source: 'GOOGLE_PLACES',
          };
        });
    } catch {
      return [];
    } finally {
      clearTimeout(timeout);
    }
  }
}

module.exports = new GooglePlacesProvider();
