import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import PlanScreen from '../../src/screens/plan/PlanScreen';
import HomeScreen from '../../src/screens/home/HomeScreen';
import GroupScreen from '../../src/screens/group/GroupScreen';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useThemeStore } from '../../src/stores/theme.store';
import { useLanguageStore, TRANSLATIONS, translateLocateCategory } from '../../src/stores/language.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useMemoryStore } from '../../src/stores/memory.store';
import { useBlueprintStore } from '../../src/stores/blueprint.store';
import { useExpenseStore } from '../../src/stores/expense.store';
import apiClient from '../../src/api/client';

describe('TD-185 Mobile RED: Dining Stop Checkboxes, Stop Reference Cost, OWNER/USER RBAC & Locate Preview Images', () => {
  const realToggleStopCompleted = useItineraryStore.getState().toggleStopCompleted;
  const squadTrip = {
    id: 'trip-mob-rbac-185',
    title: 'Da Nang Squad Discovery',
    destinationCity: 'Da Nang',
    destination: 'Da Nang',
    daysCount: 2,
    ownerId: 'u-owner-185',
    collaborators: [
      { userId: 'u-owner-185', fullName: 'Owner Duc', email: 'duc@nomadix.app', role: 'OWNER', status: 'ACCEPTED' },
      { userId: 'u-user-185', fullName: 'Linh Tran', email: 'linh@nomadix.app', role: 'USER', status: 'ACCEPTED' },
    ],
    packingList: [
      { id: 'pk-linh', title: 'Sunscreen SPF50', category: 'Health', assignee: 'Linh Tran', assignees: ['Linh Tran'], checked: false },
      { id: 'pk-owner', title: 'Drone Battery', category: 'Tech', assignee: 'Owner Duc', assignees: ['Owner Duc'], checked: false },
      { id: 'pk-all', title: 'Sim Card Pin', category: 'Tech', assignee: 'All Squad', assignees: ['All Squad'], checked: false },
    ],
    days: [
      {
        dayIndex: 1,
        dayNumber: 1,
        items: [
          {
            id: 'mob-sight-1',
            name: 'Marble Mountains (Ngũ Hành Sơn)',
            category: 'Sights',
            estimatedCost: 40000,
            arrivalTime: '08:30',
            durationMinutes: 90,
            lat: 16.0033,
            lng: 108.2633,
            completed: false,
          },
          {
            id: 'mob-meal-2',
            name: 'Mì Quảng Bà Mua',
            category: 'Restaurant',
            isMeal: true,
            mealType: 'Lunch',
            timeSlot: 'LUNCH',
            estimatedCost: 65000,
            startTime: '12:00',
            durationMinutes: 60,
            lat: 16.0692,
            lng: 108.2186,
            completed: false,
          },
        ],
      },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useItineraryStore.setState({ toggleStopCompleted: realToggleStopCompleted });
    useThemeStore.setState({ mode: 'light' });
    useLanguageStore.getState().setLanguage('en');
    useCurrencyStore.setState({ displayCurrency: 'VND' });
    useMemoryStore.setState({ memoriesByTrip: { 'trip-mob-rbac-185': [] } });
    usePlacesStore.setState({
      places: [],
      favoritePlaces: [],
      isLoading: false,
      error: null,
      fetchPlaces: jest.fn().mockResolvedValue([]),
      fetchFavoritePlaces: jest.fn().mockResolvedValue([]),
      fetchSupportedCountries: jest.fn().mockResolvedValue([]),
    });
    useBlueprintStore.setState({
      blueprints: [],
      isLoading: false,
      fetchBlueprints: jest.fn().mockResolvedValue([]),
    });
  });

  test('RED-MOB-MEAL-COST-01: OWNER can tick dining meal stops AND every sight & meal card displays reference estimated cost', () => {
    useAuthStore.setState({
      user: { id: 'u-owner-185', fullName: 'Owner Duc', email: 'duc@nomadix.app' },
      isAuthenticated: true,
    });
    const toggleStopSpy = jest.fn();
    useItineraryStore.setState({
      trips: [squadTrip],
      currentTrip: squadTrip,
      fetchTrips: jest.fn().mockResolvedValue([squadTrip]),
      fetchTripDetails: jest.fn().mockResolvedValue(squadTrip),
      toggleStopCompleted: toggleStopSpy,
    });

    const view = render(<PlanScreen />);

    // Both sight and meal stops show reference cost badges
    expect(view.getByTestId('itinerary-stop-cost-mob-sight-1')).toBeTruthy();
    expect(view.getByTestId('itinerary-stop-cost-mob-meal-2')).toBeTruthy();

    // Meal stop has a tick checkbox for OWNER and triggers toggleStopCompleted
    const mealCheckbox = view.getByTestId('itinerary-stop-checkbox-mob-meal-2');
    expect(mealCheckbox).toBeTruthy();
    fireEvent.press(mealCheckbox);
    expect(toggleStopSpy).toHaveBeenCalledWith('trip-mob-rbac-185', 1, 'mob-meal-2', true);
  });

  test('RED-MOB-RBAC-01: USER cannot tick stops completed, CAN add stop photos & expenses, ONLY ticks packing items assigned to their name, and Locate cards always show preview image', () => {
    useAuthStore.setState({
      user: { id: 'u-user-185', fullName: 'Linh Tran', email: 'linh@nomadix.app' },
      isAuthenticated: true,
    });
    const togglePackingSpy = jest.fn();
    useItineraryStore.setState({
      trips: [squadTrip],
      currentTrip: squadTrip,
      fetchTrips: jest.fn().mockResolvedValue([squadTrip]),
      fetchTripDetails: jest.fn().mockResolvedValue(squadTrip),
      togglePackingItem: togglePackingSpy,
    });

    const planView = render(<PlanScreen />);

    // 1. Stop completion checkboxes & edit controls are NOT clickable for USER
    expect(planView.queryByTestId('itinerary-stop-checkbox-mob-sight-1')).toBeNull();
    expect(planView.queryByTestId('itinerary-stop-checkbox-mob-meal-2')).toBeNull();
    expect(planView.queryByTestId('timeline-quick-add-stop-btn')).toBeNull();
    expect(planView.queryByTestId('itinerary-stop-swap-btn-mob-sight-1')).toBeNull();

    // 2. USER still gets Add Photo affordance on stop cards
    expect(planView.getByTestId('itinerary-stop-photo-btn-mob-sight-1')).toBeTruthy();

    // 3. Expenses tab allows USER to log expenses
    fireEvent.press(planView.getByTestId('plan-subtab-expenses'));
    expect(planView.getByTestId('toggle-add-expense-form-btn')).toBeTruthy();

    // 4. Manage/Squad tab allows USER to toggle ONLY packing items assigned to Linh Tran
    fireEvent.press(planView.getByTestId('plan-subtab-squad'));
    expect(planView.queryByText('EDITOR')).toBeNull();

    fireEvent.press(planView.getByTestId('checklist-item-pk-owner'));
    fireEvent.press(planView.getByTestId('checklist-item-pk-all'));
    expect(togglePackingSpy).not.toHaveBeenCalled();

    fireEvent.press(planView.getByTestId('checklist-item-pk-linh'));
    expect(togglePackingSpy).toHaveBeenCalledWith('trip-mob-rbac-185', 'pk-linh');

    // 5. Explore -> Locate renders preview Image even when a curated place lacks explicit image URL
    const marblePlace = {
      id: 'vn-dn-marble-mountains',
      name: 'Marble Mountains (Ngũ Hành Sơn)',
      city: 'Da Nang',
      category: 'Sights',
      address: '81 Huyền Trân Công Chúa, Hòa Hải, Ngũ Hành Sơn, Đà Nẵng',
      lat: 16.0033,
      lng: 108.2633,
    };
    act(() => {
      usePlacesStore.setState({
        places: [marblePlace],
        favoritePlaces: [],
        isLoading: false,
        error: null,
        fetchPlaces: jest.fn().mockResolvedValue([marblePlace]),
        fetchFavoritePlaces: jest.fn().mockResolvedValue([]),
      });
    });

    const homeView = render(<HomeScreen />);
    fireEvent.press(homeView.getByTestId('blueprint-tab-locate'));
    expect(homeView.getByTestId('locate-place-image-vn-dn-marble-mountains')).toBeTruthy();
  });

  test('RED-ASTRA-MOB-01: Mobile rolls back failed stop ticks, settles with debtorId/creditorId, falls back on Locate image load error, removes EDITOR/VIEWER from GroupScreen & syncs dictionary copy', async () => {
    // 1. Mobile semantic EN/VI strings match Web word-for-word
    expect(TRANSLATIONS.en['plan.readiness.question']).toBe('Have you booked your flight or stay yet?');
    expect(TRANSLATIONS.vi['plan.readiness.question']).toBe('Bạn đã đặt vé máy bay hay khách sạn chưa?');
    expect(TRANSLATIONS.en['quickbook.eyebrow']).toBe('IN-PLAN QUICK BOOK · STAY IN YOUR ITINERARY');
    expect(TRANSLATIONS.en['quickbook.confirmFlight']).toBe('Confirm Flight & Link to Plan');

    // 2. GroupScreen drops EDITOR & VIEWER labels cleanly
    const groupView = render(<GroupScreen />);
    expect(groupView.queryByText('Editor')).toBeNull();
    expect(groupView.queryByText('Viewer')).toBeNull();
    expect(groupView.queryByText('EDITOR')).toBeNull();
    expect(groupView.queryByText('VIEWER')).toBeNull();

    // 3. Failed toggleStopCompleted PATCH rolls back optimistic state cleanly
    const origPatch = apiClient.patch;
    apiClient.patch = jest.fn().mockRejectedValue(new Error('Forbidden or offline'));
    try {
      useItineraryStore.setState({
        trips: [squadTrip],
        currentTrip: squadTrip,
      });
      await useItineraryStore.getState().toggleStopCompleted('trip-mob-rbac-185', 1, 'mob-meal-2', true);
      const revertedMeal = useItineraryStore
        .getState()
        .currentTrip.days[0].items.find((it) => it.id === 'mob-meal-2');
      expect(revertedMeal.completed).toBe(false);
    } finally {
      apiClient.patch = origPatch;
    }

    // 4. PlanScreen handleSettle passes canonical debtorId & creditorId (alongside compatible fields)
    const settleMock = jest.fn().mockResolvedValue({});
    useAuthStore.setState({
      user: { id: 'u-user-185', fullName: 'Linh Tran', email: 'linh@nomadix.app' },
      isAuthenticated: true,
    });
    useItineraryStore.setState({
      trips: [squadTrip],
      currentTrip: squadTrip,
      fetchTrips: jest.fn().mockResolvedValue([squadTrip]),
      fetchTripDetails: jest.fn().mockResolvedValue(squadTrip),
    });
    useExpenseStore.setState({
      expenses: [],
      debtSummary: {
        totalExpense: 130000,
        memberBalances: [],
        simplifiedSettlements: [
          {
            fromUserId: 'u-user-185',
            toUserId: 'u-owner-185',
            fromUserName: 'Linh Tran',
            toUserName: 'Owner Duc',
            amount: 65000,
          },
        ],
      },
      fetchTripExpenses: jest.fn().mockResolvedValue([]),
      fetchDebtSummary: jest.fn().mockResolvedValue({}),
      settleDebt: settleMock,
    });

    const planView = render(<PlanScreen />);
    fireEvent.press(planView.getByTestId('plan-subtab-expenses'));
    fireEvent.press(planView.getByText('Settle Up'));
    expect(settleMock).toHaveBeenCalledWith(
      'trip-mob-rbac-185',
      expect.objectContaining({
        debtorId: 'u-user-185',
        creditorId: 'u-owner-185',
        amount: 65000,
      })
    );

    // 5. Locate card Image onError switches away from broken remote URL to curated/category fallback
    const brokenPlace = {
      id: 'vn-dn-broken-img',
      name: 'Dragon Bridge',
      city: 'Da Nang',
      category: 'Sights',
      image: 'https://broken.example.com/404.jpg',
      lat: 16.061,
      lng: 108.227,
    };
    act(() => {
      usePlacesStore.setState({
        places: [brokenPlace],
        favoritePlaces: [],
        isLoading: false,
        fetchPlaces: jest.fn().mockResolvedValue([brokenPlace]),
        fetchFavoritePlaces: jest.fn().mockResolvedValue([]),
      });
    });

    const homeView = render(<HomeScreen />);
    fireEvent.press(homeView.getByTestId('blueprint-tab-locate'));
    const imgEl = homeView.getByTestId('locate-place-image-vn-dn-broken-img');
    expect(imgEl.props.source.uri).toBe('https://broken.example.com/404.jpg');
    expect(typeof imgEl.props.onError).toBe('function');
    act(() => {
      imgEl.props.onError();
    });
    const fallbackEl = homeView.getByTestId('locate-place-image-vn-dn-broken-img');
    expect(fallbackEl.props.source.uri).not.toBe('https://broken.example.com/404.jpg');
    expect(fallbackEl.props.source.uri).toMatch(/^https?:\/\//i);

    // 6. Real server HTTP 503 rolls back ONLY the toggled stop without reverting concurrent stop edits
    apiClient.patch = jest.fn().mockRejectedValue({
      status: 503,
      code: 'HTTP_503',
      message: 'Service temporarily unavailable',
    });
    const concurrentBase = {
      ...squadTrip,
      days: [
        {
          ...squadTrip.days[0],
          items: squadTrip.days[0].items.map((it) =>
            it.id === 'mob-sight-1' ? { ...it, completed: true } : { ...it }
          ),
        },
      ],
    };
    try {
      useItineraryStore.setState({
        trips: [concurrentBase],
        currentTrip: concurrentBase,
      });
      await useItineraryStore.getState().toggleStopCompleted('trip-mob-rbac-185', 1, 'mob-meal-2', true);
      const after503Items = useItineraryStore.getState().currentTrip.days[0].items;
      expect(after503Items.find((it) => it.id === 'mob-meal-2')?.completed).toBe(false);
      expect(after503Items.find((it) => it.id === 'mob-sight-1')?.completed).toBe(true);
    } finally {
      apiClient.patch = origPatch;
    }

    // 7. Mobile Locate section translates placeholder & CTA when switched to Vietnamese
    act(() => {
      useLanguageStore.getState().setLanguage('vi');
    });
    const viHome = render(<HomeScreen />);
    fireEvent.press(viHome.getByTestId('blueprint-tab-locate'));
    expect(viHome.getByTestId('locate-search-input').props.placeholder).toMatch(/Tìm thành phố|Địa điểm/i);
    expect(viHome.getByText('Tìm kiếm')).toBeTruthy();

    // 8. Mobile PlanScreen packing assignee chip preserves exact userId on duplicate collaborator names
    const addPackingMock = jest.fn();
    useLanguageStore.getState().setLanguage('en');
    useAuthStore.setState({
      user: { id: 'u-owner-185', fullName: 'Owner Duc', email: 'duc@nomadix.app' },
      isAuthenticated: true,
    });
    const dupMobTrip = {
      ...squadTrip,
      collaborators: [
        { userId: 'u-owner-185', fullName: 'Owner Duc', role: 'OWNER', status: 'ACCEPTED' },
        { userId: 'u-linh-a', fullName: 'Linh Tran', email: 'linh.a@nomadix.app', role: 'USER', status: 'ACCEPTED' },
        { userId: 'u-linh-b', fullName: 'Linh Tran', email: 'linh.b@nomadix.app', role: 'USER', status: 'ACCEPTED' },
      ],
    };
    useItineraryStore.setState({
      trips: [dupMobTrip],
      currentTrip: dupMobTrip,
      fetchTrips: jest.fn().mockResolvedValue([dupMobTrip]),
      fetchTripDetails: jest.fn().mockResolvedValue(dupMobTrip),
      addPackingItem: addPackingMock,
    });
    const dupPlan = render(<PlanScreen />);
    fireEvent.press(dupPlan.getByTestId('plan-subtab-squad'));
    fireEvent.press(dupPlan.getAllByTestId('packing-open-add-form-btn')[0]);
    fireEvent.changeText(dupPlan.getAllByTestId('packing-input-title')[0], 'Sun Hat');
    fireEvent.press(dupPlan.getAllByTestId('packing-assignee-chip-uid-u-linh-b')[0]);
    fireEvent.press(dupPlan.getAllByTestId('packing-add-item-btn')[0]);
    expect(addPackingMock).toHaveBeenCalledWith(
      'trip-mob-rbac-185',
      expect.objectContaining({
        title: 'Sun Hat',
        assigneeIds: ['u-linh-b'],
      })
    );
  });

  test('RED-ASTRA-ROUND3-01: Single-stop rollback preserves meal index separation and exact pre-toggle boolean, and Locate categories translate cleanly to Vietnamese', async () => {
    const origPatch = apiClient.patch;
    apiClient.patch = jest.fn().mockRejectedValue({
      status: 503,
      code: 'HTTP_503',
      message: 'Backend unavailable',
    });

    try {
      // 1. Meal at idx 0 + sight at idx 1 (`stop-1`): failing toggle on 'stop-1' must NOT revert meal at idx 0
      const mixedIdxTrip = {
        ...squadTrip,
        days: [
          {
            dayNumber: 1,
            items: [
              { name: 'Bún Chả Sáng', category: 'Restaurant', isMeal: true, completed: true },
              { name: 'Cầu Vàng', category: 'Sights', completed: false },
            ],
          },
        ],
      };
      useItineraryStore.setState({
        trips: [mixedIdxTrip],
        currentTrip: mixedIdxTrip,
      });
      await useItineraryStore.getState().toggleStopCompleted('trip-mob-rbac-185', 1, 'stop-1', true);
      const afterMixed = useItineraryStore.getState().currentTrip.days[0].items;
      expect(afterMixed[0].completed).toBe(true);
      expect(afterMixed[1].completed).toBe(false);

      // 2. Pre-completed stop with explicit completedOverride=true stays true after failed request (does not invert!)
      const alreadyDoneTrip = {
        ...squadTrip,
        days: [
          {
            dayNumber: 1,
            items: [{ id: 'mob-meal-2', name: 'Mì Quảng Bà Mua', isMeal: true, completed: true }],
          },
        ],
      };
      useItineraryStore.setState({
        trips: [alreadyDoneTrip],
        currentTrip: alreadyDoneTrip,
      });
      await useItineraryStore.getState().toggleStopCompleted('trip-mob-rbac-185', 1, 'mob-meal-2', true);
      expect(useItineraryStore.getState().currentTrip.days[0].items[0].completed).toBe(true);

      // 2b. Concurrent reorder mid-flight: rollback reverts ONLY the toggled id without touching the stop shifted into its old index
      const reorderedBase = {
        ...squadTrip,
        days: [
          {
            dayNumber: 1,
            items: [
              { id: 'mob-meal-2', name: 'Mì Quảng Bà Mua', isMeal: true, completed: false },
              { id: 'mob-other-9', name: 'Dragon Bridge', category: 'Sights', completed: true },
            ],
          },
        ],
      };
      useItineraryStore.setState({ trips: [reorderedBase], currentTrip: reorderedBase });
      let didShift = false;
      apiClient.patch = jest.fn().mockImplementation(async () => {
        if (!didShift) {
          didShift = true;
          const cur = useItineraryStore.getState().currentTrip;
          const shifted = {
            ...cur,
            days: [{ dayNumber: 1, items: [cur.days[0].items[1], cur.days[0].items[0]] }],
          };
          useItineraryStore.setState({ trips: [shifted], currentTrip: shifted });
        }
        throw { status: 503, code: 'HTTP_503', message: 'Backend down' };
      });
      await useItineraryStore.getState().toggleStopCompleted('trip-mob-rbac-185', 1, 'mob-meal-2', true);
      const afterShift = useItineraryStore.getState().currentTrip.days[0].items;
      expect(afterShift.find((i) => i.id === 'mob-other-9')?.completed).toBe(true);
      expect(afterShift.find((i) => i.id === 'mob-meal-2')?.completed).toBe(false);
    } finally {
      apiClient.patch = origPatch;
    }

    // 3. Vietnamese Locate category chips + fallback & unrecognized categories + Drinks/Museum translate cleanly
    act(() => {
      useLanguageStore.getState().setLanguage('vi');
      usePlacesStore.setState({
        places: [
          {
            id: 'vn-hue-citadel',
            name: 'Kinh Thành Huế',
            city: 'Hue',
            lat: 16.4698,
            lng: 107.5784,
          },
          {
            id: 'vn-hn-egg-coffee',
            name: 'Cafe Giảng',
            city: 'Ha Noi',
            category: 'Drinks',
            lat: 21.032,
            lng: 105.853,
          },
          {
            id: 'vn-dn-cham-museum',
            name: 'Bảo tàng Chăm',
            city: 'Da Nang',
            category: 'Museum',
            lat: 16.06,
            lng: 108.223,
          },
          {
            id: 'vn-dn-attraction',
            name: 'Bà Nà Hills',
            city: 'Da Nang',
            category: 'Attraction',
            lat: 15.9977,
            lng: 107.988,
          },
          {
            id: 'vn-dn-custom-cat',
            name: 'Đèo Hải Vân',
            city: 'Da Nang',
            category: 'Scenic Overlook',
            lat: 16.188,
            lng: 108.131,
          },
          {
            id: 'vn-dn-proto-cat',
            name: 'Bán đảo Sơn Trà',
            city: 'Da Nang',
            category: 'constructor',
            lat: 16.12,
            lng: 108.28,
          },
        ],
        favoritePlaces: [],
        isLoading: false,
        fetchPlaces: jest.fn().mockResolvedValue([]),
        fetchFavoritePlaces: jest.fn().mockResolvedValue([]),
      });
    });

    const viLocate = render(<HomeScreen />);
    fireEvent.press(viLocate.getByTestId('blueprint-tab-locate'));
    expect(viLocate.getByText('Tất cả')).toBeTruthy();
    expect(viLocate.getAllByText('Thắng cảnh').length).toBeGreaterThanOrEqual(5);
    expect(viLocate.queryByText('Attraction')).toBeNull();
    expect(viLocate.queryByText('Scenic Overlook')).toBeNull();
    expect(translateLocateCategory('constructor', (k) => TRANSLATIONS.vi[k]).toUpperCase()).toBe('THẮNG CẢNH');
    expect(translateLocateCategory('toString', (k) => TRANSLATIONS.vi[k]).toUpperCase()).toBe('THẮNG CẢNH');
    expect(viLocate.getByText('Ẩm thực')).toBeTruthy();
    expect(viLocate.getByText('Thiên nhiên')).toBeTruthy();
    expect(viLocate.getByText('Văn hóa')).toBeTruthy();
    expect(viLocate.getByText('Biển đảo')).toBeTruthy();
    expect(viLocate.getByText('Đồ uống')).toBeTruthy();
    expect(viLocate.getByText('Bảo tàng')).toBeTruthy();
    expect(viLocate.getByText(/· Hue/)).toBeTruthy();
  });
});
