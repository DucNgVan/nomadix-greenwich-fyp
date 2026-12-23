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
  'bali': ['bali', 'denpasar', 'dps'],
  'paris': ['paris', 'cdg'],
  'london': ['london', 'lhr'],
  'zurich': ['zurich', 'zrh'],
};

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

export function getCityMatchTokens(city?: string): string[] {
  const norm = normalizeBookingCityKey(city);
  if (!norm) return [];
  const tokens = new Set<string>([norm]);
  for (const [canonical, list] of Object.entries(CITY_SYNONYMS)) {
    if (norm.includes(canonical) || list.some((a) => norm.includes(a) || a.includes(norm))) {
      tokens.add(canonical);
      list.forEach((a) => tokens.add(a));
    }
  }
  for (const a of GLOBAL_AIRPORTS) {
    const cityKey = normalizeBookingCityKey(a.city);
    const codeKey = a.code.toLowerCase();
    const aliases = (a.aliases || []).map(normalizeBookingCityKey);
    if (
      norm === cityKey ||
      norm === codeKey ||
      aliases.includes(norm) ||
      cityKey.includes(norm) ||
      norm.includes(cityKey)
    ) {
      tokens.add(cityKey);
      tokens.add(codeKey);
      aliases.forEach((al) => tokens.add(al));
    }
  }
  return Array.from(tokens);
}

export function doesLocationMatchCity(candidate?: string, targetCity?: string): boolean {
  const candNorm = normalizeBookingCityKey(candidate);
  if (!candNorm || !targetCity) return false;
  const targetTokens = getCityMatchTokens(targetCity);
  return targetTokens.some((tok) => candNorm === tok || candNorm.includes(tok) || tok.includes(candNorm));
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
  startDate,
  daysCount = 3,
  bookedTickets = [],
  bookedHotels = [],
}: {
  city: string;
  startDate?: string;
  daysCount?: number;
  bookedTickets?: BookedTicket[];
  bookedHotels?: BookedHotel[];
}): TripBookingMatchResult {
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
  const arrivalCandidates: BookedTicket[] = [];
  const returnCandidates: BookedTicket[] = [];

  for (const ticket of activeTickets) {
    const flt = ticket?.flight;
    if (!flt) continue;
    const matchesDest =
      doesLocationMatchCity(flt.destinationCity, cleanCity) ||
      doesLocationMatchCity(flt.destination, cleanCity);
    const matchesOrigin =
      doesLocationMatchCity(flt.originCity, cleanCity) ||
      doesLocationMatchCity(flt.origin, cleanCity);

    const depMs = parseDateMs(flt.departureTime);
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
    const cityMatch =
      doesLocationMatchCity(h?.hotel?.city, cleanCity) ||
      doesLocationMatchCity(h?.hotel?.address, cleanCity) ||
      doesLocationMatchCity(h?.hotel?.name, cleanCity);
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
