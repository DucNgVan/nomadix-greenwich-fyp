import { GLOBAL_AIRPORTS } from '../data/airports';
import type { BookedHotel, BookedTicket } from '../stores/booking.store';

export interface LinkedFlightSummary {
  bookingId?: string;
  pnr?: string;
  flightNumber?: string;
  airlineName?: string;
  origin?: string;
  destination?: string;
  departureTime?: string;
  arrivalTime?: string;
  airportName?: string;
}

export interface LinkedHotelSummary {
  bookingId?: string;
  voucherCode?: string;
  hotelName?: string;
  city?: string;
  address?: string;
  checkIn?: string;
  checkOut?: string;
  lat?: number;
  lng?: number;
  breakfastIncluded?: boolean;
}

export interface LinkedBookingsPayload {
  arrivalFlight?: LinkedFlightSummary | null;
  returnFlight?: LinkedFlightSummary | null;
  hotelBooking?: LinkedHotelSummary | null;
}

const CITY_SYNONYMS: Record<string, string[]> = {
  'da nang': ['da nang', 'danang', 'dad'],
  'ha noi': ['ha noi', 'hanoi', 'han'],
  'ho chi minh': ['ho chi minh', 'ho chi minh city', 'saigon', 'sai gon', 'tp hcm', 'sgn'],
  'vientiane': ['vientiane', 'vieng chan', 'vte'],
  'luang prabang': ['luang prabang', 'luong pha bang', 'lpq'],
  'phu quoc': ['phu quoc', 'pqc'],
  'nha trang': ['nha trang', 'cam ranh', 'cxr'],
  'da lat': ['da lat', 'dalat', 'dli'],
  'hue': ['hue', 'hui'],
  'tokyo': ['tokyo', 'narita', 'haneda', 'nrt', 'hnd'],
  'seoul': ['seoul', 'incheon', 'icn'],
  'bangkok': ['bangkok', 'bkk', 'dmk'],
  'singapore': ['singapore', 'sin'],
  bali: ['bali', 'denpasar', 'dps'],
  paris: ['paris', 'cdg', 'ory'],
  london: ['london', 'lhr', 'lgw'],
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

const IATA_TIMEZONES: Record<string, string> = {
  SGN: 'Asia/Ho_Chi_Minh', HAN: 'Asia/Ho_Chi_Minh', DAD: 'Asia/Ho_Chi_Minh', PQC: 'Asia/Ho_Chi_Minh',
  CXR: 'Asia/Ho_Chi_Minh', DLI: 'Asia/Ho_Chi_Minh', HUI: 'Asia/Ho_Chi_Minh', HPH: 'Asia/Ho_Chi_Minh',
  UIH: 'Asia/Ho_Chi_Minh', VII: 'Asia/Ho_Chi_Minh', VCA: 'Asia/Ho_Chi_Minh', VCL: 'Asia/Ho_Chi_Minh',
  VDO: 'Asia/Ho_Chi_Minh', VCS: 'Asia/Ho_Chi_Minh', BMV: 'Asia/Ho_Chi_Minh',
  SIN: 'Asia/Singapore', BKK: 'Asia/Bangkok', DMK: 'Asia/Bangkok', HKT: 'Asia/Bangkok', CNX: 'Asia/Bangkok',
  KUL: 'Asia/Kuala_Lumpur', PEN: 'Asia/Kuala_Lumpur', BKI: 'Asia/Kuala_Lumpur',
  DPS: 'Asia/Makassar', CGK: 'Asia/Jakarta', SUB: 'Asia/Jakarta', MNL: 'Asia/Manila', CEB: 'Asia/Manila',
  PNH: 'Asia/Phnom_Penh', SAI: 'Asia/Phnom_Penh', VTE: 'Asia/Vientiane', LPQ: 'Asia/Vientiane',
  NRT: 'Asia/Tokyo', HND: 'Asia/Tokyo', KIX: 'Asia/Tokyo', NGO: 'Asia/Tokyo', FUK: 'Asia/Tokyo', CTS: 'Asia/Tokyo', OKA: 'Asia/Tokyo',
  ICN: 'Asia/Seoul', GMP: 'Asia/Seoul', PUS: 'Asia/Seoul', CJU: 'Asia/Seoul',
  TPE: 'Asia/Taipei', KHH: 'Asia/Taipei', RMQ: 'Asia/Taipei', HKG: 'Asia/Hong_Kong', MFM: 'Asia/Macau',
  PEK: 'Asia/Shanghai', PKX: 'Asia/Shanghai', PVG: 'Asia/Shanghai', SHA: 'Asia/Shanghai', CAN: 'Asia/Shanghai', SZX: 'Asia/Shanghai',
  DEL: 'Asia/Kolkata', BOM: 'Asia/Kolkata', BLR: 'Asia/Kolkata',
  LHR: 'Europe/London', LGW: 'Europe/London', MAN: 'Europe/London', EDI: 'Europe/London',
  CDG: 'Europe/Paris', ORY: 'Europe/Paris', NCE: 'Europe/Paris', LYS: 'Europe/Paris',
  FRA: 'Europe/Berlin', MUC: 'Europe/Berlin', BER: 'Europe/Berlin', AMS: 'Europe/Amsterdam', BRU: 'Europe/Brussels',
  ZRH: 'Europe/Zurich', GVA: 'Europe/Zurich', VIE: 'Europe/Vienna',
  FCO: 'Europe/Rome', MXP: 'Europe/Rome', MAD: 'Europe/Madrid', BCN: 'Europe/Madrid',
  LIS: 'Europe/Lisbon', DUB: 'Europe/Dublin', CPH: 'Europe/Copenhagen', ARN: 'Europe/Stockholm', OSL: 'Europe/Oslo', HEL: 'Europe/Helsinki',
  IST: 'Europe/Istanbul', DXB: 'Asia/Dubai', AUH: 'Asia/Dubai', DOH: 'Asia/Qatar', JNB: 'Africa/Johannesburg',
  JFK: 'America/New_York', EWR: 'America/New_York', LAX: 'America/Los_Angeles', SFO: 'America/Los_Angeles',
  ORD: 'America/Chicago', YYZ: 'America/Toronto', YVR: 'America/Vancouver',
  MEX: 'America/Mexico_City', CUN: 'America/Cancun', MID: 'America/Merida',
  SYD: 'Australia/Sydney', MEL: 'Australia/Melbourne', BNE: 'Australia/Brisbane', AKL: 'Pacific/Auckland',
};

function getWebAirportTimezone(airportOrCity?: string): string | null {
  const raw = String(airportOrCity || '').trim();
  if (!raw) return null;
  const iataMatch = raw.toUpperCase().match(/\b([A-Z]{3})\b/);
  if (iataMatch && IATA_TIMEZONES[iataMatch[1]]) return IATA_TIMEZONES[iataMatch[1]];
  const norm = normalizeBookingCityKey(raw);
  for (const ap of GLOBAL_AIRPORTS) {
    const cNorm = normalizeBookingCityKey(ap.city);
    if ((cNorm === norm || norm.includes(cNorm)) && IATA_TIMEZONES[ap.code]) {
      return IATA_TIMEZONES[ap.code];
    }
  }
  return null;
}

function getLocalDateStrInAirportTz(rawIso?: string, airportOrCity?: string): string | null {
  if (!rawIso) return null;
  const str = String(rawIso).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*[+-]\d{2}:?\d{2}$/.test(str)) return str.slice(0, 10);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return /^\d{4}-\d{2}-\d{2}/.test(str) ? str.slice(0, 10) : null;
  const tz = getWebAirportTimezone(airportOrCity);
  if (tz) {
    const parts: Record<string, string> = {};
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

export function normalizeBookingCityKey(value?: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function isCityAliasExcluded(aliasNorm: string, countryNorm: string): boolean {
  if (!aliasNorm || aliasNorm === countryNorm) return true;
  if (COUNTRY_ONLY_NOISE_TOKENS.has(aliasNorm)) return true;
  return false;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeToken(haystack: string, token: string): boolean {
  const re = new RegExp(`(^|[^a-z0-9])${escapeRegExp(token)}([^a-z0-9]|$)`, 'i');
  return re.test(haystack);
}

export function getCityMatchTokens(city?: string): string[] {
  const norm = normalizeBookingCityKey(city);
  if (!norm) return [];
  const tokens = new Set<string>([norm]);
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
  for (const a of GLOBAL_AIRPORTS) {
    const cityKey = normalizeBookingCityKey(a.city);
    const countryKey = normalizeBookingCityKey(a.country);
    const codeKey = a.code.toLowerCase();
    const aliases = (a.aliases || [])
      .map(normalizeBookingCityKey)
      .filter((al) => !isCityAliasExcluded(al, countryKey));
    if (
      norm === cityKey ||
      norm === codeKey ||
      aliases.includes(norm) ||
      (cityKey.length >= 4 && (containsWholeToken(norm, cityKey) || (norm.length >= 4 && containsWholeToken(cityKey, norm))))
    ) {
      tokens.add(cityKey);
      tokens.add(codeKey);
      aliases.forEach((al) => tokens.add(al));
    }
  }
  return Array.from(tokens).filter(Boolean);
}

export function doesLocationMatchCity(candidate?: string, targetCity?: string): boolean {
  const candNorm = normalizeBookingCityKey(candidate);
  if (!candNorm || !targetCity) return false;
  const targetTokens = getCityMatchTokens(targetCity);
  return targetTokens.some((tok) => {
    if (candNorm === tok) return true;
    // Strict word-boundary match for 2-3 char IATA/short tokens ('han' must NOT match 'changi')
    if (tok.length <= 3) {
      return containsWholeToken(candNorm, tok);
    }
    return containsWholeToken(candNorm, tok) || (candNorm.length >= 4 && containsWholeToken(tok, candNorm));
  });
}

export function resolveCityIataCode(city?: string, fallbackCode = 'DAD'): string {
  const norm = normalizeBookingCityKey(city);
  if (!norm) return fallbackCode;
  for (const ap of GLOBAL_AIRPORTS) {
    const cityNorm = normalizeBookingCityKey(ap.city);
    const aliases = (ap.aliases || []).map(normalizeBookingCityKey);
    if (
      ap.code.toLowerCase() === norm ||
      cityNorm === norm ||
      aliases.includes(norm) ||
      cityNorm.includes(norm) ||
      norm.includes(cityNorm)
    ) {
      return ap.code;
    }
  }
  for (const [key, list] of Object.entries(CITY_SYNONYMS)) {
    if (norm.includes(key) || list.some((t) => norm.includes(t))) {
      const iata = list.find((t) => /^[a-z]{3}$/.test(t));
      if (iata) return iata.toUpperCase();
    }
  }
  return fallbackCode;
}

function parseDateMs(raw?: string): number | null {
  if (!raw) return null;
  const datePart = String(raw).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed.getTime();
  }
  const ms = Date.parse(`${datePart}T12:00:00Z`);
  return Number.isNaN(ms) ? null : ms;
}

function isConfirmedActiveBooking(status?: string, postBookingStatus?: string): boolean {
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

export function computeTripEndDate(startDate: string, daysCount: number): string {
  const start = parseDateMs(startDate);
  if (start === null) return startDate;
  const end = new Date(start + Math.max(0, daysCount - 1) * 86400000);
  return end.toISOString().slice(0, 10);
}

export interface TripBookingMatchResult {
  arrivalFlight: BookedTicket | null;
  returnFlight: BookedTicket | null;
  hotelBooking: BookedHotel | null;
  allMatchedFlights: BookedTicket[];
  allMatchedHotels: BookedHotel[];
}

export function matchBookingsForTrip({
  city,
  destinationCity,
  startDate,
  daysCount = 3,
  bookedTickets = [],
  bookedHotels = [],
}: {
  city?: string;
  destinationCity?: string;
  startDate?: string;
  daysCount?: number;
  bookedTickets?: BookedTicket[];
  bookedHotels?: BookedHotel[];
}): TripBookingMatchResult {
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
  const arrivalScored: Array<{ ticket: BookedTicket; diffMs: number }> = [];
  const returnScored: Array<{ ticket: BookedTicket; diffMs: number }> = [];

  for (const ticket of activeTickets) {
    const flt = ticket?.flight;
    if (!flt) continue;
    const matchesDest =
      doesLocationMatchCity(flt.destinationCity, cleanCity) ||
      doesLocationMatchCity(flt.destination, cleanCity);
    const matchesOrigin =
      doesLocationMatchCity(flt.originCity, cleanCity) ||
      doesLocationMatchCity(flt.origin, cleanCity);

    if (matchesDest) {
      const arrLocalStr = getLocalDateStrInAirportTz(
        flt.arrivalTime || flt.departureTime,
        flt.destination || flt.destinationCity || cleanCity
      );
      const arrLocalMs = parseDateMs(arrLocalStr || undefined);
      const diffMs =
        tripStartMs !== null && arrLocalMs !== null ? Math.abs(arrLocalMs - tripStartMs) : 0;
      if (tripStartMs === null || arrLocalMs === null || diffMs <= windowPadMs) {
        arrivalScored.push({ ticket, diffMs });
      }
    }

    if (matchesOrigin) {
      const depLocalStr = getLocalDateStrInAirportTz(
        flt.departureTime,
        flt.origin || flt.originCity || cleanCity
      );
      const depLocalMs = parseDateMs(depLocalStr || undefined);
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
  const hotelScored: Array<{ hotel: BookedHotel; diffMs: number }> = [];
  for (const h of activeHotels) {
    const cityMatch =
      doesLocationMatchCity(h?.hotel?.city, cleanCity) ||
      doesLocationMatchCity(h?.hotel?.address, cleanCity) ||
      doesLocationMatchCity(h?.hotel?.name, cleanCity);
    if (!cityMatch) continue;

    if (tripStartMs !== null && tripEndExclusiveMs !== null) {
      const inMs = parseDateMs(h.checkIn);
      const outMs = parseDateMs(h.checkOut);
      if (inMs !== null && outMs !== null) {
        // Require real night overlap: checkOut must be strictly AFTER tripStartDay, checkIn strictly BEFORE tripEnd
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
  // Never reuse the exact same ticket as both arrivalFlight & returnFlight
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
}: {
  arrivalFlight?: BookedTicket | null;
  returnFlight?: BookedTicket | null;
  hotelBooking?: BookedHotel | null;
  hotelBreakfastIncluded?: boolean | null;
}): LinkedBookingsPayload | null {
  const payload: LinkedBookingsPayload = {};
  if (arrivalFlight?.flight) {
    payload.arrivalFlight = {
      bookingId: arrivalFlight.id,
      pnr: arrivalFlight.pnr,
      flightNumber: arrivalFlight.flight.flightNumber,
      airlineName: arrivalFlight.flight.airlineName,
      origin: arrivalFlight.flight.origin,
      destination: arrivalFlight.flight.destination,
      departureTime: arrivalFlight.flight.departureTime,
      arrivalTime: arrivalFlight.flight.arrivalTime,
    };
  }
  if (returnFlight?.flight) {
    payload.returnFlight = {
      bookingId: returnFlight.id,
      pnr: returnFlight.pnr,
      flightNumber: returnFlight.flight.flightNumber,
      airlineName: returnFlight.flight.airlineName,
      origin: returnFlight.flight.origin,
      destination: returnFlight.flight.destination,
      departureTime: returnFlight.flight.departureTime,
      arrivalTime: returnFlight.flight.arrivalTime,
    };
  }
  if (hotelBooking?.hotel) {
    payload.hotelBooking = {
      bookingId: hotelBooking.id,
      voucherCode: hotelBooking.voucherCode,
      hotelName: hotelBooking.hotel.name,
      city: hotelBooking.hotel.city,
      address: hotelBooking.hotel.address,
      checkIn: hotelBooking.checkIn,
      checkOut: hotelBooking.checkOut,
      ...(typeof hotelBooking.hotel.lat === 'number' ? { lat: hotelBooking.hotel.lat } : {}),
      ...(typeof hotelBooking.hotel.lng === 'number' ? { lng: hotelBooking.hotel.lng } : {}),
      ...(typeof hotelBreakfastIncluded === 'boolean'
        ? { breakfastIncluded: hotelBreakfastIncluded }
        : typeof hotelBooking.hotel.breakfastIncluded === 'boolean'
        ? { breakfastIncluded: hotelBooking.hotel.breakfastIncluded }
        : {}),
    };
  }
  return Object.keys(payload).length > 0 ? payload : null;
}
