import { POPULAR_AIRPORTS, resolveAirportCode } from './airport.util';

const CITY_SYNONYMS = {
  'da nang': ['da nang', 'danang', 'dad'],
  'ha noi': ['ha noi', 'hanoi', 'han'],
  'ho chi minh': ['ho chi minh', 'ho chi minh city', 'saigon', 'sai gon', 'tp hcm', 'sgn'],
  vientiane: ['vientiane', 'vieng chan', 'vte'],
  'luang prabang': ['luang prabang', 'luong pha bang', 'lpq'],
  'phu quoc': ['phu quoc', 'pqc'],
  'nha trang': ['nha trang', 'cam ranh', 'cxr'],
  'da lat': ['da lat', 'dalat', 'dli'],
  hue: ['hue', 'hui'],
  tokyo: ['tokyo', 'narita', 'haneda', 'nrt', 'hnd'],
  seoul: ['seoul', 'incheon', 'icn'],
  bangkok: ['bangkok', 'bkk', 'dmk'],
  singapore: ['singapore', 'sin'],
  bali: ['bali', 'denpasar', 'dps'],
  paris: ['paris', 'cdg'],
  london: ['london', 'lhr'],
  zurich: ['zurich', 'zrh'],
  merida: ['merida', 'yucatan', 'mid', 'cancun', 'cun'],
};

const COUNTRY_ONLY_NOISE_TOKENS = new Set([
  'vietnam', 'viet nam', 'lao', 'laos', 'thailand', 'thai lan', 'cambodia', 'campuchia',
  'indonesia', 'malaysia', 'philippines', 'japan', 'nhat ban', 'korea', 'south korea', 'han quoc',
  'china', 'trung quoc', 'taiwan', 'dai loan', 'hong kong', 'singapore',
  'uk', 'united kingdom', 'anh', 'france', 'phap', 'germany', 'duc', 'italy', 'y',
  'spain', 'tay ban nha', 'portugal', 'bo dao nha', 'netherlands', 'ha lan', 'belgium', 'bi',
  'switzerland', 'thuy si', 'austria', 'ao', 'sweden', 'thuy dien', 'norway', 'na uy',
  'denmark', 'dan mach', 'finland', 'phan lan', 'czech', 'sec', 'poland', 'ba lan',
  'greece', 'hy lap', 'turkey', 'tho nhi ky', 'russia', 'nga',
  'usa', 'united states', 'my', 'hoa ky', 'canada', 'mexico', 'brazil', 'argentina',
  'australia', 'uc', 'new zealand', 'india', 'an do', 'egypt', 'ai cap', 'south africa', 'nam phi',
  'uae', 'united arab emirates', 'qatar', 'saudi arabia',
]);

const MOBILE_IATA_TIMEZONES = {
  SGN: 'Asia/Ho_Chi_Minh', HAN: 'Asia/Ho_Chi_Minh', DAD: 'Asia/Ho_Chi_Minh', PQC: 'Asia/Ho_Chi_Minh',
  CXR: 'Asia/Ho_Chi_Minh', DLI: 'Asia/Ho_Chi_Minh', HUI: 'Asia/Ho_Chi_Minh', HPH: 'Asia/Ho_Chi_Minh',
  SIN: 'Asia/Singapore', BKK: 'Asia/Bangkok', DMK: 'Asia/Bangkok', HKT: 'Asia/Bangkok', CNX: 'Asia/Bangkok',
  KUL: 'Asia/Kuala_Lumpur', DPS: 'Asia/Makassar', CGK: 'Asia/Jakarta', MNL: 'Asia/Manila',
  PNH: 'Asia/Phnom_Penh', SAI: 'Asia/Phnom_Penh', VTE: 'Asia/Vientiane', LPQ: 'Asia/Vientiane',
  NRT: 'Asia/Tokyo', HND: 'Asia/Tokyo', KIX: 'Asia/Tokyo', ICN: 'Asia/Seoul', PUS: 'Asia/Seoul',
  TPE: 'Asia/Taipei', HKG: 'Asia/Hong_Kong', PEK: 'Asia/Shanghai', PVG: 'Asia/Shanghai', DEL: 'Asia/Kolkata',
  LHR: 'Europe/London', LGW: 'Europe/London', CDG: 'Europe/Paris', ORY: 'Europe/Paris',
  FRA: 'Europe/Berlin', MUC: 'Europe/Berlin', AMS: 'Europe/Amsterdam', ZRH: 'Europe/Zurich',
  FCO: 'Europe/Rome', MAD: 'Europe/Madrid', BCN: 'Europe/Madrid', IST: 'Europe/Istanbul',
  DXB: 'Asia/Dubai', DOH: 'Asia/Qatar', JFK: 'America/New_York', LAX: 'America/Los_Angeles', SFO: 'America/Los_Angeles',
  MEX: 'America/Mexico_City', CUN: 'America/Cancun', MID: 'America/Merida',
  SYD: 'Australia/Sydney', MEL: 'Australia/Melbourne', AKL: 'Pacific/Auckland',
};

function getMobileAirportTimezone(airportOrCity = '') {
  const raw = String(airportOrCity || '').trim();
  if (!raw) return null;
  const iataMatch = raw.toUpperCase().match(/\b([A-Z]{3})\b/);
  if (iataMatch && MOBILE_IATA_TIMEZONES[iataMatch[1]]) return MOBILE_IATA_TIMEZONES[iataMatch[1]];
  const norm = normalizeBookingCityKey(raw);
  for (const ap of POPULAR_AIRPORTS || []) {
    const cNorm = normalizeBookingCityKey(ap.city);
    if ((cNorm === norm || norm.includes(cNorm)) && MOBILE_IATA_TIMEZONES[ap.code]) {
      return MOBILE_IATA_TIMEZONES[ap.code];
    }
  }
  return null;
}

function getLocalDateStrInAirportTz(rawIso, airportOrCity) {
  if (!rawIso) return null;
  const str = String(rawIso).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*[+-]\d{2}:?\d{2}$/.test(str)) return str.slice(0, 10);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return /^\d{4}-\d{2}-\d{2}/.test(str) ? str.slice(0, 10) : null;
  const tz = getMobileAirportTimezone(airportOrCity);
  if (tz) {
    const parts = {};
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    for (const p of fmt.formatToParts(parsed)) {
      parts[p.type] = p.value;
    }
    if (parts.year && parts.month && parts.day) {
      return `${parts.year}-${parts.month}-${parts.day}`;
    }
  }
  return parsed.toISOString().slice(0, 10);
}

export function normalizeBookingCityKey(value = '') {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function isCityAliasExcluded(aliasNorm, countryNorm) {
  if (!aliasNorm || aliasNorm === countryNorm) return true;
  if (COUNTRY_ONLY_NOISE_TOKENS.has(aliasNorm)) return true;
  return false;
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeToken(haystack, token) {
  const re = new RegExp(`(^|[^a-z0-9])${escapeRegExp(token)}([^a-z0-9]|$)`, 'i');
  return re.test(haystack);
}

export function getCityMatchTokens(city = '') {
  const norm = normalizeBookingCityKey(city);
  if (!norm) return [];
  const tokens = new Set([norm]);
  for (const [canonical, list] of Object.entries(CITY_SYNONYMS)) {
    if (
      norm === canonical ||
      containsWholeToken(norm, canonical) ||
      list.some((a) => norm === a || containsWholeToken(norm, a))
    ) {
      tokens.add(canonical);
      list.forEach((a) => tokens.add(a));
    }
  }
  for (const a of POPULAR_AIRPORTS || []) {
    const cityKey = normalizeBookingCityKey(a.city);
    const countryKey = normalizeBookingCityKey(a.country);
    const codeKey = String(a.code || '').toLowerCase();
    const aliases = (a.aliases || [])
      .map(normalizeBookingCityKey)
      .filter((al) => !isCityAliasExcluded(al, countryKey));
    if (
      norm === cityKey ||
      norm === codeKey ||
      aliases.includes(norm) ||
      (cityKey.length >= 4 && (containsWholeToken(norm, cityKey) || (norm.length >= 4 && containsWholeToken(cityKey, norm))))
    ) {
      if (cityKey) tokens.add(cityKey);
      if (codeKey) tokens.add(codeKey);
      aliases.forEach((al) => tokens.add(al));
    }
  }
  return Array.from(tokens).filter(Boolean);
}

export function doesLocationMatchCity(candidate = '', targetCity = '') {
  const candNorm = normalizeBookingCityKey(candidate);
  if (!candNorm || !targetCity) return false;
  const targetTokens = getCityMatchTokens(targetCity);
  return targetTokens.some((tok) => {
    if (candNorm === tok) return true;
    if (tok.length <= 3) {
      return containsWholeToken(candNorm, tok);
    }
    return containsWholeToken(candNorm, tok) || (candNorm.length >= 4 && containsWholeToken(tok, candNorm));
  });
}

export function resolveCityIataCode(city = '', fallbackCode = 'DAD') {
  const resolved = resolveAirportCode(city);
  if (resolved) return resolved;
  const norm = normalizeBookingCityKey(city);
  for (const [key, list] of Object.entries(CITY_SYNONYMS)) {
    if (norm.includes(key) || list.some((t) => norm.includes(t))) {
      const iata = list.find((t) => /^[a-z]{3}$/.test(t));
      if (iata) return iata.toUpperCase();
    }
  }
  return fallbackCode;
}

function parseDateMs(raw) {
  if (!raw) return null;
  const str = String(raw).trim();
  const datePart = str.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const ms = Date.parse(`${datePart}T12:00:00Z`);
    return Number.isNaN(ms) ? null : ms;
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed.getTime();
}

function isConfirmedActiveBooking(status, postBookingStatus) {
  const st = String(status || 'CONFIRMED').toUpperCase();
  const post = String(postBookingStatus || 'BOOKED').toUpperCase();
  if (st === 'CANCELLED' || st === 'REFUNDED' || st === 'EXPIRED') return false;
  if (
    post === 'CANCELLED' ||
    post === 'REFUNDED' ||
    post === 'CANCELLED_REFUND_PENDING' ||
    post === 'VOUCHER_ISSUED'
  ) {
    return false;
  }
  return true;
}

export function computeTripEndDate(startDate, daysCount = 3) {
  const start = parseDateMs(startDate);
  if (start === null) return startDate;
  const end = new Date(start + Math.max(0, Number(daysCount || 3) - 1) * 86400000);
  return end.toISOString().slice(0, 10);
}

export function matchBookingsForTrip({
  city = '',
  destinationCity = '',
  startDate = null,
  daysCount = 3,
  bookedTickets = [],
  bookedHotels = [],
} = {}) {
  const cleanCity = String(city || destinationCity || '').trim();
  if (!cleanCity) {
    return {
      arrivalFlight: null,
      returnFlight: null,
      hotelBooking: null,
      allMatchedFlights: [],
      allMatchedHotels: [],
    };
  }

  const tripStartMs = parseDateMs(startDate);
  const safeDaysCount = Math.max(1, Number(daysCount || 3));
  const tripLastDayMs =
    tripStartMs !== null ? tripStartMs + (safeDaysCount - 1) * 86400000 : null;
  const tripEndExclusiveMs =
    tripStartMs !== null ? tripStartMs + safeDaysCount * 86400000 : null;
  const windowPadMs = 36 * 3600 * 1000;

  const activeTickets = (Array.isArray(bookedTickets) ? bookedTickets : []).filter((t) =>
    isConfirmedActiveBooking(t?.status, t?.postBookingStatus)
  );
  const arrivalScored = [];
  const returnScored = [];

  for (const ticket of activeTickets) {
    const flt = ticket?.flight || ticket;
    if (!flt) continue;
    const matchesDest =
      doesLocationMatchCity(flt.destinationCity || ticket.destinationCity, cleanCity) ||
      doesLocationMatchCity(flt.destination || ticket.destination, cleanCity);
    const matchesOrigin =
      doesLocationMatchCity(flt.originCity || ticket.originCity, cleanCity) ||
      doesLocationMatchCity(flt.origin || ticket.origin, cleanCity);

    if (matchesDest) {
      const destCodeOrCity =
        flt.destination || ticket.destination || flt.destinationCity || ticket.destinationCity || cleanCity;
      const arrLocalStr = getLocalDateStrInAirportTz(
        flt.arrivalTime || ticket.arrivalTime || flt.departureTime || ticket.departureTime,
        destCodeOrCity
      );
      const arrLocalMs = parseDateMs(arrLocalStr);
      const diffMs =
        tripStartMs !== null && arrLocalMs !== null ? Math.abs(arrLocalMs - tripStartMs) : 0;
      if (tripStartMs === null || arrLocalMs === null || diffMs <= windowPadMs) {
        arrivalScored.push({ ticket, diffMs });
      }
    }

    if (matchesOrigin) {
      const origCodeOrCity =
        flt.origin || ticket.origin || flt.originCity || ticket.originCity || cleanCity;
      const depLocalStr = getLocalDateStrInAirportTz(
        flt.departureTime || ticket.departureTime,
        origCodeOrCity
      );
      const depLocalMs = parseDateMs(depLocalStr);
      const diffMs =
        tripLastDayMs !== null && depLocalMs !== null ? Math.abs(depLocalMs - tripLastDayMs) : 0;
      if (tripLastDayMs === null || depLocalMs === null || diffMs <= windowPadMs) {
        returnScored.push({ ticket, diffMs });
      }
    }
  }

  arrivalScored.sort((a, b) => a.diffMs - b.diffMs);
  returnScored.sort((a, b) => a.diffMs - b.diffMs);
  const arrivalCandidates = arrivalScored.map((s) => s.ticket);
  const returnCandidates = returnScored.map((s) => s.ticket);

  const activeHotels = (Array.isArray(bookedHotels) ? bookedHotels : []).filter((h) =>
    isConfirmedActiveBooking(h?.status, h?.postBookingStatus)
  );
  const hotelScored = [];
  for (const h of activeHotels) {
    const hName = h?.hotelName || h?.hotel?.name;
    const hCity = h?.city || h?.hotel?.city;
    const hAddr = h?.address || h?.hotel?.address;
    const cityMatch =
      doesLocationMatchCity(hCity, cleanCity) ||
      doesLocationMatchCity(hAddr, cleanCity) ||
      doesLocationMatchCity(hName, cleanCity);
    if (!cityMatch) continue;

    if (tripStartMs !== null && tripEndExclusiveMs !== null) {
      const inMs = parseDateMs(h.checkIn);
      const outMs = parseDateMs(h.checkOut);
      if (inMs !== null && outMs !== null) {
        const overlapsNight = inMs < tripEndExclusiveMs && outMs > tripStartMs;
        if (!overlapsNight) continue;
        hotelScored.push({ hotel: h, diffMs: Math.abs(inMs - tripStartMs) });
        continue;
      }
    }
    hotelScored.push({ hotel: h, diffMs: 0 });
  }
  hotelScored.sort((a, b) => a.diffMs - b.diffMs);
  const hotelCandidates = hotelScored.map((s) => s.hotel);

  const arrivalFlight = arrivalCandidates[0] || null;
  const returnFlight =
    returnCandidates.find((r) => r.id !== arrivalFlight?.id) || null;
  const hotelBooking = hotelCandidates[0] || null;

  return {
    arrivalFlight,
    returnFlight,
    hotelBooking,
    allMatchedFlights: Array.from(new Set([...arrivalCandidates, ...returnCandidates])),
    allMatchedHotels: hotelCandidates,
  };
}

export function buildLinkedBookingsPayload({
  arrivalFlight,
  returnFlight,
  hotelBooking,
  hotelBreakfastIncluded,
} = {}) {
  const payload = {};
  if (arrivalFlight) {
    const f = arrivalFlight.flight || arrivalFlight;
    payload.arrivalFlight = {
      bookingId: arrivalFlight.id,
      pnr: arrivalFlight.pnr,
      flightNumber: f.flightNumber || arrivalFlight.flightNumber,
      airlineName: f.airlineName || arrivalFlight.airlineName,
      origin: f.origin || arrivalFlight.origin,
      destination: f.destination || arrivalFlight.destination,
      departureTime: f.departureTime || arrivalFlight.departureTime,
      arrivalTime: f.arrivalTime || arrivalFlight.arrivalTime,
    };
  }
  if (returnFlight) {
    const f = returnFlight.flight || returnFlight;
    payload.returnFlight = {
      bookingId: returnFlight.id,
      pnr: returnFlight.pnr,
      flightNumber: f.flightNumber || returnFlight.flightNumber,
      airlineName: f.airlineName || returnFlight.airlineName,
      origin: f.origin || returnFlight.origin,
      destination: f.destination || returnFlight.destination,
      departureTime: f.departureTime || returnFlight.departureTime,
      arrivalTime: f.arrivalTime || returnFlight.arrivalTime,
    };
  }
  if (hotelBooking) {
    const h = hotelBooking.hotel || hotelBooking;
    payload.hotelBooking = {
      bookingId: hotelBooking.id,
      voucherCode: hotelBooking.voucherNumber || hotelBooking.voucherCode,
      hotelName: hotelBooking.hotelName || h.name,
      city: hotelBooking.city || h.city,
      address: hotelBooking.address || h.address,
      checkIn: hotelBooking.checkIn,
      checkOut: hotelBooking.checkOut,
      ...(typeof h.lat === 'number' ? { lat: h.lat } : {}),
      ...(typeof h.lng === 'number' ? { lng: h.lng } : {}),
      ...(typeof hotelBreakfastIncluded === 'boolean'
        ? { breakfastIncluded: hotelBreakfastIncluded }
        : typeof h.breakfastIncluded === 'boolean'
        ? { breakfastIncluded: h.breakfastIncluded }
        : {}),
    };
  }
  return Object.keys(payload).length > 0 ? payload : null;
}
