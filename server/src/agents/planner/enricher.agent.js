const { callGeminiJson } = require('./llm.client');
const { calculateHaversineDistance } = require('../../utils/geo.util');

function pickUnusedIndoorFallback(item, dayUsedIds, candidatePlaces = []) {
  if (!item || item.isIndoor || item.isAnchor) return null;
  const indoorPool = candidatePlaces.filter(
    (c) => c && c.isIndoor && c.id !== item.id && !dayUsedIds.has(c.id)
  );
  if (indoorPool.length === 0) {
    const anyIndoor = candidatePlaces.filter((c) => c && c.isIndoor && c.id !== item.id);
    if (anyIndoor.length === 0) return null;
    indoorPool.push(...anyIndoor);
  }

  let best = indoorPool[0];
  let bestDist = Infinity;
  if (typeof item.lat === 'number' && typeof item.lng === 'number') {
    for (const cand of indoorPool) {
      if (typeof cand.lat !== 'number' || typeof cand.lng !== 'number') continue;
      const dist = calculateHaversineDistance(
        { lat: item.lat, lng: item.lng },
        { lat: cand.lat, lng: cand.lng }
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = cand;
      }
    }
  }

  return {
    id: best.id,
    name: best.name,
    category: best.category || 'Indoor Culture',
    address: best.address || '',
    isIndoor: true,
    reason: best.bestTimeReason || `Covered indoor alternative near ${item.name} if rain starts.`,
  };
}

function buildDeterministicEnrichment(state) {
  const { input = {}, candidatePlaces = [], weatherForecast = [], days = [] } = state;
  const city = input.city || 'your destination';
  const vibes = Array.isArray(input.vibes) ? input.vibes.join(' ').toLowerCase() : '';
  const hasRain = weatherForecast.some((w) => w.isRainy);
  const usedIdsGlobal = new Set(
    days.flatMap((d) => (d.items || []).map((it) => it.id).filter(Boolean))
  );

  const enrichedDays = days.map((day, idx) => {
    const w = weatherForecast[idx] || {};
    const items = (day.items || []).map((item) => {
      const fallback = item.rainyFallback || pickUnusedIndoorFallback(item, usedIdsGlobal, candidatePlaces);
      const defaultHighlight =
        item.recommendedOrderOrHighlight ||
        (String(item.category || '').toLowerCase().includes('food')
          ? `Chef signature specialty at ${item.name}`
          : `Primary photo spot & heritage highlights at ${item.name}`);
      const defaultTip =
        item.insiderTip ||
        item.bestTimeReason ||
        `Arrive right at ${item.startTime || 'scheduled start'} for smoother entry and comfortable lighting.`;

      return {
        ...item,
        openingHours: item.openingHours || '08:00-21:00',
        recommendedOrderOrHighlight: defaultHighlight,
        insiderTip: defaultTip,
        ...(fallback ? { rainyFallback: fallback } : {}),
      };
    });

    const pacingSummary = `${items.length} stops · ~${day.distanceKm || 0} km route`;
    const weatherAdvisory =
      day.weatherAdvisory ||
      w.clothingAdvice ||
      (w.isRainy
        ? 'Rain risk expected: indoor backup alternatives pre-assigned on outdoor stops.'
        : 'Comfortable visibility; follow scheduled hydration and midday rest buffers.');

    return {
      ...day,
      pacingSummary,
      weatherAdvisory,
      items,
    };
  });

  const packingSet = new Map();
  const addPack = (title, category) => {
    if (!packingSet.has(title)) packingSet.set(title, { title, category });
  };
  addPack('Comfortable cushioned walking shoes', 'Footwear');
  addPack('Power bank (10,000mAh+) & universal adapter', 'Electronics');
  addPack('SPF 50+ sunscreen & polarized sunglasses', 'Outdoor Care');
  addPack('Offline map cache & ID / passport digital copy', 'Documents');
  if (hasRain) {
    addPack('Compact foldable umbrella / lightweight rain poncho', 'Weather');
  }
  if (/beach|nature/.test(vibes)) {
    addPack('Quick-dry towel & waterproof phone pouch', 'Beach & Nature');
  }
  if (/culture|museum|temple|pagoda/i.test(vibes + JSON.stringify(enrichedDays))) {
    addPack('Modest shoulder/knee-covering scarf or layer for temples', 'Culture Etiquette');
  }

  const bookingDeadlines = [];
  for (const d of enrichedDays) {
    for (const it of d.items || []) {
      if (it.reservationRequired || /ba na|show|museum|fine dining/i.test(it.name || '')) {
        bookingDeadlines.push(`Book entry/table in advance for ${it.name} (Day ${d.dayNumber})`);
      }
    }
  }

  const survivalKit = {
    transportGuide: `Use official ride-hailing apps (Grab / Green SM / local metro pass) calibrated for ${city}; confirm license plate before boarding.`,
    connectivityAndPayment: `Keep 500k–1M VND (or local equivalent small bills) for street vendors & temples alongside contactless card / QR Pay.`,
    scamAndSafetyAlerts: [
      'Always confirm dish or souvenir pricing before ordering at unmarked stalls.',
      'Use official metered taxis or in-app quotes instead of unsolicited station drivers.',
    ],
    etiquetteTips: [
      'Remove hats/shoes when entering sacred halls and keep voices low indoors.',
    ],
    bookingDeadlines:
      bookingDeadlines.length > 0
        ? bookingDeadlines.slice(0, 5)
        : [`Confirm time-slotted tickets at major ${city} landmarks 24–48h before Day 1.`],
  };

  return {
    days: enrichedDays,
    survivalKit,
    packingItems: Array.from(packingSet.values()),
  };
}

async function runEnricherAgent(state, { llmClient = null } = {}) {
  const base = buildDeterministicEnrichment(state);
  const canCallLlm = typeof llmClient === 'function';

  if (!canCallLlm) {
    return base;
  }

  try {
    const { input = {} } = state;
    const systemPrompt = [
      'You are Nomadix Senior Destination Concierge Agent.',
      `Create hyper-practical local survival intelligence, stop insider tips, signature dish/photo picks, and weather-smart packing items for a ${input.daysCount}-day ${input.tripPace || 'BALANCED'} trip in ${input.city}.`,
      `Traveler notes: "${input.preferencesNote || 'None'}".`,
      'Return ONLY JSON: { "survivalKit": { "transportGuide": string, "connectivityAndPayment": string, "scamAndSafetyAlerts": string[], "etiquetteTips": string[], "bookingDeadlines": string[] }, "packingItems": [{ "title": string, "category": string }], "stopUpdates": [{ "id": string, "insiderTip": string, "recommendedOrderOrHighlight": string, "reservationRequired": boolean }] }.',
    ].join('\n');

    const compactStops = base.days.flatMap((d) =>
      (d.items || []).map((it) => ({
        dayNumber: d.dayNumber,
        id: it.id,
        name: it.name,
        category: it.category,
        startTime: it.startTime,
        isIndoor: it.isIndoor,
      }))
    );

    const raw = await llmClient({
      systemPrompt,
      userPrompt: JSON.stringify({
        city: input.city,
        daysCount: input.daysCount,
        weather: state.weatherForecast || [],
        stops: compactStops,
      }),
      timeoutMs: 60000,
      maxOutputTokens: 16384,
      thinkingBudget: 4096,
    });

    const stopMap = new Map(
      (Array.isArray(raw?.stopUpdates) ? raw.stopUpdates : []).map((u) => [u.id, u])
    );

    const mergedDays = base.days.map((d) => ({
      ...d,
      items: (d.items || []).map((it) => {
        const up = stopMap.get(it.id);
        if (!up) return it;
        return {
          ...it,
          insiderTip: up.insiderTip || it.insiderTip,
          recommendedOrderOrHighlight: up.recommendedOrderOrHighlight || it.recommendedOrderOrHighlight,
          reservationRequired:
            typeof up.reservationRequired === 'boolean'
              ? up.reservationRequired
              : Boolean(it.reservationRequired),
        };
      }),
    }));

    const sk = raw?.survivalKit || {};
    const mergedSurvivalKit = {
      transportGuide: sk.transportGuide || base.survivalKit.transportGuide,
      connectivityAndPayment: sk.connectivityAndPayment || base.survivalKit.connectivityAndPayment,
      scamAndSafetyAlerts:
        Array.isArray(sk.scamAndSafetyAlerts) && sk.scamAndSafetyAlerts.length > 0
          ? sk.scamAndSafetyAlerts
          : base.survivalKit.scamAndSafetyAlerts,
      etiquetteTips:
        Array.isArray(sk.etiquetteTips) && sk.etiquetteTips.length > 0
          ? sk.etiquetteTips
          : base.survivalKit.etiquetteTips,
      bookingDeadlines:
        Array.isArray(sk.bookingDeadlines) && sk.bookingDeadlines.length > 0
          ? sk.bookingDeadlines
          : base.survivalKit.bookingDeadlines,
    };

    const mergedPacking =
      Array.isArray(raw?.packingItems) && raw.packingItems.length >= 3
        ? raw.packingItems
        : base.packingItems;

    return {
      days: mergedDays,
      survivalKit: mergedSurvivalKit,
      packingItems: mergedPacking,
    };
  } catch (_) {
    return base;
  }
}

module.exports = {
  runEnricherAgent,
  buildDeterministicEnrichment,
  pickUnusedIndoorFallback,
};
