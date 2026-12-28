const { PlannerInputSchema } = require('./schemas');
const { callGeminiJson } = require('./llm.client');
const { runScoutAgent } = require('./scout.agent');
const { runWeatherAgent } = require('./weather.agent');
const { runBudgetAgent } = require('./budget.agent');
const { runSynthesizerAgent } = require('./synthesizer.agent');
const { runCriticAgent, isMealOrRestaurant } = require('./critic.agent');
const { optimizeDaysRouteAndSchedule, getPaceConfig, computeFlightWindowBounds } = require('./routeOptimizer.agent');
const { runEnricherAgent } = require('./enricher.agent');
const PlacesService = require('../../services/places.service');
const cacheService = require('../../services/cache.service');

const MAX_CRITIC_ITERATIONS = 4;
const CACHE_TTL_SECONDS = 1800;

function createValidationError(zodError) {
  const err = new Error(
    zodError.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
  );
  err.statusCode = 400;
  err.code = 'VALIDATION_ERROR';
  return err;
}

function buildCacheKey(input) {
  const cityKey = input.city.toLowerCase().replace(/\s+/g, '_');
  const paceKey = String(input.tripPace || 'BALANCED').toLowerCase();
  const vibesKey = [...(input.vibes || [])].sort().join(',').toLowerCase();
  const spotsKey = (input.selectedSpots || [])
    .map((s) => s.id)
    .sort()
    .join(',')
    .slice(0, 80);
  const anchorsKey = (input.anchorPoints || [])
    .map((a) => `${a.dayNumber}@${a.time}:${a.title}`)
    .sort()
    .join('|')
    .slice(0, 60);
  const stayKey = String(input.stayInfo?.name || 'center').toLowerCase().slice(0, 30);
  const bfKey = input.hotelBreakfastIncluded ? 'bf1' : 'bf0';
  const lbKey = [
    input.linkedBookings?.arrivalFlight?.pnr || input.linkedBookings?.arrivalFlight?.bookingId || '',
    input.linkedBookings?.arrivalFlight?.arrivalTime || '',
    input.linkedBookings?.returnFlight?.pnr || input.linkedBookings?.returnFlight?.bookingId || '',
    input.linkedBookings?.returnFlight?.departureTime || '',
    input.linkedBookings?.hotelBooking?.voucherCode || input.linkedBookings?.hotelBooking?.hotelName || '',
  ]
    .join('@')
    .slice(0, 72);
  const startKey = String(input.startDate || '').slice(0, 10);
  const noteKey = String(input.preferencesNote || '').trim().toLowerCase().slice(0, 60);
  const langKey = String(input.language || 'en').toLowerCase() === 'vi' ? 'vi' : 'en';
  return `nomadix:multiagent:v4:${langKey}:${cityKey}:${input.daysCount}:${paceKey}:${input.budgetPerPerson}:${input.travelMode}:${startKey}:${stayKey}:${bfKey}:${lbKey}:${vibesKey}:${spotsKey}:${anchorsKey}:${noteKey}`;
}

function hydrateDaysFromDraft(draft, candidatePlaces, language = 'en') {
  const isVi = String(language || 'en').toLowerCase() === 'vi';
  const placeMap = new Map(candidatePlaces.map((p) => [p.id, p]));
  return (draft.days || []).map((day, dIdx) => ({
    dayNumber: day.dayNumber || dIdx + 1,
    dayIndex: day.dayNumber || dIdx + 1,
    title: day.theme || (isVi ? `Ngày ${day.dayNumber || dIdx + 1}` : `Day ${day.dayNumber || dIdx + 1}`),
    neighborhoodFocus: day.neighborhoodFocus || '',
    energyCurve: day.energyCurve || '',
    weatherAdvisory: day.weatherAdvisory || '',
    items: (day.stops || [])
      .filter((s) => placeMap.has(s.placeId))
      .map((s) => {
        const real = placeMap.get(s.placeId);
        return {
          id: real.id,
          title: real.name,
          name: real.name,
          category: real.category,
          lat: real.lat,
          lng: real.lng,
          address: real.address || '',
          rating: real.rating,
          rankScore: real.rankScore || null,
          image: real.image || null,
          source: real.source || 'LOCAL_DB',
          isIndoor: Boolean(real.isIndoor),
          timeSlot: s.timeSlot || real.bestTimeToVisit || 'MORNING',
          bestTimeToVisit: s.bestTimeToVisit || real.bestTimeToVisit || s.timeSlot || 'MORNING',
          bestTimeReason: s.bestTimeReason || real.bestTimeReason || '',
          openingHours: s.openingHours || real.openingHours || '',
          closedDays: Array.isArray(real.closedDays) ? real.closedDays : [],
          insiderTip: s.insiderTip || real.insiderTip || '',
          recommendedOrderOrHighlight: s.recommendedOrderOrHighlight || real.recommendedOrderOrHighlight || '',
          reservationRequired: Boolean(s.reservationRequired ?? real.reservationRequired),
          isOptional: Boolean(s.isOptional),
          duration: s.duration || real.suggestedDuration || '1.5h',
          durationMinutes: s.durationMinutes || real.recommendedDurationMinutes || 90,
          estimatedCost:
            typeof s.estimatedCost === 'number' ? s.estimatedCost : real.estimatedCost,
          notes: s.reason || real.bestTimeReason || '',
        };
      }),
  }));
}

async function buildAlgorithmicFallback(state, trace, enrichOptions = {}) {
  const placesService = new PlacesService();
  const pace = getPaceConfig(state.input.tripPace || 'BALANCED');
  const daysTotal = Math.max(1, Number(state.input.daysCount || 1));
  const hotelBreakfastIncluded = Boolean(
    state.input.hotelBreakfastIncluded === true || state.input.stayInfo?.breakfastIncluded === true
  );
  const allCandidates = Array.isArray(state.candidatePlaces) ? state.candidatePlaces : [];
  const diningPool = allCandidates.filter((c) => isMealOrRestaurant(c));
  const breakfastPool = diningPool.filter(
    (c) => String(c.bestTimeToVisit || '').toUpperCase() === 'BREAKFAST'
  );
  const lunchPool = diningPool.filter((c) => {
    const bt = String(c.bestTimeToVisit || '').toUpperCase();
    return bt === 'LUNCH' || (!bt && !breakfastPool.includes(c));
  });
  const dinnerPool = diningPool.filter((c) => {
    const bt = String(c.bestTimeToVisit || '').toUpperCase();
    return bt === 'DINNER';
  });
  const hasDedicatedMealPools =
    diningPool.length >= daysTotal * 2 && (breakfastPool.length > 0 || lunchPool.length > 0 || dinnerPool.length > 0);

  const isViMain = String(state.input?.language || 'en').toLowerCase() === 'vi';
  let days;
  if (hasDedicatedMealPools) {
    const usedIds = new Set();
    const pickNext = (poolList, fallbackPool = []) => {
      for (const p of [...poolList, ...fallbackPool]) {
        if (p && !usedIds.has(p.id)) {
          usedIds.add(p.id);
          return p;
        }
      }
      return null;
    };

    const sortMustFirst = (list) => [
      ...list.filter((c) => Boolean(c.mustInclude)),
      ...list.filter((c) => !c.mustInclude),
    ];
    const nonMealPool = sortMustFirst(allCandidates.filter((c) => !isMealOrRestaurant(c)));
    const mustNonMeals = nonMealPool.filter((c) => Boolean(c.mustInclude));
    const sortedBreakfast = sortMustFirst(breakfastPool);
    const sortedLunch = sortMustFirst(lunchPool);
    const sortedDinner = sortMustFirst(dinnerPool);
    const sortedDining = sortMustFirst(diningPool);

    const mapFallbackStop = (item, timeSlot) => ({
      id: item.id,
      title: item.name || item.title,
      name: item.name || item.title,
      category: item.category || 'Sights',
      lat: item.lat,
      lng: item.lng,
      address: item.address || '',
      rating: item.rating || 4.5,
      image: item.image || null,
      isIndoor: Boolean(item.isIndoor),
      timeSlot,
      bestTimeToVisit: item.bestTimeToVisit || timeSlot,
      bestTimeReason: item.bestTimeReason || '',
      openingHours: item.openingHours || '',
      closedDays: Array.isArray(item.closedDays) ? item.closedDays : [],
      insiderTip: item.insiderTip || '',
      recommendedOrderOrHighlight: item.recommendedOrderOrHighlight || '',
      duration: timeSlot === 'BREAKFAST' ? '0.8h' : item.suggestedDuration || '1.5h',
      durationMinutes: timeSlot === 'BREAKFAST' ? 50 : item.recommendedDurationMinutes || 90,
      estimatedCost: item.estimatedCost ?? 100000,
      notes: isViMain
        ? 'Tối ưu theo cụm địa lý khép kín một chiều.'
        : 'Geographically clustered into a balanced 1-way loop.',
    });

    const nonDinnerDining = sortedDining.filter(
      (c) => String(c.bestTimeToVisit || '').toUpperCase() !== 'DINNER'
    );
    days = Array.from({ length: daysTotal }, (_, dIdx) => {
      const dayNumber = dIdx + 1;
      const { arrivalFloorMins, departureCutoffMins } = computeFlightWindowBounds(
        state.input.linkedBookings,
        dayNumber,
        daysTotal
      );
      const dayItems = [];
      const skipBreakfast = arrivalFloorMins !== null && arrivalFloorMins >= 10 * 60;
      const skipMorning = arrivalFloorMins !== null && arrivalFloorMins >= 12 * 60;
      const skipLunch =
        (arrivalFloorMins !== null && arrivalFloorMins >= 14 * 60 + 15) ||
        (departureCutoffMins !== null && departureCutoffMins <= 11 * 60 + 30);
      const skipAfternoon = departureCutoffMins !== null && departureCutoffMins <= 13 * 60 + 30;
      const skipSunset = departureCutoffMins !== null && departureCutoffMins <= 15 * 60 + 30;
      const skipDinner = departureCutoffMins !== null && departureCutoffMins <= 17 * 60 + 30;

      if (!hotelBreakfastIncluded && !skipBreakfast) {
        const bf = pickNext(sortedBreakfast, nonDinnerDining.length > 0 ? nonDinnerDining : sortedDining);
        if (bf) dayItems.push(mapFallbackStop(bf, 'BREAKFAST'));
      }
      if (!skipMorning) {
        const m1 = pickNext(
          mustNonMeals,
          nonMealPool.filter((c) => c.bestTimeToVisit === 'MORNING'),
        ) || pickNext(nonMealPool);
        if (m1) dayItems.push(mapFallbackStop(m1, 'MORNING'));
      }
      if (!skipLunch) {
        const ln = pickNext(sortedLunch, nonDinnerDining.length > 0 ? nonDinnerDining : sortedDining);
        if (ln) dayItems.push(mapFallbackStop(ln, 'LUNCH'));
      }
      if (!skipAfternoon) {
        const aft = pickNext(
          mustNonMeals,
          nonMealPool.filter((c) => c.bestTimeToVisit === 'AFTERNOON'),
        ) || pickNext(nonMealPool);
        if (aft) dayItems.push(mapFallbackStop(aft, 'AFTERNOON'));
      }
      if (!skipSunset) {
        const sun = pickNext(
          mustNonMeals,
          nonMealPool.filter((c) => c.bestTimeToVisit === 'SUNSET'),
        ) || pickNext(nonMealPool);
        if (sun) dayItems.push(mapFallbackStop(sun, 'SUNSET'));
      }
      if (!skipDinner) {
        const dn = pickNext(sortedDinner, sortedDining);
        if (dn) dayItems.push(mapFallbackStop(dn, 'DINNER'));
      }
      return {
        dayNumber,
        dayIndex: dayNumber,
        title: isViMain
          ? `Ngày ${dayNumber} • Lịch trình ${state.input.city}`
          : `Day ${dayNumber} • ${state.input.city} Route`,
        items: dayItems.slice(0, pace.targetStops),
      };
    });
  } else {
    const maxStops = Math.min(allCandidates.length, daysTotal * pace.targetStops);
    const chosen = allCandidates.slice(0, Math.max(1, maxStops));
    const clustered = placesService.clusterPlacesIntoDays(chosen, daysTotal);
    const rawDays = clustered?.days;
    const clusteredDays = Array.isArray(rawDays)
      ? rawDays
      : rawDays && typeof rawDays === 'object'
      ? Object.keys(rawDays)
          .sort((a, b) => Number(a) - Number(b))
          .map((dayNum) => ({
            dayNumber: Number(dayNum),
            items: Array.isArray(rawDays[dayNum]) ? rawDays[dayNum] : [],
          }))
          .filter((d) => d.items.length > 0)
      : [];
    const slots = ['MORNING', 'LUNCH', 'AFTERNOON', 'SUNSET', 'DINNER', 'EVENING'];
    const isViFallback = String(state.input?.language || 'en').toLowerCase() === 'vi';

    days = clusteredDays.map((d, dIdx) => ({
      dayNumber: d.dayNumber || dIdx + 1,
      dayIndex: d.dayNumber || dIdx + 1,
      title: isViFallback
        ? `Ngày ${d.dayNumber || dIdx + 1} • Lịch trình ${state.input.city}`
        : `Day ${d.dayNumber || dIdx + 1} • ${state.input.city} Route`,
      items: (d.items || []).map((item, sIdx) => ({
        id: item.id,
        title: item.name || item.title,
        name: item.name || item.title,
        category: item.category || 'Sights',
        lat: item.lat,
        lng: item.lng,
        address: item.address || '',
        rating: item.rating || 4.5,
        image: item.image || null,
        isIndoor: Boolean(item.isIndoor),
        timeSlot: item.bestTimeToVisit || slots[sIdx % slots.length],
        bestTimeToVisit: item.bestTimeToVisit || slots[sIdx % slots.length],
        bestTimeReason: item.bestTimeReason || '',
        openingHours: item.openingHours || '',
        closedDays: Array.isArray(item.closedDays) ? item.closedDays : [],
        insiderTip: item.insiderTip || '',
        recommendedOrderOrHighlight: item.recommendedOrderOrHighlight || '',
        duration: item.suggestedDuration || '1.5h',
        durationMinutes: item.recommendedDurationMinutes || 90,
        estimatedCost: item.estimatedCost ?? 100000,
        notes: isViFallback
          ? 'Tối ưu theo cụm địa lý khép kín một chiều.'
          : 'Geographically clustered into a balanced 1-way loop.',
      })),
    }));
  }

  const isVi = String(state.input?.language || 'en').toLowerCase() === 'vi';
  const optimizedFallbackDays = optimizeDaysRouteAndSchedule(days, {
    city: state.input.city,
    tripPace: state.input.tripPace || 'BALANCED',
    stayInfo: state.input.stayInfo,
    hotelBreakfastIncluded,
    linkedBookings: state.input.linkedBookings || null,
    anchorPoints: state.input.anchorPoints || [],
    cityCenter: state.cityCenter || state.input.cityCoords || null,
    language: state.input?.language || 'en',
  });

  const enriched = await runEnricherAgent(
    {
      ...state,
      days: optimizedFallbackDays,
    },
    enrichOptions
  );

  const totalEstimatedCost = enriched.days.reduce(
    (sum, day) => sum + day.items.reduce((s, it) => s + (Number(it.estimatedCost) || 0), 0),
    0
  );

  const critique = {
    passed: true,
    issues: [],
    totalEstimatedCost,
  };

  return {
    source: 'ALGORITHMIC_FALLBACK',
    tripTitle: isVi
      ? `${state.input.city} ${state.input.daysCount} ngày thông minh`
      : `${state.input.city} ${state.input.daysCount}-Day Smart Route`,
    city: state.input.city,
    daysCount: state.input.daysCount,
    tripPace: state.input.tripPace || 'BALANCED',
    budgetPlan: state.budgetPlan,
    weatherForecast: state.weatherForecast,
    days: enriched.days,
    survivalKit: enriched.survivalKit,
    packingItems: enriched.packingItems,
    tips: [
      isVi
        ? 'Các điểm dừng được cân bằng theo ngày theo vòng khép kín một chiều từ nơi lưu trú.'
        : 'Stops are balanced across days and grouped into closed 1-way loops starting and ending at your base hub.',
      enriched.survivalKit?.transportGuide,
    ].filter(Boolean),
    critique,
    aiAgentMeta: {
      source: 'ALGORITHMIC_FALLBACK',
      critiquePassed: true,
      iterations: trace.length,
      budgetPlan: state.budgetPlan,
      survivalKit: enriched.survivalKit,
      trace,
    },
    trace,
  };
}

async function runMultiAgentPlanner(rawInput, options = {}) {
  const parsed = PlannerInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw createValidationError(parsed.error);
  }
  const input = parsed.data;
  const isVi = String(input.language || 'en').toLowerCase() === 'vi';
  const hasActiveLinkedBookings = Boolean(
    input.linkedBookings?.arrivalFlight ||
      input.linkedBookings?.returnFlight ||
      input.linkedBookings?.hotelBooking
  );
  const shouldUseCache = !options.bypassCache && !hasActiveLinkedBookings;
  const cacheKey = buildCacheKey(input);
  const emitStage = (info) => {
    if (typeof options.onStageUpdate === 'function') {
      try {
        options.onStageUpdate(info);
      } catch (_) {}
    }
  };

  if (shouldUseCache) {
    try {
      const cached = await cacheService.get(cacheKey);
      if (cached && Array.isArray(cached.days) && cached.days.length > 0) {
        emitStage({ stage: 'COMPLETED', label: 'Loaded optimized itinerary', progressPct: 100 });
        return { ...cached, cached: true };
      }
    } catch (_) {}
  }

  const trace = [];
  const state = {
    input,
    candidatePlaces: [],
    weatherForecast: [],
    budgetPlan: null,
    critique: null,
    previousDraftSummary: null,
  };

  const enrichLlmClient =
    options.enrichLlmClient ||
    (!options.llmClient && process.env.GEMINI_API_KEY && process.env.NODE_ENV !== 'test'
      ? callGeminiJson
      : null);

  // STAGE 1: Parallel Specialist Research (Scout + Weather + Budget)
  emitStage({
    stage: 'SCOUT_RESEARCH',
    label: isVi
      ? `Đang quét địa điểm chuẩn GPS, thời tiết & ngân sách cho ${input.city}...`
      : `Scouting verified places, weather & itemized budget for ${input.city}...`,
    progressPct: 18,
  });

  const scoutFn = options.scoutFn || ((s) => runScoutAgent(s));
  const weatherFn = options.weatherFn || ((s) => runWeatherAgent(s));
  const budgetFn = options.budgetFn || ((s) => runBudgetAgent(s));

  const [places, weather, budget] = await Promise.all([
    scoutFn(state),
    weatherFn(state),
    Promise.resolve(budgetFn(state)),
  ]);

  state.candidatePlaces = Array.isArray(places) ? places : [];
  state.weatherForecast = Array.isArray(weather) ? weather : [];
  state.budgetPlan = budget;

  trace.push({
    step: 'PARALLEL_RESEARCH',
    agents: ['ScoutAgent', 'WeatherAgent', 'BudgetAgent'],
    placesFound: state.candidatePlaces.length,
    weatherDays: state.weatherForecast.length,
    tripPace: input.tripPace,
    dailyBudgetCap: budget?.dailyActivityAndFoodCap || 0,
  });

  if (state.candidatePlaces.length === 0) {
    return buildAlgorithmicFallback(state, trace, { llmClient: enrichLlmClient });
  }

  // STAGE 2: Synthesizer + Strict 15-Rule Critic Auto-Repair Loop (up to 4 iterations)
  const llmClient = options.llmClient || callGeminiJson;
  let bestDraft = null;
  let bestCritique = null;
  let iterationsUsed = 0;

  try {
    for (let attempt = 1; attempt <= MAX_CRITIC_ITERATIONS; attempt += 1) {
      iterationsUsed = attempt;
      emitStage({
        stage: `SYNTH_CRITIC_V${attempt}`,
        label: isVi
          ? attempt === 1
            ? 'Đang sắp xếp khung giờ mở cửa & tuyến đường thông minh...'
            : `Kiểm tra chéo vòng ${attempt}/${MAX_CRITIC_ITERATIONS}: tinh chỉnh quy tắc...`
          : attempt === 1
          ? 'Deep-thinking schedule sequencing across time windows & corridors...'
          : `Critic auto-repair pass ${attempt}/${MAX_CRITIC_ITERATIONS}: resolving rule checks...`,
        progressPct: Math.min(76, 32 + attempt * 11),
        iteration: attempt,
      });

      const draft = await runSynthesizerAgent(state, { llmClient });
      const critique = runCriticAgent(state, draft);
      state.critique = critique;
      state.previousDraftSummary = (draft.days || []).map((d) => ({
        dayNumber: d.dayNumber,
        stops: (d.stops || []).map((s) => `${s.placeId}@${s.timeSlot}`),
      }));

      if (
        !bestDraft ||
        critique.passed ||
        critique.issues.length < (bestCritique?.issues?.length ?? Infinity)
      ) {
        bestDraft = draft;
        bestCritique = critique;
      }

      trace.push({
        step: `SYNTH_CRITIC_V${attempt}`,
        agents: ['SynthesizerAgent', 'CriticAgent'],
        passed: critique.passed,
        issues: critique.issues,
        totalEstimatedCost: critique.totalEstimatedCost,
        ...(draft._llmMeta ? { llmMeta: draft._llmMeta } : {}),
      });

      if (critique.passed) break;
    }
  } catch (err) {
    trace.push({
      step: 'FALLBACK_HAC',
      reason: err.message || 'LLM unavailable',
    });
    return buildAlgorithmicFallback(state, trace, { llmClient: enrichLlmClient });
  }

  // STAGE 3: Grounded Hydration + Closed-Loop Geo-Route, Clock & Fare Optimization
  emitStage({
    stage: 'ROUTE_CLOCK_OPTIMIZED',
    label: isVi
      ? 'Đang tính tuyến một chiều khép kín, thời gian nghỉ & cước di chuyển...'
      : 'Computing 1-way closed-loop geo route, buffers & local transit fares...',
    progressPct: 84,
    iteration: iterationsUsed,
  });

  const hydratedDays = hydrateDaysFromDraft(bestDraft, state.candidatePlaces, input.language || 'en');
  const nonEmptyStops = hydratedDays.reduce((acc, d) => acc + d.items.length, 0);
  if (nonEmptyStops === 0) {
    trace.push({ step: 'FALLBACK_HAC', reason: 'Zero valid grounded stops after hydration' });
    return buildAlgorithmicFallback(state, trace, { llmClient: enrichLlmClient });
  }

  const optimizedDays = optimizeDaysRouteAndSchedule(hydratedDays, {
    city: input.city,
    tripPace: input.tripPace,
    stayInfo: input.stayInfo,
    hotelBreakfastIncluded: Boolean(
      input.hotelBreakfastIncluded === true || input.stayInfo?.breakfastIncluded === true
    ),
    linkedBookings: input.linkedBookings || null,
    anchorPoints: input.anchorPoints || [],
    cityCenter: state.cityCenter || input.cityCoords || null,
    language: input.language || 'en',
  });
  trace.push({
    step: 'ROUTE_CLOCK_OPTIMIZED',
    agents: ['RouteOptimizerAgent'],
    baseHub:
      optimizedDays[0]?.startPoint?.name ||
      (isVi ? `Trung tâm ${input.city}` : `${input.city} City Center`),
    totalDistanceKm: Number(
      optimizedDays.reduce((sum, d) => sum + (Number(d.distanceKm) || 0), 0).toFixed(1)
    ),
  });

  // STAGE 4: Concierge Enrichment (Indoor Rainy Backups, Survival Kit, Insider Tips & Packing List)
  emitStage({
    stage: 'CONCIERGE_ENRICHMENT',
    label: isVi
      ? 'Đang hoàn thiện phương án tránh mưa, cẩm nang & hành lý...'
      : 'Synthesizing indoor rain backups, local survival kit & packing checklist...',
    progressPct: 94,
    iteration: iterationsUsed,
  });

  const enriched = await runEnricherAgent(
    {
      ...state,
      days: optimizedDays,
    },
    { llmClient: enrichLlmClient }
  );
  trace.push({
    step: 'CONCIERGE_ENRICHMENT',
    agents: ['EnricherAgent'],
    packingCount: enriched.packingItems.length,
  });

  const result = {
    source: 'MULTI_AGENT_AI',
    tripTitle: bestDraft.tripTitle,
    city: input.city,
    daysCount: input.daysCount,
    tripPace: input.tripPace,
    budgetPlan: state.budgetPlan,
    weatherForecast: state.weatherForecast,
    days: enriched.days,
    survivalKit: enriched.survivalKit,
    packingItems: enriched.packingItems,
    tips: bestDraft.tips || [],
    critique: bestCritique,
    aiAgentMeta: {
      source: 'MULTI_AGENT_AI',
      critiquePassed: Boolean(bestCritique?.passed),
      iterations: iterationsUsed,
      budgetPlan: state.budgetPlan,
      survivalKit: enriched.survivalKit,
      trace,
    },
    trace,
    cached: false,
  };

  if (shouldUseCache) {
    try {
      await cacheService.set(cacheKey, result, CACHE_TTL_SECONDS);
    } catch (_) {}
  }

  emitStage({
    stage: 'COMPLETED',
    label: isVi ? 'Lịch trình AI đã sẵn sàng!' : 'Perfectionist AI travel plan ready!',
    progressPct: 100,
    iteration: iterationsUsed,
  });

  return result;
}

module.exports = {
  runMultiAgentPlanner,
  buildCacheKey,
  MAX_CRITIC_ITERATIONS,
};
