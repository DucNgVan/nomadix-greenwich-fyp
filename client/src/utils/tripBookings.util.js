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
};

export function normalizeBookingCityKey(value = '') {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function getCityMatchTokens(city = '') {
  const norm = normalizeBookingCityKey(city);
  if (!norm) return [];
  const tokens = new Set([norm]);
  for (const [canonical, list] of Object.entries(CITY_SYNONYMS)) {
    if (norm.includes(canonical) || list.some((a) => norm.includes(a) || a.includes(norm))) {
      tokens.add(canonical);
      list.forEach((a) => tokens.add(a));
    }
  }
  for (const a of POPULAR_AIRPORTS || []) {
    const cityKey = normalizeBookingCityKey(a.city);
    const codeKey = String(a.code || '').toLowerCase();
    const aliases = (a.aliases || []).map(normalizeBookingCityKey);
    if (
      norm === cityKey ||
      norm === codeKey ||
      aliases.includes(norm) ||
      cityKey.includes(norm) ||
      norm.includes(cityKey)
    ) {
      if (cityKey) tokens.add(cityKey);
      if (codeKey) tokens.add(codeKey);
      aliases.forEach((al) => tokens.add(al));
    }
  }
  return Array.from(tokens);
}

export function doesLocationMatchCity(candidate = '', targetCity = '') {
  const candNorm = normalizeBookingCityKey(candidate);
  if (!candNorm || !targetCity) return false;
  const targetTokens = getCityMatchTokens(targetCity);
  return targetTokens.some((tok) => candNorm === tok || candNorm.includes(tok) || tok.includes(candNorm));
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
  startDate = null,
  daysCount = 3,
  bookedTickets = [],
  bookedHotels = [],
} = {}) {
  const cleanCity = String(city || '').trim();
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
  const tripEndMs =
    tripStartMs !== null ? tripStartMs + Math.max(1, Number(daysCount || 3)) * 86400000 : null;
  const windowPadMs = 36 * 3600 * 1000;

  const activeTickets = (Array.isArray(bookedTickets) ? bookedTickets : []).filter((t) =>
    isConfirmedActiveBooking(t?.status, t?.postBookingStatus)
  );
  const arrivalCandidates = [];
  const returnCandidates = [];

  for (const ticket of activeTickets) {
    const flt = ticket?.flight || ticket;
    if (!flt) continue;
    const matchesDest =
      doesLocationMatchCity(flt.destinationCity || ticket.destinationCity, cleanCity) ||
      doesLocationMatchCity(flt.destination || ticket.destination, cleanCity);
    const matchesOrigin =
      doesLocationMatchCity(flt.originCity || ticket.originCity, cleanCity) ||
      doesLocationMatchCity(flt.origin || ticket.origin, cleanCity);

    const depMs = parseDateMs(flt.departureTime || ticket.departureTime);
    const inTripWindow =
      tripStartMs === null ||
      tripEndMs === null ||
      depMs === null ||
      (depMs >= tripStartMs - windowPadMs && depMs <= tripEndMs + windowPadMs);

    if (!inTripWindow) continue;
    if (matchesDest) arrivalCandidates.push(ticket);
    if (matchesOrigin) returnCandidates.push(ticket);
  }

  const activeHotels = (Array.isArray(bookedHotels) ? bookedHotels : []).filter((h) =>
    isConfirmedActiveBooking(h?.status, h?.postBookingStatus)
  );
  const hotelCandidates = activeHotels.filter((h) => {
    const hName = h?.hotelName || h?.hotel?.name;
    const hCity = h?.city || h?.hotel?.city;
    const hAddr = h?.address || h?.hotel?.address;
    const cityMatch =
      doesLocationMatchCity(hCity, cleanCity) ||
      doesLocationMatchCity(hAddr, cleanCity) ||
      doesLocationMatchCity(hName, cleanCity);
    if (!cityMatch) return false;

    if (tripStartMs === null || tripEndMs === null) return true;
    const inMs = parseDateMs(h.checkIn);
    const outMs = parseDateMs(h.checkOut);
    if (inMs === null || outMs === null) return true;
    return inMs <= tripEndMs + windowPadMs && outMs >= tripStartMs - windowPadMs;
  });

  const arrivalFlight = arrivalCandidates[0] || null;
  const returnFlight =
    returnCandidates.find((r) => r.id !== arrivalFlight?.id) || returnCandidates[0] || null;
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
