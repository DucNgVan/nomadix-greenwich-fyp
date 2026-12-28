const { callGeminiJson } = require('./llm.client');
const { calculateHaversineDistance } = require('../../utils/geo.util');

const MAX_CITY_RADIUS_KM = 45;

function slugify(str) {
  return String(str || 'spot')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
}

async function geocodeWithMapbox(placeName, city, cityCenter = null, language = 'en') {
  const token = process.env.MAPBOX_ACCESS_TOKEN;
  if (!token || !placeName) return null;
  try {
    const q = encodeURIComponent(`${placeName}, ${city}`);
    const langParam = String(language || 'en').toLowerCase() === 'vi' ? 'vi' : 'en';
    const proximityParam =
      cityCenter && Number.isFinite(Number(cityCenter.lat)) && Number.isFinite(Number(cityCenter.lng))
        ? `&proximity=${encodeURIComponent(`${Number(cityCenter.lng)},${Number(cityCenter.lat)}`)}`
        : '';
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${q}.json?limit=1&language=${langParam}${proximityParam}&access_token=${encodeURIComponent(
      token
    )}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    if (typeof timer.unref === 'function') timer.unref();
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const data = await res.json();
      const feat = data?.features?.[0];
      if (Array.isArray(feat?.center) && feat.center.length === 2) {
        return {
          lng: Number(feat.center[0]),
          lat: Number(feat.center[1]),
          address: feat.place_name || '',
        };
      }
    } finally {
      clearTimeout(timer);
    }
  } catch (_) {}
  return null;
}

const VALID_BEST_TIMES = new Set(['BREAKFAST', 'MORNING', 'LUNCH', 'AFTERNOON', 'SUNSET', 'DINNER', 'EVENING']);

function normalizeBestTime(raw) {
  const upper = String(raw || 'MORNING').trim().toUpperCase();
  if (VALID_BEST_TIMES.has(upper)) return upper;
  if (/BREAKFAST|BRUNCH|MORNING_FOOD/.test(upper)) return 'BREAKFAST';
  if (/NIGHT|LATE|FIRE|BAR|MARKET/.test(upper)) return 'EVENING';
  if (/SUNSET|GOLDEN/.test(upper)) return 'SUNSET';
  if (/LUNCH|NOON|MIDDAY/.test(upper)) return 'LUNCH';
  if (/DINNER/.test(upper)) return 'DINNER';
  if (/AFTERNOON/.test(upper)) return 'AFTERNOON';
  return 'MORNING';
}

function isWithinCityBounds(lat, lng, cityCenter, maxKm = MAX_CITY_RADIUS_KM) {
  if (
    !cityCenter ||
    !Number.isFinite(Number(cityCenter.lat)) ||
    !Number.isFinite(Number(cityCenter.lng))
  ) {
    return true;
  }
  const distKm = calculateHaversineDistance(
    { lat: Number(cityCenter.lat), lng: Number(cityCenter.lng) },
    { lat: Number(lat), lng: Number(lng) }
  );
  return distKm <= maxKm;
}

async function runDiscoveryAgent(state, { llmClient = callGeminiJson, geocodeFn = geocodeWithMapbox } = {}) {
  const {
    city,
    daysCount = 3,
    tripPace = 'BALANCED',
    vibes = ['Sights', 'Food'],
    preferencesNote = '',
    language = 'en',
  } = state.input;
  const isVi = String(language || 'en').toLowerCase() === 'vi';
  const cityCenter = state.cityCenter || state.input?.cityCoords || null;
  const targetCount = Math.min(36, Math.max(16, daysCount * 7));
  const minIndoor = Math.max(4, Math.ceil(daysCount * 1.5));

  const systemPrompt = [
    'You are Nomadix Senior Open-World Travel Discovery & Ranking Agent.',
    `Search and discover ${targetCount} REAL, authentic, verifiable places INSIDE or near ${city} (STRICTLY within 45km of city center).`,
    'Ensure complete role coverage across EVERY part of a traveler day:',
    '- Dedicated authentic local BREAKFAST & morning dining/coffee spots (`bestTimeToVisit: "BREAKFAST"`, open from 06:30–08:30) plus morning outdoor landmarks & beaches.',
    `- At least ${minIndoor} shaded INDOOR venues (museums, galleries, temples/covered markets, specialty cafes) tagged isIndoor=true for hot midday hours & rainy backups.`,
    '- Dedicated sit-down LUNCH & DINNER restaurants matching traveler dietary preferences (so every day has Breakfast, Lunch, and Dinner options without repeating).',
    '- Golden-hour sunset bridges/riversides & vibrant EVENING walking streets/night markets.',
    'STRICT RULE FOR PREFERENCES NOTE: If preferencesNote specifies dietary needs (e.g. vegetarian, no seafood, halal) or mobility (avoid steep stairs / elderly friendly), ONLY suggest compliant restaurants and accessible venues.',
    'STRICT GOOGLE MAPS BRANDED VENUE REQUIREMENT: Every place, cafe, and restaurant MUST be a real, named, established Google Maps venue with high rating (4.3+ stars and strong reviews). NEVER invent generic/unbranded placeholder names like "Central Kitchen", "Traditional Eatery", "Morning Bakery Stall", "Lantern Bistro", or "Street Food House". Prefer iconic local culinary brands (e.g. Phở Bát Đàn, Bún Chả Hương Liên, Chả Cá Thăng Long, Quán Ăn Ngon) when planning in Vietnam/Asia/worldwide.',
    'For EVERY place provide accurate GPS (lat, lng), openingHours ("07:30-11:30, 13:30-17:00" or "08:00-22:00"), closedDays ([] or weekday names), realistic recommendedDurationMinutes (30-240), bestTimeToVisit, bestTimeReason, insiderTip, recommendedOrderOrHighlight (signature dish or photo spot), reservationRequired boolean, rankScore (1.0-10.0), estimatedCost in VND, and isIndoor boolean.',
    isVi
      ? 'STRICT VIETNAMESE OUTPUT RULE: The traveler uses Vietnamese. You MUST write "address", "bestTimeReason", "insiderTip", "recommendedOrderOrHighlight", and "closedDays" (e.g. ["Thứ Hai"] or []) in natural, accurate Vietnamese with ZERO English explanations.'
      : 'LANGUAGE RULE: Write "bestTimeReason", "insiderTip", "recommendedOrderOrHighlight", "address", and "closedDays" (e.g. ["Monday"] or []) in natural English.',
    'Return ONLY JSON: { "places": [{ "name": string, "category": "Sights"|"Food"|"Nature"|"Adventure"|"Drinks"|"Culture"|"Museum", "address": string, "lat": number, "lng": number, "rating": number, "rankScore": number, "bestTimeToVisit": "BREAKFAST"|"MORNING"|"LUNCH"|"AFTERNOON"|"SUNSET"|"DINNER"|"EVENING", "bestTimeReason": string, "openingHours": string, "closedDays": string[], "insiderTip": string, "recommendedOrderOrHighlight": string, "reservationRequired": boolean, "recommendedDurationMinutes": number, "estimatedCost": number, "isIndoor": boolean }] }.',
  ].join('\n');

  const userPrompt = JSON.stringify({
    city,
    daysCount,
    tripPace,
    vibes,
    preferencesNote,
    language: isVi ? 'vi' : 'en',
    cityCenter,
    alreadySelectedByUser: (state.input.selectedSpots || []).map((s) => s.name),
  });

  const raw = await llmClient({
    systemPrompt,
    userPrompt,
    enableSearchGrounding: true,
    timeoutMs: 65000,
    maxOutputTokens: 20480,
    thinkingBudget: 6144,
  });

  const list = Array.isArray(raw?.places) ? raw.places : Array.isArray(raw) ? raw : [];
  const normalized = [];

  for (let idx = 0; idx < list.length; idx += 1) {
    const item = list[idx];
    if (!item || !item.name) continue;

    let lat = Number(item.lat);
    let lng = Number(item.lng);
    let address = String(item.address || `${city}`).trim();
    const coordsValid = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);

    if ((!coordsValid || !isWithinCityBounds(lat, lng, cityCenter)) && geocodeFn) {
      const geo = await geocodeFn(item.name, city, cityCenter, language);
      if (geo && isWithinCityBounds(geo.lat, geo.lng, cityCenter)) {
        lat = geo.lat;
        lng = geo.lng;
        if (!address || address === city) address = geo.address || address;
      }
    }

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) continue;
    if (!isWithinCityBounds(lat, lng, cityCenter)) continue;

    const durMins = Math.min(360, Math.max(30, Math.round(Number(item.recommendedDurationMinutes) || 90)));
    const rankScore = Number(
      Math.min(10, Math.max(1, Number(item.rankScore) || Number(item.rating) * 2 || 8.5)).toFixed(1)
    );
    const closedDays = Array.isArray(item.closedDays)
      ? item.closedDays.map((d) => String(d || '').trim()).filter(Boolean)
      : [];

    normalized.push({
      id: `ai-disc-${slugify(item.name)}-${idx + 1}`,
      name: String(item.name).trim(),
      city,
      category: item.category || 'Sights',
      address,
      lat,
      lng,
      rating: Number(item.rating) || 4.6,
      rankScore,
      bestTimeToVisit: normalizeBestTime(item.bestTimeToVisit),
      bestTimeReason: String(item.bestTimeReason || '').trim(),
      openingHours: String(item.openingHours || '08:00-21:00').trim(),
      closedDays,
      insiderTip: String(item.insiderTip || '').trim(),
      recommendedOrderOrHighlight: String(item.recommendedOrderOrHighlight || '').trim(),
      reservationRequired: Boolean(item.reservationRequired),
      recommendedDurationMinutes: durMins,
      suggestedDuration: `${Number((durMins / 60).toFixed(1))}h`,
      estimatedCost: Math.max(0, Number(item.estimatedCost) || 100000),
      isIndoor: Boolean(item.isIndoor),
      source: 'AI_DISCOVERY',
    });
  }

  normalized.sort((a, b) => {
    if (b.rankScore !== a.rankScore) return b.rankScore - a.rankScore;
    return (b.rating || 0) - (a.rating || 0);
  });

  return normalized;
}

module.exports = {
  runDiscoveryAgent,
  geocodeWithMapbox,
  normalizeBestTime,
  isWithinCityBounds,
  MAX_CITY_RADIUS_KM,
};
