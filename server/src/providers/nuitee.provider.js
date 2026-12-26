/**
 * Nuitée Connect (LiteAPI) Hotel Provider Adapter
 * 
 * Direct integration with Nuitée Connect / LiteAPI (https://api.liteapi.travel/v3.0)
 * Aggregates live hotel inventory, room rates in VND, full user reviews, 
 * AI sentiment analysis, and HD media galleries.
 */

const {
  searchWorldCities,
  resolveCountryCodeHint,
  resolveRegionalDestination,
  expandExonymQuery,
  normalizeCityKey,
} = require('../data/globalCitiesIndex');

const FALLBACK_HOTEL_IMAGE = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600';

const VIETNAMESE_HOTEL_CITY_OVERRIDES = [
  { regex: /đà nẵng|da nang|danang/i, countryCode: 'VN', countryName: 'Vietnam', cityName: 'Da Nang', lat: 16.0544, lng: 108.2022 },
  { regex: /hà nội|hanoi|ha noi/i, countryCode: 'VN', countryName: 'Vietnam', cityName: 'Hanoi', lat: 21.0285, lng: 105.8542 },
  { regex: /hồ chí minh|ho chi minh|saigon|sài gòn|tp hcm|sgn/i, countryCode: 'VN', countryName: 'Vietnam', cityName: 'Ho Chi Minh City', lat: 10.7769, lng: 106.7009 },
  { regex: /nha trang/i, countryCode: 'VN', countryName: 'Vietnam', cityName: 'Nha Trang', lat: 12.2388, lng: 109.1967 },
  { regex: /hội an|hoi an/i, countryCode: 'VN', countryName: 'Vietnam', cityName: 'Hoi An', lat: 15.8801, lng: 108.338 },
  { regex: /phú quốc|phu quoc/i, countryCode: 'VN', countryName: 'Vietnam', cityName: 'Phu Quoc', lat: 10.2899, lng: 103.984 },
  { regex: /đà lạt|da lat/i, countryCode: 'VN', countryName: 'Vietnam', cityName: 'Da Lat', lat: 11.9404, lng: 108.4583 },
];

class NuiteeProvider {
  constructor() {
    this.baseUrl = process.env.NUITEE_API_BASE_URL || 'https://api.liteapi.travel/v3.0';
  }

  /**
   * Resolve any global city/region into Nuitée ISO countryCode, ASCII-safe cityName, and lat/lng coords.
   */
  _resolveCityLocation(cityInput = '', options = {}) {
    const raw = String(cityInput || '').trim();
    const clean = raw.replace(/[-_]/g, ' ').trim();
    let explicitCc = String(options.countryCode || '').trim().toUpperCase();
    const explicitLat = Number.isFinite(Number(options.lat)) ? Number(options.lat) : null;
    const explicitLng = Number.isFinite(Number(options.lng)) ? Number(options.lng) : null;

    let cityQuery = clean;
    if (clean.includes(',')) {
      const parts = clean.split(',').map((p) => p.trim()).filter(Boolean);
      cityQuery = parts[0] || clean;
      if (!explicitCc && parts[1]) {
        explicitCc = resolveCountryCodeHint(parts[1]) || (parts[1].length === 2 ? parts[1].toUpperCase() : '');
      }
    }

    const cleanLower = cityQuery.toLowerCase();
    for (const ov of VIETNAMESE_HOTEL_CITY_OVERRIDES) {
      if ((!explicitCc || explicitCc === ov.countryCode) && ov.regex.test(cleanLower)) {
        return {
          countryCode: ov.countryCode,
          countryName: ov.countryName,
          cityName: ov.cityName,
          lat: explicitLat ?? ov.lat,
          lng: explicitLng ?? ov.lng,
        };
      }
    }

    const regional = resolveRegionalDestination(cityQuery, explicitCc);
    if (regional) {
      return {
        countryCode: explicitCc || regional.countryCode,
        countryName: regional.country || '',
        cityName: normalizeCityKey(regional.name).replace(/\b\w/g, (c) => c.toUpperCase()),
        lat: explicitLat ?? regional.lat,
        lng: explicitLng ?? regional.lng,
      };
    }

    const exonym = expandExonymQuery(cityQuery);
    const searchTerm = exonym?.name || cityQuery;
    const targetCc = explicitCc || exonym?.countryCode || '';
    const hits = searchWorldCities({ query: searchTerm, countryHint: targetCc, limit: 3 });
    if (hits.length > 0) {
      const best = hits[0];
      const asciiCity = normalizeCityKey(best.name).replace(/\b\w/g, (c) => c.toUpperCase());
      return {
        countryCode: targetCc || best.countryCode || 'US',
        countryName: best.country || '',
        cityName: asciiCity || best.name,
        lat: explicitLat ?? best.lat,
        lng: explicitLng ?? best.lng,
      };
    }

    return {
      countryCode: targetCc || '',
      countryName: '',
      cityName: normalizeCityKey(searchTerm).replace(/\b\w/g, (c) => c.toUpperCase()) || searchTerm || 'Da Nang',
      lat: explicitLat,
      lng: explicitLng,
    };
  }

  /**
   * Search hotels via Nuitée Connect / LiteAPI
   * 
   * @param {Object} query
   * @param {string} query.city - Destination city or address
   * @param {string} query.checkIn - Check-in date (YYYY-MM-DD)
   * @param {string} query.checkOut - Check-out date (YYYY-MM-DD)
   * @param {number} [query.guests=2] - Number of adult guests
   * @param {number} [query.rooms=1] - Number of rooms
   * @returns {Promise<Array<Object>>} Normalized UnifiedHotel list
   */
  async searchHotels(query) {
    const apiKey = process.env.NUITEE_API_KEY;
    if (!apiKey) {
      throw new Error('NUITEE_API_KEY is not configured');
    }

    const { city, countryCode: optCountryCode, lat: optLat, lng: optLng, checkIn, checkOut, guests = 2, currency = 'VND' } = query;
    const reqCurrency = String(currency || 'VND').trim().toUpperCase();
    const resolved = this._resolveCityLocation(city, {
      countryCode: optCountryCode,
      lat: optLat,
      lng: optLng,
    });
    const { countryCode, countryName, cityName, lat, lng } = resolved;

    // 1. Fetch hotel list by countryCode + cityName when countryCode is resolved
    let rawHotels = [];
    if (countryCode && cityName) {
      const hotelListUrl = new URL(`${this.baseUrl}/data/hotels`);
      hotelListUrl.searchParams.set('countryCode', countryCode);
      hotelListUrl.searchParams.set('cityName', cityName);
      hotelListUrl.searchParams.set('limit', '20');

      const listRes = await fetch(hotelListUrl.toString(), {
        method: 'GET',
        headers: {
          'X-API-Key': apiKey,
          Accept: 'application/json',
        },
      });

      if (!listRes.ok) {
        const errText = await listRes.text();
        throw new Error(`Nuitée API list error (${listRes.status}): ${errText}`);
      }

      const listJson = await listRes.json();
      rawHotels = Array.isArray(listJson?.data) ? listJson.data : [];
    }

    // 1b. Bounded coordinate radius retry when cityName query yields 0 hotels (islands, regions, non-ASCII towns)
    if (rawHotels.length === 0 && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
      const geoUrl = new URL(`${this.baseUrl}/data/hotels`);
      geoUrl.searchParams.set('latitude', String(lat));
      geoUrl.searchParams.set('longitude', String(lng));
      geoUrl.searchParams.set('radius', '25000');
      geoUrl.searchParams.set('limit', '20');

      const geoRes = await fetch(geoUrl.toString(), {
        method: 'GET',
        headers: {
          'X-API-Key': apiKey,
          Accept: 'application/json',
        },
      });
      if (geoRes.ok) {
        const geoJson = await geoRes.json();
        rawHotels = Array.isArray(geoJson?.data) ? geoJson.data : [];
      }
    }

    if (rawHotels.length === 0) {
      return [];
    }

    // 2. Fetch live room rates for available hotel IDs
    const hotelIds = rawHotels.map((h) => h.id).filter(Boolean);
    const ratesMap = new Map();

    if (hotelIds.length > 0 && checkIn && checkOut) {
      try {
        const ratesRes = await fetch(`${this.baseUrl}/hotels/rates`, {
          method: 'POST',
          headers: {
            'X-API-Key': apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            hotelIds: hotelIds.slice(0, 20),
            occupancies: [{ adults: Number(guests) || 2 }],
            currency: reqCurrency,
            guestNationality: 'VN',
            checkin: checkIn,
            checkout: checkOut,
          }),
        });

        if (ratesRes.ok) {
          const ratesJson = await ratesRes.json();
          const rateData = Array.isArray(ratesJson?.data) ? ratesJson.data : [];
          for (const item of rateData) {
            ratesMap.set(item.hotelId, item);
          }
        }
      } catch {
        // Fallback gracefully without breaking hotel metadata display
      }
    }

    // 3. Map raw hotels to UnifiedHotel format
    return rawHotels.map((h) =>
      this._mapToUnifiedHotel(h, cityName, ratesMap.get(h.id), {
        countryCode,
        countryName,
        requestedCurrency: reqCurrency,
      })
    );
  }

  /**
   * Fetch individual reviews & AI sentiment analysis for a hotel
   * 
   * @param {string} hotelId
   * @param {Object} [options]
   * @param {boolean} [options.getSentiment=true]
   * @returns {Promise<Object>} Review collection & sentiment analysis
   */
  async getHotelReviews(hotelId, options = {}) {
    const apiKey = process.env.NUITEE_API_KEY;
    if (!apiKey) {
      throw new Error('NUITEE_API_KEY is not configured');
    }

    const getSentiment = options.getSentiment !== false;
    const url = new URL(`${this.baseUrl}/data/reviews`);
    url.searchParams.set('hotelId', hotelId);
    if (getSentiment) {
      url.searchParams.set('getSentiment', 'true');
    }

    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'X-API-Key': apiKey,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Nuitée reviews API error (${res.status}): ${errText}`);
    }

    const json = await res.json();
    const rawReviews = Array.isArray(json?.data) ? json.data : [];
    const sentiment = json?.sentimentAnalysis;

    return {
      hotelId,
      reviews: rawReviews.map((r) => ({
        author: r.name || 'Du khách',
        score: r.averageScore != null ? r.averageScore : 9.0,
        date: r.date || '',
        headline: r.headline || '',
        pros: r.pros || '',
        cons: r.cons || '',
        type: r.type || 'Traveler',
        country: r.country || '',
        source: r.source || 'Nuitée',
        language: r.language || 'en',
      })),
      sentiment: {
        categories: Array.isArray(sentiment?.categories)
          ? sentiment.categories.map((c) => ({
              name: c.name,
              rating: c.rating,
              description: c.description || '',
            }))
          : [],
        pros: Array.isArray(sentiment?.pros) ? sentiment.pros : [],
        cons: Array.isArray(sentiment?.cons) ? sentiment.cons : [],
      },
    };
  }

  /**
   * Fetch full hotel details (HD gallery, policies, check-in/out times)
   * 
   * @param {string} hotelId
   * @returns {Promise<Object>} Full hotel metadata
   */
  async getHotelDetails(hotelId) {
    const apiKey = process.env.NUITEE_API_KEY;
    if (!apiKey) {
      throw new Error('NUITEE_API_KEY is not configured');
    }

    const url = `${this.baseUrl}/data/hotel?hotelId=${encodeURIComponent(hotelId)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'X-API-Key': apiKey,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Nuitée details API error (${res.status}): ${errText}`);
    }

    const json = await res.json();
    const data = json?.data || {};

    return {
      id: data.id || hotelId,
      name: data.name,
      description: data.hotelDescription || '',
      city: data.city,
      country: data.country,
      address: data.address,
      starRating: data.stars || 4,
      reviewScore: data.rating || 9.0,
      reviewCount: data.reviewCount || 100,
      policies: {
        checkinStart: data.checkinCheckoutTimes?.checkin_start || '02:00 PM',
        checkinEnd: data.checkinCheckoutTimes?.checkin_end || '',
        checkout: data.checkinCheckoutTimes?.checkout || '12:00 PM',
        importantInfo: data.hotelImportantInformation || '',
        specialInstructions: data.checkinCheckoutTimes?.special_instructions || '',
      },
      images: Array.isArray(data.hotelImages) ? data.hotelImages : [],
      coordinates:
        data.latitude && data.longitude
          ? { lat: data.latitude, lng: data.longitude }
          : null,
      amenities: data.facilityIds || [],
    };
  }

  /**
   * Map raw Nuitée hotel and rates entity to UnifiedHotel schema
   */
  _mapToUnifiedHotel(hotel, searchCity, rateEntry = null, meta = {}) {
    let pricePerNight = 0;
    let resolvedCurrency = meta.requestedCurrency || hotel.currency || 'VND';
    let hasLiveRate = false;
    let breakfastIncluded;
    const availableRooms = [];

    if (rateEntry && Array.isArray(rateEntry.roomTypes) && rateEntry.roomTypes.length > 0) {
      let minRate = Infinity;
      for (const room of rateEntry.roomTypes) {
        const primaryRate = room.rates?.[0];
        const rateTotalObj = primaryRate?.retailRate?.total?.[0];
        const rateAmount = rateTotalObj?.amount;
        const rateCurr = rateTotalObj?.currency || resolvedCurrency;
        const board = primaryRate?.boardName || 'Room Only';
        const hasBreakfast = /breakfast|bb|bed\s*&?\s*and?\s*breakfast|half\s*board|full\s*board|all\s*inclusive/i.test(
          board
        );
        if (rateAmount != null && rateAmount < minRate) {
          minRate = rateAmount;
          resolvedCurrency = rateCurr;
          breakfastIncluded = hasBreakfast;
          hasLiveRate = true;
        }

        availableRooms.push({
          roomTypeId: room.roomTypeId,
          offerId: room.offerId,
          roomName: primaryRate?.name || room.roomTypeId,
          boardName: board,
          breakfastIncluded: hasBreakfast,
          price: rateAmount || null,
          currency: rateCurr,
        });
      }

      if (minRate !== Infinity) {
        pricePerNight = Math.round(minRate);
      }
    }

    // Graceful estimation based on stars if live rate is unlisted in sandbox
    if (!pricePerNight) {
      const stars = hotel.stars || 4;
      pricePerNight = stars >= 5 ? 2800000 : stars === 4 ? 1750000 : 950000;
      resolvedCurrency = 'VND';
      hasLiveRate = false;
    }

    const mainPhoto = hotel.main_photo || FALLBACK_HOTEL_IMAGE;
    const thumbnail = hotel.thumbnail || mainPhoto;
    const images = [mainPhoto, thumbnail].filter(Boolean);
    const resolvedCc = String(hotel.country || meta.countryCode || '').trim().toUpperCase();
    const resolvedCity = hotel.city || searchCity;
    const fallbackCountry = meta.countryName || (resolvedCc === 'VN' ? 'Vietnam' : resolvedCc);

    return {
      id: hotel.id,
      provider: 'NUITEE',
      platform: 'nuitee',
      name: hotel.name,
      propertyType: 'hotel',
      city: resolvedCity,
      countryCode: resolvedCc || null,
      address: hotel.address || (fallbackCountry ? `${resolvedCity}, ${fallbackCountry}` : resolvedCity),
      starRating: hotel.stars != null ? hotel.stars : 4,
      reviewScore: hotel.rating != null ? hotel.rating : 9.0,
      reviewCount: hotel.reviewCount || 100,
      amenities: Array.isArray(hotel.facilityIds) && hotel.facilityIds.length > 0
        ? hotel.facilityIds
        : ['wifi', 'air_conditioning', 'pool'],
      thumbnailUrl: thumbnail,
      heroPhoto: mainPhoto,
      images,
      currency: resolvedCurrency,
      pricePerNight,
      isEstimateOnly: !hasLiveRate,
      ...(typeof breakfastIncluded === 'boolean' ? { breakfastIncluded } : {}),
      coordinates:
        hotel.latitude && hotel.longitude
          ? { lat: hotel.latitude, lng: hotel.longitude }
          : null,
      availableRooms,
      description: hotel.hotelDescription || '',
    };
  }
}

module.exports = new NuiteeProvider();
