import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AppShell from '../../src/components/layout/AppShell';
import PlanHubPage from '../../src/pages/plan/PlanHubPage';
import PlanDetailPage from '../../src/pages/plan/PlanDetailPage';
import TripWizardModal from '../../src/components/plan/TripWizardModal';
import apiClient from '../../src/api/client';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useMemoryStore } from '../../src/stores/memory.store';
import { useAuthStore } from '../../src/stores/auth.store';

const REAL_GENERATE_MULTI_AGENT_PLAN = usePlacesStore.getState().generateMultiAgentPlan;

describe('Phase W3 RED: Plan Hub, 5-Agent AI Wizard, Mapbox GL Split-Screen, Swap + Undo, Stop Details & Privacy Consent', () => {
  const activeTrip = {
    id: 'trip-w3-dn',
    title: 'Da Nang Coastal Escape',
    destinationCity: 'Da Nang',
    status: 'ACTIVE' as const,
    startDate: '2027-03-10',
    endDate: '2027-03-12',
    tripPace: 'BALANCED',
    privacyLevel: 'PRIVATE' as const,
    allowAnonymousPoiGrounding: false,
    includeAnonymizedExpenses: false,
    ownerId: 'u-owner-1',
    inviteCode: 'nx-dn-999',
    collaborators: [
      { userId: 'u-owner-1', fullName: 'Duc Nguyen', role: 'OWNER' as const, status: 'ACCEPTED' as const },
      { userId: 'u-mate-2', fullName: 'Linh Tran', role: 'EDITOR' as const, status: 'ACCEPTED' as const },
    ],
    days: [
      {
        dayNumber: 1,
        title: 'Coast & Bridges',
        distanceKm: 12.4,
        items: [
          {
            id: 'stop-1',
            name: 'My Khe Beach',
            category: 'Beach',
            startTime: '08:30',
            endTime: '10:30',
            coordinates: { lat: 16.0592, lng: 108.2465 },
            completed: false,
          },
          {
            id: 'stop-2',
            name: 'Dragon Bridge',
            category: 'Landmark',
            startTime: '17:30',
            endTime: '19:00',
            coordinates: { lat: 16.061, lng: 108.227 },
            completed: false,
          },
        ],
      },
      {
        dayNumber: 2,
        title: 'Marble & Peninsula',
        distanceKm: 18.1,
        items: [
          {
            id: 'stop-3',
            name: 'Marble Mountains',
            category: 'Sights',
            startTime: '09:00',
            endTime: '11:30',
            coordinates: { lat: 16.0033, lng: 108.2633 },
            completed: false,
          },
        ],
      },
    ],
  };

  const completedTrip = {
    ...activeTrip,
    id: 'trip-w3-hist',
    title: 'Hanoi Heritage Archive',
    destinationCity: 'Ha Noi',
    status: 'COMPLETED' as const,
    collaborators: [
      { userId: 'u-owner-1', fullName: 'Duc Nguyen', role: 'OWNER' as const, status: 'ACCEPTED' as const },
    ],
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      user: { id: 'u-owner-1', fullName: 'Duc Nguyen', email: 'duc@nomadix.app' },
      isAuthenticated: true,
      accessToken: 'tok-w3',
    });
    usePlacesStore.setState({
      spots: [
        { id: 'alt-1', name: 'Son Tra Linh Ung Pagoda', category: 'Culture', coordinates: { lat: 16.1003, lng: 108.2778 } },
      ],
      isPlanningAi: false,
      activePlanningCity: '',
      searchCitySpots: vi.fn().mockResolvedValue([]),
      generateMultiAgentPlan: vi.fn().mockResolvedValue({ days: activeTrip.days, source: 'MULTI_AGENT_AI' }),
    });
    useMemoryStore.setState({
      memoriesByTrip: {
        'trip-w3-dn': [
          {
            id: 'mem-1',
            tripId: 'trip-w3-dn',
            stopId: 'stop-1',
            dayNumber: 1,
            photoUri: 'https://pub-f221d1e71c7047498ed6f79267e39802.r2.dev/social/dn1.jpg',
            caption: 'Morning waves at My Khe',
            authorName: 'Duc Nguyen',
          },
        ],
      },
      isUploading: false,
      fetchTripMemories: vi.fn().mockResolvedValue([]),
      uploadAndAddMemory: vi.fn().mockResolvedValue(null),
    });
    useItineraryStore.setState({
      trips: [activeTrip, completedTrip],
      pendingInvites: [
        {
          id: 'trip-inv-1',
          title: 'Tokyo Ramen Squad',
          destinationCity: 'Tokyo',
          ownerName: 'Minh Le',
          role: 'EDITOR',
        },
      ],
      selectedTrip: activeTrip,
      isLoading: false,
      isOfflineSnapshot: true,
      lastUndoSnapshot: null,
      fetchTrips: vi.fn().mockResolvedValue([activeTrip, completedTrip]),
      selectTrip: vi.fn().mockResolvedValue(activeTrip),
      createTrip: vi.fn().mockResolvedValue(activeTrip),
      updateTripMeta: vi.fn().mockResolvedValue(activeTrip),
      deleteTrip: vi.fn().mockResolvedValue(true),
      joinByInviteCode: vi.fn().mockResolvedValue(activeTrip),
      respondToInvite: vi.fn().mockResolvedValue(true),
      fetchDayAlternatives: vi.fn().mockResolvedValue([
        { id: 'alt-1', name: 'Son Tra Linh Ung Pagoda', category: 'Culture', distanceKm: 4.2 },
      ]),
      editDayStop: vi.fn().mockImplementation(async () => {
        useItineraryStore.setState({ lastUndoSnapshot: activeTrip });
        return activeTrip;
      }),
      undoLastStopEdit: vi.fn().mockResolvedValue(activeTrip),
      updatePrivacy: vi.fn().mockResolvedValue(activeTrip),
      generateRecapLink: vi.fn().mockResolvedValue({ shareUrl: 'https://nomadix.app/recap/abc123', token: 'abc123' }),
      revokeRecapLink: vi.fn().mockResolvedValue(true),
    });
  });

  it('RED-WEB-W3-01: PlanHubPage shows Active vs History split, Pending Invites, Join Code, Offline Read-Only Banner & Solo/Squad badges', () => {
    render(
      <MemoryRouter>
        <PlanHubPage />
      </MemoryRouter>
    );

    expect(screen.getByTestId('web-offline-readonly-banner')).toBeInTheDocument();
    expect(screen.getByText('Da Nang Coastal Escape')).toBeInTheDocument();
    expect(screen.getByText(/Squad · 2/i)).toBeInTheDocument();
    expect(screen.getByText('Tokyo Ramen Squad')).toBeInTheDocument();
    expect(screen.getByTestId('web-join-code-input')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('web-plan-tab-history'));
    expect(screen.getByText('Hanoi Heritage Archive')).toBeInTheDocument();
    expect(screen.getByText(/Solo · 1/i)).toBeInTheDocument();
  });

  it('RED-WEB-W3-02: PlanHubPage opens 5-Step AI Trip Wizard and shows Full-Screen 5-Agent AI Loading Overlay when isPlanningAi is true', () => {
    usePlacesStore.setState({ isPlanningAi: true, activePlanningCity: 'Da Nang' });
    render(
      <MemoryRouter>
        <PlanHubPage />
      </MemoryRouter>
    );

    expect(screen.getByTestId('web-multi-agent-overlay')).toBeInTheDocument();
    expect(screen.getByText(/Choosing standout stops/i)).toBeInTheDocument();

    act(() => {
      usePlacesStore.setState({ isPlanningAi: false });
    });
    fireEvent.click(screen.getByTestId('web-new-plan-btn'));
    expect(screen.getByTestId('web-trip-wizard-modal')).toBeInTheDocument();
  });

  it('RED-WEB-W3-03: PlanDetailPage renders Desktop Split-Screen with MapboxRouteMap and NEVER renders a Delete button in Plan Details header', () => {
    render(
      <MemoryRouter initialEntries={['/plan/trip-w3-dn']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('web-mapbox-route-map')).toBeInTheDocument();
    expect(screen.getAllByText('My Khe Beach').length).toBeGreaterThan(0);
    expect(screen.queryByTestId('web-plan-detail-delete-btn')).toBeNull();
  });

  it('RED-WEB-W3-04: Clicking Swap opens SwapStopModal and applying a swap displays Undo bar', async () => {
    render(
      <MemoryRouter initialEntries={['/plan/trip-w3-dn']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId('web-swap-stop-btn-stop-1'));
    await waitFor(() => {
      expect(screen.getByTestId('web-swap-stop-modal')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Son Tra Linh Ung Pagoda')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId('web-swap-apply-alt-1'));

    await waitFor(() => {
      expect(screen.getByTestId('web-stop-undo-btn')).toBeInTheDocument();
    });
  });

  it('RED-WEB-W3-05: Clicking a stop opens StopDetailModal with single Add Photo button and check-in gallery', () => {
    render(
      <MemoryRouter initialEntries={['/plan/trip-w3-dn']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId('web-stop-card-stop-1'));
    expect(screen.getByTestId('web-stop-detail-modal')).toBeInTheDocument();
    expect(screen.getByTestId('web-stop-add-photo-btn')).toBeInTheDocument();
    expect(screen.getByText('Morning waves at My Khe')).toBeInTheDocument();
  });

  it('RED-WEB-W3-06: Privacy Shield opens TripPrivacyConsentModal with POI grounding OFF by default and Web Recap generator', async () => {
    render(
      <MemoryRouter initialEntries={['/plan/trip-w3-dn']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId('web-plan-privacy-btn'));
    expect(screen.getByTestId('web-privacy-consent-modal')).toBeInTheDocument();
    const poiToggle = screen.getByTestId('web-privacy-poi-toggle') as HTMLInputElement;
    expect(poiToggle.checked).toBe(false);

    fireEvent.click(screen.getByTestId('web-recap-generate-btn'));
    await waitFor(() => {
      expect(screen.getByText(/nomadix\.app\/recap\/abc123/i)).toBeInTheDocument();
    });
  });

  it('RED-TD173-WEB-01: Web MultiAgentLoadingOverlay scopes only inside /plan below navigation bars so user can freely switch tabs and shows generating badge on Plan link', () => {
    usePlacesStore.setState({ isPlanningAi: true, activePlanningCity: 'Hanoi' });

    render(
      <MemoryRouter initialEntries={['/plan']}>
        <AppShell>
          <Routes>
            <Route path="/plan" element={<PlanHubPage />} />
            <Route path="/explore" element={<div data-testid="web-explore-stub">Explore Stub Screen</div>} />
            <Route path="/flights" element={<div data-testid="web-flights-stub">Flights Stub Screen</div>} />
          </Routes>
        </AppShell>
      </MemoryRouter>
    );

    const overlay = screen.getByTestId('web-multi-agent-overlay');
    expect(overlay).toBeInTheDocument();
    expect(overlay.className).not.toContain('z-[70]');
    expect(overlay.className).not.toContain('inset-0');
    expect(overlay.className).toContain('z-20');

    // Switch tab to Explore while Plan AI generation runs in background
    const exploreLinks = screen.getAllByRole('link', { name: /Explore/i });
    fireEvent.click(exploreLinks[0]);

    expect(screen.getByTestId('web-explore-stub')).toBeInTheDocument();
    expect(screen.queryByTestId('web-multi-agent-overlay')).toBeNull();
    expect(screen.getAllByTestId('web-plan-generating-dot').length).toBeGreaterThan(0);

    // Return to Plan tab and overlay is still active
    const planLinks = screen.getAllByRole('link', { name: /Plan/i });
    fireEvent.click(planLinks[0]);
    expect(screen.getByTestId('web-multi-agent-overlay')).toBeInTheDocument();
  });

  it('RED-TD175-WEB-01: Web MultiAgentLoadingOverlay prevents flex top-clipping overflow, removes text truncation, displays live % counter and background-navigation hint', () => {
    usePlacesStore.setState({
      isPlanningAi: true,
      activePlanningCity: 'Da Nang',
      agentProgress: {
        stage: 'SYNTHESIS',
        label: 'Sequencing opening hours & scenic routes...',
        progressPct: 68,
        iteration: 2,
      },
    });

    render(
      <MemoryRouter>
        <PlanHubPage />
      </MemoryRouter>
    );

    const overlay = screen.getByTestId('web-multi-agent-overlay');
    expect(overlay.className).not.toContain('items-center');
    expect(screen.getByTestId('web-ma-card').className).toContain('my-auto');
    expect(screen.getByTestId('web-ma-progress-pct')).toHaveTextContent('68%');
    expect(screen.getByTestId('web-ma-background-hint')).toBeInTheDocument();

    const stepHeadings = screen.getAllByText(/Arranging your days/i);
    expect(stepHeadings.length).toBeGreaterThanOrEqual(2);
    stepHeadings.forEach((el) => expect(el.className).not.toContain('truncate'));
  });

  it('RED-TD176-WEB-01: Web MultiAgentLoadingOverlay spans smoothly to bottom-0 behind the floating mobile dock with pb-24 safe clearance', () => {
    usePlacesStore.setState({ isPlanningAi: true, activePlanningCity: 'Hanoi' });

    render(
      <MemoryRouter>
        <PlanHubPage />
      </MemoryRouter>
    );

    const overlay = screen.getByTestId('web-multi-agent-overlay');
    expect(overlay.className).toContain('bottom-0');
    expect(overlay.className).toContain('pb-24');
    expect(overlay.className).not.toContain('bottom-20');
  });

  it('RED-TD177-WEB-01: Store-owned AI generation completes & surfaces toast across tab switches, fast-fails HTTP 400 statusCode, and surfaces errors instead of empty silent drops', async () => {
    // Part A: HTTP 400 (normalized error.statusCode) fast-fails without hitting sync /places/multi-agent-plan
    const err400 = Object.assign(new Error('Invalid city input'), {
      code: 'VALIDATION_ERROR',
      statusCode: 400,
    });
    const postSpy = vi.spyOn(apiClient, 'post').mockRejectedValue(err400);
    await act(async () => {
      const res400 = await REAL_GENERATE_MULTI_AGENT_PLAN.call(usePlacesStore.getState(), {
        city: 'Hanoi',
        daysCount: 3,
      });
      expect(res400).toBeNull();
    });
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy.mock.calls[0][0]).toBe('/places/multi-agent-plan/jobs');
    expect(usePlacesStore.getState().error).toContain('Invalid city input');
    postSpy.mockRestore();

    // Part B: Full cross-tab background pipeline in AppShell + PlanHubPage
    let resolveAi!: (val: unknown) => void;
    const deferredAi = new Promise((res) => {
      resolveAi = res;
    });
    let resolveCreate!: (val: unknown) => void;
    const deferredCreate = new Promise((res) => {
      resolveCreate = res;
    });
    const mockCreateTrip = vi.fn().mockImplementation(() => deferredCreate);
    useItineraryStore.setState({ createTrip: mockCreateTrip });
    usePlacesStore.setState({
      generateMultiAgentPlan: vi.fn().mockImplementation(() => {
        usePlacesStore.setState({ isPlanningAi: true, activePlanningCity: 'Da Nang' });
        return deferredAi;
      }),
    });

    render(
      <MemoryRouter initialEntries={['/plan']}>
        <AppShell>
          <Routes>
            <Route path="/plan" element={<PlanHubPage />} />
            <Route path="/explore" element={<div data-testid="web-explore-stub">Explore Stub</div>} />
          </Routes>
        </AppShell>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByTestId('web-new-plan-btn'));
    fireEvent.click(screen.getByText('5. Launch'));
    fireEvent.click(screen.getByText(/Generate with 5-Agent AI/i));

    // Switch to Explore while generation runs
    fireEvent.click(screen.getAllByRole('link', { name: /Explore/i })[0]);
    expect(screen.getByTestId('web-explore-stub')).toBeInTheDocument();

    // Finish AI generation -> overlay/loading MUST stay active until createTrip resolves!
    await act(async () => {
      resolveAi({
        days: activeTrip.days,
        source: 'MULTI_AGENT_AI',
        tripTitle: 'D'.repeat(120),
      });
    });

    await waitFor(() => {
      expect(mockCreateTrip).toHaveBeenCalledTimes(1);
    });
    // Still saving in DB -> generating indicator stays ON until createTrip resolves
    expect(usePlacesStore.getState().isPlanningAi).toBe(true);

    // Title passed to createTrip must be safely truncated <= 100 chars per Joi schema
    expect(mockCreateTrip.mock.calls[0][0].title.length).toBeLessThanOrEqual(100);

    await act(async () => {
      resolveCreate({ ...activeTrip, id: 'trip-bg-saved', title: 'Da Nang BG Plan' });
    });

    await waitFor(() => {
      expect(usePlacesStore.getState().isPlanningAi).toBe(false);
      expect(screen.getByTestId('web-plan-ready-toast')).toBeInTheDocument();
    });

    // Part C: If AI fails AND 0 candidate spots exist, DO NOT save an empty 0-stop itinerary silently; show error banner
    const emptyCreateSpy = vi.fn().mockResolvedValue(activeTrip);
    useItineraryStore.setState({ createTrip: emptyCreateSpy });
    usePlacesStore.setState({
      spots: [],
      error: 'AI provider unreachable',
      generateMultiAgentPlan: vi.fn().mockResolvedValue(null),
    });
    fireEvent.click(screen.getAllByRole('link', { name: /Plan/i })[0]);
    fireEvent.click(screen.getByTestId('web-new-plan-btn'));
    fireEvent.click(screen.getByText('5. Launch'));
    fireEvent.click(screen.getByText(/Generate with 5-Agent AI/i));

    await waitFor(() => {
      expect(screen.getByTestId('web-plan-error-banner')).toBeInTheDocument();
    });
    expect(emptyCreateSpy).not.toHaveBeenCalled();
  });

  it('RED-TD177-WEB-02: Guards Guest Mode before generation, syncs typed country, resets wizard step on reopen, and displays budget allocation + openingHours/weatherAdvisory in PlanDetailPage', async () => {
    // 1. Guest mode notice
    useAuthStore.setState({
      user: { id: 'guest', fullName: 'Guest Traveler', email: 'guest@nomadix.app', role: 'Viewer' },
      isAuthenticated: true,
      isGuest: true,
      accessToken: null,
    });
    render(
      <MemoryRouter>
        <PlanHubPage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByTestId('web-new-plan-btn'));
    expect(screen.getByTestId('web-guest-login-notice')).toBeInTheDocument();

    // 2. Typed city clears stale "Vietnam" country and reopening resets Wizard back to Step 1
    useAuthStore.setState({
      user: { id: 'u-owner-1', fullName: 'Duc Nguyen', email: 'duc@nomadix.app' },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-w3',
    });
    const spyCreate = vi.fn().mockResolvedValue({ ...activeTrip, id: 'trip-tokyo-1' });
    useItineraryStore.setState({ createTrip: spyCreate });
    usePlacesStore.setState({
      cities: [],
      spots: [{ id: 'tk-1', name: 'Senso-ji Temple', category: 'Culture', lat: 35.7148, lng: 139.7967 }],
      searchGlobalCities: vi.fn().mockResolvedValue([]),
      generateMultiAgentPlan: vi.fn().mockResolvedValue({
        days: [{ dayNumber: 1, title: 'Tokyo Day 1', items: [{ id: 'tk-1', name: 'Senso-ji', lat: 35.7148, lng: 139.7967 }] }],
        source: 'MULTI_AGENT_AI',
      }),
    });

    const wizard = render(
      <MemoryRouter>
        <TripWizardModal visible={true} onClose={vi.fn()} onCreated={vi.fn()} />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByTestId('web-city-search-input'), { target: { value: 'Tokyo' } });
    fireEvent.click(screen.getByText('5. Launch'));
    fireEvent.click(screen.getByText(/Generate with 5-Agent AI/i));

    await waitFor(() => {
      expect(spyCreate).toHaveBeenCalledTimes(1);
    });
    expect(spyCreate.mock.calls[0][0].country).not.toBe('Vietnam');

    // Close & reopen modal -> must reset back to Step 1 (search input visible, not stuck at Step 5)
    wizard.rerender(
      <MemoryRouter>
        <TripWizardModal visible={false} onClose={vi.fn()} onCreated={vi.fn()} />
      </MemoryRouter>
    );
    wizard.rerender(
      <MemoryRouter>
        <TripWizardModal visible={true} onClose={vi.fn()} onCreated={vi.fn()} />
      </MemoryRouter>
    );
    expect(screen.getByTestId('web-city-search-input')).toBeInTheDocument();

    // 3. PlanDetailPage shows AI budget allocation, weatherAdvisory, bestTimeToVisit & openingHours
    const enrichedTrip = {
      ...activeTrip,
      id: 'trip-enriched-web',
      aiAgentMeta: {
        source: 'MULTI_AGENT_AI',
        iterations: 2,
        budgetPlan: {
          allocation: {
            diningAndCoffee: 1400000,
            sightseeingAndTickets: 1200000,
            localTransit: 400000,
          },
        },
        survivalKit: { transportGuide: 'Use GrabCar' },
      },
      days: [
        {
          dayNumber: 1,
          title: 'Day 1',
          weatherAdvisory: 'Light afternoon showers — carry compact umbrella.',
          items: [
            {
              ...activeTrip.days[0].items[0],
              bestTimeToVisit: 'MORNING',
              openingHours: '06:00-20:00',
            },
          ],
        },
      ],
    };
    useItineraryStore.setState({ selectedTrip: enrichedTrip, trips: [enrichedTrip] });
    render(
      <MemoryRouter initialEntries={['/plan/trip-enriched-web']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );
    fireEvent.click(screen.getByTestId('web-concierge-toggle-btn'));
    expect(screen.getByTestId('web-concierge-budget-breakdown')).toBeInTheDocument();
    expect(screen.getByTestId('web-day-weather-advisory')).toHaveTextContent(/compact umbrella/i);
    expect(screen.getByText(/06:00-20:00/)).toBeInTheDocument();
  });

  it('RED-TD178-WEB-01: Web Wizard & PlanDetail match Mobile depth (Trending picks, Stay options, Photo Spot cards, Boarding Pass preview, Hero Progress, Optimize Day, Add Stop, Directions, and correct non-DaNang map center)', async () => {
    useAuthStore.setState({
      user: { id: 'u-owner-1', fullName: 'Duc Nguyen', email: 'duc@nomadix.app' },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-w3',
    });

    render(
      <MemoryRouter>
        <TripWizardModal visible={true} onClose={vi.fn()} onCreated={vi.fn()} />
      </MemoryRouter>
    );

    // Step 1: Trending destinations quick-pick cards including Vientiane (Viêng Chăn)
    expect(screen.getByTestId('web-wizard-trending-list')).toBeInTheDocument();

    // Step 2: Stay options (Hotel / Airbnb / Friends / Skip) + hotel suggestions
    fireEvent.click(screen.getByText('2. Stay'));
    expect(screen.getByTestId('web-stay-option-airbnb')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('web-stay-option-hotel'));
    expect(screen.getByTestId('web-wizard-hotel-suggestions')).toBeInTheDocument();

    // Step 4: Spots rendered with photos and fallback curated city catalog when store spots is empty
    usePlacesStore.setState({ spots: [] });
    fireEvent.click(screen.getByText('4. Spots'));
    const spotImgs = screen.getAllByTestId('web-wizard-spot-image');
    expect(spotImgs.length).toBeGreaterThanOrEqual(6);

    // Step 5: Boarding pass preview + canonical USER co-planner role (EDITOR removed)
    fireEvent.click(screen.getByText('5. Launch'));
    expect(screen.getByTestId('web-wizard-boarding-preview')).toBeInTheDocument();
    expect(screen.queryByTestId('web-wizard-role-editor')).toBeNull();
    expect(screen.getByText(/USER \(Squad Member\)/i)).toBeInTheDocument();

    // PlanDetailPage Mobile Parity + Viengkham map center (must NOT default empty Day 2 to Da Nang 16.0544)
    const laosTrip = {
      ...activeTrip,
      id: 'trip-laos-vk',
      title: 'Viengkham Exploration',
      destinationCity: 'Viengkham',
      country: 'Laos',
      days: [
        {
          dayNumber: 1,
          title: 'Day 1',
          distanceKm: 6.4,
          items: [
            {
              id: 'vk-1',
              name: 'Viengkham Riverside Market',
              category: 'Food',
              startTime: '09:00',
              lat: 18.436,
              lng: 102.536,
              coordinates: { lat: 18.436, lng: 102.536 },
              completed: false,
            },
          ],
        },
        {
          dayNumber: 2,
          title: 'Day 2',
          distanceKm: 0,
          items: [],
        },
      ],
    };
    const editDayStopSpy = vi.fn().mockResolvedValue(laosTrip);
    useItineraryStore.setState({ selectedTrip: laosTrip, trips: [laosTrip], editDayStop: editDayStopSpy });

    render(
      <MemoryRouter initialEntries={['/plan/trip-laos-vk']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('web-plan-hero-card')).toBeInTheDocument();
    expect(screen.getByTestId('web-plan-distance-banner')).toBeInTheDocument();
    expect(screen.getByTestId('web-add-stop-btn')).toBeInTheDocument();
    expect(screen.getByTestId('web-stop-directions-btn-vk-1')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('web-optimize-day-btn'));
    expect(editDayStopSpy).toHaveBeenCalledWith('trip-laos-vk', 1, { action: 'OPTIMIZE_DAY' });

    // Switch to Day 2 (0 stops) -> MapboxRouteMap must infer center from trip stops (~18.436, 102.536), NOT Da Nang!
    fireEvent.click(screen.getByText('Day 2'));
    const mapEl = screen.getByTestId('web-mapbox-route-map');
    const centerLat = Number(mapEl.getAttribute('data-center-lat'));
    expect(Math.abs(centerLat - 18.436)).toBeLessThan(0.5);
  });

  it('RED-TD179-WEB-01: Selecting Hotel prompts for breakfast inclusion before generating, passes hotelBreakfastIncluded, and PlanDetailPage renders meal badges', async () => {
    const genMock = vi.fn().mockResolvedValue({
      days: [
        {
          dayNumber: 1,
          title: 'Day 1',
          items: [
            {
              id: 'meal-bf-1',
              name: 'Breakfast at Settha Palace Hotel',
              category: 'Dining',
              timeSlot: 'BREAKFAST',
              isHotelMeal: true,
              startTime: '07:30',
              endTime: '08:15',
              lat: 17.968,
              lng: 102.611,
            },
            {
              id: 'meal-ln-1',
              name: 'Khop Chai Deu Kitchen',
              category: 'Food',
              timeSlot: 'LUNCH',
              startTime: '12:00',
              endTime: '13:15',
              lat: 17.9665,
              lng: 102.6075,
            },
            {
              id: 'meal-dn-1',
              name: 'Kualao Heritage Restaurant',
              category: 'Restaurant',
              timeSlot: 'DINNER',
              startTime: '18:30',
              endTime: '19:45',
              lat: 17.9672,
              lng: 102.6088,
            },
          ],
        },
      ],
      source: 'MULTI_AGENT_AI',
    });
    const createTripSpy = vi.fn().mockResolvedValue({ id: 'trip-bf-1', title: 'Vientiane Meals', days: [] });
    useAuthStore.setState({
      user: { id: 'u-owner-1', fullName: 'Duc Nguyen', email: 'duc@nomadix.app' },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-w3',
    });
    usePlacesStore.setState({ generateMultiAgentPlan: genMock });
    useItineraryStore.setState({ createTrip: createTripSpy });

    render(
      <MemoryRouter>
        <TripWizardModal visible={true} onClose={vi.fn()} onCreated={vi.fn()} />
      </MemoryRouter>
    );

    // Select Hotel on Step 2 WITHOUT answering breakfast question
    fireEvent.click(screen.getByText('2. Stay'));
    fireEvent.click(screen.getByTestId('web-stay-option-hotel'));
    expect(screen.getByTestId('web-stay-breakfast-yes')).toBeInTheDocument();
    expect(screen.getByTestId('web-stay-breakfast-no')).toBeInTheDocument();

    // Jump to Launch and click Generate -> MUST prompt via Gate Modal before generating!
    fireEvent.click(screen.getByText('5. Launch'));
    fireEvent.click(screen.getByText(/Generate with 5-Agent AI/i));
    expect(genMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('web-hotel-breakfast-gate-modal')).toBeInTheDocument();

    // Confirm hotel breakfast included -> proceeds to generate immediately with hotelBreakfastIncluded: true
    fireEvent.click(screen.getByTestId('web-gate-breakfast-yes'));
    await waitFor(() => {
      expect(genMock).toHaveBeenCalledWith(
        expect.objectContaining({ hotelBreakfastIncluded: true })
      );
    });

    // PlanDetailPage displays explicit meal slot pills (Breakfast / Lunch / Dinner)
    const mealTrip = {
      ...activeTrip,
      id: 'trip-meals-ui',
      days: [
        {
          dayNumber: 1,
          title: 'Day 1',
          distanceKm: 4.5,
          items: [
            {
              id: 'm-bf',
              name: 'Breakfast at Settha Palace Hotel',
              category: 'Dining',
              timeSlot: 'BREAKFAST',
              isHotelMeal: true,
              startTime: '07:30',
              lat: 17.968,
              lng: 102.611,
              completed: false,
            },
            {
              id: 'm-ln',
              name: 'Khop Chai Deu',
              category: 'Food',
              timeSlot: 'LUNCH',
              startTime: '12:00',
              lat: 17.9665,
              lng: 102.6075,
              completed: false,
            },
          ],
        },
      ],
    };
    useItineraryStore.setState({ selectedTrip: mealTrip, trips: [mealTrip] });

    render(
      <MemoryRouter initialEntries={['/plan/trip-meals-ui']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('web-stop-meal-badge-m-bf')).toHaveTextContent(/Breakfast/i);
    expect(screen.getByTestId('web-stop-meal-badge-m-ln')).toHaveTextContent(/Lunch/i);
  });
});
