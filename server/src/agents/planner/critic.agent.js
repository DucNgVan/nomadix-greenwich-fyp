const { calculateHaversineDistance } = require('../../utils/geo.util');
const {
  parseDurationMinutes,
  getPaceConfig,
  isMealOrRestaurant,
  computeOptimalPathKm,
  computeFlightWindowBounds,
} = require('./routeOptimizer.agent');
const { parsePreferencesConstraints, isUnbrandedGenericVenue } = require('./scout.agent');
const { MAX_CITY_RADIUS_KM } = require('./discovery.agent');

const MAX_LEG_DISTANCE_KM = 35;
const MAX_DAILY_DURATION_MINUTES = 660;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const SLOT_PROBE_MINUTES = {
  BREAKFAST: 7 * 60 + 45,  // 07:45
  MORNING: 9 * 60 + 30,    // 09:30
  LUNCH: 12 * 60 + 30,     // 12:30
  AFTERNOON: 14 * 60 + 45, // 14:45
  SUNSET: 17 * 60 + 15,    // 17:15
  DINNER: 19 * 60,         // 19:00
  EVENING: 20 * 60 + 30,   // 20:30
};

function getWeekdayForTripDay(startDateStr, dayNumber) {
  if (!startDateStr) return null;
  const m = String(startDateStr).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(dt.getTime())) return null;
  dt.setUTCDate(dt.getUTCDate() + Math.max(0, Number(dayNumber || 1) - 1));
  return WEEKDAYS[dt.getUTCDay()];
}

function parseOpeningWindows(openingHoursStr) {
  const raw = String(openingHoursStr || '').trim();
  if (!raw || /24\s*h|always|daily\s*all/i.test(raw)) return [];
  const regex = /(\d{1,2}):(\d{2})\s*[-–to]+\s*(\d{1,2}):(\d{2})/gi;
  const windows = [];
  let match;
  while ((match = regex.exec(raw)) !== null) {
    const startMins = Number(match[1]) * 60 + Number(match[2]);
    let endMins = Number(match[3]) * 60 + Number(match[4]);
    if (endMins <= startMins) endMins += 1440; // overnight venue
    windows.push({ startMins, endMins });
  }
  return windows;
}

function isSlotWithinOpeningWindows(slotName, windows) {
  if (!Array.isArray(windows) || windows.length === 0) return true;
  const probe = SLOT_PROBE_MINUTES[String(slotName || '').toUpperCase()];
  if (typeof probe !== 'number') return true;
  return windows.some((w) => {
    const probeAlt = probe + 1440;
    return (probe >= w.startMins && probe <= w.endMins) || (probeAlt >= w.startMins && probeAlt <= w.endMins);
  });
}

function checkDietaryViolation(place, dietaryRestrictions = []) {
  if (!Array.isArray(dietaryRestrictions) || dietaryRestrictions.length === 0) return null;
  if (!isMealOrRestaurant(place)) return null;
  const hay = `${place.name || ''} ${place.category || ''} ${place.recommendedOrderOrHighlight || ''}`.toLowerCase();
  if (/(vegetarian|vegan|chay|tofu|plant[- ]based)/i.test(hay)) return null;

  if (
    (dietaryRestrictions.includes('vegetarian') || dietaryRestrictions.includes('no_seafood')) &&
    /(seafood|hải sản|hai san|crab|lobster|oyster|shrimp|tôm|cua|ghẹ|ốc|fisherman)/i.test(hay)
  ) {
    return `seafood/non-compliant venue "${place.name}" violates dietary restriction`;
  }

  if (
    dietaryRestrictions.includes('vegetarian') &&
    /(steak|bbq|grill|pork|beef|chicken|lẩu bò|thịt nướng|bún chả|cơm tấm|bún bò|heo quay|vịt)/i.test(hay)
  ) {
    return `meat-centric venue "${place.name}" violates vegetarian restriction`;
  }

  if (
    (dietaryRestrictions.includes('halal') || dietaryRestrictions.includes('no_pork')) &&
    /(pork|thịt heo|heo quay|bún chả|sườn|bacon|ham)/i.test(hay)
  ) {
    return `pork dish/venue "${place.name}" violates halal/no-pork restriction`;
  }

  return null;
}

function runCriticAgent(state, draft) {
  const issues = [];
  const candidates = Array.isArray(state.candidatePlaces) ? state.candidatePlaces : [];
  const placeMap = new Map(candidates.map((p) => [p.id, p]));
  const hasIndoorOption = candidates.some((p) => p.isIndoor);
  const weatherByDay = new Map((state.weatherForecast || []).map((w) => [w.dayNumber, w]));
  const usedIds = new Set();
  const tripPace = String(state.input?.tripPace || 'BALANCED').toUpperCase();
  const pace = getPaceConfig(tripPace);
  const maxDailyDuration = pace.maxDailyMinutes || MAX_DAILY_DURATION_MINUTES;

  const parsedPrefs =
    state.parsedPreferences || parsePreferencesConstraints(state.input?.preferencesNote || '');
  const dietaryRestrictions = parsedPrefs?.dietaryRestrictions || [];
  const cityCenter = state.cityCenter || state.input?.cityCoords || null;
  const hasCityCenter =
    cityCenter &&
    typeof cityCenter.lat === 'number' &&
    typeof cityCenter.lng === 'number' &&
    Number.isFinite(cityCenter.lat) &&
    Number.isFinite(cityCenter.lng) &&
    !(cityCenter.lat === 0 && cityCenter.lng === 0);

  if (!draft || !Array.isArray(draft.days)) {
    return { passed: false, issues: ['Draft itinerary is missing days array.'], totalEstimatedCost: 0 };
  }

  if (draft.days.length !== state.input.daysCount) {
    issues.push(`Expected ${state.input.daysCount} day(s), got ${draft.days.length}.`);
  }

  const daysTotal = Math.max(1, Number(state.input?.daysCount || 1));
  const hasExplicitBreakfastPref = typeof state.input?.hotelBreakfastIncluded === 'boolean';
  const hotelBreakfastIncluded = Boolean(
    state.input?.hotelBreakfastIncluded === true || state.input?.stayInfo?.breakfastIncluded === true
  );
  const compliantMeals = candidates.filter(
    (c) => isMealOrRestaurant(c) && !checkDietaryViolation(c, dietaryRestrictions)
  );
  const breakfastPoolCount = compliantMeals.filter(
    (c) => String(c.bestTimeToVisit || '').toUpperCase() === 'BREAKFAST'
  ).length;
  const lunchPoolCount = compliantMeals.filter((c) => {
    const bt = String(c.bestTimeToVisit || '').toUpperCase();
    return bt !== 'BREAKFAST' && bt !== 'DINNER';
  }).length;
  const dinnerPoolCount = compliantMeals.filter((c) => {
    const bt = String(c.bestTimeToVisit || '').toUpperCase();
    return bt !== 'BREAKFAST' && bt !== 'LUNCH';
  }).length;
  const enforceBreakfastSlot = hasExplicitBreakfastPref && !hotelBreakfastIncluded && breakfastPoolCount >= daysTotal;
  const enforceLunchSlot = hasExplicitBreakfastPref && lunchPoolCount >= daysTotal;
  const enforceDinnerSlot = hasExplicitBreakfastPref && dinnerPoolCount >= daysTotal;

  let totalCost = 0;
  const dayStopCounts = [];

  for (const day of draft.days) {
    const weather = weatherByDay.get(day.dayNumber);
    const weekday = getWeekdayForTripDay(state.input?.startDate, day.dayNumber);
    const { arrivalFloorMins, departureCutoffMins } = computeFlightWindowBounds(
      state.input?.linkedBookings,
      day.dayNumber,
      daysTotal
    );
    const isFlightConstrainedDay = arrivalFloorMins !== null || departureCutoffMins !== null;
    const stops = Array.isArray(day.stops) ? day.stops : [];
    dayStopCounts.push({ dayNumber: day.dayNumber, count: stops.length });

    let prevPlace = null;
    let prevWasMeal = false;
    let dayDurationMinutes = 0;
    let dayMealCount = 0;
    let hasBreakfast = false;
    let hasLunch = false;
    let hasDinner = false;
    let dayActualRouteKm = 0;
    const validDayPoints = [];

    // Rule 8a: Pace maximum stops cap per day
    if (stops.length > pace.maxStops) {
      issues.push(
        `Day ${day.dayNumber}: Has ${stops.length} stops, exceeding ${tripPace} pace max (${pace.maxStops} stops/day). Move excess stops to another day.`
      );
    }

    // Rule 8b: Prevent lonely 1-stop days when a real multi-option candidate pool exists
    const effectiveMinStops = isFlightConstrainedDay ? 1 : tripPace === 'PACKED' ? 3 : 2;
    const hasEnoughForMin = candidates.length >= (state.input.daysCount || 1) * effectiveMinStops + 2;
    if (hasEnoughForMin && stops.length < effectiveMinStops) {
      issues.push(
        `Day ${day.dayNumber}: Only ${stops.length} stop(s), below ${tripPace} minimum (${effectiveMinStops} stops/day). Rebalance stops across days.`
      );
    }

    for (const stop of stops) {
      const realPlace = placeMap.get(stop.placeId);

      // Rule 1: Zero hallucinated places
      if (!realPlace) {
        issues.push(
          `Day ${day.dayNumber}: Hallucinated placeId "${stop.placeId}" is not in CANDIDATE_PLACES.`
        );
        continue;
      }

      // Rule 2: Zero duplicate stops
      if (usedIds.has(stop.placeId)) {
        issues.push(`Day ${day.dayNumber}: Duplicate placeId "${stop.placeId}" (${realPlace.name}).`);
      }
      usedIds.add(stop.placeId);

      totalCost +=
        typeof stop.estimatedCost === 'number'
          ? stop.estimatedCost
          : Number(realPlace.estimatedCost || 0);

      dayDurationMinutes += parseDurationMinutes({
        durationMinutes: stop.durationMinutes,
        duration: stop.duration,
        recommendedDurationMinutes: realPlace.recommendedDurationMinutes,
      });

      const hasCoords =
        typeof realPlace.lat === 'number' &&
        typeof realPlace.lng === 'number' &&
        Number.isFinite(realPlace.lat) &&
        Number.isFinite(realPlace.lng) &&
        !(realPlace.lat === 0 && realPlace.lng === 0);

      if (hasCoords) {
        validDayPoints.push({ lat: realPlace.lat, lng: realPlace.lng, name: realPlace.name });
      }

      // Rule 14: Destination bounding radius guard (<= 45km from cityCenter)
      if (hasCoords && hasCityCenter) {
        const distFromCity = calculateHaversineDistance(cityCenter, {
          lat: realPlace.lat,
          lng: realPlace.lng,
        });
        if (distFromCity > MAX_CITY_RADIUS_KM) {
          issues.push(
            `Day ${day.dayNumber}: "${realPlace.name}" is ${distFromCity.toFixed(1)}km outside ${state.input.city} center (max ${MAX_CITY_RADIUS_KM}km). Replace with an in-city stop.`
          );
        }
      }

      // Rule 3: Geographic proximity guard (<= 35km between consecutive stops)
      if (
        prevPlace &&
        typeof prevPlace.lat === 'number' &&
        typeof prevPlace.lng === 'number' &&
        hasCoords
      ) {
        const km = calculateHaversineDistance(
          { lat: prevPlace.lat, lng: prevPlace.lng },
          { lat: realPlace.lat, lng: realPlace.lng }
        );
        dayActualRouteKm += km;
        if (km > MAX_LEG_DISTANCE_KM) {
          issues.push(
            `Day ${day.dayNumber}: "${prevPlace.name}" to "${realPlace.name}" is ${km.toFixed(
              1
            )}km apart (max ${MAX_LEG_DISTANCE_KM}km).`
          );
        }
      }

      // Rule 10 & 15: Dining discipline (3 meals: BREAKFAST, LUNCH, DINNER) & dietary restriction compliance
      const slotUpper = String(stop.timeSlot || '').toUpperCase();
      if (slotUpper === 'BREAKFAST') hasBreakfast = true;
      if (slotUpper === 'LUNCH') hasLunch = true;
      if (slotUpper === 'DINNER') hasDinner = true;
      const currentIsMeal = isMealOrRestaurant(realPlace);
      if (currentIsMeal) {
        dayMealCount += 1;
        if (prevWasMeal && prevPlace) {
          issues.push(
            `Day ${day.dayNumber}: Consecutive restaurant/dining stops ("${prevPlace.name}" -> "${realPlace.name}") are not allowed. Separate meals with sightseeing/culture/nature stops.`
          );
        }
        if (slotUpper === 'AFTERNOON') {
          issues.push(
            `Day ${day.dayNumber}: Sit-down restaurant "${realPlace.name}" should be scheduled in BREAKFAST, LUNCH or DINNER, not AFTERNOON.`
          );
        }
        const dietaryIssue = checkDietaryViolation(realPlace, dietaryRestrictions);
        if (dietaryIssue) {
          issues.push(`Day ${day.dayNumber}: Dietary rule violation — ${dietaryIssue}.`);
        }
        if (isUnbrandedGenericVenue(realPlace.name)) {
          issues.push(
            `Day ${day.dayNumber}: "${realPlace.name}" is an unbranded/generic dining name. Replace with a verified Google Maps branded high-rated venue (rating >= 4.2).`
          );
        }
      }
      prevWasMeal = currentIsMeal;
      prevPlace = realPlace;

      // Rule 4: Weather safety guard on rainy days
      if (weather?.isRainy && !realPlace.isIndoor && hasIndoorOption) {
        issues.push(
          `Day ${day.dayNumber} is rainy (${weather.condition}): replace outdoor stop "${realPlace.name}" with an indoor option.`
        );
      }

      // Rule 5: Best time-slot alignment guard
      const bestSlot = String(realPlace.bestTimeToVisit || '').toUpperCase();
      const chosenSlot = String(stop.timeSlot || '').toUpperCase();
      if (bestSlot === 'EVENING' && chosenSlot === 'MORNING') {
        issues.push(
          `Day ${day.dayNumber}: "${realPlace.name}" is best visited in EVENING, move out of MORNING time slot.`
        );
      }

      // Rule 13: Opening-hours window compatibility guard
      const openingStr = stop.openingHours || realPlace.openingHours || '';
      const windows = parseOpeningWindows(openingStr);
      if (windows.length > 0 && !isSlotWithinOpeningWindows(chosenSlot, windows)) {
        issues.push(
          `Day ${day.dayNumber}: "${realPlace.name}" is outside opening hours (${openingStr}) during ${chosenSlot}. Move to a matching timeSlot.`
        );
      }

      // Rule 9: Closed-day guard based on trip startDate weekday
      const closedList =
        Array.isArray(stop.closedDays) && stop.closedDays.length > 0
          ? stop.closedDays
          : Array.isArray(realPlace.closedDays)
          ? realPlace.closedDays
          : [];
      if (
        weekday &&
        closedList.some((cd) => String(cd || '').trim().toLowerCase() === weekday.toLowerCase())
      ) {
        issues.push(
          `Day ${day.dayNumber} (${weekday}): "${realPlace.name}" is closed on ${weekday}. Move to another day or replace it.`
        );
      }
    }

    const dayNeedsBreakfast =
      enforceBreakfastSlot &&
      !(arrivalFloorMins !== null && arrivalFloorMins >= 10 * 60);
    const dayNeedsLunch =
      enforceLunchSlot &&
      !(arrivalFloorMins !== null && arrivalFloorMins >= 14 * 60 + 15) &&
      !(departureCutoffMins !== null && departureCutoffMins <= 11 * 60 + 30);
    const dayNeedsDinner =
      enforceDinnerSlot &&
      !(arrivalFloorMins !== null && arrivalFloorMins >= 20 * 60 + 30) &&
      !(departureCutoffMins !== null && departureCutoffMins <= 17 * 60 + 30);

    if (dayMealCount > 3) {
      issues.push(
        `Day ${day.dayNumber}: Too many dining stops (${dayMealCount} > max 3: 1 BREAKFAST + 1 LUNCH + 1 DINNER). Replace extra dining stops with attractions.`
      );
    }
    if (dayNeedsBreakfast && !hasBreakfast) {
      issues.push(
        `Day ${day.dayNumber}: Missing BREAKFAST dining stop (hotel breakfast not included). Add a local BREAKFAST place before MORNING.`
      );
    }
    if (dayNeedsLunch && !hasLunch) {
      issues.push(
        `Day ${day.dayNumber}: Missing LUNCH dining stop. Add a midday LUNCH restaurant.`
      );
    }
    if (dayNeedsDinner && !hasDinner) {
      issues.push(
        `Day ${day.dayNumber}: Missing DINNER dining stop. Add an evening DINNER restaurant.`
      );
    }

    // Rule 11: Cross-band Anti-Zig-Zag / Backtracking guard
    if (validDayPoints.length >= 4 && dayActualRouteKm > 0) {
      const optimalKm = computeOptimalPathKm(validDayPoints);
      if (optimalKm > 0 && dayActualRouteKm > optimalKm * 1.25 && dayActualRouteKm - optimalKm >= 1.0) {
        issues.push(
          `Day ${day.dayNumber}: Route zig-zag / backtracking detected (${dayActualRouteKm.toFixed(
            1
          )}km vs optimal 1-way sweep ${optimalKm.toFixed(
            1
          )}km). Reorder stops along a single geographic direction.`
        );
      }
    }

    // Rule 6: Realistic daily pacing guard (<= pace maxDailyMinutes)
    if (dayDurationMinutes > maxDailyDuration) {
      issues.push(
        `Day ${day.dayNumber}: Schedule is overpacked (${dayDurationMinutes} minutes > max ${maxDailyDuration} minutes). Reduce stops or duration.`
      );
    }
  }

  // Rule 12: Must-Include Spot 100% Inclusion Guarantee (up to total capacity)
  const capacityCap = (state.input?.daysCount || 1) * pace.maxStops;
  const mustIncludeSpots = candidates.filter((c) => c.mustInclude).slice(0, capacityCap);
  for (const mustSpot of mustIncludeSpots) {
    if (!usedIds.has(mustSpot.id)) {
      issues.push(
        `Missing user-selected mustInclude stop "${mustSpot.name}" (placeId "${mustSpot.id}"). Include it in the appropriate day and corridor.`
      );
    }
  }

  // Rule 8c: Cross-day balance guard
  if (dayStopCounts.length > 1) {
    const counts = dayStopCounts.map((d) => d.count);
    const maxCount = Math.max(...counts);
    const minCount = Math.min(...counts);
    if (maxCount - minCount > 2) {
      issues.push(
        `Severe day imbalance detected (max ${maxCount} stops vs min ${minCount} stops). Distribute stops evenly across all ${dayStopCounts.length} days (difference <= 2).`
      );
    }
  }

  // Rule 7: Budget guard (<= 110% of totalBudget when budget > 0)
  const budgetCap = Number(state.budgetPlan?.totalBudget || 0);
  if (budgetCap > 0 && totalCost > budgetCap * 1.1) {
    issues.push(
      `Total estimated cost ${totalCost} exceeds budget ${budgetCap} (max allowed ${Math.round(
        budgetCap * 1.1
      )}).`
    );
  }

  return {
    passed: issues.length === 0,
    issues,
    totalEstimatedCost: totalCost,
  };
}

module.exports = {
  runCriticAgent,
  getWeekdayForTripDay,
  isMealOrRestaurant,
  parseOpeningWindows,
  isSlotWithinOpeningWindows,
  checkDietaryViolation,
  MAX_LEG_DISTANCE_KM,
  MAX_DAILY_DURATION_MINUTES,
};
