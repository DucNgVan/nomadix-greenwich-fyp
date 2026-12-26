const allCitiesRaw = require('all-the-cities');

function isoCodeToFlag(countryCode = '') {
  const code = String(countryCode || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '🌍';
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

function normalizeCityKey(text = '') {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function collapseCityKey(text = '') {
  return normalizeCityKey(text).replace(/[^a-z0-9]+/g, '');
}

const VIETNAMESE_COUNTRY_ALIASES = {
  vietnam: 'VN', 'viet nam': 'VN', vn: 'VN',
  laos: 'LA', lao: 'LA', 'chdcnd lao': 'LA', la: 'LA',
  cambodia: 'KH', campuchia: 'KH', 'cam pu chia': 'KH', kh: 'KH',
  thailand: 'TH', 'thai lan': 'TH', th: 'TH',
  singapore: 'SG', 'tan gia ba': 'SG', sg: 'SG',
  malaysia: 'MY', 'ma lai xi a': 'MY', my: 'MY',
  indonesia: 'ID', 'nam duong': 'ID', id: 'ID',
  philippines: 'PH', 'phi lip pin': 'PH', ph: 'PH',
  myanmar: 'MM', 'mien dien': 'MM', mm: 'MM',
  brunei: 'BN', bn: 'BN',
  china: 'CN', 'trung quoc': 'CN', 'trung hoa': 'CN', cn: 'CN',
  taiwan: 'TW', 'dai loan': 'TW', tw: 'TW',
  'hong kong': 'HK', hk: 'HK',
  japan: 'JP', 'nhat ban': 'JP', nhat: 'JP', jp: 'JP',
  'south korea': 'KR', korea: 'KR', 'han quoc': 'KR', kr: 'KR',
  india: 'IN', 'an do': 'IN', in: 'IN',
  france: 'FR', phap: 'FR', fr: 'FR',
  italy: 'IT', y: 'IT', it: 'IT',
  'united states': 'US', usa: 'US', 'hoa ky': 'US', 'nuoc my': 'US', us: 'US',
  'united kingdom': 'GB', uk: 'GB', 'vuong quoc anh': 'GB', anh: 'GB', gb: 'GB',
  australia: 'AU', uc: 'AU', au: 'AU',
  germany: 'DE', duc: 'DE', de: 'DE',
  spain: 'ES', 'tay ban nha': 'ES', es: 'ES',
  switzerland: 'CH', 'thuy si': 'CH', ch: 'CH',
  netherlands: 'NL', 'ha lan': 'NL', nl: 'NL',
  portugal: 'PT', 'bo dao nha': 'PT', pt: 'PT',
  russia: 'RU', nga: 'RU', ru: 'RU',
  canada: 'CA', ca: 'CA',
  brazil: 'BR', 'bra xin': 'BR', br: 'BR',
  peru: 'PE', pe: 'PE',
  egypt: 'EG', 'ai cap': 'EG', eg: 'EG',
  turkey: 'TR', 'tho nhi ky': 'TR', tr: 'TR',
  'united arab emirates': 'AE', uae: 'AE', 'cac tieu vuong quoc a rap': 'AE', ae: 'AE',
  'new zealand': 'NZ', nz: 'NZ',
  sweden: 'SE', 'thuy dien': 'SE', se: 'SE',
  norway: 'NO', 'na uy': 'NO', no: 'NO',
  denmark: 'DK', 'dan mach': 'DK', dk: 'DK',
  finland: 'FI', 'phan lan': 'FI', fi: 'FI',
  greece: 'GR', 'hy lap': 'GR', gr: 'GR',
  austria: 'AT', ao: 'AT', at: 'AT',
  belgium: 'BE', bi: 'BE', be: 'BE',
  poland: 'PL', 'ba lan': 'PL', pl: 'PL',
  mexico: 'MX', 'me hi co': 'MX', mx: 'MX',
  argentina: 'AR', ar: 'AR',
  chile: 'CL', cl: 'CL',
  morocco: 'MA', 'ma roc': 'MA', ma: 'MA',
  'south africa': 'ZA', 'nam phi': 'ZA', za: 'ZA',
};

const VIETNAMESE_CITY_EXONYMS = {
  viengchan: { name: 'Vientiane', countryCode: 'LA' },
  thudoviengchan: { name: 'Vientiane', countryCode: 'LA' },
  luongphabang: { name: 'Luang Prabang', countryCode: 'LA' },
  luangphabang: { name: 'Luang Prabang', countryCode: 'LA' },
  phnompenh: { name: 'Phnom Penh', countryCode: 'KH' },
  namvang: { name: 'Phnom Penh', countryCode: 'KH' },
  xiemriep: { name: 'Siem Reap', countryCode: 'KH' },
  bangcoc: { name: 'Bangkok', countryCode: 'TH' },
  chiengmai: { name: 'Chiang Mai', countryCode: 'TH' },
  backinh: { name: 'Beijing', countryCode: 'CN' },
  thuonghai: { name: 'Shanghai', countryCode: 'CN' },
  quangchau: { name: 'Guangzhou', countryCode: 'CN' },
  thamquyen: { name: 'Shenzhen', countryCode: 'CN' },
  thanhdo: { name: 'Chengdu', countryCode: 'CN' },
  trungkhanh: { name: 'Chongqing', countryCode: 'CN' },
  daibac: { name: 'Taipei', countryCode: 'TW' },
  caohung: { name: 'Kaohsiung', countryCode: 'TW' },
  xeun: { name: 'Seoul', countryCode: 'KR' },
  dongkinh: { name: 'Tokyo', countryCode: 'JP' },
  tangiaba: { name: 'Singapore', countryCode: 'SG' },
  luandon: { name: 'London', countryCode: 'GB' },
  bale: { name: 'Paris', countryCode: 'FR' },
  lama: { name: 'Rome', countryCode: 'IT' },
  matxcova: { name: 'Moscow', countryCode: 'RU' },
  matcova: { name: 'Moscow', countryCode: 'RU' },
  nuuuoc: { name: 'New York', countryCode: 'US' },
  niuooc: { name: 'New York', countryCode: 'US' },
  giaccacta: { name: 'Jakarta', countryCode: 'ID' },
  cualalampo: { name: 'Kuala Lumpur', countryCode: 'MY' },
  dubai: { name: 'Dubai', countryCode: 'AE' },
  cairo: { name: 'Cairo', countryCode: 'EG' },
};

let cachedIndex = null;

function buildIndex() {
  if (cachedIndex) return cachedIndex;

  let regionNames = null;
  try {
    regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
  } catch (_) {}

  const countryNameMap = new Map();
  const countryBuckets = new Map();
  const sortedCities = [];

  for (let i = 0; i < allCitiesRaw.length; i += 1) {
    const raw = allCitiesRaw[i];
    if (!raw || !raw.name || !Array.isArray(raw.loc?.coordinates)) continue;
    const lng = Number(raw.loc.coordinates[0]);
    const lat = Number(raw.loc.coordinates[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const cc = String(raw.country || '').trim().toUpperCase();
    if (!cc) continue;

    if (!countryNameMap.has(cc)) {
      let cName = cc;
      try {
        cName = (regionNames && regionNames.of(cc)) || cc;
      } catch (_) {}
      countryNameMap.set(cc, cName);
    }

    const normName = normalizeCityKey(raw.name);
    const collapsedName = collapseCityKey(raw.name);
    const altNorm = raw.altName ? normalizeCityKey(raw.altName) : '';
    const entry = {
      id: `city-${collapsedName || 'loc'}-${cc.toLowerCase()}-${raw.cityId || i}`,
      cityId: raw.cityId || i,
      name: raw.name,
      country: countryNameMap.get(cc) || cc,
      countryCode: cc,
      code: cc,
      flag: isoCodeToFlag(cc),
      lat,
      lng,
      population: Number(raw.population || 0),
      featureCode: raw.featureCode || '',
      isCapital: raw.featureCode === 'PPLC',
      normName,
      collapsedName,
      altNorm,
      spotsCount: 15,
      source: 'WORLD_CITIES_INDEX',
    };
    sortedCities.push(entry);
  }

  sortedCities.sort((a, b) => {
    if (a.isCapital !== b.isCapital) return a.isCapital ? -1 : 1;
    return b.population - a.population;
  });

  for (const entry of sortedCities) {
    let bucket = countryBuckets.get(entry.countryCode);
    if (!bucket) {
      bucket = [];
      countryBuckets.set(entry.countryCode, bucket);
    }
    bucket.push(entry);
  }

  // Register every ISO country English name cleanly in country lookup map
  const countryLookup = new Map(Object.entries(VIETNAMESE_COUNTRY_ALIASES));
  for (const [cc, cName] of countryNameMap.entries()) {
    const key = normalizeCityKey(cName);
    if (key && !countryLookup.has(key)) {
      countryLookup.set(key, cc);
    }
    countryLookup.set(cc.toLowerCase(), cc);
  }

  const countries = [...countryNameMap.entries()]
    .map(([code, name]) => ({
      code,
      name,
      flag: isoCodeToFlag(code),
      citiesCount: (countryBuckets.get(code) || []).length,
    }))
    .sort((a, b) => b.citiesCount - a.citiesCount);

  cachedIndex = {
    sortedCities,
    countryBuckets,
    countryLookup,
    countryNameMap,
    countries,
  };
  return cachedIndex;
}

function resolveCountryCodeHint(hint = '') {
  const idx = buildIndex();
  const norm = normalizeCityKey(hint);
  if (!norm || norm === 'all' || norm === 'worldwide' || norm === 'international') return '';
  if (/^[a-z]{2}$/.test(norm) && idx.countryNameMap.has(norm.toUpperCase())) {
    return norm.toUpperCase();
  }
  return idx.countryLookup.get(norm) || '';
}

const REGIONAL_DESTINATION_ALIASES = {
  yucatan: { name: 'Mérida', countryCode: 'MX', lat: 20.97537, lng: -89.61696, region: 'Yucatán' },
  toscana: { name: 'Florence', countryCode: 'IT', lat: 43.77925, lng: 11.24626, region: 'Tuscany' },
  tuscany: { name: 'Florence', countryCode: 'IT', lat: 43.77925, lng: 11.24626, region: 'Tuscany' },
  okinawa: { name: 'Naha', countryCode: 'JP', lat: 26.2124, lng: 127.6809, region: 'Okinawa' },
  hokkaido: { name: 'Sapporo', countryCode: 'JP', lat: 43.0618, lng: 141.3545, region: 'Hokkaido' },
  provence: { name: 'Nice', countryCode: 'FR', lat: 43.7102, lng: 7.262, region: 'Provence-Alpes-Côte d\'Azur' },
  andalusia: { name: 'Seville', countryCode: 'ES', lat: 37.3891, lng: -5.9845, region: 'Andalusia' },
  scotland: { name: 'Edinburgh', countryCode: 'GB', lat: 55.9533, lng: -3.1883, region: 'Scotland' },
  catalonia: { name: 'Barcelona', countryCode: 'ES', lat: 41.3874, lng: 2.1686, region: 'Catalonia' },
};

function resolveRegionalDestination(query = '', countryHint = '') {
  const collapsed = collapseCityKey(query);
  if (!collapsed) return null;
  const reg = REGIONAL_DESTINATION_ALIASES[collapsed];
  if (!reg) return null;
  const ccHint = resolveCountryCodeHint(countryHint);
  if (ccHint && reg.countryCode && ccHint !== reg.countryCode) return null;
  return reg;
}

function expandExonymQuery(query = '') {
  const collapsed = collapseCityKey(query);
  if (!collapsed) return null;
  return VIETNAMESE_CITY_EXONYMS[collapsed] || REGIONAL_DESTINATION_ALIASES[collapsed] || null;
}

function expandExonymPrefixMatches(query = '') {
  const collapsed = collapseCityKey(query);
  if (!collapsed || collapsed.length < 4) return [];
  const exact = VIETNAMESE_CITY_EXONYMS[collapsed];
  if (exact) return [exact];
  const matches = [];
  const seen = new Set();
  for (const [key, val] of Object.entries(VIETNAMESE_CITY_EXONYMS)) {
    if (key.startsWith(collapsed) || (collapsed.length >= 5 && key.includes(collapsed))) {
      const dedup = `${val.name}::${val.countryCode}`;
      if (!seen.has(dedup)) {
        seen.add(dedup);
        matches.push(val);
      }
    }
  }
  return matches;
}

function searchWorldCities({ query = '', countryHint = '', limit = 20 } = {}) {
  const idx = buildIndex();
  const maxItems = Math.min(50, Math.max(1, Number(limit) || 20));
  const cleanQ = String(query || '').trim();
  const exonym = expandExonymQuery(cleanQ);
  const queryAsCountry = cleanQ ? resolveCountryCodeHint(cleanQ) : '';
  const ccFilter = resolveCountryCodeHint(countryHint) || exonym?.countryCode || '';

  if (!cleanQ) {
    const pool = ccFilter ? idx.countryBuckets.get(ccFilter) || [] : idx.sortedCities;
    return pool.slice(0, maxItems).map(formatPublicCity);
  }

  const searchTerms = [];
  const normQ = normalizeCityKey(cleanQ);
  const collapsedQ = collapseCityKey(cleanQ);
  const regional = resolveRegionalDestination(cleanQ, countryHint);
  searchTerms.push({ norm: normQ, collapsed: collapsedQ, weight: regional ? 0.5 : 1 });

  if (regional) {
    searchTerms.push({
      norm: normalizeCityKey(regional.name),
      collapsed: collapseCityKey(regional.name),
      weight: 1.5,
    });
  } else if (exonym) {
    searchTerms.push({
      norm: normalizeCityKey(exonym.name),
      collapsed: collapseCityKey(exonym.name),
      weight: 1.15,
    });
  }

  const searchPool = ccFilter
    ? idx.countryBuckets.get(ccFilter) || []
    : queryAsCountry && idx.countryBuckets.has(queryAsCountry)
    ? [...(idx.countryBuckets.get(queryAsCountry) || []), ...idx.sortedCities]
    : idx.sortedCities;

  const seenIds = new Set();
  const scored = [];
  const scanLimit = searchPool === idx.sortedCities ? idx.sortedCities.length : searchPool.length;

  for (let i = 0; i < scanLimit; i += 1) {
    const entry = searchPool[i];
    if (seenIds.has(entry.cityId)) continue;

    let matchScore = 0;
    for (const term of searchTerms) {
      if (entry.collapsedName === term.collapsed) {
        matchScore = Math.max(matchScore, 600 * term.weight);
      } else if (entry.altNorm && entry.altNorm.includes(term.norm)) {
        matchScore = Math.max(matchScore, 420 * term.weight);
      } else if (entry.normName.startsWith(term.norm) || entry.collapsedName.startsWith(term.collapsed)) {
        matchScore = Math.max(matchScore, 340 * term.weight);
      } else if (
        term.norm.length >= 3 &&
        (entry.normName.includes(term.norm) || entry.collapsedName.includes(term.collapsed))
      ) {
        matchScore = Math.max(matchScore, 180 * term.weight);
      }
    }

    if (queryAsCountry && entry.countryCode === queryAsCountry) {
      matchScore = Math.max(matchScore, 300);
      if (entry.isCapital) matchScore += 220;
    }

    if (matchScore <= 0) continue;

    seenIds.add(entry.cityId);
    if (entry.isCapital) matchScore += 80;
    if (ccFilter && entry.countryCode === ccFilter) matchScore += 200;
    matchScore += Math.min(200, Math.log10((entry.population || 0) + 1) * 32);

    scored.push({ entry, score: matchScore });
    if (scored.length >= maxItems * 6 && matchScore >= 400) {
      // Early cap once we have plenty of exact/prefix high-pop matches
      if (i > 12000) break;
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.entry.population || 0) - (a.entry.population || 0);
  });

  // Boost Vietnamese / international exonym prefix matches (e.g., "vieng" -> "Vientiane")
  const explicitCcFilter = resolveCountryCodeHint(countryHint);
  const prefixTargets = cleanQ && !exonym ? expandExonymPrefixMatches(cleanQ) : [];
  if (prefixTargets.length > 0) {
    const boosted = [];
    const seenIds = new Set();
    for (const target of prefixTargets) {
      if (explicitCcFilter && target.countryCode && explicitCcFilter !== target.countryCode) continue;
      const bucket = target.countryCode ? idx.countryBuckets.get(target.countryCode) || [] : idx.sortedCities;
      const normTargetName = normalizeCityKey(target.name);
      const hit = bucket.find(
        (c) => normalizeCityKey(c.name) === normTargetName || collapseCityKey(c.name) === collapseCityKey(target.name)
      );
      if (hit && !seenIds.has(hit.id)) {
        seenIds.add(hit.id);
        boosted.push({ entry: hit, score: 2500 });
      }
    }
    if (boosted.length > 0) {
      const remaining = scored.filter((s) => !seenIds.has(s.entry.id));
      return [...boosted, ...remaining].slice(0, maxItems).map((s) => formatPublicCity(s.entry));
    }
  }

  return scored.slice(0, maxItems).map((s) => formatPublicCity(s.entry));
}

function formatPublicCity(entry) {
  return {
    id: entry.id,
    name: entry.name,
    country: entry.country,
    countryCode: entry.countryCode,
    code: entry.code,
    flag: entry.flag,
    lat: entry.lat,
    lng: entry.lng,
    population: entry.population,
    isCapital: entry.isCapital,
    spotsCount: entry.spotsCount,
    source: entry.source,
  };
}

function getWorldCitiesStats() {
  const idx = buildIndex();
  return {
    totalCities: idx.sortedCities.length,
    totalCountries: idx.countries.length,
  };
}

function getSupportedCountries() {
  const idx = buildIndex();
  return idx.countries;
}

module.exports = {
  normalizeCityKey,
  collapseCityKey,
  isoCodeToFlag,
  resolveCountryCodeHint,
  resolveRegionalDestination,
  expandExonymQuery,
  expandExonymPrefixMatches,
  searchWorldCities,
  getWorldCitiesStats,
  getSupportedCountries,
  VIETNAMESE_CITY_EXONYMS,
  VIETNAMESE_COUNTRY_ALIASES,
  REGIONAL_DESTINATION_ALIASES,
};
