const { calculateHaversineDistance, estimateTransitTime } = require('../../utils/geo.util');
const { formatAirportLocalTime, getAirportByIata } = require('../../data/globalAirports');

function inferMealType(timeSlot, startMinutes, item = {}) {
  const slot = String(timeSlot || '').toUpperCase();
  if (slot === 'BREAKFAST') return 'Breakfast';
  if (slot === 'LUNCH') return 'Lunch';
  if (slot === 'DINNER') return 'Dinner';
  const isDining = Boolean(
    item.isMeal ||
      /food|restaurant|dining|cafe|bistro|bakery|eatery|noodle|phở|bún|cơm|quán/i.test(
        String(item.category || item.categoryName || '')
      )
  );
  if (!isDining && !item.mealType) return item.mealType;
  if (typeof startMinutes === 'number') {
    if (startMinutes < 11 * 60) return 'Breakfast';
    if (startMinutes <= 15 * 60 + 30) return 'Lunch';
    return 'Dinner';
  }
  return item.mealType || 'Lunch';
}

const SLOT_ORDER = {
  BREAKFAST: 0,
  MORNING: 1,
  LUNCH: 2,
  AFTERNOON: 3,
  SUNSET: 4,
  DINNER: 5,
  EVENING: 6,
};

const SLOT_FLOOR_MINUTES = {
  BREAKFAST: 7 * 60 + 30,  // 07:30
  MORNING: 8 * 60 + 30,    // 08:30
  LUNCH: 12 * 60,          // 12:00
  AFTERNOON: 14 * 60,      // 14:00
  SUNSET: 16 * 60 + 30,    // 16:30
  DINNER: 18 * 60 + 30,    // 18:30
  EVENING: 19 * 60 + 30,   // 19:30
};

const PACE_CONFIG = {
  RELAXED: {
    minStops: 2,
    maxStops: 5,
    targetStops: 4,
    bufferMinutes: 25,
    maxDailyMinutes: 600,
    middayRestFloorMinutes: 14 * 60 + 30, // Long hotel midday rest until 14:30
  },
  BALANCED: {
    minStops: 3,
    maxStops: 7,
    targetStops: 6,
    bufferMinutes: 20,
    maxDailyMinutes: 660,
    middayRestFloorMinutes: 14 * 60,
  },
  PACKED: {
    minStops: 4,
    maxStops: 8,
    targetStops: 7,
    bufferMinutes: 15,
    maxDailyMinutes: 780,
    middayRestFloorMinutes: 13 * 60 + 30,
  },
};

const CITY_CENTER_COORDS = {
  'da nang': { lat: 16.0544, lng: 108.2022 },
  'ha noi': { lat: 21.0285, lng: 105.8542 },
  hanoi: { lat: 21.0285, lng: 105.8542 },
  'ho chi minh': { lat: 10.7769, lng: 106.7009 },
  'ho chi minh city': { lat: 10.7769, lng: 106.7009 },
  saigon: { lat: 10.7769, lng: 106.7009 },
  'hoi an': { lat: 15.8801, lng: 108.338 },
  'phu quoc': { lat: 10.2196, lng: 103.9596 },
  'da lat': { lat: 11.9404, lng: 108.4583 },
  dalat: { lat: 11.9404, lng: 108.4583 },
  'nha trang': { lat: 12.2388, lng: 109.1967 },
  hue: { lat: 16.4637, lng: 107.5909 },
  'sapa': { lat: 22.3364, lng: 103.8438 },
  'ha long': { lat: 20.9599, lng: 107.0425 },
  tokyo: { lat: 35.6762, lng: 139.6503 },
  seoul: { lat: 37.5665, lng: 126.978 },
  bangkok: { lat: 13.7563, lng: 100.5018 },
  singapore: { lat: 1.3521, lng: 103.8198 },
};

function normalizeCityKey(city) {
  return String(city || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function getPaceConfig(tripPace = 'BALANCED') {
  const key = String(tripPace || 'BALANCED').toUpperCase();
  return PACE_CONFIG[key] || PACE_CONFIG.BALANCED;
}

function formatClock(totalMinutes) {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hrs = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function parseClockMinutes(clockStr) {
  const m = String(clockStr || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min) || h > 23 || min > 59) return null;
  return h * 60 + min;
}

function extractIsoClockMinutes(rawTimestamp, airportOrCity = '') {
  if (!rawTimestamp) return null;
  const str = String(rawTimestamp).trim();
  const clock = parseClockMinutes(str);
  if (clock !== null) return clock;
  // Preserve explicit non-UTC numeric timezone offsets (+07:00, -05:00) verbatim
  if (/T\d{2}:\d{2}(:\d{2}(\.\d+)?)?[+-]\d{2}:?\d{2}$/.test(str)) {
    const isoWall = str.match(/T(\d{2}):(\d{2})/);
    if (isoWall) {
      const hh = Number(isoWall[1]);
      const mm = Number(isoWall[2]);
      if (Number.isFinite(hh) && Number.isFinite(mm) && hh < 24 && mm < 60) {
        return hh * 60 + mm;
      }
    }
  }
  // Resolve UTC Z or Date instances to destination/origin airport IANA local wall clock
  const localClock = formatAirportLocalTime(str, airportOrCity);
  const localParsed = parseClockMinutes(localClock);
  if (localParsed !== null) return localParsed;
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.getHours() * 60 + parsed.getMinutes();
  }
  return null;
}

function computeFlightWindowBounds(linkedBookings, dayNum, daysTotal, destinationCity = '') {
  const arrivalFlight = linkedBookings?.arrivalFlight || null;
  const returnFlight = linkedBookings?.returnFlight || null;
  const arrivalLoc = arrivalFlight?.destination || destinationCity || '';
  const departureLoc = returnFlight?.origin || destinationCity || '';

  const rawArrivalMins =
    dayNum === 1 && arrivalFlight?.arrivalTime
      ? extractIsoClockMinutes(arrivalFlight.arrivalTime, arrivalLoc)
      : null;
  const arrivalFloorMins =
    rawArrivalMins !== null ? Math.min(23 * 60 + 59, rawArrivalMins + 60) : null;

  const rawDepartureMins =
    dayNum === daysTotal && returnFlight?.departureTime
      ? extractIsoClockMinutes(returnFlight.departureTime, departureLoc)
      : null;
  const departureCutoffMins =
    rawDepartureMins !== null ? Math.max(0, rawDepartureMins - 120) : null;

  return {
    arrivalFlight,
    returnFlight,
    arrivalMins: rawArrivalMins,
    arrivalFloorMins,
    departureMins: rawDepartureMins,
    departureCutoffMins,
  };
}

function inferSlotFromMinutes(mins) {
  if (mins < 8 * 60 + 15) return 'BREAKFAST';
  if (mins < 11 * 60 + 30) return 'MORNING';
  if (mins < 13 * 60 + 30) return 'LUNCH';
  if (mins < 16 * 60 + 15) return 'AFTERNOON';
  if (mins < 18 * 60 + 15) return 'SUNSET';
  if (mins < 19 * 60 + 15) return 'DINNER';
  return 'EVENING';
}

function isRushHourMinutes(mins) {
  const wrapped = ((Math.round(mins) % 1440) + 1440) % 1440;
  const morningRush = wrapped >= 7 * 60 + 30 && wrapped <= 9 * 60;
  const eveningRush = wrapped >= 17 * 60 && wrapped <= 19 * 60;
  return morningRush || eveningRush;
}

function parseDurationMinutes(item) {
  if (typeof item.durationMinutes === 'number' && item.durationMinutes > 0) {
    return Math.round(item.durationMinutes);
  }
  if (typeof item.recommendedDurationMinutes === 'number' && item.recommendedDurationMinutes > 0) {
    return Math.round(item.recommendedDurationMinutes);
  }
  const str = String(item.duration || '').trim().toLowerCase();
  const minMatch = str.match(/(\d+(?:\.\d+)?)\s*m/);
  if (minMatch) return Math.max(30, Math.round(parseFloat(minMatch[1])));
  const hrMatch = str.match(/(\d+(?:\.\d+)?)/);
  if (hrMatch) return Math.max(30, Math.round(parseFloat(hrMatch[1]) * 60));
  return 90;
}

function hasValidCoords(p) {
  return (
    p &&
    typeof p.lat === 'number' &&
    typeof p.lng === 'number' &&
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    !(p.lat === 0 && p.lng === 0)
  );
}

/**
 * Identifies sit-down restaurants / dining / meal stops (excludes cafes, bars & night markets).
 */
function isMealOrRestaurant(place) {
  if (!place) return false;
  if (place.isAnchor) return false;
  if (place.isMeal === true || place.isHotelMeal === true) return true;
  const slotUpper = String(place.timeSlot || place.bestTimeToVisit || '').toUpperCase();
  const cat = String(place.category || '').toLowerCase();
  const name = String(place.name || place.title || '').toLowerCase();
  const isNightMarketOrBar = /night market|chợ đêm|bar|pub|rooftop|lounge|club|drinks/.test(
    `${cat} ${name}`
  );
  if (isNightMarketOrBar) return false;
  const isRestaurantCat = /(restaurant|dining|eatery|seafood|bistro|bbq|buffet|cuisine)/.test(cat);
  const isDedicatedMealSlot = slotUpper === 'BREAKFAST' || slotUpper === 'LUNCH' || slotUpper === 'DINNER';
  const isNonBreakfastCafe =
    /cafe|cà phê|coffee/.test(`${cat} ${name}`) &&
    !isRestaurantCat &&
    !isDedicatedMealSlot &&
    !/(breakfast|ăn sáng|lunch|dinner|kitchen|noodle)/.test(name);
  if (isNonBreakfastCafe) return false;
  if (isRestaurantCat || /(food|breakfast|bakery)/.test(cat)) {
    return true;
  }
  return /(restaurant|nhà hàng|mì quảng|bánh xèo|phở|bún|hải sản|bistro|quán ăn|cơm niêu|lẩu|nướng|breakfast|ăn sáng)/.test(
    name
  );
}

/**
 * Computes shortest open 1-way TSP path across valid points (used for anti-zig-zag detection).
 */
function computeOptimalPathKm(points = []) {
  const valid = points.filter(hasValidCoords);
  if (valid.length < 2) return 0;
  let best = Infinity;
  for (let startIdx = 0; startIdx < valid.length; startIdx += 1) {
    const startPt = valid[startIdx];
    const rest = valid.filter((_, i) => i !== startIdx);
    const ordered = [startPt, ...orderByNearestNeighbor(rest, startPt)];
    const refined = refineBandWithTwoOpt(ordered, null, null);
    let dist = 0;
    for (let i = 0; i < refined.length - 1; i += 1) {
      dist += calculateHaversineDistance(refined[i], refined[i + 1]);
    }
    if (dist < best) best = dist;
  }
  return Number.isFinite(best) ? best : 0;
}

/**
 * Final safety-net pass: guarantees NO 2 sit-down restaurants ever appear back-to-back.
 * If two restaurants are adjacent (e.g. LUNCH + AFTERNOON), interleaves a non-restaurant stop
 * between them or shifts the second restaurant to DINNER while pulling sightseeing into AFTERNOON.
 */
function sanitizeConsecutiveRestaurants(items = []) {
  if (!Array.isArray(items) || items.length < 2) return items;
  const seq = items.map((it) => ({ ...it }));

  for (let i = 0; i < seq.length - 1; i += 1) {
    if (!isMealOrRestaurant(seq[i]) || !isMealOrRestaurant(seq[i + 1])) continue;
    // Try to find a non-restaurant, non-anchor stop after i+1 to interleave between seq[i] and seq[i+1]
    let swapIdx = -1;
    for (let j = i + 2; j < seq.length; j += 1) {
      if (!isMealOrRestaurant(seq[j]) && !seq[j].isAnchor) {
        swapIdx = j;
        break;
      }
    }
    if (swapIdx !== -1) {
      const nonMeal = seq[swapIdx];
      const secondMeal = seq[i + 1];
      // Swap positions AND assign realistic slots (nonMeal -> AFTERNOON, secondMeal -> DINNER)
      seq[i + 1] = {
        ...nonMeal,
        timeSlot: secondMeal.timeSlot === 'LUNCH' ? 'AFTERNOON' : secondMeal.timeSlot,
      };
      seq[swapIdx] = {
        ...secondMeal,
        timeSlot: 'DINNER',
      };
    } else {
      // No non-restaurant stop after it to interleave: look before index i
      let prevNonMealIdx = -1;
      for (let j = i - 1; j >= 0; j -= 1) {
        if (!isMealOrRestaurant(seq[j]) && !seq[j].isAnchor) {
          prevNonMealIdx = j;
          break;
        }
      }
      if (prevNonMealIdx !== -1 && i === seq.length - 2) {
        // Move second meal to DINNER and drop redundant consecutive meal if there's nowhere to separate
        seq.splice(i + 1, 1);
      } else {
        // Drop redundant back-to-back restaurant
        seq.splice(i + 1, 1);
      }
    }
  }
  return seq;
}

/**
 * Resolves the mandatory daily Start & End Base Hub:
 * 1) User's chosen hotel (stayInfo) if selected
 * 2) City Center if stayInfo was skipped
 */
function resolveBaseHub(stayInfo, city = 'Destination', days = [], cityCenter = null) {
  const cleanCity = String(city || 'Destination').trim() || 'Destination';
  const cityKey = normalizeCityKey(cleanCity);
  const explicitCenter =
    cityCenter &&
    Number.isFinite(Number(cityCenter.lat)) &&
    Number.isFinite(Number(cityCenter.lng)) &&
    !(Number(cityCenter.lat) === 0 && Number(cityCenter.lng) === 0)
      ? { lat: Number(cityCenter.lat), lng: Number(cityCenter.lng) }
      : null;
  const knownCenter = explicitCenter || CITY_CENTER_COORDS[cityKey] || null;

  // Compute centroid of valid items as fallback coordinates if city is not in lookup
  const allValidItems = (days || [])
    .flatMap((d) => (Array.isArray(d.items) ? d.items : []))
    .filter(hasValidCoords);
  const centroid =
    allValidItems.length > 0
      ? {
          lat: Number(
            (allValidItems.reduce((s, p) => s + p.lat, 0) / allValidItems.length).toFixed(4)
          ),
          lng: Number(
            (allValidItems.reduce((s, p) => s + p.lng, 0) / allValidItems.length).toFixed(4)
          ),
        }
      : { lat: 16.0544, lng: 108.2022 };

  const stayLat = Number(stayInfo?.lat ?? stayInfo?.coordinates?.lat);
  const stayLng = Number(stayInfo?.lng ?? stayInfo?.coordinates?.lng);
  const hasStayCoords =
    Number.isFinite(stayLat) &&
    Number.isFinite(stayLng) &&
    !(stayLat === 0 && stayLng === 0);

  if (stayInfo && (stayInfo.name || hasStayCoords)) {
    const isVi = String(stayInfo.language || 'en').toLowerCase() === 'vi';
    return {
      name: String(stayInfo.name || (isVi ? `Khách sạn ${cleanCity}` : `${cleanCity} Hotel`)).trim(),
      address: stayInfo.address || cleanCity,
      lat: hasStayCoords ? stayLat : (knownCenter || centroid).lat,
      lng: hasStayCoords ? stayLng : (knownCenter || centroid).lng,
      isHotel: true,
    };
  }

  const isVi = String(stayInfo?.language || 'en').toLowerCase() === 'vi';
  const centerCoords = knownCenter || centroid;
  return {
    name: isVi ? `Trung tâm ${cleanCity}` : `${cleanCity} City Center`,
    address: isVi ? `Trung tâm ${cleanCity}` : `Central ${cleanCity}`,
    lat: centerCoords.lat,
    lng: centerCoords.lng,
    isHotel: false,
  };
}

function orderByNearestNeighbor(items, anchorCoords = null) {
  if (items.length <= 1) return [...items];

  const remaining = [...items];
  const ordered = [];
  let current = anchorCoords;

  if (hasValidCoords(current)) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i += 1) {
      if (!hasValidCoords(remaining[i])) continue;
      const d = calculateHaversineDistance(current, remaining[i]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const [first] = remaining.splice(bestIdx, 1);
    ordered.push(first);
    current = first;
  } else {
    const [first] = remaining.splice(0, 1);
    ordered.push(first);
    current = first;
  }

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i += 1) {
      if (!hasValidCoords(current) || !hasValidCoords(remaining[i])) continue;
      const d = calculateHaversineDistance(current, remaining[i]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const [next] = remaining.splice(bestIdx, 1);
    ordered.push(next);
    if (hasValidCoords(next)) current = next;
  }

  return ordered;
}

/**
 * 2-opt refinement on a band of >= 3 stops anchored between prevPoint and nextPoint
 * to eliminate zig-zagging / backtracking.
 */
function refineBandWithTwoOpt(items, startAnchor = null, endAnchor = null) {
  if (items.length < 3) return items;
  const route = [...items];

  const legDist = (a, b) =>
    hasValidCoords(a) && hasValidCoords(b) ? calculateHaversineDistance(a, b) : 0;

  const totalCost = (seq) => {
    let total = 0;
    if (startAnchor) total += legDist(startAnchor, seq[0]);
    for (let i = 0; i < seq.length - 1; i += 1) {
      total += legDist(seq[i], seq[i + 1]);
    }
    if (endAnchor) total += legDist(seq[seq.length - 1], endAnchor);
    return total;
  };

  let best = route;
  let bestCost = totalCost(best);
  let improved = true;
  let guard = 0;

  while (improved && guard < 20) {
    improved = false;
    guard += 1;
    for (let i = 0; i < best.length - 1; i += 1) {
      for (let k = i + 1; k < best.length; k += 1) {
        const candidate = [
          ...best.slice(0, i),
          ...best.slice(i, k + 1).reverse(),
          ...best.slice(k + 1),
        ];
        const cost = totalCost(candidate);
        if (cost + 0.05 < bestCost) {
          best = candidate;
          bestCost = cost;
          improved = true;
        }
      }
    }
  }

  return best;
}

function buildTransitLeg(fromPoint, toPoint, departMinutes, isVi = false) {
  if (!hasValidCoords(fromPoint) || !hasValidCoords(toPoint)) {
    return null;
  }
  const legKm = Number(
    calculateHaversineDistance(
      { lat: fromPoint.lat, lng: fromPoint.lng },
      { lat: toPoint.lat, lng: toPoint.lng }
    ).toFixed(2)
  );
  const mode = legKm <= 1.2 ? 'WALKING' : 'DRIVING';
  const baseMins = Math.max(5, Math.round(estimateTransitTime(legKm, mode)));
  const isRushHour = isRushHourMinutes(departMinutes);
  const durationMinutes = mode === 'DRIVING' && isRushHour ? Math.round(baseMins * 1.3) : baseMins;
  const rawFare = mode === 'WALKING'
    ? 0
    : Math.max(15000, Math.round((12000 + legKm * 13500) * (isRushHour ? 1.2 : 1) / 1000) * 1000);
  const transportTip =
    mode === 'WALKING'
      ? isVi
        ? `Đi bộ thư thái ~${durationMinutes} phút qua các tuyến phố lân cận`
        : `Scenic ~${durationMinutes}m walk along nearby streets`
      : isRushHour
      ? isVi
        ? `Giờ cao điểm: đi Grab/Taxi (~${Math.round(rawFare / 1000)}k VND), nên dự phòng thêm 10 phút`
        : `Peak-hour Grab/Taxi (~${Math.round(rawFare / 1000)}k VND); allow extra 10m buffer`
      : isVi
      ? `Đi nhanh Grab/Taxi (~${Math.round(rawFare / 1000)}k VND)`
      : `Quick Grab/Taxi (~${Math.round(rawFare / 1000)}k VND)`;
  return {
    mode,
    distanceKm: legKm,
    distanceMeters: Math.round(legKm * 1000),
    durationMinutes,
    estimatedFareVnd: rawFare,
    transportTip,
    isRushHour,
  };
}

/**
 * Safety-net balancer: ensures no day has a massive pileup (e.g. 7 vs 1)
 * while respecting geographic proximity.
 */
function rebalanceDaysIfSkewed(days = [], tripPace = 'BALANCED', constrainedDayIndices = new Set()) {
  if (!Array.isArray(days) || days.length <= 1) return days;
  const pace = getPaceConfig(tripPace);
  const cloned = days.map((d) => ({
    ...d,
    items: Array.isArray(d.items) ? [...d.items] : [],
  }));

  const eligibleIndices = cloned
    .map((_, i) => i)
    .filter((i) => !constrainedDayIndices.has(i));
  if (eligibleIndices.length <= 1) return cloned;

  const totalEligibleItems = eligibleIndices.reduce((sum, i) => sum + cloned[i].items.length, 0);
  if (totalEligibleItems < eligibleIndices.length * 2) return cloned;

  const hardMaxPerDay = Math.max(pace.maxStops, Math.ceil(totalEligibleItems / eligibleIndices.length) + 1);
  let guard = 0;

  while (guard < 20) {
    guard += 1;
    let maxIdx = eligibleIndices[0];
    let minIdx = eligibleIndices[0];
    for (const i of eligibleIndices) {
      if (cloned[i].items.length > cloned[maxIdx].items.length) maxIdx = i;
      if (cloned[i].items.length < cloned[minIdx].items.length) minIdx = i;
    }

    const diff = cloned[maxIdx].items.length - cloned[minIdx].items.length;
    const exceedsMax = cloned[maxIdx].items.length > hardMaxPerDay;
    if (diff <= 2 && !exceedsMax) break;
    if (cloned[maxIdx].items.length <= 2) break;

    // Pick item from overloaded day closest to target day's centroid (or last non-anchor item)
    const targetItems = cloned[minIdx].items.filter(hasValidCoords);
    const targetCenter =
      targetItems.length > 0
        ? {
            lat: targetItems.reduce((s, p) => s + p.lat, 0) / targetItems.length,
            lng: targetItems.reduce((s, p) => s + p.lng, 0) / targetItems.length,
          }
        : null;

    const sourceItems = cloned[maxIdx].items;
    let pickIdx = sourceItems.length - 1;
    if (targetCenter) {
      let bestDist = Infinity;
      for (let i = 0; i < sourceItems.length; i += 1) {
        if (sourceItems[i].isAnchor) continue;
        if (!hasValidCoords(sourceItems[i])) continue;
        const dist = calculateHaversineDistance(sourceItems[i], targetCenter);
        if (dist < bestDist) {
          bestDist = dist;
          pickIdx = i;
        }
      }
    }

    const [moved] = sourceItems.splice(pickIdx, 1);
    if (moved) {
      cloned[minIdx].items.push(moved);
    }
  }

  return cloned;
}

function optimizeDaysRouteAndSchedule(days = [], options = {}) {
  const isVi = String(options.language || 'en').toLowerCase() === 'vi';
  const pace = getPaceConfig(options.tripPace || 'BALANCED');
  const linkedBookings = options.linkedBookings || null;
  const constrainedDayIndices = new Set();
  if (Array.isArray(days) && days.length > 0) {
    const d1Bounds = computeFlightWindowBounds(linkedBookings, 1, days.length);
    if (d1Bounds.arrivalFloorMins !== null) constrainedDayIndices.add(0);
    const lastBounds = computeFlightWindowBounds(linkedBookings, days.length, days.length);
    if (lastBounds.departureCutoffMins !== null) constrainedDayIndices.add(days.length - 1);
  }
  const balancedInputDays = rebalanceDaysIfSkewed(
    days,
    options.tripPace || 'BALANCED',
    constrainedDayIndices
  );
  const bookedHotel = linkedBookings?.hotelBooking || null;
  const effectiveStayInfo =
    options.stayInfo && (options.stayInfo.name || hasValidCoords(options.stayInfo))
      ? options.stayInfo
      : bookedHotel
      ? {
          name: bookedHotel.hotelName,
          address: bookedHotel.address || bookedHotel.city,
          lat: bookedHotel.lat,
          lng: bookedHotel.lng,
          breakfastIncluded: bookedHotel.breakfastIncluded,
          isBookedHotel: true,
        }
      : options.stayInfo;
  const baseHub = resolveBaseHub(
    { ...(effectiveStayInfo || {}), language: options.language || 'en' },
    options.city,
    balancedInputDays,
    options.cityCenter
  );
  const allAnchors = Array.isArray(options.anchorPoints) ? options.anchorPoints : [];

  return balancedInputDays.map((day, dIdx) => {
    const dayNum = day.dayNumber || day.dayIndex || dIdx + 1;
    const rawItems = Array.isArray(day.items) ? [...day.items] : [];
    const {
      arrivalFlight,
      returnFlight,
      arrivalMins,
      arrivalFloorMins,
      departureMins,
      departureCutoffMins,
    } = computeFlightWindowBounds(linkedBookings, dayNum, balancedInputDays.length, options.city);

    if (arrivalFloorMins !== null) {
      for (let i = rawItems.length - 1; i >= 0; i -= 1) {
        if (rawItems[i].isAnchor || rawItems[i].activityType === 'FLIGHT_ARRIVAL') continue;
        const slot = String(rawItems[i].timeSlot || 'MORNING').toUpperCase();
        if (slot === 'BREAKFAST' && arrivalFloorMins >= 10 * 60) rawItems.splice(i, 1);
        else if (slot === 'MORNING' && arrivalFloorMins >= 12 * 60) rawItems.splice(i, 1);
        else if (slot === 'LUNCH' && arrivalFloorMins >= 14 * 60 + 15) rawItems.splice(i, 1);
        else if (slot === 'AFTERNOON' && arrivalFloorMins >= 17 * 60 + 30) rawItems.splice(i, 1);
        else if (slot === 'SUNSET' && arrivalFloorMins >= 18 * 60 + 30) rawItems.splice(i, 1);
        else if (slot === 'DINNER' && arrivalFloorMins >= 20 * 60 + 45) rawItems.splice(i, 1);
        else if (slot === 'EVENING' && arrivalFloorMins >= 22 * 60) rawItems.splice(i, 1);
      }
    }

    if (departureCutoffMins !== null) {
      for (let i = rawItems.length - 1; i >= 0; i -= 1) {
        if (rawItems[i].isAnchor || rawItems[i].activityType === 'FLIGHT_DEPARTURE') continue;
        const slot = String(rawItems[i].timeSlot || 'MORNING').toUpperCase();
        if ((slot === 'DINNER' || slot === 'EVENING') && departureCutoffMins <= 18 * 60) {
          rawItems.splice(i, 1);
        } else if (slot === 'SUNSET' && departureCutoffMins <= 16 * 60 + 30) {
          rawItems.splice(i, 1);
        } else if (slot === 'AFTERNOON' && departureCutoffMins <= 14 * 60) {
          rawItems.splice(i, 1);
        } else if (slot === 'LUNCH' && departureCutoffMins <= 12 * 60) {
          rawItems.splice(i, 1);
        } else if (slot === 'MORNING' && departureCutoffMins <= 10 * 60) {
          rawItems.splice(i, 1);
        } else if (slot === 'BREAKFAST' && departureCutoffMins <= 8 * 60 + 30) {
          rawItems.splice(i, 1);
        }
      }
    }

    const hotelBreakfastIncluded = Boolean(
      options.hotelBreakfastIncluded === true ||
        effectiveStayInfo?.breakfastIncluded === true ||
        bookedHotel?.breakfastIncluded === true
    );
    const arrivalSkipsHotelBreakfast = arrivalFloorMins !== null && arrivalFloorMins >= 9 * 60 + 30;
    if (hotelBreakfastIncluded && !arrivalSkipsHotelBreakfast) {
      // Remove outside non-hotel BREAKFAST dining entries to avoid double breakfast
      for (let i = rawItems.length - 1; i >= 0; i -= 1) {
        if (
          rawItems[i].timeSlot === 'BREAKFAST' &&
          !rawItems[i].isHotelMeal &&
          !rawItems[i].isAnchor
        ) {
          rawItems.splice(i, 1);
        }
      }
      const hasHotelBreakfast = rawItems.some((it) => it.isHotelMeal || (it.timeSlot === 'BREAKFAST' && it.estimatedCost === 0 && /breakfast at|bữa sáng tại/i.test(String(it.name || ''))));
      if (!hasHotelBreakfast) {
        const mealTitle = isVi ? `Bữa sáng tại ${baseHub.name}` : `Breakfast at ${baseHub.name}`;
        rawItems.unshift({
          id: `hotel-breakfast-d${dayNum}`,
          title: mealTitle,
          name: mealTitle,
          category: 'Dining',
          lat: baseHub.lat,
          lng: baseHub.lng,
          address: baseHub.address || options.city || '',
          timeSlot: 'BREAKFAST',
          bestTimeToVisit: 'BREAKFAST',
          durationMinutes: 45,
          estimatedCost: 0,
          isIndoor: true,
          isMeal: true,
          isHotelMeal: true,
          notes: isVi
            ? 'Bữa sáng miễn phí kèm phòng nghỉ trước giờ tham quan buổi sáng.'
            : 'Complimentary breakfast included with stay before morning tour.',
        });
      }
    }

    // Inject fixed-time anchorPoints for this day if not already included
    const dayAnchors = allAnchors.filter((a) => Number(a.dayNumber || 1) === dayNum);
    for (let aIdx = 0; aIdx < dayAnchors.length; aIdx += 1) {
      const anc = dayAnchors[aIdx];
      const anchorMins = parseClockMinutes(anc.time);
      if (anchorMins === null) continue;
      const alreadyPresent = rawItems.some(
        (it) =>
          it.isAnchor &&
          String(it.name || it.title || '').toLowerCase() === String(anc.title).toLowerCase()
      );
      if (!alreadyPresent) {
        rawItems.push({
          id: `anchor-d${dayNum}-${aIdx + 1}`,
          title: anc.title,
          name: anc.title,
          category: 'Anchor',
          lat: typeof anc.lat === 'number' ? anc.lat : baseHub.lat,
          lng: typeof anc.lng === 'number' ? anc.lng : baseHub.lng,
          timeSlot: inferSlotFromMinutes(anchorMins),
          durationMinutes: Number(anc.durationMinutes) || 60,
          fixedStartMinutes: anchorMins,
          isAnchor: true,
          notes: isVi ? `Điểm hẹn cố định lúc ${anc.time}` : `Fixed anchor point at ${anc.time}`,
        });
      }
    }

    if (rawItems.length === 0 && arrivalMins === null && departureMins === null) {
      return {
        ...day,
        startPoint: baseHub,
        endPoint: baseHub,
        distanceKm: 0,
        items: [],
      };
    }

    // 1. Group stops by chronological timeSlot band and run Haversine Nearest-Neighbor + 2-opt
    //    anchored at baseHub (hotel or city center) to form a closed 1-way loop!
    const bands = new Map();
    for (const item of rawItems) {
      const slot = SLOT_ORDER[item.timeSlot] !== undefined ? item.timeSlot : 'MORNING';
      if (!bands.has(slot)) bands.set(slot, []);
      bands.get(slot).push({ ...item, timeSlot: slot });
    }

    const sortedSlotKeys = Array.from(bands.keys()).sort((a, b) => SLOT_ORDER[a] - SLOT_ORDER[b]);
    const orderedItems = [];
    let currentAnchor = baseHub;

    for (let bIdx = 0; bIdx < sortedSlotKeys.length; bIdx += 1) {
      const slotKey = sortedSlotKeys[bIdx];
      const bandItems = bands.get(slotKey);
      const isLastBand = bIdx === sortedSlotKeys.length - 1;
      const nnOrdered = orderByNearestNeighbor(bandItems, currentAnchor);
      const refined = refineBandWithTwoOpt(
        nnOrdered,
        currentAnchor,
        isLastBand ? baseHub : null
      );
      orderedItems.push(...refined);
      const lastInBand = refined[refined.length - 1];
      if (hasValidCoords(lastInBand)) {
        currentAnchor = lastInBand;
      }
    }

    // Sort anchored items FIRST within the same slot band so regular stops flow cleanly around fixed anchors with zero overlap
    orderedItems.sort((a, b) => {
      const slotDiff = (SLOT_ORDER[a.timeSlot] ?? 0) - (SLOT_ORDER[b.timeSlot] ?? 0);
      if (slotDiff !== 0) return slotDiff;
      const aFixed = typeof a.fixedStartMinutes === 'number';
      const bFixed = typeof b.fixedStartMinutes === 'number';
      if (aFixed && bFixed) return a.fixedStartMinutes - b.fixedStartMinutes;
      if (aFixed !== bFixed) return aFixed ? -1 : 1;
      return 0;
    });

    // Guarantee NO 2 sit-down restaurants ever sit back-to-back on the final daily timeline
    const finalItems = sanitizeConsecutiveRestaurants(orderedItems);

    // 2. Compute sequential clock schedule with mandatory 15-30m rest buffers, rush-hour transit,
    //    and closed-loop Base Hub departure + return legs!
    const firstSlotFloor = finalItems[0]
      ? SLOT_FLOOR_MINUTES[finalItems[0].timeSlot] ?? (8 * 60 + 30)
      : 8 * 60 + 30;
    const baseStartCursor =
      finalItems[0] && typeof finalItems[0].fixedStartMinutes === 'number'
        ? finalItems[0].fixedStartMinutes
        : firstSlotFloor;
    let cursorMins =
      arrivalFloorMins !== null ? Math.max(baseStartCursor, arrivalFloorMins) : baseStartCursor;

    let scheduledItems = finalItems.map((item, idx) => {
      const floor =
        item.timeSlot === 'AFTERNOON'
          ? pace.middayRestFloorMinutes
          : SLOT_FLOOR_MINUTES[item.timeSlot];

      if (typeof item.fixedStartMinutes === 'number') {
        cursorMins = item.fixedStartMinutes;
      } else if (idx > 0 && typeof floor === 'number' && cursorMins < floor) {
        cursorMins = floor;
      }
      if (arrivalFloorMins !== null && !item.isAnchor && cursorMins < arrivalFloorMins) {
        cursorMins = arrivalFloorMins;
      }
      // Keep meal clocks realistic if previous stop finished slightly late/early
      if (!item.isAnchor) {
        if (item.timeSlot === 'LUNCH' && cursorMins < 11 * 60) cursorMins = 11 * 60;
        if (item.timeSlot === 'DINNER' && cursorMins < 17 * 60 + 30) cursorMins = 17 * 60 + 30;
        if (item.timeSlot === 'DINNER' && cursorMins > 21 * 60 + 30) cursorMins = 21 * 60 + 30;
      }

      const rawDurMins = parseDurationMinutes(item);
      const durMins =
        options.tripPace === 'PACKED' && !item.isAnchor
          ? Math.min(rawDurMins, 60)
          : rawDurMins;
      const startMins = cursorMins;
      const endMins = startMins + durMins;

      const bufferMinutes = idx < finalItems.length - 1 ? pace.bufferMinutes : 0;
      const nextItem = finalItems[idx + 1];

      if (nextItem) {
        const leg = buildTransitLeg(item, nextItem, endMins, isVi);
        if (leg) {
          cursorMins = endMins + leg.durationMinutes + bufferMinutes;
        } else {
          cursorMins = endMins + 15 + bufferMinutes;
        }
      }

      const hoursDisplay = Number((durMins / 60).toFixed(1));
      const cleanItem = { ...item };
      delete cleanItem.fixedStartMinutes;
      const stopLat = Number(cleanItem.lat ?? cleanItem.coordinates?.lat ?? baseHub.lat);
      const stopLng = Number(cleanItem.lng ?? cleanItem.coordinates?.lng ?? baseHub.lng);
      const validCoord = Number.isFinite(stopLat) && Number.isFinite(stopLng) && !(stopLat === 0 && stopLng === 0);
      const computedMealType = inferMealType(cleanItem.timeSlot, startMins, cleanItem);

      return {
        ...cleanItem,
        ...(computedMealType ? { mealType: computedMealType, isMeal: true } : {}),
        ...(validCoord
          ? {
              lat: stopLat,
              lng: stopLng,
              coordinates: { lat: stopLat, lng: stopLng },
              location: {
                name: cleanItem.name || cleanItem.title || options.city || 'Stop',
                address: cleanItem.address || options.city || '',
                coordinates: { lat: stopLat, lng: stopLng },
              },
            }
          : {}),
        durationMinutes: durMins,
        duration: `${hoursDisplay}h`,
        bufferMinutes,
        startTime: formatClock(startMins),
        endTime: formatClock(endMins),
        time: formatClock(startMins),
        arrivalTime: formatClock(startMins),
        _startMins: startMins,
        _endMins: endMins,
      };
    });

    // Enforce hard time bounds & meal windows BEFORE computing legs/distances
    const anchorConflicts = [];
    scheduledItems = scheduledItems.filter((st) => {
      if (st.isAnchor) {
        if (arrivalFloorMins !== null && st._startMins < arrivalFloorMins && st.activityType !== 'FLIGHT_ARRIVAL') {
          anchorConflicts.push(
            isVi
              ? `Điểm cố định "${st.title || st.name}" lúc ${st.startTime} diễn ra trước giờ di chuyển từ sân bay (${formatClock(arrivalFloorMins)}).`
              : `Anchor "${st.title || st.name}" at ${st.startTime} is before flight arrival transfer (${formatClock(arrivalFloorMins)}).`
          );
        }
        if (departureCutoffMins !== null && st._endMins > departureCutoffMins && st.activityType !== 'FLIGHT_DEPARTURE') {
          anchorConflicts.push(
            isVi
              ? `Điểm cố định "${st.title || st.name}" kết thúc lúc ${st.endTime}, sau mốc giờ ra sân bay (${formatClock(departureCutoffMins)}).`
              : `Anchor "${st.title || st.name}" ends at ${st.endTime} after airport departure cutoff (${formatClock(departureCutoffMins)}).`
          );
        }
        return true;
      }
      if (arrivalFloorMins !== null && st._startMins < arrivalFloorMins) return false;
      if (arrivalFloorMins !== null && arrivalFloorMins >= 22 * 60 + 30 && st._endMins > 23 * 60 + 45) return false;
      if (st._endMins > 23 * 60 + 55) return false;
      if (departureCutoffMins !== null && st._endMins > departureCutoffMins) return false;
      if (st.timeSlot === 'BREAKFAST' && st._startMins > 10 * 60 + 30) return false;
      if (st.timeSlot === 'LUNCH' && (st._startMins < 11 * 60 || st._startMins > 14 * 60 + 30)) return false;
      if (st.timeSlot === 'DINNER' && (st._startMins < 17 * 60 + 30 || st._startMins > 21 * 60 + 30)) return false;
      return true;
    });

    // Recompute transit legs & day distance totals strictly from surviving sightseeing stops
    let totalTourDistanceKm = 0;
    let totalLoopDistanceKm = 0;
    scheduledItems = scheduledItems.map((st, idx) => {
      const cleaned = { ...st };
      const startM = cleaned._startMins ?? parseClockMinutes(cleaned.startTime) ?? 540;
      const endM = cleaned._endMins ?? parseClockMinutes(cleaned.endTime) ?? (startM + 60);
      delete cleaned._startMins;
      delete cleaned._endMins;
      delete cleaned.transitFromBase;
      delete cleaned.transitToNext;
      delete cleaned.returnToBase;

      const isFirst = idx === 0;
      const isLast = idx === scheduledItems.length - 1;
      if (isFirst) {
        const depLeg = buildTransitLeg(baseHub, cleaned, Math.max(0, startM - 20), isVi);
        if (depLeg) {
          totalLoopDistanceKm += depLeg.distanceKm;
          cleaned.transitFromBase = {
            fromName: baseHub.name,
            isHotel: baseHub.isHotel,
            ...depLeg,
          };
        }
      }
      if (!isLast) {
        const nextStop = scheduledItems[idx + 1];
        const leg = buildTransitLeg(cleaned, nextStop, endM, isVi);
        if (leg) {
          totalTourDistanceKm += leg.distanceKm;
          totalLoopDistanceKm += leg.distanceKm;
          cleaned.transitToNext = leg;
        }
      } else {
        const retLeg = buildTransitLeg(cleaned, baseHub, endM, isVi);
        if (retLeg) {
          totalLoopDistanceKm += retLeg.distanceKm;
          cleaned.returnToBase = {
            toName: baseHub.name,
            isHotel: baseHub.isHotel,
            ...retLeg,
          };
        }
      }
      return cleaned;
    });

    if (arrivalMins !== null && arrivalFlight) {
      const hasArrival = scheduledItems.some((s) => s.activityType === 'FLIGHT_ARRIVAL');
      if (!hasArrival) {
        const destIata = String(arrivalFlight.destination || '').trim().toUpperCase();
        const destAirport = getAirportByIata(destIata);
        const destLabel = destIata || options.city || 'Destination';
        const arrLat = Number.isFinite(Number(arrivalFlight.airportLat ?? destAirport?.lat))
          ? Number(arrivalFlight.airportLat ?? destAirport.lat)
          : baseHub.lat;
        const arrLng = Number.isFinite(Number(arrivalFlight.airportLng ?? destAirport?.lng))
          ? Number(arrivalFlight.airportLng ?? destAirport.lng)
          : baseHub.lng;
        const arrAirportName =
          arrivalFlight.airportName ||
          (destAirport?.name ? `${destAirport.name} (${destAirport.code})` : `${destLabel} Airport Arrival`);

        const transferKm = calculateHaversineDistance({ lat: arrLat, lng: arrLng }, { lat: baseHub.lat, lng: baseHub.lng });
        scheduledItems.unshift({
          id: `flight-arrival-d${dayNum}`,
          activityType: 'FLIGHT_ARRIVAL',
          title: isVi
            ? `Hạ cánh · ${arrivalFlight.airlineName || 'Chuyến bay'} ${arrivalFlight.flightNumber || ''} (${arrivalFlight.origin || ''} → ${destLabel})`.trim()
            : `Arrival · ${arrivalFlight.airlineName || 'Flight'} ${arrivalFlight.flightNumber || ''} (${arrivalFlight.origin || ''} → ${destLabel})`.trim(),
          name: isVi
            ? `Hạ cánh · ${arrivalFlight.airlineName || 'Chuyến bay'} ${arrivalFlight.flightNumber || ''}`.trim()
            : `Arrival · ${arrivalFlight.airlineName || 'Flight'} ${arrivalFlight.flightNumber || ''}`.trim(),
          category: 'Flight',
          pnr: arrivalFlight.pnr || '',
          flightNumber: arrivalFlight.flightNumber || '',
          airlineName: arrivalFlight.airlineName || '',
          origin: arrivalFlight.origin || '',
          destination: destLabel,
          lat: arrLat,
          lng: arrLng,
          coordinates: { lat: arrLat, lng: arrLng },
          location: {
            name: arrAirportName,
            address: arrAirportName,
            coordinates: { lat: arrLat, lng: arrLng },
          },
          timeSlot: inferSlotFromMinutes(arrivalMins),
          startTime: formatClock(arrivalMins),
          endTime: formatClock(Math.min(1439, arrivalMins + 45)),
          time: formatClock(arrivalMins),
          durationMinutes: 45,
          duration: '0.8h',
          estimatedCost: 0,
          isAnchor: true,
          notes: isVi
            ? `Chuyến bay ${arrivalFlight.flightNumber || ''} (${arrivalFlight.pnr ? `Mã ${arrivalFlight.pnr}` : destLabel}) hạ cánh lúc ${formatClock(arrivalMins)} (${arrAirportName}) — ${transferKm >= 1 ? `di chuyển ~${transferKm.toFixed(1)} km về ` : 'về '}${baseHub.name}.`.trim()
            : `Flight ${arrivalFlight.flightNumber || ''} (${arrivalFlight.pnr ? `PNR ${arrivalFlight.pnr}` : destLabel}) lands at ${formatClock(arrivalMins)} (${arrAirportName}) — ${transferKm >= 1 ? `~${transferKm.toFixed(1)} km airport transfer to ` : 'transfer to '}${baseHub.name}.`.trim(),
        });
      }
    }

    if (departureMins !== null && returnFlight) {
      const hasDeparture = scheduledItems.some((s) => s.activityType === 'FLIGHT_DEPARTURE');
      if (!hasDeparture) {
        const origIata = String(returnFlight.origin || '').trim().toUpperCase();
        const depAirport = getAirportByIata(origIata);
        const origLabel = origIata || options.city || 'Origin';
        const depLat = Number.isFinite(Number(returnFlight.airportLat ?? depAirport?.lat))
          ? Number(returnFlight.airportLat ?? depAirport.lat)
          : baseHub.lat;
        const depLng = Number.isFinite(Number(returnFlight.airportLng ?? depAirport?.lng))
          ? Number(returnFlight.airportLng ?? depAirport.lng)
          : baseHub.lng;
        const depAirportName =
          returnFlight.airportName ||
          (depAirport?.name ? `${depAirport.name} (${depAirport.code})` : `${origLabel} Airport Departure`);
        const transferStart = Math.max(0, departureMins - 120);
        scheduledItems.push({
          id: `flight-departure-d${dayNum}`,
          activityType: 'FLIGHT_DEPARTURE',
          title: isVi
            ? `Khởi hành · ${returnFlight.airlineName || 'Chuyến bay'} ${returnFlight.flightNumber || ''} (${origLabel} → ${returnFlight.destination || ''})`.trim()
            : `Departure · ${returnFlight.airlineName || 'Flight'} ${returnFlight.flightNumber || ''} (${origLabel} → ${returnFlight.destination || ''})`.trim(),
          name: isVi
            ? `Khởi hành · ${returnFlight.airlineName || 'Chuyến bay'} ${returnFlight.flightNumber || ''}`.trim()
            : `Departure · ${returnFlight.airlineName || 'Flight'} ${returnFlight.flightNumber || ''}`.trim(),
          category: 'Flight',
          pnr: returnFlight.pnr || '',
          flightNumber: returnFlight.flightNumber || '',
          airlineName: returnFlight.airlineName || '',
          origin: origLabel,
          destination: returnFlight.destination || '',
          lat: depLat,
          lng: depLng,
          coordinates: { lat: depLat, lng: depLng },
          location: {
            name: depAirportName,
            address: depAirportName,
            coordinates: { lat: depLat, lng: depLng },
          },
          timeSlot: inferSlotFromMinutes(transferStart),
          startTime: formatClock(transferStart),
          endTime: formatClock(departureMins),
          time: formatClock(transferStart),
          durationMinutes: 120,
          duration: '2.0h',
          estimatedCost: 0,
          isAnchor: true,
          notes: isVi
            ? `Ra sân bay ${depAirportName} từ ${formatClock(transferStart)} cho chuyến ${returnFlight.flightNumber || 'bay'} (${returnFlight.pnr ? `Mã ${returnFlight.pnr}` : 'làm thủ tục'}).`.trim()
            : `Depart for ${depAirportName} by ${formatClock(transferStart)} for ${returnFlight.flightNumber || 'flight'} (${returnFlight.pnr ? `PNR ${returnFlight.pnr}` : 'boarding'}).`.trim(),
        });
      }
    }

    return {
      ...day,
      startPoint: baseHub,
      endPoint: baseHub,
      distanceKm: Number(totalTourDistanceKm.toFixed(1)),
      closedLoopDistanceKm: Number(totalLoopDistanceKm.toFixed(1)),
      ...(anchorConflicts.length > 0 ? { conflictWarnings: anchorConflicts } : {}),
      items: scheduledItems,
    };
  });
}

module.exports = {
  optimizeDaysRouteAndSchedule,
  resolveBaseHub,
  rebalanceDaysIfSkewed,
  sanitizeConsecutiveRestaurants,
  isMealOrRestaurant,
  computeOptimalPathKm,
  getPaceConfig,
  parseDurationMinutes,
  formatClock,
  isRushHourMinutes,
  extractIsoClockMinutes,
  computeFlightWindowBounds,
  PACE_CONFIG,
};
