const { PlannerInputSchema } = require('../../../src/agents/planner/schemas');
const { buildCacheKey, runMultiAgentPlanner } = require('../../../src/agents/planner/orchestrator');
const { runDiscoveryAgent } = require('../../../src/agents/planner/discovery.agent');
const { runScoutAgent } = require('../../../src/agents/planner/scout.agent');
const { runSynthesizerAgent } = require('../../../src/agents/planner/synthesizer.agent');
const { runEnricherAgent, buildDeterministicEnrichment } = require('../../../src/agents/planner/enricher.agent');
const { runWeatherAgent } = require('../../../src/agents/planner/weather.agent');
const { runBudgetAgent } = require('../../../src/agents/planner/budget.agent');
const { optimizeDaysRouteAndSchedule } = require('../../../src/agents/planner/routeOptimizer.agent');
const { startPlannerJob, getPlannerJob } = require('../../../src/services/plannerJob.service');
const smsProvider = require('../../../src/providers/sms.provider');
const notificationService = require('../../../src/services/notification.service');
const notificationRepository = require('../../../src/repositories/notification.repository');
const pushProvider = require('../../../src/providers/push.provider');
const itineraryEditorService = require('../../../src/services/itineraryEditor.service');
const firebaseAuthProvider = require('../../../src/providers/firebaseAuth.provider');
const aiSupportService = require('../../../src/services/aiSupport.service');
const cacheService = require('../../../src/services/cache.service');

describe('TD-186 Backend RED: End-to-End Bilingual AI Planner (Vietnamese vs English)', () => {
  beforeEach(async () => {
    await cacheService.flush();
  });

  test('RED-TD186-BE-01: PlannerInputSchema accepts language="vi"|"en", buildCacheKey separates caches by language, and SynthesizerAgent mandates Vietnamese output', async () => {
    const parsedVi = PlannerInputSchema.parse({
      city: 'Hà Nội',
      daysCount: 2,
      budgetPerPerson: 4000000,
      language: 'vi',
    });
    expect(parsedVi.language).toBe('vi');

    const parsedDefault = PlannerInputSchema.parse({
      city: 'Hanoi',
      daysCount: 2,
    });
    expect(parsedDefault.language).toBe('en');

    const viKey = buildCacheKey(parsedVi);
    const enKey = buildCacheKey({ ...parsedVi, language: 'en' });
    expect(viKey).not.toBe(enKey);

    let capturedPrompts = null;
    const mockLlm = jest.fn().mockImplementation(async ({ systemPrompt, userPrompt }) => {
      capturedPrompts = { systemPrompt, userPrompt };
      return {
        tripTitle: 'Hà Nội 2 ngày khám phá Phố Cổ',
        days: [
          {
            dayNumber: 1,
            theme: 'Ngày 1 • Phố Cổ & Hồ Hoàn Kiếm',
            neighborhoodFocus: 'Hoàn Kiếm',
            energyCurve: 'Nhẹ nhàng buổi sáng',
            weatherAdvisory: 'Nắng nhẹ, mang theo nón',
            stops: [
              {
                placeId: 'hn-1',
                timeSlot: 'MORNING',
                duration: '1.5h',
                durationMinutes: 90,
                bestTimeToVisit: 'Buổi sáng',
                bestTimeReason: 'Không khí trong lành',
                openingHours: '08:00-17:00',
                insiderTip: 'Đi trước 9 giờ để tránh đông đúc',
                recommendedOrderOrHighlight: 'Chụp ảnh cầu Thê Húc',
                estimatedCost: 50000,
                reason: 'Điểm mở đầu trung tâm Hoàn Kiếm',
              },
            ],
          },
        ],
        tips: ['Nên đặt vé trực tuyến trước.'],
      };
    });

    await runSynthesizerAgent(
      {
        input: { ...parsedVi, travelMode: 'solo', tripPace: 'BALANCED' },
        candidatePlaces: [
          {
            id: 'hn-1',
            name: 'Hồ Hoàn Kiếm & Đền Ngọc Sơn',
            category: 'Sights',
            lat: 21.0288,
            lng: 105.8522,
            rating: 4.8,
            estimatedCost: 50000,
            isIndoor: false,
          },
        ],
        weatherForecast: [{ dayNumber: 1, condition: 'Sunny', temp: '27°C', isRainy: false }],
        budgetPlan: { totalBudget: 4000000, perDayBudget: 2000000 },
      },
      { llmClient: mockLlm }
    );

    expect(mockLlm).toHaveBeenCalled();
    expect(capturedPrompts.systemPrompt).toMatch(/Vietnamese|tiếng Việt/i);
    expect(capturedPrompts.userPrompt).toContain('"language":"vi"');
  });

  test('RED-TD186-BE-02: Fallback route, WeatherAgent, BudgetAgent, EnricherAgent & hotel breakfast produce 100% Vietnamese output with zero English templates when language="vi"', async () => {
    const baseState = {
      input: {
        city: 'Đà Nẵng',
        daysCount: 2,
        budgetPerPerson: 3000000,
        travelMode: 'group',
        travelersCount: 3,
        tripPace: 'BALANCED',
        hotelBreakfastIncluded: true,
        stayInfo: { name: 'Khách sạn Hải An', lat: 16.0544, lng: 108.2471 },
        language: 'vi',
      },
      candidatePlaces: [
        {
          id: 'dn-1',
          name: 'Ngũ Hành Sơn',
          category: 'Sights',
          lat: 16.0033,
          lng: 108.2633,
          rating: 4.7,
          estimatedCost: 40000,
          isIndoor: false,
        },
        {
          id: 'dn-2',
          name: 'Bảo tàng Điêu khắc Chăm',
          category: 'Museum',
          lat: 16.0605,
          lng: 108.2235,
          rating: 4.6,
          estimatedCost: 60000,
          isIndoor: true,
        },
        {
          id: 'dn-3',
          name: 'Bún Chả Cá 109',
          category: 'Restaurant',
          lat: 16.0712,
          lng: 108.221,
          rating: 4.7,
          estimatedCost: 55000,
          isIndoor: true,
          bestTimeToVisit: 'LUNCH',
        },
        {
          id: 'dn-4',
          name: 'Hải sản Bé Mặn',
          category: 'Restaurant',
          lat: 16.076,
          lng: 108.246,
          rating: 4.6,
          estimatedCost: 250000,
          isIndoor: true,
          bestTimeToVisit: 'DINNER',
        },
      ],
    };

    const budget = runBudgetAgent(baseState);
    expect(budget.savingTips.join(' ')).not.toMatch(/Split 4-7 seater|Reserve|online in advance/i);

    const weather = await runWeatherAgent(baseState, {
      service: {
        getForecast: async () => ({
          forecast: [
            { day: 'Ngày 1', condition: 'Mưa rào', temp: '25°C' },
            { day: 'Ngày 2', condition: 'Nắng nhẹ', temp: '31°C' },
          ],
        }),
      },
    });
    expect(weather[0].clothingAdvice).not.toMatch(/Pack a compact umbrella/i);
    expect(weather[0].uvAdvisory).not.toMatch(/Low UV/i);
    expect(weather[1].clothingAdvice).not.toMatch(/Breathable linen/i);

    const optimizedDays = optimizeDaysRouteAndSchedule(
      [{ dayNumber: 1, items: [baseState.candidatePlaces[0], baseState.candidatePlaces[2], baseState.candidatePlaces[3]] }],
      {
        city: 'Đà Nẵng',
        stayInfo: baseState.input.stayInfo,
        hotelBreakfastIncluded: true,
        language: 'vi',
      }
    );
    const hotelMeal = optimizedDays[0].items.find((i) => i.isHotelMeal);
    expect(hotelMeal).toBeTruthy();
    expect(hotelMeal.title).toContain('Bữa sáng tại');
    expect(hotelMeal.title).not.toMatch(/Breakfast at/i);

    const detEnrich = buildDeterministicEnrichment({
      ...baseState,
      weatherForecast: weather,
      days: optimizedDays,
    });
    expect(detEnrich.survivalKit.transportGuide).not.toMatch(/GrabCar|Use airport taxi/i);
    expect(detEnrich.packingItems.map((p) => p.title).join(' ')).not.toMatch(
      /Comfortable cushioned walking shoes|Power bank/i
    );
    expect(detEnrich.days[0].pacingSummary).toMatch(/điểm dừng/);

    const fallbackPlan = await runMultiAgentPlanner(
      {
        city: 'Đà Nẵng',
        daysCount: 1,
        budgetPerPerson: 3000000,
        hotelBreakfastIncluded: true,
        stayInfo: baseState.input.stayInfo,
        language: 'vi',
      },
      {
        scoutFn: async () => baseState.candidatePlaces,
        weatherFn: async () => weather.slice(0, 1),
        llmClient: async () => {
          throw new Error('offline');
        },
        enrichOptions: {
          llmClient: async () => {
            throw new Error('offline');
          },
        },
      }
    );

    expect(fallbackPlan.tripTitle).not.toMatch(/Smart Route/i);
    expect(fallbackPlan.days[0].title).not.toMatch(/^Day 1\b|Route$/i);
    expect(fallbackPlan.tips.join(' ')).not.toMatch(/Stops are balanced across days/i);
  });

  test('RED-TD186-BE-03: Discovery, Scout, RouteOptimizer, WeatherAgent, PlannerJob, FirebaseAuth locale & AI Support enforce Vietnamese when language="vi"', async () => {
    let discPrompt = null;
    await runDiscoveryAgent(
      {
        input: { city: 'Hà Nội', daysCount: 2, tripPace: 'BALANCED', vibes: ['Sights'], language: 'vi' },
        cityCenter: { lat: 21.0285, lng: 105.8542 },
      },
      {
        llmClient: async ({ systemPrompt, userPrompt }) => {
          discPrompt = { systemPrompt, userPrompt };
          return { places: [] };
        },
        geocodeFn: async () => null,
      }
    );
    expect(discPrompt.systemPrompt).toMatch(/Vietnamese/i);
    expect(discPrompt.userPrompt).toContain('"language":"vi"');

    const scoutOut = await runScoutAgent(
      {
        input: {
          city: 'Đà Nẵng',
          daysCount: 2,
          cityCoords: { lat: 16.0544, lng: 108.2022 },
          language: 'vi',
        },
      },
      {
        placesService: {
          searchPlaces: async () => [],
          getAllGlobalCities: async () => [],
        },
        discoveryFn: async () => [],
      }
    );
    const seedNames = scoutOut.map((s) => s.name).join(' | ');
    expect(seedNames).toContain('Quảng trường lịch sử Đà Nẵng');
    expect(seedNames).not.toMatch(/Historic Plaza|Botanical Garden/i);
    expect(scoutOut.every((s) => !/\bCenter$/.test(s.address || ''))).toBe(true);

    const centerDays = optimizeDaysRouteAndSchedule(
      [
        {
          dayNumber: 1,
          items: [
            { id: 'hn-a', name: 'Hồ Hoàn Kiếm', category: 'Sights', lat: 21.0288, lng: 105.8522 },
            { id: 'hn-b', name: 'Văn Miếu', category: 'Culture', lat: 21.0276, lng: 105.8355 },
          ],
        },
      ],
      {
        city: 'Hà Nội',
        stayInfo: null,
        cityCenter: { lat: 21.0285, lng: 105.8542 },
        language: 'vi',
      }
    );
    expect(centerDays[0].startPoint.name).toBe('Trung tâm Hà Nội');
    expect(centerDays[0].items[0].transitToNext.transportTip).not.toMatch(/Scenic ~|Quick Grab|Peak-hour/i);

    const wxVi = await runWeatherAgent(
      { input: { city: 'Hà Nội', daysCount: 2, language: 'vi' } },
      {
        service: {
          getForecast: async () => ({
            forecast: [
              { day: 'Today', condition: 'Sunny', temp: '31°' },
              { day: 'Tomorrow', condition: 'Showers', temp: '24°' },
            ],
          }),
        },
      }
    );
    expect(wxVi[0].dayLabel).toBe('Hôm nay');
    expect(wxVi[0].condition).toBe('Nắng đẹp');
    expect(wxVi[1].dayLabel).toBe('Ngày mai');
    expect(wxVi[1].condition).toBe('Mưa rào');
    expect(wxVi[1].isRainy).toBe(true);

    const jobInfo = startPlannerJob(
      { city: 'Hà Nội', daysCount: 1, language: 'vi' },
      {
        scoutFn: async () => [
          { id: 'hn-j1', name: 'Hồ Hoàn Kiếm', category: 'Sights', lat: 21.0288, lng: 105.8522 },
        ],
        weatherFn: async () => wxVi.slice(0, 1),
        llmClient: async () => {
          throw new Error('offline');
        },
        enrichOptions: {
          llmClient: async () => {
            throw new Error('offline');
          },
        },
      }
    );
    const pendingJob = await getPlannerJob(jobInfo.jobId);
    expect(pendingJob.stageLabel).toContain('Đang khởi tạo AI Lập kế hoạch Nomadix');
    await new Promise((r) => setTimeout(r, 30));
    const finishedJob = await getPlannerJob(jobInfo.jobId);
    expect(finishedJob.status).toBe('COMPLETED');
    expect(finishedJob.stageLabel).toBe('Lịch trình hoàn chỉnh đã sẵn sàng!');

    const origFetch = global.fetch;
    const origKey = process.env.FIREBASE_API_KEY;
    process.env.FIREBASE_API_KEY = 'AIzaTestUnitKey';
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ idToken: 'tok-vi-1' }) })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ users: [{ email: 'vi.user@gmail.com', emailVerified: false }] }),
      })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ email: 'vi.user@gmail.com' }) });
    try {
      await firebaseAuthProvider.sendVerificationEmail('vi.user@gmail.com', { language: 'vi' });
      expect(global.fetch.mock.calls[2][1].headers['X-Firebase-Locale']).toBe('vi');
    } finally {
      global.fetch = origFetch;
      if (origKey === undefined) delete process.env.FIREBASE_API_KEY;
      else process.env.FIREBASE_API_KEY = origKey;
    }

    const kbVi = aiSupportService.getKnowledgeBase({ language: 'vi' });
    expect(kbVi.categories.length).toBeGreaterThanOrEqual(7);
    expect(kbVi.articles.length).toBeGreaterThanOrEqual(20);
    expect(kbVi.categories[0].label).toBe('Chuyến bay & Khách sạn');
    expect(kbVi.articles[0].title).toBe('Làm thế nào để đổi hoặc hoàn vé máy bay?');

    const chatVi = await aiSupportService.chat({
      userId: 'u-vi-support-test',
      message: 'flight refund',
      language: 'vi',
    });
    expect(chatVi.reply).toContain('Tôi đã tìm thấy hướng dẫn chính thức');
    expect(chatVi.suggestedArticles[0].title).toBe('Làm thế nào để đổi hoặc hoàn vé máy bay?');

    const urgentVi = await aiSupportService.chat({
      userId: 'u-vi-urgent-test',
      message: 'Tôi bị trừ tiền hai lần cho vé máy bay',
      language: 'vi',
    });
    expect(urgentVi.needsHumanAgent).toBe(true);
    expect(urgentVi.reply).not.toMatch(/PAYMENT_DISPUTE/);
    expect(urgentVi.reply).toContain('Tranh chấp thanh toán');

    // Astra adversarial audit: SMS OTP in Vietnamese, Weather/Scout/Discovery forwarding, Optimize Day language, and Push Notification VI localization
    const origWebhookUrl = process.env.SMS_PROVIDER_URL;
    const origWebhookKey = process.env.SMS_PROVIDER_API_KEY;
    const origFetchSms = global.fetch;
    process.env.SMS_PROVIDER_URL = 'https://sms.example.vn/send';
    process.env.SMS_PROVIDER_API_KEY = 'sms-test-key';
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 'sms-1' }) });
    try {
      await smsProvider.sendOtpSms({ to: '+84912345678', code: '654321', expiresInSeconds: 300, language: 'vi' });
      const smsBody = JSON.parse(global.fetch.mock.calls[0][1].body);
      expect(smsBody.message).toContain('Mã xác thực Nomadix của bạn là: 654321');
    } finally {
      global.fetch = origFetchSms;
      if (origWebhookUrl === undefined) delete process.env.SMS_PROVIDER_URL;
      else process.env.SMS_PROVIDER_URL = origWebhookUrl;
      if (origWebhookKey === undefined) delete process.env.SMS_PROVIDER_API_KEY;
      else process.env.SMS_PROVIDER_API_KEY = origWebhookKey;
    }

    const searchTieredSpy = jest.fn().mockResolvedValue({ places: [] });
    const searchPlacesSpy = jest.fn().mockResolvedValue([]);
    await runScoutAgent(
      {
        input: { city: 'Hà Nội', daysCount: 1, cityCoords: { lat: 21.0285, lng: 105.8542 }, language: 'vi' },
      },
      {
        placesService: { searchPlacesTiered: searchTieredSpy, searchPlaces: searchPlacesSpy },
        discoveryFn: async () => [],
      }
    );
    expect(searchTieredSpy).toHaveBeenCalledWith(expect.objectContaining({ language: 'vi' }));
    expect(searchPlacesSpy).toHaveBeenCalledWith(expect.objectContaining({ language: 'vi' }));

    const geoSpy = jest.fn().mockResolvedValue({ lat: 21.0288, lng: 105.8522, address: 'Hoàn Kiếm, Hà Nội' });
    await runDiscoveryAgent(
      {
        input: { city: 'Hà Nội', daysCount: 1, language: 'vi' },
        cityCenter: { lat: 21.0285, lng: 105.8542 },
      },
      {
        llmClient: async () => ({ places: [{ name: 'Hồ Hoàn Kiếm', lat: 0, lng: 0 }] }),
        geocodeFn: geoSpy,
      }
    );
    expect(geoSpy).toHaveBeenCalledWith('Hồ Hoàn Kiếm', 'Hà Nội', { lat: 21.0285, lng: 105.8542 }, 'vi');

    const weatherSpy = jest.fn().mockResolvedValue({ forecast: [{ day: 'Today', condition: 'Sunny', temp: '30°' }] });
    await runWeatherAgent(
      { input: { city: 'Hà Nội', daysCount: 1, language: 'vi' }, cityCenter: { lat: 21.0285, lng: 105.8542 } },
      { service: { getForecast: weatherSpy } }
    );
    expect(weatherSpy).toHaveBeenCalledWith({ city: 'Hà Nội', lat: 21.0285, lng: 105.8542, language: 'vi' });

    const listTokensSpy = jest
      .spyOn(notificationRepository, 'listPushTokensByUser')
      .mockResolvedValue([{ token: 'ExponentPushToken[ViDevice001]', language: 'vi' }]);
    const pushSpy = jest.spyOn(pushProvider, 'sendExpoPush').mockResolvedValue({ sent: 1 });
    try {
      await notificationService.createAndEmitNotification({
        userId: 'u-push-vi',
        type: 'FLIGHT',
        title: 'Flight Rescheduled · NX7788',
        message: 'Your flight NX7788 has been updated (Revision #2). Please verify checked baggage & seat assignments.',
        language: 'vi',
      });
      expect(pushSpy).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            title: 'Đổi lịch chuyến bay · NX7788',
          }),
        ])
      );
    } finally {
      listTokensSpy.mockRestore();
      pushSpy.mockRestore();
    }

    expect(typeof itineraryEditorService.editTripDay).toBe('function');
  });
});
