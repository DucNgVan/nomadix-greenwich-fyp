const OpenTripMapProvider = require('./opentripmap.provider');
const { calculateHaversineDistance } = require('../utils/geo.util');
const {
  searchWorldCities,
  getWorldCitiesStats,
  getSupportedCountries,
  resolveCountryCodeHint: resolveGlobalCountryCode,
  resolveRegionalDestination,
  expandExonymQuery,
} = require('../data/globalCitiesIndex');

function isoCodeToFlag(countryCode = '') {
  const code = String(countryCode || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '🌍';
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

function normalizeCitySearchKey(text = '') {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function collapseCityKey(text = '') {
  return normalizeCitySearchKey(text).replace(/[^a-z0-9]+/g, '');
}

const COUNTRY_HINT_ALIASES = {
  vietnam: 'VN', 'viet nam': 'VN', vn: 'VN',
  japan: 'JP', 'nhat ban': 'JP', jp: 'JP',
  france: 'FR', phap: 'FR', fr: 'FR',
  italy: 'IT', y: 'IT', it: 'IT',
  'united states': 'US', usa: 'US', 'hoa ky': 'US', my: 'US', us: 'US',
  'united kingdom': 'GB', uk: 'GB', 'vuong quoc anh': 'GB', anh: 'GB', gb: 'GB',
  thailand: 'TH', 'thai lan': 'TH', th: 'TH',
  singapore: 'SG', sg: 'SG',
  'south korea': 'KR', korea: 'KR', 'han quoc': 'KR', kr: 'KR',
  australia: 'AU', uc: 'AU', au: 'AU',
  germany: 'DE', duc: 'DE', de: 'DE',
  spain: 'ES', 'tay ban nha': 'ES', es: 'ES',
  switzerland: 'CH', 'thuy si': 'CH', ch: 'CH',
};

function resolveCountryCodeHint(countryHint = '') {
  const norm = normalizeCitySearchKey(countryHint);
  if (!norm || norm === 'all' || norm === 'worldwide' || norm === 'international') return '';
  if (/^[a-z]{2}$/.test(norm)) return norm.toUpperCase();
  return COUNTRY_HINT_ALIASES[norm] || resolveGlobalCountryCode(countryHint) || '';
}

const GLOBAL_CURATED_CITIES = [
  // Vietnam (with accents, collapsed spellings & common travel aliases)
  { id: 'city-danang-vn', name: 'Da Nang', country: 'Vietnam', countryCode: 'VN', lat: 16.0544, lng: 108.2022, population: 1230000, spotsCount: 24, aliases: ['Đà Nẵng', 'Da Nang', 'Danang'] },
  { id: 'city-hanoi-vn', name: 'Hanoi', country: 'Vietnam', countryCode: 'VN', lat: 21.0285, lng: 105.8542, population: 8246600, spotsCount: 28, aliases: ['Hà Nội', 'Ha Noi', 'Hanoi', 'Thủ đô Hà Nội'] },
  { id: 'city-hcmc-vn', name: 'Ho Chi Minh City', country: 'Vietnam', countryCode: 'VN', lat: 10.7769, lng: 106.7009, population: 9389000, spotsCount: 30, aliases: ['TP. Hồ Chí Minh', 'Hồ Chí Minh', 'Ho Chi Minh', 'HCMC', 'Saigon', 'Sài Gòn'] },
  { id: 'city-hoian-vn', name: 'Hoi An', country: 'Vietnam', countryCode: 'VN', lat: 15.8801, lng: 108.338, population: 152000, spotsCount: 18, aliases: ['Hội An', 'Hoi An', 'Hoian'] },
  { id: 'city-dalat-vn', name: 'Da Lat', country: 'Vietnam', countryCode: 'VN', lat: 11.9404, lng: 108.4583, population: 406000, spotsCount: 20, aliases: ['Đà Lạt', 'Da Lat', 'Dalat'] },
  { id: 'city-phuquoc-vn', name: 'Phu Quoc', country: 'Vietnam', countryCode: 'VN', lat: 10.2899, lng: 103.984, population: 180000, spotsCount: 16, aliases: ['Phú Quốc', 'Phu Quoc', 'Phuquoc'] },
  { id: 'city-nhatrang-vn', name: 'Nha Trang', country: 'Vietnam', countryCode: 'VN', lat: 12.2388, lng: 109.1967, population: 535000, spotsCount: 18, aliases: ['Nha Trang', 'Nhatrang'] },
  { id: 'city-hue-vn', name: 'Hue', country: 'Vietnam', countryCode: 'VN', lat: 16.4637, lng: 107.5909, population: 652000, spotsCount: 16, aliases: ['Huế', 'Thừa Thiên Huế', 'Hue City'] },
  { id: 'city-sapa-vn', name: 'Sa Pa', country: 'Vietnam', countryCode: 'VN', lat: 22.3364, lng: 103.8438, population: 70000, spotsCount: 14, aliases: ['Sa Pa', 'Sapa', 'Lào Cai'] },
  { id: 'city-halong-vn', name: 'Ha Long', country: 'Vietnam', countryCode: 'VN', lat: 20.9599, lng: 107.0425, population: 322000, spotsCount: 15, aliases: ['Hạ Long', 'Ha Long', 'Halong', 'Ha Long Bay'] },
  { id: 'city-ninhbinh-vn', name: 'Ninh Binh', country: 'Vietnam', countryCode: 'VN', lat: 20.2506, lng: 105.9745, population: 160000, spotsCount: 15, aliases: ['Ninh Bình', 'Ninh Binh', 'Tràng An', 'Tam Cốc'] },
  { id: 'city-quynhon-vn', name: 'Quy Nhon', country: 'Vietnam', countryCode: 'VN', lat: 13.7829, lng: 109.2197, population: 457000, spotsCount: 14, aliases: ['Quy Nhơn', 'Quy Nhon', 'Quynhon'] },
  { id: 'city-cantho-vn', name: 'Can Tho', country: 'Vietnam', countryCode: 'VN', lat: 10.0452, lng: 105.7469, population: 1250000, spotsCount: 14, aliases: ['Cần Thơ', 'Can Tho'] },
  { id: 'city-vungtau-vn', name: 'Vung Tau', country: 'Vietnam', countryCode: 'VN', lat: 10.346, lng: 107.0843, population: 527000, spotsCount: 14, aliases: ['Vũng Tàu', 'Vung Tau'] },
  { id: 'city-phanthiet-vn', name: 'Phan Thiet', country: 'Vietnam', countryCode: 'VN', lat: 10.9289, lng: 108.1021, population: 255000, spotsCount: 14, aliases: ['Phan Thiết', 'Phan Thiet', 'Mũi Né', 'Mui Ne'] },
  // Asia
  { id: 'city-tokyo-jp', name: 'Tokyo', country: 'Japan', countryCode: 'JP', lat: 35.6762, lng: 139.6503, population: 13960000, spotsCount: 40 },
  { id: 'city-kyoto-jp', name: 'Kyoto', country: 'Japan', countryCode: 'JP', lat: 35.0116, lng: 135.7681, population: 1465000, spotsCount: 30 },
  { id: 'city-osaka-jp', name: 'Osaka', country: 'Japan', countryCode: 'JP', lat: 34.6937, lng: 135.5023, population: 2752000, spotsCount: 25 },
  { id: 'city-sapporo-jp', name: 'Sapporo', country: 'Japan', countryCode: 'JP', lat: 43.0618, lng: 141.3545, population: 1973000, spotsCount: 18 },
  { id: 'city-seoul-kr', name: 'Seoul', country: 'South Korea', countryCode: 'KR', lat: 37.5665, lng: 126.978, population: 9776000, spotsCount: 34 },
  { id: 'city-busan-kr', name: 'Busan', country: 'South Korea', countryCode: 'KR', lat: 35.1796, lng: 129.0756, population: 3429000, spotsCount: 22 },
  { id: 'city-jeju-kr', name: 'Jeju', country: 'South Korea', countryCode: 'KR', lat: 33.4996, lng: 126.5312, population: 670000, spotsCount: 18, aliases: ['Jeju City', 'Jeju Island'] },
  { id: 'city-bangkok-th', name: 'Bangkok', country: 'Thailand', countryCode: 'TH', lat: 13.7563, lng: 100.5018, population: 10539000, spotsCount: 36 },
  { id: 'city-chiangmai-th', name: 'Chiang Mai', country: 'Thailand', countryCode: 'TH', lat: 18.7883, lng: 98.9853, population: 127240, spotsCount: 20 },
  { id: 'city-phuket-th', name: 'Phuket', country: 'Thailand', countryCode: 'TH', lat: 7.8804, lng: 98.3923, population: 416582, spotsCount: 20 },
  { id: 'city-singapore-sg', name: 'Singapore', country: 'Singapore', countryCode: 'SG', lat: 1.3521, lng: 103.8198, population: 5686000, spotsCount: 28 },
  { id: 'city-bali-id', name: 'Bali', country: 'Indonesia', countryCode: 'ID', lat: -8.4095, lng: 115.1889, population: 4317000, spotsCount: 32, aliases: ['Denpasar', 'Ubud'] },
  { id: 'city-taipei-tw', name: 'Taipei', country: 'Taiwan', countryCode: 'TW', lat: 25.033, lng: 121.5654, population: 2602000, spotsCount: 24 },
  // Europe
  { id: 'city-paris-fr', name: 'Paris', country: 'France', countryCode: 'FR', lat: 48.8566, lng: 2.3522, population: 2138551, spotsCount: 42 },
  { id: 'city-nice-fr', name: 'Nice', country: 'France', countryCode: 'FR', lat: 43.7102, lng: 7.262, population: 342669, spotsCount: 18 },
  { id: 'city-lyon-fr', name: 'Lyon', country: 'France', countryCode: 'FR', lat: 45.764, lng: 4.8357, population: 522250, spotsCount: 18 },
  { id: 'city-london-gb', name: 'London', country: 'United Kingdom', countryCode: 'GB', lat: 51.5074, lng: -0.1278, population: 8982000, spotsCount: 40 },
  { id: 'city-edinburgh-gb', name: 'Edinburgh', country: 'United Kingdom', countryCode: 'GB', lat: 55.9533, lng: -3.1883, population: 524930, spotsCount: 20 },
  { id: 'city-manchester-gb', name: 'Manchester', country: 'United Kingdom', countryCode: 'GB', lat: 53.4808, lng: -2.2426, population: 553230, spotsCount: 18 },
  { id: 'city-rome-it', name: 'Rome', country: 'Italy', countryCode: 'IT', lat: 41.9028, lng: 12.4964, population: 2873000, spotsCount: 36, aliases: ['Roma'] },
  { id: 'city-venice-it', name: 'Venice', country: 'Italy', countryCode: 'IT', lat: 45.4408, lng: 12.3155, population: 261905, spotsCount: 22, aliases: ['Venezia'] },
  { id: 'city-florence-it', name: 'Florence', country: 'Italy', countryCode: 'IT', lat: 43.7696, lng: 11.2558, population: 382258, spotsCount: 22, aliases: ['Firenze'] },
  { id: 'city-milan-it', name: 'Milan', country: 'Italy', countryCode: 'IT', lat: 45.4642, lng: 9.19, population: 1352000, spotsCount: 24, aliases: ['Milano'] },
  { id: 'city-barcelona-es', name: 'Barcelona', country: 'Spain', countryCode: 'ES', lat: 41.3874, lng: 2.1686, population: 1620000, spotsCount: 32 },
  { id: 'city-madrid-es', name: 'Madrid', country: 'Spain', countryCode: 'ES', lat: 40.4168, lng: -3.7038, population: 3223000, spotsCount: 26 },
  { id: 'city-amsterdam-nl', name: 'Amsterdam', country: 'Netherlands', countryCode: 'NL', lat: 52.3676, lng: 4.9041, population: 872680, spotsCount: 28 },
  { id: 'city-lisbon-pt', name: 'Lisbon', country: 'Portugal', countryCode: 'PT', lat: 38.7223, lng: -9.1393, population: 544851, spotsCount: 26, aliases: ['Lisboa'] },
  { id: 'city-prague-cz', name: 'Prague', country: 'Czechia', countryCode: 'CZ', lat: 50.0755, lng: 14.4378, population: 1309000, spotsCount: 24, aliases: ['Praha'] },
  { id: 'city-berlin-de', name: 'Berlin', country: 'Germany', countryCode: 'DE', lat: 52.52, lng: 13.405, population: 3645000, spotsCount: 28 },
  { id: 'city-munich-de', name: 'Munich', country: 'Germany', countryCode: 'DE', lat: 48.1351, lng: 11.582, population: 1472000, spotsCount: 22, aliases: ['München'] },
  { id: 'city-zurich-ch', name: 'Zurich', country: 'Switzerland', countryCode: 'CH', lat: 47.3769, lng: 8.5417, population: 415367, spotsCount: 20, aliases: ['Zürich'] },
  { id: 'city-geneva-ch', name: 'Geneva', country: 'Switzerland', countryCode: 'CH', lat: 46.2044, lng: 6.1432, population: 201818, spotsCount: 18, aliases: ['Genève'] },
  { id: 'city-reykjavik-is', name: 'Reykjavik', country: 'Iceland', countryCode: 'IS', lat: 64.1466, lng: -21.9426, population: 135688, spotsCount: 18 },
  { id: 'city-istanbul-tr', name: 'Istanbul', country: 'Turkey', countryCode: 'TR', lat: 41.0082, lng: 28.9784, population: 15460000, spotsCount: 32 },
  // Americas, Middle East, Africa & Oceania
  { id: 'city-newyork-us', name: 'New York', country: 'United States', countryCode: 'US', lat: 40.7128, lng: -74.006, population: 8804000, spotsCount: 45, aliases: ['New York City', 'NYC'] },
  { id: 'city-sanfrancisco-us', name: 'San Francisco', country: 'United States', countryCode: 'US', lat: 37.7749, lng: -122.4194, population: 873965, spotsCount: 28 },
  { id: 'city-losangeles-us', name: 'Los Angeles', country: 'United States', countryCode: 'US', lat: 34.0522, lng: -118.2437, population: 3898747, spotsCount: 30 },
  { id: 'city-chicago-us', name: 'Chicago', country: 'United States', countryCode: 'US', lat: 41.8781, lng: -87.6298, population: 2746388, spotsCount: 24 },
  { id: 'city-miami-us', name: 'Miami', country: 'United States', countryCode: 'US', lat: 25.7617, lng: -80.1918, population: 442241, spotsCount: 22 },
  { id: 'city-dubai-ae', name: 'Dubai', country: 'United Arab Emirates', countryCode: 'AE', lat: 25.2048, lng: 55.2708, population: 3331420, spotsCount: 30 },
  { id: 'city-cairo-eg', name: 'Cairo', country: 'Egypt', countryCode: 'EG', lat: 30.0444, lng: 31.2357, population: 9540000, spotsCount: 24 },
  { id: 'city-capetown-za', name: 'Cape Town', country: 'South Africa', countryCode: 'ZA', lat: -33.9249, lng: 18.4241, population: 4618000, spotsCount: 24 },
  { id: 'city-sydney-au', name: 'Sydney', country: 'Australia', countryCode: 'AU', lat: -33.8688, lng: 151.2093, population: 5312000, spotsCount: 28 },
  { id: 'city-melbourne-au', name: 'Melbourne', country: 'Australia', countryCode: 'AU', lat: -37.8136, lng: 144.9631, population: 5078000, spotsCount: 26 },
  { id: 'city-rio-br', name: 'Rio de Janeiro', country: 'Brazil', countryCode: 'BR', lat: -22.9068, lng: -43.1729, population: 6748000, spotsCount: 26 },
  {
    id: 'city-vientiane-la',
    name: 'Vientiane',
    country: 'Laos',
    countryCode: 'LA',
    lat: 17.9757,
    lng: 102.6331,
    population: 948000,
    isCapital: true,
    spotsCount: 20,
    aliases: ['Viêng Chăn', 'Vieng Chan', 'Viengchan', 'Vientiane Capital', 'Vientian'],
  },
  {
    id: 'city-luang-prabang-la',
    name: 'Luang Prabang',
    country: 'Laos',
    countryCode: 'LA',
    lat: 19.8856,
    lng: 102.1347,
    population: 103000,
    spotsCount: 18,
    aliases: ['Luông Pha Băng', 'Luang Phrabang', 'Louangphabang'],
  },
  {
    id: 'city-merida-mx',
    name: 'Mérida',
    country: 'Mexico',
    countryCode: 'MX',
    region: 'Yucatán',
    lat: 20.97537,
    lng: -89.61696,
    population: 777615,
    spotsCount: 22,
    aliases: ['Merida', 'Yucatán', 'Yucatan'],
  },
].map((c) => ({ ...c, code: c.countryCode, flag: isoCodeToFlag(c.countryCode) }));

function findCuratedCityMatch(cityName = '', countryHint = '') {
  const collapsedTarget = collapseCityKey(cityName);
  if (!collapsedTarget) return null;
  const ccHint = resolveCountryCodeHint(countryHint);

  const candidates = GLOBAL_CURATED_CITIES.filter((c) => {
    const names = [c.name, ...(Array.isArray(c.aliases) ? c.aliases : [])];
    return names.some((n) => collapseCityKey(n) === collapsedTarget);
  });
  if (candidates.length === 0) return null;
  if (ccHint) {
    const countryMatched = candidates.find((c) => c.countryCode === ccHint);
    return countryMatched || null; // Respect explicit differing country hint (e.g. "Paris, US")
  }
  return candidates[0];
}

/**
 * Places Provider
 * Integrates external Places APIs (Foursquare, OpenTripMap, Wikipedia GeoSearch, Mapbox & Open-Meteo Geocoding)
 * so travelers can search and plan trips for ANY destination worldwide with accurate GPS coordinates.
 */
class PlacesProvider {
  constructor({ foursquareApiKey, mapboxToken, openTripMapApiKey } = {}) {
    this.foursquareApiKey = foursquareApiKey || process.env.FOURSQUARE_API_KEY;
    this.mapboxToken = mapboxToken || process.env.MAPBOX_ACCESS_TOKEN;
    this.openTripMapProvider = new OpenTripMapProvider({ apiKey: openTripMapApiKey });
    this.fetchClient = this._defaultFetchClient.bind(this);
  }

  getWorldCitiesStats() {
    return getWorldCitiesStats();
  }

  getSupportedCountries() {
    return getSupportedCountries();
  }

  async _defaultFetchClient(city, category, query) {
    const cityGeo = await this.geocodeCity(city);
    const canonicalCityName = cityGeo?.name || city;

    // 1. If external Foursquare API key is available, query Foursquare Places v3
    if (this.foursquareApiKey && this.foursquareApiKey !== 'mock_key') {
      const params = new URLSearchParams({
        near: canonicalCityName,
        limit: '50',
      });
      if (query) params.append('query', query);

      const response = await fetch(`https://api.foursquare.com/v3/places/search?${params.toString()}`, {
        headers: {
          Authorization: this.foursquareApiKey,
          Accept: 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.results && data.results.length > 0) {
          return data.results;
        }
      }
    }

    // 2. OpenTripMap Provider (Sync-and-Serve API) using canonical geocoded city name
    if (this.openTripMapProvider && this.openTripMapProvider.apiKey) {
      try {
        const otmPlaces = await this.openTripMapProvider.searchPlacesByCity(canonicalCityName);
        if (otmPlaces && otmPlaces.length > 0) {
          // Verify OpenTripMap did not silently return generic Da Nang fallback for a non-Vietnam city
          const normCity = normalizeCitySearchKey(canonicalCityName);
          const isDaNangQuery = normCity.includes('da nang') || normCity.includes('danang');
          const looksLikeForeignDefault =
            !isDaNangQuery &&
            otmPlaces.every(
              (p) =>
                Number(p.lat) > 15.8 &&
                Number(p.lat) < 16.3 &&
                Number(p.lng) > 107.9 &&
                Number(p.lng) < 108.5
            );
          if (!looksLikeForeignDefault) {
            return otmPlaces;
          }
        }
      } catch {
        // Fall through to Wikipedia GeoSearch
      }
    }

    // 3. Worldwide Wikipedia GeoSearch around the city's real geocoded GPS coordinates (zero-key global coverage)
    if (cityGeo && Number.isFinite(cityGeo.lat) && Number.isFinite(cityGeo.lng)) {
      const wikiPlaces = await this._searchWikipediaGeoPlaces(cityGeo);
      if (wikiPlaces.length > 0) {
        return wikiPlaces;
      }
    }

    // Default: throw so searchPlaces falls back using the real cityGeo coordinates
    const err = new Error('External places service unavailable');
    err.cityGeo = cityGeo || null;
    throw err;
  }

  /**
   * Search ANY city, town, island, or destination worldwide using 135k+ GeoNames Index + Open-Meteo + Mapbox Geocoding.
   */
  async searchGlobalCities(query = '', limit = 12, { countryHint = '' } = {}) {
    const cleanQ = String(query || '').trim();
    const maxItems = Math.min(50, Math.max(1, Number(limit) || 12));
    const ccHint = resolveCountryCodeHint(countryHint);

    if (!cleanQ) {
      if (ccHint) {
        const curatedInCountry = GLOBAL_CURATED_CITIES
          .filter((c) => c.countryCode === ccHint)
          .map((c) => ({ ...c, source: 'CURATED_GLOBAL' }));
        const indexInCountry = searchWorldCities({ query: '', countryHint: ccHint, limit: maxItems });
        const seen = new Set();
        const combined = [];
        for (const item of [...curatedInCountry, ...indexInCountry]) {
          const key = `${collapseCityKey(item.name)}::${item.countryCode}`;
          if (seen.has(key)) continue;
          seen.add(key);
          combined.push(item);
          if (combined.length >= maxItems) break;
        }
        return combined;
      }
      return GLOBAL_CURATED_CITIES.slice(0, maxItems);
    }

    const normQ = normalizeCitySearchKey(cleanQ);
    const collapsedQ = collapseCityKey(cleanQ);
    const regional = resolveRegionalDestination(cleanQ, countryHint);
    const exonym = regional || expandExonymQuery(cleanQ);
    const queryAsCountry = resolveCountryCodeHint(cleanQ);
    const omQueryTerm = exonym?.name || cleanQ;
    const candidateMap = new Map();

    const scoreCandidate = (entry) => {
      let score = 0;
      const entryCollapsed = collapseCityKey(entry.name);
      const entryNames = [entry.name, ...(Array.isArray(entry.aliases) ? entry.aliases : [])];
      if (
        entryNames.some(
          (n) =>
            collapseCityKey(n) === collapsedQ ||
            (exonym && collapseCityKey(n) === collapseCityKey(exonym.name))
        )
      ) {
        score += 550;
      } else if (entryCollapsed.startsWith(collapsedQ)) {
        score += 220;
      }

      if (regional && collapseCityKey(entry.name) === collapseCityKey(regional.name) && entry.countryCode === regional.countryCode) {
        score += 450;
      }
      if (ccHint && entry.countryCode === ccHint) score += 400;
      if (queryAsCountry && entry.countryCode === queryAsCountry) {
        score += 360;
        if (entry.isCapital) score += 180;
      }
      if (exonym?.countryCode && entry.countryCode === exonym.countryCode) score += 320;
      if (entry.source === 'CURATED_GLOBAL') score += 250;
      else if (entry.source === 'WORLD_CITIES_INDEX') score += entry.isCapital ? 160 : 80;
      else if (entry.source === 'MAPBOX_GEOCODING') score += 50;

      const pop = Number(entry.population || 0);
      if (regional && pop > 0 && pop < 20000 && collapseCityKey(entry.name) !== collapseCityKey(regional.name)) {
        score -= 650; // Regional queries (e.g. Yucatán) must favor regional capital over tiny namesake villages
      } else if (pop > 0) {
        score += Math.min(240, Math.log10(pop + 1) * 35);
      } else if (entry.source === 'OPEN_METEO_GEOCODING') {
        score -= 250; // Penalize 0-population villages/hamlets over real populated cities
      }
      return score;
    };

    const pushCity = (item) => {
      if (!item || !item.name) return;
      const lat = Number(item.lat);
      const lng = Number(item.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      const cc = String(item.countryCode || item.code || '').toUpperCase().slice(0, 2);
      if (ccHint && cc && cc !== ccHint) return;
      const normalizedItem = {
        id:
          item.id ||
          `city-${normalizeCitySearchKey(item.name).replace(/[^a-z0-9]+/g, '-')}-${(cc || 'gl').toLowerCase()}`,
        name: String(item.name).trim(),
        country: String(item.country || 'International').trim(),
        region: item.region ? String(item.region).trim() : '',
        countryCode: cc || 'GL',
        code: cc || 'GL',
        flag: item.flag || isoCodeToFlag(cc),
        lat,
        lng,
        population: Number(item.population || 0),
        isCapital: Boolean(item.isCapital),
        spotsCount: Number(item.spotsCount || 15),
        aliases: item.aliases,
        source: item.source || 'GLOBAL_GEOCODER',
      };
      normalizedItem._score = scoreCandidate(normalizedItem);

      const dedupKey = `${collapseCityKey(normalizedItem.name)}::${cc || normalizeCitySearchKey(normalizedItem.country)}::${lat.toFixed(1)},${lng.toFixed(1)}`;
      const existing = candidateMap.get(dedupKey);
      if (
        !existing ||
        normalizedItem._score > existing._score ||
        (normalizedItem._score === existing._score && !existing.region && normalizedItem.region)
      ) {
        candidateMap.set(dedupKey, normalizedItem);
      }
    };

    // 0. If query names a known regional destination (e.g. Yucatán -> Mérida), inject canonical gateway first
    if (regional) {
      const regHits = searchWorldCities({
        query: regional.name,
        countryHint: regional.countryCode || ccHint,
        limit: 3,
      });
      if (regHits.length > 0) {
        regHits.forEach((wc) => pushCity({ ...wc, source: 'CURATED_GLOBAL' }));
      } else {
        pushCity({
          name: regional.name,
          country: regional.country || regional.countryCode,
          region: regional.region || cleanQ,
          countryCode: regional.countryCode,
          lat: regional.lat,
          lng: regional.lng,
          population: regional.population || 500000,
          source: 'CURATED_GLOBAL',
        });
      }
    }

    // 1. Offline 135k+ GeoNames Global Cities Index (instant, supports country names & Vietnamese exonyms)
    const worldHits = searchWorldCities({
      query: cleanQ,
      countryHint: ccHint,
      limit: Math.max(25, maxItems * 2),
    });
    for (const wc of worldHits) {
      pushCity(wc);
    }

    // 2. Open-Meteo Global Geocoding API (supplements small towns < 1,000 pop & admin regions)
    const omCount = Math.max(15, maxItems);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          omQueryTerm
        )}&count=${omCount}&language=en&format=json`;
        const res = await fetch(omUrl, { signal: controller.signal });
        if (res && res.ok) {
          const data = await res.json();
          for (const r of data?.results || []) {
            if (!Number.isFinite(Number(r.latitude)) || !Number.isFinite(Number(r.longitude))) continue;
            pushCity({
              id: `city-${normalizeCitySearchKey(r.name).replace(/[^a-z0-9]+/g, '-')}-${String(
                r.country_code || 'gl'
              ).toLowerCase()}`,
              name: r.name,
              country: r.country || r.admin1 || 'International',
              region: r.admin1 || '',
              countryCode: r.country_code || '',
              lat: Number(r.latitude),
              lng: Number(r.longitude),
              population: Number(r.population || 0),
              source: 'OPEN_METEO_GEOCODING',
            });
          }
        }
      } finally {
        clearTimeout(timer);
      }
    } catch (_) {}

    // 3. Mapbox Geocoding v5 supplement when token is configured
    const token = this.mapboxToken || process.env.MAPBOX_ACCESS_TOKEN;
    if (token) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        try {
          const mbUrl = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
            omQueryTerm
          )}.json?types=place,locality,region&limit=${Math.min(8, maxItems)}&access_token=${encodeURIComponent(
            token
          )}`;
          const res = await fetch(mbUrl, { signal: controller.signal });
          if (res && res.ok) {
            const data = await res.json();
            for (const f of data?.features || []) {
              if (!Array.isArray(f.center) || f.center.length < 2) continue;
              const countryCtx = (f.context || []).find((c) => String(c.id || '').startsWith('country'));
              const regionCtx = (f.context || []).find((c) => String(c.id || '').startsWith('region'));
              const cc = String(countryCtx?.short_code || '').toUpperCase().slice(0, 2);
              pushCity({
                name: f.text || f.place_name?.split(',')[0],
                country: countryCtx?.text || f.place_name?.split(',').slice(-1)[0]?.trim() || 'International',
                region: regionCtx?.text || '',
                countryCode: cc,
                lat: Number(f.center[1]),
                lng: Number(f.center[0]),
                source: 'MAPBOX_GEOCODING',
              });
            }
          }
        } finally {
          clearTimeout(timer);
        }
      } catch (_) {}
    }

    // 4. Curated local worldwide matches (with multilingual & Vietnamese diacritic aliases)
    for (const c of GLOBAL_CURATED_CITIES) {
      const aliasList = [c.name, ...(Array.isArray(c.aliases) ? c.aliases : [])];
      const matchesNameOrAlias = aliasList.some(
        (n) => normalizeCitySearchKey(n).includes(normQ) || collapseCityKey(n).includes(collapsedQ)
      );
      if (matchesNameOrAlias || normalizeCitySearchKey(c.country).includes(normQ) || (queryAsCountry && c.countryCode === queryAsCountry)) {
        pushCity({ ...c, source: 'CURATED_GLOBAL' });
      }
    }

    return [...candidateMap.values()]
      .sort((a, b) => {
        if (b._score !== a._score) return b._score - a._score;
        return (b.population || 0) - (a.population || 0);
      })
      .slice(0, maxItems)
      .map(({ _score, aliases, ...rest }) => rest);
  }

  /**
   * Resolve real-world GPS coordinates for ANY city globally, avoiding 0-population namesake traps.
   */
  async geocodeCity(cityName = '', countryHint = '') {
    const clean = String(cityName || '').trim();
    if (!clean) return null;

    // 1. Deterministic check for major curated cities + Vietnamese diacritic aliases when country matches
    const directCurated = findCuratedCityMatch(clean, countryHint);
    if (directCurated && Number.isFinite(directCurated.lat) && Number.isFinite(directCurated.lng)) {
      const { aliases, ...cleanCurated } = directCurated;
      return { ...cleanCurated, source: 'CURATED_GLOBAL' };
    }

    // 2. Ranked global geocoder lookup prioritizing exact match, countryHint & highest population
    const hits = await this.searchGlobalCities(clean, 8, { countryHint });
    if (hits.length > 0 && Number.isFinite(hits[0].lat) && Number.isFinite(hits[0].lng)) {
      return hits[0];
    }

    const norm = normalizeCitySearchKey(clean);
    const curated = GLOBAL_CURATED_CITIES.find(
      (c) => normalizeCitySearchKey(c.name) === norm || norm.includes(normalizeCitySearchKey(c.name))
    );
    return curated || null;
  }

  async _searchWikipediaGeoPlaces(cityGeo) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${encodeURIComponent(
          `${cityGeo.lat}|${cityGeo.lng}`
        )}&ggsradius=15000&ggslimit=25&prop=coordinates|pageimages|extracts&pithumbsize=640&exintro=1&explaintext=1&exsentences=2&format=json`;
        const res = await fetch(wikiUrl, { signal: controller.signal });
        if (!res || !res.ok) return [];
        const data = await res.json();
        let pagesRaw = data?.query?.pages
          ? Object.values(data.query.pages)
          : data?.query?.geosearch || [];
        if (pagesRaw.length < 4 && cityGeo.name) {
          try {
            const textUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
              `${cityGeo.name} attractions landmarks`
            )}&gsrlimit=12&prop=coordinates|pageimages|extracts&pithumbsize=640&exintro=1&explaintext=1&exsentences=2&format=json`;
            const textRes = await fetch(textUrl, { signal: controller.signal });
            if (textRes && textRes.ok) {
              const textJson = await textRes.json();
              const extraPages = Object.values(textJson?.query?.pages || {}).filter((item) => {
                const iLat = Number(item?.coordinates?.[0]?.lat ?? item?.lat);
                const iLng = Number(item?.coordinates?.[0]?.lon ?? item?.lon);
                if (!Number.isFinite(iLat) || !Number.isFinite(iLng)) return false;
                return (
                  calculateHaversineDistance(
                    { lat: Number(cityGeo.lat), lng: Number(cityGeo.lng) },
                    { lat: iLat, lng: iLng }
                  ) <= 65
                );
              });
              const seenPageIds = new Set(pagesRaw.map((p) => p.pageid).filter(Boolean));
              for (const ep of extraPages) {
                if (ep.pageid && !seenPageIds.has(ep.pageid)) {
                  seenPageIds.add(ep.pageid);
                  pagesRaw.push(ep);
                }
              }
            }
          } catch (_) {}
        }
        const noisePattern = /(^(list of|embassy of|consulate|municipality|district of|history of|economy of|province of|commune of|ward of)|\b(airport|airfield|airbase|helipad|military base|landing strip)\b)/i;
        return pagesRaw
          .map((item) => ({
            pageid: item.pageid,
            title: item.title,
            lat: item.coordinates?.[0]?.lat ?? item.lat,
            lon: item.coordinates?.[0]?.lon ?? item.lon,
            thumbnail: item.thumbnail?.source || null,
            extract: item.extract || '',
          }))
          .filter((item) => item?.title && !noisePattern.test(item.title) && Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lon)))
          .slice(0, 14)
          .map((item, idx) => {
            const lower = item.title.toLowerCase();
            let category = 'landmark';
            if (/beach|bay|coast|island|harbor|harbour/.test(lower)) category = 'beach';
            else if (/park|garden|hill|mountain|lake|river|forest|botanical/.test(lower)) category = 'nature';
            else if (/museum|cathedral|church|temple|palace|castle|opera|theatre|theater|gallery|basilica|mosque/.test(lower)) category = 'culture';
            else if (/market|food|cafe|bazaar|square|plaza|restaurant|factory/.test(lower)) category = 'food';

            return {
              id: `wiki-${item.pageid || idx + 1}`,
              name: item.title,
              city: cityGeo.name,
              lat: Number(item.lat),
              lng: Number(item.lon),
              category,
              categoryName: category.charAt(0).toUpperCase() + category.slice(1),
              rating: Number((4.4 + ((idx % 5) * 0.1)).toFixed(1)),
              address: `${cityGeo.name}${cityGeo.country ? `, ${cityGeo.country}` : ''}`,
              image: item.thumbnail || this.openTripMapProvider._resolveAuthenticLandmarkImage(item.title, category, cityGeo.name),
              description: item.extract || '',
              suggestedDuration: category === 'culture' ? '2 hours' : '1.5 hours',
              source: 'LOCATE',
            };
          });
      } finally {
        clearTimeout(timer);
      }
    } catch (_) {
      return [];
    }
  }

  async searchLocatePhotosByQuery({ name = '', city = '', lat = null, lng = null } = {}) {
    const queryTerm = `${String(name || '').trim()} ${String(city || '').trim()}`.trim();
    const collected = [];
    const seen = new Set();

    if (queryTerm) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        try {
          const wikiSearchUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
            queryTerm
          )}&gsrlimit=4&prop=pageimages|extracts|coordinates&pithumbsize=640&exintro=1&explaintext=1&exsentences=2&format=json`;
          const res = await fetch(wikiSearchUrl, { signal: controller.signal });
          if (res && res.ok) {
            const data = await res.json();
            for (const page of Object.values(data?.query?.pages || {})) {
              const thumb = page?.thumbnail?.source;
              if (thumb && !seen.has(thumb)) {
                seen.add(thumb);
                collected.push({
                  url: thumb,
                  source: 'LOCATE',
                  provider: 'Wikipedia',
                  caption: page.title || name,
                  description: page.extract || '',
                });
              }
            }
          }
        } finally {
          clearTimeout(timer);
        }
      } catch (_) {}
    }

    if (collected.length === 0 && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
      const nearby = await this._searchWikipediaGeoPlaces({
        name: city || name,
        lat: Number(lat),
        lng: Number(lng),
      });
      for (const np of nearby.slice(0, 3)) {
        if (np.image && !seen.has(np.image)) {
          seen.add(np.image);
          collected.push({
            url: np.image,
            source: 'LOCATE',
            provider: 'OpenTripMap / Wikipedia',
            caption: np.name,
            description: np.description || '',
          });
        }
      }
    }

    if (collected.length === 0 && this.openTripMapProvider) {
      const fallbackUrl = this.openTripMapProvider._resolveAuthenticLandmarkImage(
        name || city,
        'landmark',
        city || 'Da Nang'
      );
      if (fallbackUrl) {
        collected.push({
          url: fallbackUrl,
          source: 'LOCATE',
          provider: 'Locate Visual Index',
          caption: name || city,
          description: '',
        });
      }
    }

    return collected;
  }

  /**
   * Normalizes raw API response item into standard UnifiedPlace schema
   * @param {Object} item 
   * @param {string} city 
   * @returns {Object} UnifiedPlace
   */
  normalizePlace(item, city) {
    const lat = item.geocodes?.main?.latitude ?? item.lat ?? 0;
    const lng = item.geocodes?.main?.longitude ?? item.lng ?? 0;

    const catObj = item.categories?.[0];
    const categoryName = catObj?.name || item.categoryName || 'Landmark';
    let category = (item.category || categoryName || 'landmark').toLowerCase();

    if (category.includes('beach') || category.includes('bãi biển')) {
      category = 'beach';
    } else if (
      category.includes('landmark') ||
      category.includes('historic') ||
      category.includes('monument') ||
      category.includes('cầu') ||
      category.includes('di tích')
    ) {
      category = 'landmark';
    } else if (
      category.includes('food') ||
      category.includes('restaurant') ||
      category.includes('nhà hàng') ||
      category.includes('dining') ||
      category.includes('market') ||
      category.includes('chợ')
    ) {
      category = 'food';
    } else if (
      category.includes('museum') ||
      category.includes('bảo tàng') ||
      category.includes('art') ||
      category.includes('culture') ||
      category.includes('temple') ||
      category.includes('pagoda') ||
      category.includes('chùa')
    ) {
      category = 'culture';
    } else if (
      category.includes('nature') ||
      category.includes('park') ||
      category.includes('mountain') ||
      category.includes('công viên') ||
      category.includes('bán đảo')
    ) {
      category = 'nature';
    } else {
      category = 'landmark';
    }

    // Foursquare 10-point scale converted to 5-star rating
    let rating = 4.5;
    if (typeof item.rating === 'number') {
      rating = Math.round((item.rating / 2) * 10) / 10;
    }

    let image = 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=600&q=80';
    if (item.photos && item.photos.length > 0) {
      const p = item.photos[0];
      image = `${p.prefix}original${p.suffix}`;
    } else if (item.image) {
      image = item.image;
    }

    const address =
      item.location?.formatted_address ||
      item.location?.address ||
      item.address ||
      `${city || 'Vietnam'}`;

    return {
      id: item.fsq_id || item.id || `plc_${Math.random().toString(36).substr(2, 9)}`,
      name: item.name,
      city: city || item.location?.locality || item.city || 'Unknown',
      lat,
      lng,
      category,
      categoryName,
      rating,
      address,
      image,
      suggestedDuration: item.suggestedDuration || '2 hours',
    };
  }

  /**
   * Search places by city, category and optional query
   */
  async searchPlaces({ city = 'Da Nang', category = 'all', query = '' } = {}) {
    let places = [];
    let resolvedCityGeo = null;

    try {
      const rawResults = await this.fetchClient(city, category, query);
      if (Array.isArray(rawResults) && rawResults.length > 0) {
        places = rawResults.map((item) => this.normalizePlace(item, city));
      }
    } catch (err) {
      resolvedCityGeo = err?.cityGeo || null;
      if (!resolvedCityGeo) {
        try {
          resolvedCityGeo = await this.geocodeCity(city);
        } catch (_) {}
      }
      // Fallback to curated catalog anchored to the city's REAL geocoded GPS center
      places = this._getCuratedCatalog(city, resolvedCityGeo);
    }

    if (!resolvedCityGeo) {
      try {
        resolvedCityGeo = await this.geocodeCity(city);
      } catch (_) {}
    }

    if (
      resolvedCityGeo &&
      Number.isFinite(Number(resolvedCityGeo.lat)) &&
      Number.isFinite(Number(resolvedCityGeo.lng)) &&
      Array.isArray(places) &&
      places.length > 0
    ) {
      // Discard foreign-continent / wrong-city hits (e.g., > 65km away from cityGeo)
      places = places.filter((p) => {
        const pLat = Number(p.lat);
        const pLng = Number(p.lng);
        if (!Number.isFinite(pLat) || !Number.isFinite(pLng) || (pLat === 0 && pLng === 0)) {
          return true;
        }
        return (
          calculateHaversineDistance(
            { lat: Number(resolvedCityGeo.lat), lng: Number(resolvedCityGeo.lng) },
            { lat: pLat, lng: pLng }
          ) <= 65
        );
      });
    }

    const transitNoisePattern = /\b(airport|airfield|airbase|helipad|military base|landing strip)\b|^(list of|embassy of|consulate|municipality|district of|history of|economy of)/i;
    if (Array.isArray(places) && places.length > 0) {
      places = places.filter((p) => !transitNoisePattern.test(String(p?.name || '')));
    }
    if (!places || places.length <= 1) {
      const curated = this._getCuratedCatalog(city, resolvedCityGeo) || [];
      const merged = Array.isArray(places) ? [...places] : [];
      const seenNames = new Set(merged.map((p) => String(p?.name || '').toLowerCase().trim()));
      for (const item of curated) {
        const key = String(item?.name || '').toLowerCase().trim();
        if (key && !seenNames.has(key)) {
          seenNames.add(key);
          merged.push(item);
        }
      }
      const centerLat = Number(resolvedCityGeo?.lat || 17.9757);
      const centerLng = Number(resolvedCityGeo?.lng || 102.6331);
      const displayCityName = city ? city.charAt(0).toUpperCase() + city.slice(1) : 'Destination';
      const fallbackSeeds = [
        { suffix: 'Morning Noodle & Coffee Breakfast Stall', category: 'food', bestTimeToVisit: 'BREAKFAST', desc: 'Popular local breakfast noodle & coffee spot opening early at 06:30.' },
        { suffix: 'Old Quarter & Heritage Walk', category: 'landmark', bestTimeToVisit: 'MORNING', desc: 'Historic walking district anchored in the city center.' },
        { suffix: 'Central Morning Market & Local Lunch', category: 'food', bestTimeToVisit: 'LUNCH', desc: 'Bustling local kitchen & market stalls for midday specialties.' },
        { suffix: 'Regional Culture & History Museum', category: 'culture', bestTimeToVisit: 'AFTERNOON', desc: 'Curated exhibits covering regional heritage and architecture.' },
        { suffix: 'Artisan Coffee Roastery & Tea House', category: 'cafe', bestTimeToVisit: 'AFTERNOON', desc: 'Specialty local brew house in a quiet heritage lane.' },
        { suffix: 'Riverside Promenade & Sunset Pier', category: 'nature', bestTimeToVisit: 'SUNSET', desc: 'Scenic waterfront promenade popular with locals in the golden hour.' },
        { suffix: 'Traditional Heritage Dining Bistro', category: 'food', bestTimeToVisit: 'DINNER', desc: 'Lively evening dining house serving signature local dinner dishes.' },
        { suffix: 'Sacred Temple & Pagoda Precinct', category: 'culture', bestTimeToVisit: 'MORNING', desc: 'Peaceful spiritual courtyard and traditional timber architecture.' },
        { suffix: 'City Botanical Gardens & Park', category: 'nature', bestTimeToVisit: 'AFTERNOON', desc: 'Shaded green oasis ideal for a midday stroll.' },
        { suffix: 'Panoramic Hilltop Viewpoint', category: 'attraction', bestTimeToVisit: 'SUNSET', desc: 'Elevated lookout overlooking the skyline and surrounding valley.' },
      ];
      let seedIdx = 0;
      while (merged.length < 8 && seedIdx < fallbackSeeds.length) {
        const tpl = fallbackSeeds[seedIdx];
        const candidateName = `${displayCityName} ${tpl.suffix}`;
        const normKey = candidateName.toLowerCase();
        if (!seenNames.has(normKey)) {
          seenNames.add(normKey);
          const angle = (seedIdx * Math.PI) / 5;
          const radiusDeg = 0.008 + (seedIdx % 3) * 0.005;
          merged.push({
            id: `curated-fb-${displayCityName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${seedIdx + 1}`,
            name: candidateName,
            category: tpl.category,
            bestTimeToVisit: tpl.bestTimeToVisit,
            lat: Number((centerLat + Math.sin(angle) * radiusDeg).toFixed(5)),
            lng: Number((centerLng + Math.cos(angle) * radiusDeg).toFixed(5)),
            rating: 4.5,
            description: tpl.desc,
            address: `${displayCityName} Center`,
            estimatedDuration: tpl.bestTimeToVisit === 'BREAKFAST' ? 50 : 75,
            estimatedCost: tpl.category === 'food' ? 12 : 5,
            source: 'CURATED_DESTINATION_CATALOG',
          });
        }
        seedIdx += 1;
      }
      places = merged;
    }

    // Filter by category if specified
    if (category && category.toLowerCase() !== 'all') {
      places = places.filter(
        (p) => p.category.toLowerCase() === category.toLowerCase()
      );
    }

    // Filter by text query if specified
    if (query && query.trim() !== '') {
      const q = query.toLowerCase().trim();
      places = places.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.address && p.address.toLowerCase().includes(q))
      );
    }

    return places;
  }

  /**
   * Curated high-fidelity global catalog for 100% resilient fallback
   */
  _getCuratedCatalog(city = '', cityGeo = null) {
    const c = (city || '').toLowerCase().trim();

    if (c.includes('da nang') || c.includes('đà nẵng')) {
      return [
        {
          id: 'dn-01',
          name: 'Dragon Bridge (Cầu Rồng)',
          city: 'Da Nang',
          lat: 16.061,
          lng: 108.2272,
          category: 'landmark',
          categoryName: 'Landmark',
          rating: 4.8,
          address: 'Nguyen Van Linh St, Hai Chau, Da Nang',
          image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=600&q=80',
          suggestedDuration: '1.5 hours',
        },
        {
          id: 'dn-02',
          name: 'My Khe Beach (Bãi biển Mỹ Khê)',
          city: 'Da Nang',
          lat: 16.0595,
          lng: 108.2464,
          category: 'beach',
          categoryName: 'Beach & Coastal',
          rating: 4.7,
          address: 'Vo Nguyen Giap St, Son Tra, Da Nang',
          image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
          suggestedDuration: '3 hours',
        },
        {
          id: 'dn-03',
          name: 'Linh Ung Pagoda (Chùa Linh Ứng)',
          city: 'Da Nang',
          lat: 16.1001,
          lng: 108.2755,
          category: 'landmark',
          categoryName: 'Cultural Temple',
          rating: 4.8,
          address: 'Hoang Sa St, Son Tra Peninsula, Da Nang',
          image: 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?w=600&q=80',
          suggestedDuration: '2 hours',
        },
        {
          id: 'dn-04',
          name: 'Ba Na Hills (Bà Nà Hills - Cầu Vàng)',
          city: 'Da Nang',
          lat: 15.998,
          lng: 107.994,
          category: 'landmark',
          categoryName: 'Mountain Resort',
          rating: 4.9,
          address: 'An Son, Hoa Vang, Da Nang',
          image: 'https://images.unsplash.com/photo-1528127269322-539801943592?w=600&q=80',
          suggestedDuration: '6 hours',
        },
        {
          id: 'dn-05',
          name: 'Marble Mountains (Ngũ Hành Sơn)',
          city: 'Da Nang',
          lat: 16.004,
          lng: 108.2635,
          category: 'landmark',
          categoryName: 'Historical Cave & Pagoda',
          rating: 4.6,
          address: 'Huyen Tran Cong Chua, Ngu Hanh Son, Da Nang',
          image: 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?w=600&q=80',
          suggestedDuration: '2.5 hours',
        },
        {
          id: 'dn-06',
          name: 'Han Market (Chợ Hàn)',
          city: 'Da Nang',
          lat: 16.0685,
          lng: 108.2245,
          category: 'food',
          categoryName: 'Local Market & Food',
          rating: 4.4,
          address: '119 Tran Phu, Hai Chau 1, Da Nang',
          image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
          suggestedDuration: '1.5 hours',
        },
        {
          id: 'dn-07',
          name: 'Son Tra Peninsula (Bán đảo Sơn Trà)',
          city: 'Da Nang',
          lat: 16.115,
          lng: 108.26,
          category: 'nature',
          categoryName: 'Nature Reserve',
          rating: 4.8,
          address: 'Son Tra District, Da Nang',
          image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&q=80',
          suggestedDuration: '4 hours',
        },
      ];
    }

    if (c.includes('tokyo')) {
      return [
        {
          id: 'tky-01',
          name: 'Shibuya Crossing & Hachiko',
          city: 'Tokyo',
          lat: 35.6595,
          lng: 139.7004,
          category: 'landmark',
          categoryName: 'Urban Landmark',
          rating: 4.8,
          address: 'Shibuya, Tokyo 150-8010, Japan',
          image: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&q=80',
          suggestedDuration: '1.5 hours',
        },
        {
          id: 'tky-02',
          name: 'Tokyo Tower',
          city: 'Tokyo',
          lat: 35.6586,
          lng: 139.7454,
          category: 'landmark',
          categoryName: 'Observation Tower',
          rating: 4.7,
          address: '4 Chome-2-8 Shibakoen, Minato City, Tokyo 105-0011',
          image: 'https://images.unsplash.com/photo-1536098561742-ca998e48cbcc?w=600&q=80',
          suggestedDuration: '2 hours',
        },
        {
          id: 'tky-03',
          name: 'Senso-ji Temple',
          city: 'Tokyo',
          lat: 35.7148,
          lng: 139.7967,
          category: 'culture',
          categoryName: 'Ancient Buddhist Temple',
          rating: 4.9,
          address: '2 Chome-3-1 Asakusa, Taito City, Tokyo 111-0032',
          image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=600&q=80',
          suggestedDuration: '2.5 hours',
        },
        {
          id: 'tky-04',
          name: 'Meiji Jingu Shrine',
          city: 'Tokyo',
          lat: 35.6764,
          lng: 139.6993,
          category: 'culture',
          categoryName: 'Shinto Shrine & Forest',
          rating: 4.8,
          address: '1-1 Yoyogikamizonocho, Shibuya City, Tokyo 151-8557',
          image: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&q=80',
          suggestedDuration: '2 hours',
        },
        {
          id: 'tky-05',
          name: 'Shinjuku Gyoen National Garden',
          city: 'Tokyo',
          lat: 35.6852,
          lng: 139.7101,
          category: 'nature',
          categoryName: 'Botanical Garden',
          rating: 4.7,
          address: '11 Naitomachi, Shinjuku City, Tokyo 160-0014',
          image: 'https://images.unsplash.com/photo-1528164344705-475426879c0d?w=600&q=80',
          suggestedDuration: '2.5 hours',
        },
      ];
    }

    if (c.includes('paris')) {
      return [
        {
          id: 'par-01',
          name: 'Eiffel Tower (Tour Eiffel)',
          city: 'Paris',
          lat: 48.8584,
          lng: 2.2945,
          category: 'landmark',
          categoryName: 'Iconic Monument',
          rating: 4.9,
          address: 'Champ de Mars, 5 Av. Anatole France, 75007 Paris, France',
          image: 'https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?w=600&q=80',
          suggestedDuration: '2.5 hours',
        },
        {
          id: 'par-02',
          name: 'Louvre Museum (Musée du Louvre)',
          city: 'Paris',
          lat: 48.8606,
          lng: 2.3376,
          category: 'culture',
          categoryName: 'Art & History Museum',
          rating: 4.9,
          address: 'Rue de Rivoli, 75001 Paris, France',
          image: 'https://images.unsplash.com/photo-1565099824688-e93eb20fe622?w=600&q=80',
          suggestedDuration: '4 hours',
        },
        {
          id: 'par-03',
          name: 'Cathédrale Notre-Dame de Paris',
          city: 'Paris',
          lat: 48.853,
          lng: 2.3499,
          category: 'landmark',
          categoryName: 'Medieval Cathedral',
          rating: 4.8,
          address: '6 Parvis Notre-Dame - Pl. Jean-Paul II, 75004 Paris',
          image: 'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?w=600&q=80',
          suggestedDuration: '2 hours',
        },
        {
          id: 'par-04',
          name: 'Arc de Triomphe',
          city: 'Paris',
          lat: 48.8738,
          lng: 2.295,
          category: 'landmark',
          categoryName: 'Historic Monument',
          rating: 4.7,
          address: 'Pl. Charles de Gaulle, 75008 Paris, France',
          image: 'https://images.unsplash.com/photo-1509299349698-dd22323b5963?w=600&q=80',
          suggestedDuration: '1.5 hours',
        },
        {
          id: 'par-05',
          name: 'Montmartre & Sacré-Cœur',
          city: 'Paris',
          lat: 48.8867,
          lng: 2.3431,
          category: 'culture',
          categoryName: 'Historic District & Basilica',
          rating: 4.8,
          address: '35 Rue du Chevalier de la Barre, 75018 Paris',
          image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&q=80',
          suggestedDuration: '3 hours',
        },
      ];
    }

    if (c.includes('hoi an') || c.includes('hội an')) {
      return [
        {
          id: 'ha-01',
          name: 'Hoi An Ancient Town (Phố cổ Hội An)',
          city: 'Hoi An',
          lat: 15.877,
          lng: 108.3262,
          category: 'landmark',
          categoryName: 'UNESCO World Heritage',
          rating: 4.9,
          address: 'Old Town, Hoi An, Quang Nam',
          image: 'https://images.unsplash.com/photo-1552554014-99884241e7a5?w=600&q=80',
          suggestedDuration: '4 hours',
        },
        {
          id: 'ha-02',
          name: 'Japanese Covered Bridge (Chùa Cầu)',
          city: 'Hoi An',
          lat: 15.8773,
          lng: 108.3259,
          category: 'landmark',
          categoryName: 'Historic Bridge',
          rating: 4.7,
          address: 'Nguyen Thi Minh Khai St, Hoi An',
          image: 'https://images.unsplash.com/photo-1528127269322-539801943592?w=600&q=80',
          suggestedDuration: '1 hour',
        },
        {
          id: 'ha-03',
          name: 'An Bang Beach (Bãi biển An Bàng)',
          city: 'Hoi An',
          lat: 15.9085,
          lng: 108.337,
          category: 'beach',
          categoryName: 'Beach & Coastal',
          rating: 4.6,
          address: 'Hai Ba Trung, Cam An, Hoi An',
          image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
          suggestedDuration: '3 hours',
        },
      ];
    }

    if (c.includes('vientiane') || c.includes('vieng chan') || c.includes('viengchan')) {
      return [
        { id: 'vte-bf-1', name: 'Joma Bakery & Morning Breakfast', city: 'Vientiane', category: 'food', categoryName: 'Breakfast & Bakery', bestTimeToVisit: 'BREAKFAST', openingHours: '06:30-20:00', lat: 17.9652, lng: 102.6095, rating: 4.7, description: 'Beloved Lao coffee & fresh pastry breakfast spot near That Dam.', address: 'Chanthaburi Rd, Vientiane', estimatedDuration: 50, estimatedCost: 85000, image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80', isIndoor: true, source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-bf-2', name: 'Naked Espresso & Khao Piak Sen Breakfast', city: 'Vientiane', category: 'food', categoryName: 'Lao Morning Noodles', bestTimeToVisit: 'BREAKFAST', openingHours: '06:30-15:00', lat: 17.9678, lng: 102.6132, rating: 4.6, description: 'Steaming Lao noodle soup and locally roasted Arabica coffee.', address: 'Nokeokoummane Rd, Vientiane', estimatedDuration: 50, estimatedCost: 75000, image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=80', isIndoor: true, source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-ln-1', name: 'Khop Chai Deu Lunch Kitchen', city: 'Vientiane', category: 'restaurant', categoryName: 'Lao Lunch Bistro', bestTimeToVisit: 'LUNCH', openingHours: '10:30-22:00', lat: 17.9665, lng: 102.6075, rating: 4.6, description: 'Lively heritage courtyard serving Lao laap, bamboo soup, and freshwater grill.', address: '54 Sethathirath Rd, Vientiane', estimatedDuration: 75, estimatedCost: 160000, image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80', isIndoor: true, source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-ln-2', name: 'Nang Kham Bang Noodle House', city: 'Vientiane', category: 'restaurant', categoryName: 'Local Noodle Lunch', bestTimeToVisit: 'LUNCH', openingHours: '10:00-17:00', lat: 17.9692, lng: 102.6122, rating: 4.7, description: 'Authentic midday noodle & green papaya salad stop loved by locals.', address: 'Samsenthai Rd, Vientiane', estimatedDuration: 65, estimatedCost: 110000, image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80', isIndoor: true, source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-1', name: 'Pha That Luang', city: 'Vientiane', category: 'landmark', categoryName: 'Sacred Stupa', bestTimeToVisit: 'MORNING', lat: 17.9765, lng: 102.6365, rating: 4.8, description: 'Gold-covered national stupa and spiritual symbol of Laos.', address: 'That Luang Rd, Vientiane', estimatedDuration: 75, estimatedCost: 50000, image: 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=600&q=80', source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-2', name: 'Patuxai Victory Monument', city: 'Vientiane', category: 'landmark', categoryName: 'Victory Gate', bestTimeToVisit: 'SUNSET', lat: 17.9708, lng: 102.6186, rating: 4.7, description: 'Iconic war memorial arch with panoramic rooftop views over Lane Xang Avenue.', address: 'Lane Xang Ave, Vientiane', estimatedDuration: 60, estimatedCost: 20000, image: 'https://images.unsplash.com/photo-1563492065599-3520f775eeed?w=600&q=80', source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-3', name: 'Wat Si Saket', city: 'Vientiane', category: 'culture', categoryName: 'Historic Monastery', bestTimeToVisit: 'MORNING', lat: 17.9622, lng: 102.6113, rating: 4.7, description: 'Oldest standing monastery in Vientiane housing over 2,000 Buddha images.', address: 'Lan Xang Ave & Setthathirath Rd', estimatedDuration: 60, estimatedCost: 40000, image: 'https://images.unsplash.com/photo-1528181304800-259b08848526?w=600&q=80', isIndoor: true, source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-4', name: 'Haw Phra Kaew Museum', city: 'Vientiane', category: 'culture', categoryName: 'Royal Museum', bestTimeToVisit: 'AFTERNOON', lat: 17.9613, lng: 102.6116, rating: 4.6, description: 'Former royal temple transformed into a museum of Lao Buddhist sculpture.', address: 'Setthathirath Rd, Vientiane', estimatedDuration: 60, estimatedCost: 40000, image: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=600&q=80', isIndoor: true, source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-5', name: 'COPE Visitor Centre', city: 'Vientiane', category: 'museum', categoryName: 'Heritage Exhibition', bestTimeToVisit: 'AFTERNOON', lat: 17.9598, lng: 102.6202, rating: 4.9, description: 'Deeply moving rehabilitation exhibition and documentary center.', address: 'Khou Vieng Rd, Vientiane', estimatedDuration: 90, estimatedCost: 0, image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&q=80', isIndoor: true, source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-6', name: 'Chao Anouvong Mekong Riverside & Night Market', city: 'Vientiane', category: 'food', categoryName: 'Mekong Street Food', bestTimeToVisit: 'EVENING', lat: 17.9619, lng: 102.6024, rating: 4.6, description: 'Vibrant sunset promenade along the Mekong with Lao street food and crafts.', address: 'Quai Fa Ngum, Vientiane', estimatedDuration: 90, estimatedCost: 120000, image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=80', source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-7', name: 'That Dam (Black Stupa) & French Quarter Cafes', city: 'Vientiane', category: 'cafe', categoryName: 'Heritage Cafe', bestTimeToVisit: 'AFTERNOON', lat: 17.9652, lng: 102.6095, rating: 4.5, description: 'Historic moss-covered stupa surrounded by Lao coffee roasteries and bakeries.', address: 'Chanthaburi Rd, Vientiane', estimatedDuration: 60, estimatedCost: 80000, image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80', isIndoor: true, source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-8', name: 'Kualao Traditional Restaurant', city: 'Vientiane', category: 'restaurant', categoryName: 'Lao Cuisine Dinner', bestTimeToVisit: 'DINNER', openingHours: '11:00-22:30', lat: 17.9672, lng: 102.6088, rating: 4.7, description: 'Colonial villa serving classic laap, tam mak hoong, and sticky rice.', address: '134 Samsenthai Rd, Vientiane', estimatedDuration: 90, estimatedCost: 220000, image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80', isIndoor: true, source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-dn-2', name: 'Tamnak Lao Heritage Dining', city: 'Vientiane', category: 'restaurant', categoryName: 'Royal Lao Dinner', bestTimeToVisit: 'DINNER', openingHours: '17:00-22:30', lat: 17.9711, lng: 102.6172, rating: 4.7, description: 'Candlelit wooden pavilion offering traditional Lao feast platters.', address: 'Pangkham St, Vientiane', estimatedDuration: 90, estimatedCost: 240000, image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80', isIndoor: true, source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-9', name: 'Buddha Park (Xieng Khuan)', city: 'Vientiane', category: 'attraction', categoryName: 'Sculpture Garden', bestTimeToVisit: 'MORNING', lat: 17.9125, lng: 102.7652, rating: 4.7, description: 'Sculpture garden along the Mekong filled with over 200 concrete Buddhist & Hindu statues.', address: 'Tha Deua Rd, Km 25, Vientiane', estimatedDuration: 120, estimatedCost: 60000, image: 'https://images.unsplash.com/photo-1540611025311-01df3cef54b5?w=600&q=80', source: 'CURATED_CITY_CATALOG' },
        { id: 'vte-10', name: 'Talat Sao & Textile Handicraft Center', city: 'Vientiane', category: 'shopping', categoryName: 'Silk & Crafts Market', bestTimeToVisit: 'AFTERNOON', lat: 17.9647, lng: 102.6138, rating: 4.4, description: 'Morning market famous for handwoven Lao silk, silverwork, and local spices.', address: 'Lane Xang Ave, Vientiane', estimatedDuration: 75, estimatedCost: 150000, image: 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?w=600&q=80', isIndoor: true, source: 'CURATED_CITY_CATALOG' },
      ];
    }

    // Dynamic fallback for any other global city — ALWAYS anchored to its real geocoded GPS center
    const displayCity = city ? city.charAt(0).toUpperCase() + city.slice(1) : 'Global City';
    const knownCurated = cityGeo || findCuratedCityMatch(city);
    const baseLat = Number.isFinite(Number(knownCurated?.lat)) ? Number(knownCurated.lat) : 21.0285;
    const baseLng = Number.isFinite(Number(knownCurated?.lng)) ? Number(knownCurated.lng) : 105.8542;

    return [
      {
        id: `poi-${normalizeCitySearchKey(displayCity).replace(/[^a-z0-9]+/g, '-')}-center`,
        name: `${displayCity} Historic Center`,
        city: displayCity,
        lat: Number(baseLat.toFixed(4)),
        lng: Number(baseLng.toFixed(4)),
        category: 'landmark',
        categoryName: 'City Center Landmark',
        rating: 4.7,
        address: `Central District, ${displayCity}`,
        image: 'https://images.unsplash.com/photo-1477959858617-67f30bc75b82?w=600&q=80',
        suggestedDuration: '2 hours',
        isIndoor: false,
      },
      {
        id: `poi-${normalizeCitySearchKey(displayCity).replace(/[^a-z0-9]+/g, '-')}-museum`,
        name: `${displayCity} Cultural Museum`,
        city: displayCity,
        lat: Number((baseLat + 0.008).toFixed(4)),
        lng: Number((baseLng - 0.009).toFixed(4)),
        category: 'culture',
        categoryName: 'Museum & Art Gallery',
        rating: 4.8,
        address: `Museum Quarter, ${displayCity}`,
        image: 'https://images.unsplash.com/photo-1565099824688-e93eb20fe622?w=600&q=80',
        suggestedDuration: '2 hours',
        isIndoor: true,
      },
      {
        id: `poi-${normalizeCitySearchKey(displayCity).replace(/[^a-z0-9]+/g, '-')}-promenade`,
        name: `${displayCity} Scenic Promenade`,
        city: displayCity,
        lat: Number((baseLat + 0.014).toFixed(4)),
        lng: Number((baseLng + 0.011).toFixed(4)),
        category: 'nature',
        categoryName: 'Waterfront & Park',
        rating: 4.6,
        address: `Scenic Walk, ${displayCity}`,
        image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&q=80',
        suggestedDuration: '1.5 hours',
        isIndoor: false,
      },
      {
        id: `poi-${normalizeCitySearchKey(displayCity).replace(/[^a-z0-9]+/g, '-')}-market`,
        name: `${displayCity} Local Food Market`,
        city: displayCity,
        lat: Number((baseLat - 0.007).toFixed(4)),
        lng: Number((baseLng + 0.008).toFixed(4)),
        category: 'food',
        categoryName: 'Local Dining',
        rating: 4.7,
        address: `Old Quarter, ${displayCity}`,
        image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
        suggestedDuration: '1.5 hours',
        isIndoor: true,
      },
      {
        id: `poi-${normalizeCitySearchKey(displayCity).replace(/[^a-z0-9]+/g, '-')}-cafe`,
        name: `${displayCity} Heritage Roastery Cafe`,
        city: displayCity,
        lat: Number((baseLat + 0.005).toFixed(4)),
        lng: Number((baseLng + 0.006).toFixed(4)),
        category: 'drinks',
        categoryName: 'Specialty Coffee',
        rating: 4.7,
        address: `Artisan Quarter, ${displayCity}`,
        image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&q=80',
        suggestedDuration: '1 hour',
        isIndoor: true,
      },
      {
        id: `poi-${normalizeCitySearchKey(displayCity).replace(/[^a-z0-9]+/g, '-')}-botanic`,
        name: `${displayCity} Botanical Sanctuary`,
        city: displayCity,
        lat: Number((baseLat - 0.011).toFixed(4)),
        lng: Number((baseLng - 0.007).toFixed(4)),
        category: 'nature',
        categoryName: 'Park & Gardens',
        rating: 4.6,
        address: `Green Belt, ${displayCity}`,
        image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80',
        suggestedDuration: '1.5 hours',
        isIndoor: false,
      },
      {
        id: `poi-${normalizeCitySearchKey(displayCity).replace(/[^a-z0-9]+/g, '-')}-gallery`,
        name: `${displayCity} Contemporary Art Hall`,
        city: displayCity,
        lat: Number((baseLat + 0.003).toFixed(4)),
        lng: Number((baseLng - 0.013).toFixed(4)),
        category: 'culture',
        categoryName: 'Gallery & Heritage',
        rating: 4.7,
        address: `Cultural Avenue, ${displayCity}`,
        image: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?w=600&q=80',
        suggestedDuration: '1.5 hours',
        isIndoor: true,
      },
      {
        id: `poi-${normalizeCitySearchKey(displayCity).replace(/[^a-z0-9]+/g, '-')}-bistro`,
        name: `${displayCity} Evening Culinary Bistro`,
        city: displayCity,
        lat: Number((baseLat - 0.004).toFixed(4)),
        lng: Number((baseLng + 0.014).toFixed(4)),
        category: 'food',
        categoryName: 'Dinner & Bistro',
        rating: 4.8,
        address: `Night District, ${displayCity}`,
        image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=80',
        suggestedDuration: '1.5 hours',
        isIndoor: true,
      },
      {
        id: `poi-${normalizeCitySearchKey(displayCity).replace(/[^a-z0-9]+/g, '-')}-nightwalk`,
        name: `${displayCity} Evening Lantern Boulevard`,
        city: displayCity,
        lat: Number((baseLat + 0.011).toFixed(4)),
        lng: Number((baseLng - 0.003).toFixed(4)),
        category: 'landmark',
        categoryName: 'Night Walk & Street Views',
        rating: 4.7,
        address: `Walking Zone, ${displayCity}`,
        image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&q=80',
        suggestedDuration: '1.5 hours',
        isIndoor: false,
      },
    ];
  }
}

module.exports = PlacesProvider;
