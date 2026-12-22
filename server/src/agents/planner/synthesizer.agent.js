const { callGeminiJson } = require('./llm.client');
const { PlannerOutputSchema } = require('./schemas');
const { getPaceConfig, resolveBaseHub } = require('./routeOptimizer.agent');
const { getWeekdayForTripDay } = require('./critic.agent');

const PACE_GUIDELINES = {
  RELAXED:
    'RELAXED (Leisure / Family): 2-3 main activities/day (max 4 stops/day total). 1 scenic morning stop + unhurried midday rest (12:30-14:30) + relaxing afternoon cafe/museum + pleasant evening stroll/dinner.',
  BALANCED:
    'BALANCED (Recommended Discovery): 3-4 main activities/day (max 5 stops/day total). Ideal structure: MORNING sight -> LUNCH local restaurant -> AFTERNOON culture/cafe -> SUNSET viewpoint -> DINNER/EVENING highlight. Leave 20m buffers.',
  PACKED:
    'PACKED (High-Density Explorer): 5-6 stops/day grouped along ONE geographical corridor/axis with quick 35-60m visits and minimal transit.',
};

async function runSynthesizerAgent(state, { llmClient = callGeminiJson } = {}) {
  const { input, candidatePlaces, weatherForecast, budgetPlan, critique, previousDraftSummary } = state;
  const tripPace = String(input.tripPace || 'BALANCED').toUpperCase();
  const pace = getPaceConfig(tripPace);
  const baseHub = resolveBaseHub(input.stayInfo, input.city, [], state.cityCenter || input.cityCoords || null);
  const dietary = state.parsedPreferences?.dietaryRestrictions || [];
  const mobility = state.parsedPreferences?.mobilityConstraints || [];

  const dayCalendar = Array.from({ length: input.daysCount }, (_, idx) => ({
    dayNumber: idx + 1,
    weekday: getWeekdayForTripDay(input.startDate, idx + 1) || `Day ${idx + 1}`,
  }));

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
    '7. MEAL & DIETARY DISCIPLINE: Place sit-down restaurants strictly in LUNCH or DINNER (never AFTERNOON, never two meals back-to-back).',
    dietary.length > 0
      ? `   CRITICAL DIETARY FILTER (${dietary.join(', ')}): NEVER pick non-compliant restaurants/seafood/meat spots.`
      : '',
    mobility.length > 0
      ? '   CRITICAL ACCESSIBILITY FILTER: Avoid steep stair hikes unless explicitly mustInclude.'
      : '',
    '8. WEATHER SAFETY: On rainy days (isRainy=true), strictly choose indoor places (isIndoor=true).',
    '9. ANCHOR POINTS FIRST: Lock fixed-time ANCHOR_POINTS on their specified day/time and route nearby places around them.',
    '10. BUDGET DISCIPLINE: Keep total estimatedCost within budgetPlan.totalBudget.',
    '11. WRITE RICH ACTIONABLE OUTPUT: Give each day a vivid neighborhoodFocus & energyCurve, and give each stop a concrete insiderTip, recommendedOrderOrHighlight, and why-this-slot reason.',
    '12. CRITIC REPAIR PASS: If CRITIC_FEEDBACK_TO_FIX is non-empty, inspect PREVIOUS_DRAFT_SUMMARY and fix EVERY single listed issue cleanly.',
    '13. Output ONLY JSON matching schema: { "tripTitle": string, "days": [{ "dayNumber": number, "theme": string, "neighborhoodFocus": string, "energyCurve": string, "weatherAdvisory": string, "stops": [{ "placeId": string, "timeSlot": "MORNING"|"LUNCH"|"AFTERNOON"|"SUNSET"|"DINNER"|"EVENING", "duration": string, "durationMinutes": number, "bestTimeToVisit": string, "bestTimeReason": string, "openingHours": string, "insiderTip": string, "recommendedOrderOrHighlight": string, "reservationRequired": boolean, "isOptional": boolean, "estimatedCost": number, "reason": string }] }], "tips": string[] }.',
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
