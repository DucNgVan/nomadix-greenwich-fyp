const { callGeminiJson } = require('./llm.client');
const { calculateHaversineDistance } = require('../../utils/geo.util');

function pickUnusedIndoorFallback(item, dayUsedIds, candidatePlaces = [], language = 'en') {
  const isVi = String(language || 'en').toLowerCase() === 'vi';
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
    reason:
      best.bestTimeReason ||
      (isVi
        ? `Phương án trong nhà có mái che gần ${item.name} nếu trời mưa.`
        : `Covered indoor alternative near ${item.name} if rain starts.`),
  };
}

function buildDeterministicEnrichment(state) {
  const { input = {}, candidatePlaces = [], weatherForecast = [], days = [] } = state;
  const isVi = String(input.language || 'en').toLowerCase() === 'vi';
  const city = input.city || (isVi ? 'điểm đến của bạn' : 'your destination');
  const vibes = Array.isArray(input.vibes) ? input.vibes.join(' ').toLowerCase() : '';
  const hasRain = weatherForecast.some((w) => w.isRainy);
  const usedIdsGlobal = new Set(
    days.flatMap((d) => (d.items || []).map((it) => it.id).filter(Boolean))
  );

  const enrichedDays = days.map((day, idx) => {
    const w = weatherForecast[idx] || {};
    const items = (day.items || []).map((item) => {
      const fallback =
        item.rainyFallback || pickUnusedIndoorFallback(item, usedIdsGlobal, candidatePlaces, isVi ? 'vi' : 'en');
      const isFood = /food|restaurant|cafe|drinks|dining/i.test(String(item.category || ''));
      const defaultHighlight =
        item.recommendedOrderOrHighlight ||
        (isFood
          ? isVi
            ? `Món đặc sản nổi bật tại ${item.name}`
            : `Chef signature specialty at ${item.name}`
          : isVi
          ? `Góc check-in & điểm nhấn di sản tại ${item.name}`
          : `Primary photo spot & heritage highlights at ${item.name}`);
      const defaultTip =
        item.insiderTip ||
        item.bestTimeReason ||
        (isVi
          ? `Nên đến đúng ${item.startTime || 'giờ dự kiến'} để tham quan thoáng và ánh sáng đẹp.`
          : `Arrive right at ${item.startTime || 'scheduled start'} for smoother entry and comfortable lighting.`);

      return {
        ...item,
        openingHours: item.openingHours || '08:00-21:00',
        recommendedOrderOrHighlight: defaultHighlight,
        insiderTip: defaultTip,
        ...(fallback ? { rainyFallback: fallback } : {}),
      };
    });

    const pacingSummary = isVi
      ? `${items.length} điểm dừng · tuyến ~${day.distanceKm || 0} km`
      : `${items.length} stops · ~${day.distanceKm || 0} km route`;
    const weatherAdvisory =
      day.weatherAdvisory ||
      w.clothingAdvice ||
      (w.isRainy
        ? isVi
          ? 'Có khả năng mưa: đã gắn sẵn điểm thay thế trong nhà cho các điểm ngoài trời.'
          : 'Rain risk expected: indoor backup alternatives pre-assigned on outdoor stops.'
        : isVi
        ? 'Thời tiết thuận lợi; nhớ bổ sung nước và nghỉ ngắn giữa trưa.'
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
  addPack(
    isVi ? 'Giày đi bộ đế êm thoải mái' : 'Comfortable cushioned walking shoes',
    isVi ? 'Giày dép' : 'Footwear'
  );
  addPack(
    isVi ? 'Sạc dự phòng (10.000mAh+) & đầu chuyển ổ cắm' : 'Power bank (10,000mAh+) & universal adapter',
    isVi ? 'Điện tử' : 'Electronics'
  );
  addPack(
    isVi ? 'Kem chống nắng SPF 50+ & kính râm' : 'SPF 50+ sunscreen & polarized sunglasses',
    isVi ? 'Chống nắng & Ngoài trời' : 'Outdoor Care'
  );
  addPack(
    isVi ? 'Bản đồ ngoại tuyến & bản sao CCCD / Hộ chiếu' : 'Offline map cache & ID / passport digital copy',
    isVi ? 'Giấy tờ' : 'Documents'
  );
  if (hasRain) {
    addPack(
      isVi ? 'Ô gấp gọn nhẹ / áo mưa du lịch' : 'Compact foldable umbrella / lightweight rain poncho',
      isVi ? 'Thời tiết' : 'Weather'
    );
  }
  if (/beach|nature/.test(vibes)) {
    addPack(
      isVi ? 'Khăn nhanh khô & túi chống nước điện thoại' : 'Quick-dry towel & waterproof phone pouch',
      isVi ? 'Biển & Thiên nhiên' : 'Beach & Nature'
    );
  }
  if (/culture|museum|temple|pagoda/i.test(vibes + JSON.stringify(enrichedDays))) {
    addPack(
      isVi ? 'Khăn choàng / trang phục lịch sự khi vào đền chùa' : 'Modest shoulder/knee-covering scarf or layer for temples',
      isVi ? 'Văn hóa' : 'Culture Etiquette'
    );
  }

  const bookingDeadlines = [];
  for (const d of enrichedDays) {
    for (const it of d.items || []) {
      if (it.reservationRequired || /ba na|show|museum|fine dining/i.test(it.name || '')) {
        bookingDeadlines.push(
          isVi
            ? `Đặt vé/bàn trước cho ${it.name} (Ngày ${d.dayNumber})`
            : `Book entry/table in advance for ${it.name} (Day ${d.dayNumber})`
        );
      }
    }
  }

  const survivalKit = {
    transportGuide: isVi
      ? `Dùng ứng dụng đặt xe chính thức (Grab / Xanh SM / vé tàu điện địa phương) tại ${city}; kiểm tra đúng biển số xe trước khi lên.`
      : `Use official ride-hailing apps (Grab / Green SM / local metro pass) calibrated for ${city}; confirm license plate before boarding.`,
    connectivityAndPayment: isVi
      ? 'Chuẩn bị khoảng 500k–1 triệu tiền mặt mệnh giá nhỏ cho hàng quán đường phố/đền chùa, kết hợp thẻ không tiếp xúc hoặc QR Pay.'
      : 'Keep 500k–1M VND (or local equivalent small bills) for street vendors & temples alongside contactless card / QR Pay.',
    scamAndSafetyAlerts: isVi
      ? [
          'Luôn hỏi rõ giá món ăn hoặc quà lưu niệm trước khi gọi tại các hàng quán không niêm yết.',
          'Ưu tiên taxi có đồng hồ cước hoặc đặt xe hiển thị giá sẵn trên ứng dụng, tránh bắt xe mời chào tại bến.',
        ]
      : [
          'Always confirm dish or souvenir pricing before ordering at unmarked stalls.',
          'Use official metered taxis or in-app quotes instead of unsolicited station drivers.',
        ],
    etiquetteTips: isVi
      ? ['Bỏ mũ/giày khi vào khu vực điện thờ và giữ yên lặng nơi tôn nghiêm.']
      : ['Remove hats/shoes when entering sacred halls and keep voices low indoors.'],
    bookingDeadlines:
      bookingDeadlines.length > 0
        ? bookingDeadlines.slice(0, 5)
        : [
            isVi
              ? `Xác nhận vé khung giờ cho các điểm nổi tiếng ở ${city} trước 24–48 giờ.`
              : `Confirm time-slotted tickets at major ${city} landmarks 24–48h before Day 1.`,
          ],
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
    const isVi = String(input.language || 'en').toLowerCase() === 'vi';
    const systemPrompt = [
      'You are Nomadix Senior Destination Concierge Agent.',
      `Create hyper-practical local survival intelligence, stop insider tips, signature dish/photo picks, and weather-smart packing items for a ${input.daysCount}-day ${input.tripPace || 'BALANCED'} trip in ${input.city}.`,
      `Traveler notes: "${input.preferencesNote || 'None'}".`,
      isVi
        ? 'STRICT OUTPUT LANGUAGE: Write EVERY text field in survivalKit, packingItems (title + category), and stopUpdates (insiderTip + recommendedOrderOrHighlight) 100% in natural Vietnamese.'
        : 'OUTPUT LANGUAGE: Write all text fields in concise natural English.',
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
