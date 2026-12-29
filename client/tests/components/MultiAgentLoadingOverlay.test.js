import React from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import apiClient from '../../src/api/client';
import MultiAgentLoadingOverlay from '../../src/components/plan/MultiAgentLoadingOverlay';
import App from '../../App';
import PlanScreen from '../../src/screens/plan/PlanScreen';
import { useAuthStore } from '../../src/stores/auth.store';
import { useBlueprintStore } from '../../src/stores/blueprint.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { useThemeStore, lightColors, darkColors } from '../../src/stores/theme.store';

jest.mock('../../src/api/client', () => ({
  __esModule: true,
  default: {
    get: jest.fn(() => Promise.resolve([])),
    post: jest.fn(),
  },
}));

describe('TD-99 TDD RED: Full-Screen Multi-Agent Loading Overlay & Rich Timing/Transit Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useThemeStore.getState().setThemeMode('light');
    usePlacesStore.getState().reset();
    useItineraryStore.setState({
      trips: [],
      currentTrip: null,
      isLoading: false,
      error: null,
    });
  });

  test('RED-FE-MA-LOAD-01: MultiAgentLoadingOverlay renders 5 live agent stages + destination city when visible and returns null when hidden', () => {
    const hidden = render(<MultiAgentLoadingOverlay visible={false} city="Da Nang" />);
    expect(hidden.queryByTestId('multi-agent-loading-overlay')).toBeNull();

    const shown = render(<MultiAgentLoadingOverlay visible={true} city="Da Nang" />);
    expect(shown.getByTestId('multi-agent-loading-overlay')).toBeTruthy();
    expect(shown.getByText(/Da Nang/i)).toBeTruthy();
    expect(shown.getByText(/Choosing standout stops/i)).toBeTruthy();
    expect(shown.getByText(/Arranging routes & timing/i)).toBeTruthy();
    expect(shown.getByText(/Adding local travel notes/i)).toBeTruthy();
  });

  test('RED-FE-MA-LOAD-02: PlanScreen displays MultiAgentLoadingOverlay while generating and persists startTime, endTime, durationMinutes, bestTimeToVisit & real transitToNext', async () => {
    let resolveMultiAgent;
    const pendingMultiAgent = new Promise((resolve) => {
      resolveMultiAgent = resolve;
    });

    apiClient.post.mockImplementation((url) => {
      if (url === '/places/multi-agent-plan') {
        return pendingMultiAgent;
      }
      return Promise.resolve({ itinerary: null });
    });

    const { getByTestId, queryByTestId } = render(<PlanScreen />);

    fireEvent.press(getByTestId('saved-trips-create-new-btn'));
    fireEvent.press(getByTestId('trending-destination-danang'));
    fireEvent.press(getByTestId('when-next-btn'));
    fireEvent.press(getByTestId('preferences-next-btn'));
    fireEvent.press(getByTestId('spots-continue-btn'));
    fireEvent.press(getByTestId('stay-continue-btn'));
    fireEvent.press(getByTestId('invite-share-view-plan-btn'));
    fireEvent.press(getByTestId('stay-gate-breakfast-no'));

    // While AI Agents are searching & ranking, full-screen loading overlay must be visible
    await waitFor(
      () => {
        expect(getByTestId('multi-agent-loading-overlay')).toBeTruthy();
      },
      { timeout: 5000 }
    );

    // Resolve Multi-Agent response with rich timing, bestTimeToVisit, rankScore & real transit
    await act(async () => {
      resolveMultiAgent({
        source: 'MULTI_AGENT_AI',
        tripTitle: 'Da Nang AI Ranked & Optimized Route',
        city: 'Đà Nẵng',
        daysCount: 3,
        days: [
          {
            dayNumber: 1,
            dayIndex: 1,
            title: 'Son Tra & Riverside Gems',
            distanceKm: 7.4,
            items: [
              {
                id: 'ai-disc-1',
                title: 'Linh Ung Pagoda',
                name: 'Linh Ung Pagoda',
                category: 'Sights',
                lat: 16.1003,
                lng: 108.2777,
                timeSlot: 'MORNING',
                startTime: '08:30',
                endTime: '10:00',
                duration: '1.5h',
                durationMinutes: 90,
                bestTimeToVisit: 'MORNING',
                bestTimeReason: 'Cool breeze and panoramic morning bay views',
                rankScore: 9.7,
                estimatedCost: 0,
                notes: 'Top ranked scenic viewpoint',
                transitToNext: { mode: 'DRIVING', distanceKm: 7.4, durationMinutes: 16 },
              },
            ],
          },
        ],
        tips: ['Visit Linh Ung before 10:00 for clear views'],
        critique: { passed: true, issues: [], totalEstimatedCost: 0 },
        trace: [{ step: 'OPEN_WORLD_DISCOVERY', discoveredCount: 15 }],
      });
    });

    await waitFor(
      () => {
        expect(queryByTestId('multi-agent-loading-overlay')).toBeNull();
        const saved = useItineraryStore.getState().trips[0];
        expect(saved?.days?.[0]?.distanceKm).toBe(7.4);
      },
      { timeout: 5000 }
    );

    const saved = useItineraryStore.getState().trips[0];
    expect(saved.days[0].items[0]).toMatchObject({
      startTime: '08:30',
      endTime: '10:00',
      durationMinutes: 90,
      bestTimeToVisit: 'MORNING',
      rankScore: 9.7,
      transitToNext: { mode: 'DRIVING', distanceKm: 7.4, durationMinutes: 16 },
    });
  });

  test('RED-TD175-MOB-01: UI/UX Pro Max MultiAgentLoadingOverlay renders SVG step icons (zero unicode checkmarks), live progress %, ScrollView safe centering, and tab-switching hint', () => {
    usePlacesStore.setState({
      agentProgress: {
        stage: 'ROUTE_OPTIMIZE',
        label: 'Optimizing 1-way corridors across Da Nang...',
        progressPct: 72,
        iteration: 1,
      },
    });

    const view = render(<MultiAgentLoadingOverlay visible={true} city="Da Nang" />);

    expect(view.getByTestId('multi-agent-progress-percent')).toBeTruthy();
    expect(view.getByText('72%')).toBeTruthy();
    expect(view.queryByText('✓')).toBeNull();
    expect(view.getAllByTestId('lucide-icon-check').length).toBeGreaterThanOrEqual(3);
    expect(view.getByTestId('ma-background-hint')).toBeTruthy();

    const scroll = view.UNSAFE_getByType(ScrollView);
    const contentStyle = StyleSheet.flatten(scroll.props.contentContainerStyle);
    expect(contentStyle.flexGrow).toBe(1);
  });

  test('RED-TD176-MOB-01: MultiAgentLoadingOverlay matches exact Mobile colors.background (no #F5F6F2 cut), removes elevation > tabbar, and clears bottom dock', () => {
    act(() => {
      useThemeStore.getState().setThemeMode('light');
    });
    const lightView = render(<MultiAgentLoadingOverlay visible={true} city="Da Nang" />);
    const lightOverlay = StyleSheet.flatten(
      lightView.getByTestId('multi-agent-loading-overlay').props.style
    );
    expect(lightOverlay.backgroundColor).toBe(lightColors.background);
    expect(lightOverlay.backgroundColor).not.toBe('#F5F6F2');
    expect(lightOverlay.elevation || 0).toBe(0);

    const scroll = lightView.UNSAFE_getByType(ScrollView);
    const contentStyle = StyleSheet.flatten(scroll.props.contentContainerStyle);
    expect(contentStyle.paddingBottom).toBeGreaterThanOrEqual(88);
    lightView.unmount();

    act(() => {
      useThemeStore.getState().setThemeMode('dark');
    });
    const darkView = render(<MultiAgentLoadingOverlay visible={true} city="Da Nang" />);
    const darkOverlay = StyleSheet.flatten(
      darkView.getByTestId('multi-agent-loading-overlay').props.style
    );
    expect(darkOverlay.backgroundColor).toBe(darkColors.background);
    expect(darkOverlay.elevation || 0).toBe(0);
  });

  test('RED-TD176-MOB-02: App floating app-bottom-tabbar renders above seamless root canvas background with matching overlay color and higher zIndex', () => {
    useThemeStore.getState().setThemeMode('light');
    useAuthStore.setState({
      user: { id: 'u-td176-1', fullName: 'Nguyen Van Duc', email: 'duc@nomadix.vn' },
      isAuthenticated: true,
      isGuest: false,
    });
    useBlueprintStore.setState({
      blueprints: [],
      savedBlueprintIds: [],
      isLoading: false,
      fetchBlueprints: jest.fn().mockResolvedValue([]),
    });
    useItineraryStore.setState({
      trips: [],
      currentTrip: null,
      isLoading: false,
      error: null,
      fetchTrips: jest.fn().mockResolvedValue([]),
    });
    usePlacesStore.setState({
      isGeneratingMultiAgent: true,
      activePlanningCity: 'Da Nang',
    });

    const appView = render(<App initialHasCompletedOnboarding={true} initialTab="plan" />);
    const safeAreaStyle = StyleSheet.flatten(appView.getByTestId('app-root-safe-area').props.style);
    const overlayStyle = StyleSheet.flatten(
      appView.getByTestId('multi-agent-loading-overlay').props.style
    );
    const bottomBarStyle = StyleSheet.flatten(
      appView.getByTestId('app-bottom-tabbar').props.style
    );

    expect(bottomBarStyle.position).toBe('absolute');
    expect(bottomBarStyle.bottom).toBeGreaterThanOrEqual(4);
    expect(bottomBarStyle.zIndex).toBeGreaterThan(overlayStyle.zIndex || 0);
    expect(overlayStyle.backgroundColor).toBe(safeAreaStyle.backgroundColor);
  });

  test('RED-TD189-DOCK-01: floating app-bottom-tabbar sits cleanly higher above bottom bezel and respects non-zero iOS bottom safe-area inset', () => {
    useAuthStore.setState({
      user: { id: 'u-td189-1', fullName: 'Nguyen Van Duc', email: 'duc@nomadix.vn' },
      isAuthenticated: true,
      isGuest: false,
    });
    useBlueprintStore.setState({
      blueprints: [],
      savedBlueprintIds: [],
      isLoading: false,
      fetchBlueprints: jest.fn().mockResolvedValue([]),
    });
    useItineraryStore.setState({
      trips: [],
      currentTrip: null,
      isLoading: false,
      error: null,
      fetchTrips: jest.fn().mockResolvedValue([]),
    });
    usePlacesStore.setState({
      isGeneratingMultiAgent: false,
    });

    // Zero bottom inset (no home indicator) still clears curved bezel cleanly (>= 18)
    const zeroInsetView = render(<App initialHasCompletedOnboarding={true} initialTab="flights" />);
    const zeroBottomStyle = StyleSheet.flatten(
      zeroInsetView.getByTestId('app-bottom-tabbar').props.style
    );
    expect(zeroBottomStyle.bottom).toBeGreaterThanOrEqual(18);
    zeroInsetView.unmount();

    // iPhone FaceID bottom inset (34pt) lifts floating dock cleanly above Home Indicator zone
    const SafeAreaContext = require('react-native-safe-area-context');
    const safeSpy = jest
      .spyOn(SafeAreaContext, 'SafeAreaConsumer')
      .mockImplementation(({ children }) => children({ top: 47, right: 0, bottom: 34, left: 0 }));
    try {
      const iphoneView = render(<App initialHasCompletedOnboarding={true} initialTab="flights" />);
      const iphoneBottomStyle = StyleSheet.flatten(
        iphoneView.getByTestId('app-bottom-tabbar').props.style
      );
      expect(iphoneBottomStyle.bottom).toBeGreaterThanOrEqual(28);
      iphoneView.unmount();
    } finally {
      safeSpy.mockRestore();
    }
  });
});
