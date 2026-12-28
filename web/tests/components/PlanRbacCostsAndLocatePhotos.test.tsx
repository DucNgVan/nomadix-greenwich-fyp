import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PlanDetailPage from '../../src/pages/plan/PlanDetailPage';
import ManageTab from '../../src/components/plan/ManageTab';
import ExpensesTab from '../../src/components/plan/ExpensesTab';
import StopDetailModal from '../../src/components/plan/StopDetailModal';
import ExplorePage from '../../src/pages/explore/ExplorePage';
import { deoverlapScreenPoints } from '../../src/components/map/MapboxRouteMap';
import { TRANSLATIONS, translateLocateCategory, useLanguageStore } from '../../src/stores/language.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useItineraryStore, TripItinerary } from '../../src/stores/itinerary.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useExpenseStore } from '../../src/stores/expense.store';
import { useMemoryStore } from '../../src/stores/memory.store';
import { useBlueprintStore } from '../../src/stores/blueprint.store';
import * as socketModule from '../../src/realtime/socket';

describe('TD-185 Web RED: Reference Stop Costs, OWNER-only Ticks, USER Photo/Expense/Assigned-Packing Permissions & Locate Images', () => {
  const squadTrip: TripItinerary = {
    id: 'trip-web-rbac-185',
    title: 'Da Nang Squad Escape',
    destinationCity: 'Da Nang',
    ownerId: 'u-owner',
    inviteCode: 'nx185dn',
    collaborators: [
      { userId: 'u-owner', fullName: 'Duc Nguyen', email: 'duc@nomadix.app', role: 'OWNER', status: 'ACCEPTED' },
      { userId: 'u-user', fullName: 'Linh Tran', email: 'linh@nomadix.app', role: 'USER' as 'USER', status: 'ACCEPTED' },
    ],
    packingList: [
      { id: 'pk-mine', name: 'Sunscreen', category: 'Health', packed: false, assignees: ['Linh Tran'], assignee: 'Linh Tran' },
      { id: 'pk-owner', name: 'Trip Tripod', category: 'Tech', packed: false, assignees: ['Duc Nguyen'], assignee: 'Duc Nguyen' },
      { id: 'pk-all', name: 'Travel Adapter', category: 'Tech', packed: false, assignees: ['All Squad'], assignee: 'All Squad' },
    ],
    days: [
      {
        dayNumber: 1,
        distanceKm: 12.4,
        items: [
          {
            id: 'stop-sight-1',
            name: 'Marble Mountains (Ngũ Hành Sơn)',
            category: 'Sights',
            startTime: '08:30',
            endTime: '10:30',
            estimatedCost: 40000,
            lat: 16.0033,
            lng: 108.2633,
            completed: false,
          },
          {
            id: 'stop-meal-2',
            name: 'Mì Quảng Bà Mua',
            category: 'Restaurant',
            isMeal: true,
            mealType: 'Lunch',
            timeSlot: 'LUNCH',
            startTime: '12:00',
            endTime: '13:00',
            estimatedCost: 65000,
            lat: 16.0692,
            lng: 108.2186,
            completed: false,
          },
        ],
      },
    ],
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    useLanguageStore.getState().setLanguage('en');
    useCurrencyStore.setState({ displayCurrency: 'VND' });
    useMemoryStore.setState({
      memoriesByTrip: { 'trip-web-rbac-185': [] },
      fetchTripMemories: vi.fn().mockResolvedValue([]),
      uploadAndAddMemory: vi.fn().mockResolvedValue(true),
    });
    useExpenseStore.setState({
      expensesByTrip: { 'trip-web-rbac-185': [] },
      balancesByTrip: { 'trip-web-rbac-185': { totalSpend: 0, netBalances: [], settlements: [] } },
      fetchTripExpenses: vi.fn().mockResolvedValue([]),
    });
    useBlueprintStore.setState({ blueprints: [], fetchBlueprints: async () => [] });
  });

  it('RED-WEB-COST-01: Displays reference cost badges on both sight & meal stop cards and updates live on socket trip:updated payload', () => {
    useAuthStore.setState({
      user: { id: 'u-owner', fullName: 'Duc Nguyen', email: 'duc@nomadix.app' },
      isAuthenticated: true,
      accessToken: 'tok-owner',
    });

    let socketCallback: ((evt: unknown) => void) | null = null;
    vi.spyOn(socketModule, 'subscribeSocketEvent').mockImplementation((eventName, handler) => {
      if (eventName === 'trip:updated') socketCallback = handler;
      return () => {};
    });

    const selectTripMock = vi.fn().mockResolvedValue(squadTrip);
    useItineraryStore.setState({
      trips: [squadTrip],
      selectedTrip: squadTrip,
      selectTrip: selectTripMock,
    });

    render(
      <MemoryRouter initialEntries={['/plan/trip-web-rbac-185']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    const sightCost = screen.getByTestId('web-stop-cost-stop-sight-1');
    const mealCost = screen.getByTestId('web-stop-cost-stop-meal-2');
    expect(sightCost.textContent).toMatch(/40/);
    expect(mealCost.textContent).toMatch(/65/);

    // Socket push directly containing updated days immediately syncs stop tick across accounts
    expect(socketCallback).toBeTruthy();
    const pushedDays = [
      {
        ...squadTrip.days[0],
        items: squadTrip.days[0].items.map((it) =>
          it.id === 'stop-meal-2' ? { ...it, completed: true } : it
        ),
      },
    ];
    act(() => {
      socketCallback?.({
        tripId: 'trip-web-rbac-185',
        eventType: 'STOP_COMPLETION_UPDATED',
        payload: { days: pushedDays },
      });
    });

    expect(useItineraryStore.getState().selectedTrip?.days[0].items[1].completed).toBe(true);
  });

  it('RED-WEB-RBAC-01: OWNER/USER roles only (no EDITOR); USER cannot tick stops completed, CAN add photos & expenses, and ONLY ticks assigned packing items', () => {
    useAuthStore.setState({
      user: { id: 'u-user', fullName: 'Linh Tran', email: 'linh@nomadix.app' },
      isAuthenticated: true,
      accessToken: 'tok-user',
    });

    const toggleStopMock = vi.fn();
    const togglePackMock = vi.fn();
    useItineraryStore.setState({
      trips: [squadTrip],
      selectedTrip: squadTrip,
      selectTrip: vi.fn().mockResolvedValue(squadTrip),
      toggleStopCompleted: toggleStopMock,
      togglePackingItem: togglePackMock,
    });

    // 1. PlanDetailPage as USER hides stop completion checkboxes & edit controls, yet allows opening StopDetailModal to add photos
    render(
      <MemoryRouter initialEntries={['/plan/trip-web-rbac-185']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: 'Toggle stop completed' })).toBeNull();
    expect(screen.queryByTestId('web-add-stop-btn')).toBeNull();
    expect(screen.queryByTestId('web-swap-stop-btn-stop-sight-1')).toBeNull();

    // 2. StopDetailModal for USER keeps Add Photo enabled while hiding Mark Done toggle
    render(
      <StopDetailModal
        visible={true}
        tripId="trip-web-rbac-185"
        dayNumber={1}
        stop={squadTrip.days[0].items[0]}
        memories={[]}
        canAddPhoto={true}
        canCompleteStop={false}
        onClose={() => {}}
      />
    );
    expect(screen.getByTestId('web-stop-add-photo-btn')).toBeEnabled();
    expect(screen.queryByTestId('web-stop-modal-toggle-complete')).toBeNull();

    // 3. ExpensesTab for USER keeps + Add Expense visible
    render(
      <MemoryRouter>
        <ExpensesTab trip={squadTrip} isOwner={false} />
      </MemoryRouter>
    );
    expect(screen.getByTestId('web-add-expense-btn')).toBeEnabled();

    // 4. ManageTab as OWNER & USER has NO EDITOR/VIEWER roles, and USER can ONLY toggle pk-mine
    render(
      <MemoryRouter>
        <ManageTab trip={squadTrip} isOwner={false} />
      </MemoryRouter>
    );
    expect(screen.queryByText('EDITOR')).toBeNull();
    expect(screen.getByTestId('web-packing-checkbox-pk-mine')).not.toBeDisabled();
    expect(screen.getByTestId('web-packing-checkbox-pk-owner')).toBeDisabled();
    expect(screen.getByTestId('web-packing-checkbox-pk-all')).toBeDisabled();
  });

  it('RED-WEB-LOCATE-01: Explore Locate cards ALWAYS render a preview thumbnail image and localize all categories (including unrecognized ones) in Vietnamese mode', () => {
    useAuthStore.setState({
      user: { id: 'u-owner', fullName: 'Duc Nguyen', email: 'duc@nomadix.app' },
      isAuthenticated: true,
      accessToken: 'tok-owner',
    });
    useLanguageStore.getState().setLanguage('vi');
    usePlacesStore.setState({
      spots: [
        {
          id: 'vn-dn-marble-mountains',
          name: 'Marble Mountains (Ngũ Hành Sơn)',
          city: 'Da Nang',
          category: 'Sights',
          address: '81 Huyền Trân Công Chúa, Hòa Hải, Ngũ Hành Sơn, Đà Nẵng',
          lat: 16.0033,
          lng: 108.2633,
        } as unknown as never,
        {
          id: 'vn-hn-drinks',
          name: 'Cafe Giảng',
          city: 'Ha Noi',
          category: 'Drinks',
          lat: 21.032,
          lng: 105.853,
        } as unknown as never,
        {
          id: 'vn-dn-museum',
          name: 'Bảo tàng Chăm',
          city: 'Da Nang',
          category: 'Museum',
          lat: 16.06,
          lng: 108.223,
        } as unknown as never,
        {
          id: 'vn-unrecognized-cat',
          name: 'Hai Van Summit',
          city: 'Da Nang',
          category: 'Scenic Overlook',
          lat: 16.188,
          lng: 108.131,
        } as unknown as never,
        {
          id: 'vn-proto-cat',
          name: 'Son Tra Peak',
          city: 'Da Nang',
          category: 'constructor',
          lat: 16.12,
          lng: 108.28,
        } as unknown as never,
      ],
      favoritePlaces: [],
      fetchFavoritePlaces: vi.fn().mockResolvedValue([]),
      searchCitySpots: vi.fn().mockResolvedValue([]),
    });

    render(
      <MemoryRouter>
        <ExplorePage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId('web-explore-tab-locate'));
    const card = screen.getByTestId('web-locate-place-card-vn-dn-marble-mountains');
    const img = card.querySelector('img');
    expect(img).toBeTruthy();
    expect(img?.getAttribute('src')).toMatch(/^https?:\/\//i);
    expect(card.textContent).toContain('Thắng cảnh');

    const drinksCard = screen.getByTestId('web-locate-place-card-vn-hn-drinks');
    expect(drinksCard.textContent).toContain('Đồ uống');

    const museumCard = screen.getByTestId('web-locate-place-card-vn-dn-museum');
    expect(museumCard.textContent).toContain('Bảo tàng');

    const unrecognizedCard = screen.getByTestId('web-locate-place-card-vn-unrecognized-cat');
    expect(unrecognizedCard.textContent).not.toContain('Scenic Overlook');
    expect(unrecognizedCard.textContent).toContain('Thắng cảnh');

    const protoCard = screen.getByTestId('web-locate-place-card-vn-proto-cat');
    expect(protoCard.textContent).toContain('Thắng cảnh');
    expect(translateLocateCategory('constructor', (k) => TRANSLATIONS.vi[k])).toBe('Thắng cảnh');
    expect(translateLocateCategory('toString', (k) => TRANSLATIONS.vi[k])).toBe('Thắng cảnh');
  });

  it('RED-ASTRA-MAP-LANG-01: De-overlaps 16 co-latitude stops with >= 28 SVG px separation & keeps Web dictionary strings canonical', () => {
    const collinearPoints = Array.from({ length: 16 }, (_, idx) => ({
      id: `col-${idx + 1}`,
      x: 30 + idx * 20,
      y: 120,
    }));

    const placed = deoverlapScreenPoints(collinearPoints, 29, {
      minX: 20,
      maxX: 380,
      minY: 20,
      maxY: 220,
    });

    expect(placed.length).toBe(16);
    for (let i = 0; i < placed.length; i += 1) {
      expect(placed[i].x).toBeGreaterThanOrEqual(20);
      expect(placed[i].x).toBeLessThanOrEqual(380);
      expect(placed[i].y).toBeGreaterThanOrEqual(20);
      expect(placed[i].y).toBeLessThanOrEqual(220);
      for (let j = i + 1; j < placed.length; j += 1) {
        const dist = Math.hypot(placed[j].x - placed[i].x, placed[j].y - placed[i].y);
        expect(dist).toBeGreaterThanOrEqual(28);
      }
    }

    expect(TRANSLATIONS.en['plan.readiness.question']).toBe('Have you booked your flight or stay yet?');
    expect(TRANSLATIONS.vi['plan.readiness.question']).toBe('Bạn đã đặt vé máy bay hay khách sạn chưa?');
    expect(TRANSLATIONS.en['quickbook.eyebrow']).toBe('IN-PLAN QUICK BOOK · STAY IN YOUR ITINERARY');
    expect(TRANSLATIONS.en['quickbook.confirmFlight']).toBe('Confirm Flight & Link to Plan');

    // Duplicate display-name collaborators pass exact userId in assigneeIds from ManageTab
    const addPackingMock = vi.fn().mockResolvedValue(true);
    useAuthStore.setState({
      user: { id: 'u-owner', fullName: 'Duc Nguyen', email: 'duc@nomadix.app' },
      isAuthenticated: true,
      accessToken: 'tok-owner',
    });
    useItineraryStore.setState({
      addPackingItem: addPackingMock,
    });
    const dupNameTrip: TripItinerary = {
      ...squadTrip,
      collaborators: [
        { userId: 'u-owner', fullName: 'Duc Nguyen', role: 'OWNER', status: 'ACCEPTED' },
        { userId: 'u-linh-1', fullName: 'Linh Tran', email: 'linh1@nomadix.app', role: 'USER', status: 'ACCEPTED' },
        { userId: 'u-linh-2', fullName: 'Linh Tran', email: 'linh2@nomadix.app', role: 'USER', status: 'ACCEPTED' },
      ],
    };
    const mView = render(
      <MemoryRouter>
        <ManageTab trip={dupNameTrip} isOwner={true} />
      </MemoryRouter>
    );
    fireEvent.click(mView.getByTestId('web-packing-assignee-uid-u-linh-1'));
    const packInput = mView.getByTestId('web-add-packing-input');
    fireEvent.change(packInput, {
      target: { value: 'Camera Charger' },
    });
    fireEvent.submit(packInput.closest('form')!);
    expect(addPackingMock).toHaveBeenCalledWith(
      dupNameTrip.id,
      expect.objectContaining({
        name: 'Camera Charger',
        assigneeIds: ['u-linh-1'],
      })
    );
  });
});
