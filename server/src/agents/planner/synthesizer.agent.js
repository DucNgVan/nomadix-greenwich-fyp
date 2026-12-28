const { callGeminiJson } = require('./llm.client');
const { PlannerOutputSchema } = require('./schemas');
const { getPaceConfig, resolveBaseHub } = require('./routeOptimizer.agent');
const { getWeekdayForTripDay } = require('./critic.agent');

const PACE_GUIDELINES = {
  RELAXED:
    'RELAXED (Leisure / Family): 4-5 stops/day total including daily meals (BREAKFAST -> 1 scenic MORNING stop -> LUNCH -> unhurried midday rest -> afternoon cafe/museum -> DINNER).',
  BALANCED:
    'BALANCED (Recommended Discovery): 5-7 stops/day total: BREAKFAST (07:30, or eat at hotel if included) -> MORNING sight -> LUNCH local restaurant -> AFTERNOON culture/cafe -> SUNSET viewpoint -> DINNER local restaurant -> optional EVENING walk.',
  PACKED:
    'PACKED (High-Density Explorer): 6-8 stops/day grouped along ONE corridor including all 3 daily meals (BREAKFAST, LUNCH, DINNER).',
};

async function runSynthesizerAgent(state, { llmClient = callGeminiJson } = {}) {
  const { input, candidatePlaces, weatherForecast, budgetPlan, critique, previousDraftSummary } = state;
  const tripPace = String(input.tripPace || 'BALANCED').toUpperCase();
  const pace = getPaceConfig(tripPace);
  const baseHub = resolveBaseHub(input.stayInfo, input.city, [], state.cityCenter || input.cityCoords || null);
  const hotelBreakfastIncluded = Boolean(
    input.hotelBreakfastIncluded === true || input.stayInfo?.breakfastIncluded === true
  );
  const isVi = String(input.language || 'en').toLowerCase() === 'vi';
  const dietary = state.parsedPreferences?.dietaryRestrictions || [];
  const mobility = state.parsedPreferences?.mobilityConstraints || [];

  const dayCalendar = Array.from({ length: input.daysCount }, (_, idx) => ({
    dayNumber: idx + 1,
    weekday: getWeekdayForTripDay(input.startDate, idx + 1) || `Day ${idx + 1}`,
  }));

  const linkedBookings = input.linkedBookings || null;
  const arrivalFlight = linkedBookings?.arrivalFlight || null;
  const returnFlight = linkedBookings?.returnFlight || null;
  const flightWindowNote = [
    arrivalFlight?.arrivalTime
      ? `Day 1 lands around ${arrivalFlight.arrivalTime} (${arrivalFlight.origin || ''} -> ${arrivalFlight.destination || ''}); start Day 1 activities ONLY AFTER landing + 60-90m check-in (omit pre-landing morning/breakfast/lunch slots on Day 1).`
      : '',
    returnFlight?.departureTime
      ? `Final Day ${input.daysCount} flight departs around ${returnFlight.departureTime}; finish Final Day stops at least 120 minutes before departure (omit post-departure dinner/evening stops).`
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const systemPrompt = [
    'You are Nomadix Principal Travel Architect (Synthesizer Agent). Think carefully step-by-step before outputting JSON.',
    'You MUST obey ALL 15 hard engineering constraints:',
    '1. ONLY use verbatim "placeId" values from CANDIDATE_PLACES. Zero invented IDs.',
    '2. INCLUDE EVERY candidate marked mustInclude=true across the itinerary, AND ACTIVELY FILL remaining time slots with additional sightseeing, dining, cafe & evening spots from CANDIDATE_PLACES so every day meets the full pace stop count (NEVER return only the user-selected mustInclude spots!).',
    '3. Zero repeated placeId across days.',
    `4. PACE & BALANCE (${tripPace}): ${PACE_GUIDELINES[tripPace] || PACE_GUIDELINES.BALANCED}`,
    `   Keep stop count strictly within ${pace.minStops}-${pace.maxStops} per day across ALL ${input.daysCount} day(s) (max difference between any two days <= 2).`,
    `5. CLOSED-LOOP GEO-CLUSTERING: Every day begins and ends at BASE_HUB ("${baseHub.name}", lat=${baseHub.lat}, lng=${baseHub.lng}). Cluster one neighborhood/corridor per day and sweep smoothly in ONE geographic sweep with ZERO backtracking/zig-zagging.`,
    '6. OPENING HOURS & CLOSED DAYS: Schedule every place strictly INSIDE its openingHours range and NEVER on its closedDays weekday from DAY_CALENDAR.',
    hotelBreakfastIncluded
      ? `7. 3-MEAL STRUCTURE (HOTEL BREAKFAST INCLUDED at "${baseHub.name}"): Traveler eats breakfast at their hotel (RouteOptimizer auto-adds 07:30 Breakfast at hotel), so schedule ONLY external LUNCH + DINNER sit-down restaurants every day (never AFTERNOON, never two meals back-to-back).`
      : '7. 3-MEAL STRUCTURE (LOCAL BREAKFAST + LUNCH + DINNER): Schedule 1 BREAKFAST dining/coffee spot + 1 LUNCH restaurant + 1 DINNER restaurant EVERY day, always separated by sightseeing/culture stops (never AFTERNOON sit-down meal, never two meals back-to-back).',
    dietary.length > 0
      ? `   CRITICAL DIETARY FILTER (${dietary.join(', ')}): NEVER pick non-compliant restaurants/seafood/meat spots.`
      : '',
    mobility.length > 0
      ? '   CRITICAL ACCESSIBILITY FILTER: Avoid steep stair hikes unless explicitly mustInclude.'
      : '',
    '8. WEATHER SAFETY: On rainy days (isRainy=true), strictly choose indoor places (isIndoor=true).',
    '9. ANCHOR POINTS FIRST: Lock fixed-time ANCHOR_POINTS on their specified day/time and route nearby places around them.',
    flightWindowNote ? `   FLIGHT TIMING CONSTRAINTS: ${flightWindowNote}` : '',
    '10. BUDGET DISCIPLINE: Keep total estimatedCost within budgetPlan.totalBudget.',
    '11. WRITE RICH ACTIONABLE OUTPUT: Give each day a vivid neighborhoodFocus & energyCurve, and give each stop a concrete insiderTip, recommendedOrderOrHighlight, and why-this-slot reason.',
    '12. CRITIC REPAIR PASS: If CRITIC_FEEDBACK_TO_FIX is non-empty, inspect PREVIOUS_DRAFT_SUMMARY and fix EVERY single listed issue cleanly.',
    '13. Output ONLY JSON matching schema: { "tripTitle": string, "days": [{ "dayNumber": number, "theme": string, "neighborhoodFocus": string, "energyCurve": string, "weatherAdvisory": string, "stops": [{ "placeId": string, "timeSlot": "BREAKFAST"|"MORNING"|"LUNCH"|"AFTERNOON"|"SUNSET"|"DINNER"|"EVENING", "duration": string, "durationMinutes": number, "bestTimeToVisit": string, "bestTimeReason": string, "openingHours": string, "insiderTip": string, "recommendedOrderOrHighlight": string, "reservationRequired": boolean, "isOptional": boolean, "estimatedCost": number, "reason": string }] }], "tips": string[] }.',
    isVi
      ? '14. STRICT OUTPUT LANGUAGE (VIETNAMESE ONLY): Write ALL human-readable fields ("tripTitle", "theme", "neighborhoodFocus", "energyCurve", "weatherAdvisory", "bestTimeToVisit", "bestTimeReason", "insiderTip", "recommendedOrderOrHighlight", "reason", "tips") 100% in natural Vietnamese — zero English sentences or labels.'
      : '14. STRICT OUTPUT LANGUAGE (ENGLISH ONLY): Write ALL descriptive fields in natural concise English.',
  ]
    .filter(Boolean)
    .join('\n');

  const compactCandidates = candidatePlaces.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    lat: Number(p.lat.toFixed(4)),
    lng: Number(p.lng.toFixed(4)),
    rating: p.rating,
    rankScore: p.rankScore,
    bestTimeToVisit: p.bestTimeToVisit || undefined,
    bestTimeReason: p.bestTimeReason || undefined,
    openingHours: p.openingHours || undefined,
    closedDays: Array.isArray(p.closedDays) && p.closedDays.length > 0 ? p.closedDays : undefined,
    recommendedDurationMinutes: p.recommendedDurationMinutes || 90,
    estimatedCost: p.estimatedCost,
    isIndoor: p.isIndoor,
    mustInclude: Boolean(p.mustInclude),
    recommendedOrderOrHighlight: p.recommendedOrderOrHighlight || undefined,
    insiderTip: p.insiderTip || undefined,
  }));

  const userPrompt = JSON.stringify({
    request: {
      city: input.city,
      daysCount: input.daysCount,
      tripPace,
      travelMode: input.travelMode,
      travelersCount: input.travelersCount || 1,
      vibes: input.vibes,
      stayInfo: input.stayInfo || null,
      hotelBreakfastIncluded,
      language: isVi ? 'vi' : 'en',
      linkedBookings,
      startDate: input.startDate || null,
      preferencesNote: input.preferencesNote || '',
      parsedPreferences: state.parsedPreferences || null,
    },
    BASE_HUB: baseHub,
    DAY_CALENDAR: dayCalendar,
    ANCHOR_POINTS: input.anchorPoints || [],
    budgetPlan,
    weatherForecast,
    CANDIDATE_PLACES: compactCandidates,
    PREVIOUS_DRAFT_SUMMARY: previousDraftSummary || null,
    CRITIC_FEEDBACK_TO_FIX: critique?.issues || [],
  });

  const rawJson = await llmClient({
    systemPrompt,
    userPrompt,
    timeoutMs: 75000,
    maxOutputTokens: 24576,
    thinkingBudget: 8192,
  });

  return PlannerOutputSchema.parse(rawJson);
}

module.exports = {
  runSynthesizerAgent,
  PACE_GUIDELINES,
};
