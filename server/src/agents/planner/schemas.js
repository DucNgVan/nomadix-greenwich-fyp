const { z } = require('zod');

const TripPaceSchema = z
  .enum(['RELAXED', 'BALANCED', 'PACKED'])
  .default('BALANCED');

const AnchorPointSchema = z.object({
  title: z.string().trim().min(1).max(120),
  dayNumber: z.coerce.number().int().min(1).default(1),
  time: z
    .string()
    .trim()
    .regex(/^\d{1,2}:\d{2}$/, 'Anchor time must be HH:MM'),
  durationMinutes: z.coerce.number().int().min(15).max(360).default(60),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
});

function parseAnchorEntry(entry) {
  if (entry && typeof entry === 'object') return entry;
  const raw = String(entry || '').trim();
  if (!raw) return null;
  const dayMatch = raw.match(/day\s*(\d+)/i);
  const dayNumber = dayMatch ? Math.max(1, Number(dayMatch[1])) : 1;
  const timeMatch = raw.match(/(\d{1,2}:\d{2})/);
  if (!timeMatch) return null;
  const [hh, mm] = timeMatch[1].split(':');
  const normalizedTime = `${String(Number(hh)).padStart(2, '0')}:${mm}`;
  const cleanedTitle = raw
    .replace(/day\s*\d+/i, '')
    .replace(timeMatch[0], '')
    .replace(/[-:@]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return {
    title: cleanedTitle || 'Fixed Anchor',
    dayNumber,
    time: normalizedTime,
    durationMinutes: 60,
  };
}

function normalizeSelectedSpotInput(spot) {
  if (!spot || typeof spot !== 'object') return spot;
  const nestedLat = spot.coordinates?.lat ?? spot.location?.coordinates?.lat;
  const nestedLng = spot.coordinates?.lng ?? spot.location?.coordinates?.lng;
  return {
    ...spot,
    lat: spot.lat !== undefined ? spot.lat : nestedLat,
    lng: spot.lng !== undefined ? spot.lng : nestedLng,
  };
}

const SelectedSpotInputSchema = z.preprocess(
  normalizeSelectedSpotInput,
  z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    category: z.string().optional(),
    lat: z.coerce.number().optional(),
    lng: z.coerce.number().optional(),
    address: z.string().optional(),
    duration: z.union([z.string(), z.number()]).optional(),
    rating: z.coerce.number().optional(),
    estimatedCost: z.coerce.number().nonnegative().optional(),
    image: z.string().nullable().optional(),
  })
);

const LinkedFlightSchema = z
  .object({
    bookingId: z.string().optional(),
    pnr: z.string().optional(),
    flightNumber: z.string().optional(),
    airlineName: z.string().optional(),
    origin: z.string().optional(),
    destination: z.string().optional(),
    departureTime: z.string().optional(),
    arrivalTime: z.string().optional(),
    airportName: z.string().optional(),
  })
  .passthrough();

const LinkedHotelBookingSchema = z
  .object({
    bookingId: z.string().optional(),
    voucherCode: z.string().optional(),
    hotelName: z.string().optional(),
    city: z.string().optional(),
    address: z.string().optional(),
    checkIn: z.string().optional(),
    checkOut: z.string().optional(),
    lat: z.coerce.number().optional(),
    lng: z.coerce.number().optional(),
    breakfastIncluded: z.boolean().optional(),
  })
  .passthrough();

const LinkedBookingsSchema = z
  .object({
    arrivalFlight: LinkedFlightSchema.optional().nullable(),
    returnFlight: LinkedFlightSchema.optional().nullable(),
    hotelBooking: LinkedHotelBookingSchema.optional().nullable(),
  })
  .passthrough();

const PlannerInputBaseSchema = z.object({
  city: z.string().trim().min(1, 'Destination city is required').max(120),
  country: z.string().trim().max(120).optional().default(''),
  daysCount: z.coerce.number().int().min(1, 'daysCount must be at least 1').max(14, 'daysCount cannot exceed 14'),
  budgetPerPerson: z.coerce.number().nonnegative().default(3000000),
  travelMode: z.enum(['solo', 'group']).default('solo'),
  travelersCount: z.coerce.number().int().min(1).max(30).default(1),
  tripPace: TripPaceSchema,
  vibes: z.array(z.string().trim().min(1)).max(8).default(['Sights', 'Food']),
  startDate: z.string().optional(),
  hotelBreakfastIncluded: z.boolean().optional().nullable(),
  preferencesNote: z.string().max(800).optional().default(''),
  selectedSpots: z.array(SelectedSpotInputSchema).max(25).optional().default([]),
  anchorPoints: z.array(AnchorPointSchema).max(15).optional().default([]),
  stayInfo: z.any().optional().nullable(),
  linkedBookings: LinkedBookingsSchema.optional().nullable(),
  language: z.enum(['en', 'vi']).default('en'),
  cityCoords: z
    .object({
      lat: z.coerce.number(),
      lng: z.coerce.number(),
    })
    .optional()
    .nullable(),
});

const PlannerInputSchema = z.preprocess((raw) => {
  if (!raw || typeof raw !== 'object') return raw;
  const copy = { ...raw };
  if (copy.daysCount === undefined && copy.days !== undefined) {
    copy.daysCount = copy.days;
  }
  if (Array.isArray(copy.anchorPoints)) {
    copy.anchorPoints = copy.anchorPoints.map(parseAnchorEntry).filter(Boolean);
  }
  const bookedHotel = copy.linkedBookings?.hotelBooking;
  if (bookedHotel && typeof bookedHotel === 'object') {
    if (!copy.stayInfo || typeof copy.stayInfo !== 'object' || !copy.stayInfo.name) {
      copy.stayInfo = {
        ...(copy.stayInfo && typeof copy.stayInfo === 'object' ? copy.stayInfo : {}),
        name: bookedHotel.hotelName || copy.stayInfo?.name || 'Booked Hotel',
        address: bookedHotel.address || bookedHotel.city || copy.stayInfo?.address || '',
        ...(typeof bookedHotel.lat === 'number' ? { lat: bookedHotel.lat } : {}),
        ...(typeof bookedHotel.lng === 'number' ? { lng: bookedHotel.lng } : {}),
        ...(typeof bookedHotel.breakfastIncluded === 'boolean'
          ? { breakfastIncluded: bookedHotel.breakfastIncluded }
          : {}),
        voucherCode: bookedHotel.voucherCode,
        isBookedHotel: true,
      };
    }
    if (
      typeof copy.hotelBreakfastIncluded !== 'boolean' &&
      typeof bookedHotel.breakfastIncluded === 'boolean'
    ) {
      copy.hotelBreakfastIncluded = bookedHotel.breakfastIncluded;
    }
  }
  if (
    typeof copy.hotelBreakfastIncluded !== 'boolean' &&
    copy.stayInfo &&
    typeof copy.stayInfo === 'object' &&
    typeof copy.stayInfo.breakfastIncluded === 'boolean'
  ) {
    copy.hotelBreakfastIncluded = copy.stayInfo.breakfastIncluded;
  }
  return copy;
}, PlannerInputBaseSchema);

const StopSchema = z.object({
  placeId: z.string().min(1),
  timeSlot: z
    .enum(['BREAKFAST', 'MORNING', 'LUNCH', 'AFTERNOON', 'SUNSET', 'DINNER', 'EVENING'])
    .default('MORNING'),
  duration: z.string().default('1.5h'),
  durationMinutes: z.coerce.number().int().min(15).max(480).optional(),
  bestTimeToVisit: z.string().optional(),
  bestTimeReason: z.string().optional(),
  openingHours: z.string().optional(),
  closedDays: z.array(z.string()).optional(),
  isOptional: z.boolean().optional(),
  estimatedCost: z.coerce.number().nonnegative().default(0),
  reason: z.string().default('Recommended travel stop'),
  insiderTip: z.string().optional(),
  recommendedOrderOrHighlight: z.string().optional(),
  reservationRequired: z.boolean().optional(),
});

const DayPlanSchema = z.object({
  dayNumber: z.coerce.number().int().min(1),
  theme: z.string().default('City Exploration'),
  neighborhoodFocus: z.string().optional(),
  energyCurve: z.string().optional(),
  weatherAdvisory: z.string().optional(),
  stops: z.array(StopSchema).min(1).max(9),
});

const PlannerOutputSchema = z.object({
  tripTitle: z.string().min(1),
  days: z.array(DayPlanSchema).min(1),
  tips: z.array(z.string()).default([]),
});

module.exports = {
  TripPaceSchema,
  AnchorPointSchema,
  PlannerInputSchema,
  StopSchema,
  DayPlanSchema,
  PlannerOutputSchema,
};
