import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Modal } from 'react-native';
import App from '../../App';
import apiClient from '../../src/api/client';
import { useAuthStore } from '../../src/stores/auth.store';
import { useThemeStore } from '../../src/stores/theme.store';
import { useBlueprintStore } from '../../src/stores/blueprint.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { usePlacesStore } from '../../src/stores/places.store';

jest.mock('../../src/api/client', () => {
  const mockApi = {
    get: jest.fn(() => Promise.resolve([])),
    post: jest.fn(() => Promise.resolve({})),
    put: jest.fn(() => Promise.resolve({})),
    patch: jest.fn(() => Promise.resolve({})),
    delete: jest.fn(() => Promise.resolve({})),
  };
  return {
    __esModule: true,
    default: mockApi,
    apiClient: mockApi,
  };
});

describe('TD-173 TDD RED: Plan-Tab-Scoped AI Loading Overlay & Unblocked Tab Switching', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useThemeStore.getState().setThemeMode('light');
    useAuthStore.setState({
      user: { id: 'u-td173-1', fullName: 'Nguyen Van Duc', email: 'duc@nomadix.vn' },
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
    usePlacesStore.getState().reset();
  });

  test('RED-TD173-MOB-01: While Plan tab shows MultiAgentLoadingOverlay, user can freely switch to Flights, Hotels, Explore, and Profile tabs and return to Plan', () => {
    usePlacesStore.setState({
      isGeneratingMultiAgent: true,
      activePlanningCity: 'Da Nang',
    });

    const view = render(<App initialHasCompletedOnboarding={true} initialTab="plan" />);

    // Plan tab is locked with the scoped overlay, NOT a full-screen blocking native Modal
    expect(view.getByTestId('multi-agent-loading-overlay')).toBeTruthy();
    const visibleModals = view.UNSAFE_queryAllByType(Modal).filter((m) => m.props.visible === true);
    expect(visibleModals.length).toBe(0);

    // Dock tabbar remains visible and clickable
    expect(view.getByTestId('app-bottom-tabbar')).toBeTruthy();
    fireEvent.press(view.getByTestId('tab-btn-flights'));

    expect(view.getByTestId('flight-search-container')).toBeTruthy();
    expect(view.queryByTestId('multi-agent-loading-overlay')).toBeNull();
    expect(view.getByTestId('plan-generating-dot')).toBeTruthy();

    fireEvent.press(view.getByTestId('tab-btn-hotels'));
    expect(view.getAllByText(/Where to stay|Hotels in/i).length).toBeGreaterThan(0);

    fireEvent.press(view.getByTestId('tab-btn-home'));
    expect(view.getByTestId('blueprint-tab-plans')).toBeTruthy();

    fireEvent.press(view.getByTestId('tab-btn-profile'));
    expect(view.getByTestId('profile-root-container')).toBeTruthy();

    // Switching back to Plan resumes the locked loading overlay
    fireEvent.press(view.getByTestId('tab-btn-plan'));
    expect(view.getByTestId('multi-agent-loading-overlay')).toBeTruthy();
  });

  test('RED-TD173-MOB-02: Switching to Flights while AI generation is in-flight keeps the background trip creation pipeline alive and finishes saving', async () => {
    let resolveMultiAgent;
    const pendingMultiAgent = new Promise((resolve) => {
      resolveMultiAgent = resolve;
    });

    apiClient.post.mockImplementation((url) => {
      if (url === '/places/multi-agent-plan') {
        return pendingMultiAgent;
      }
      if (url === '/places/multi-agent-plan/jobs') {
        return Promise.reject(new Error('No async jobs in unit mock'));
      }
      if (url === '/itineraries') {
        return Promise.resolve({
          itinerary: {
            id: 'saved-trip-bg-1',
            title: 'Da Nang Background Expedition',
            destinationCity: 'Da Nang',
            daysCount: 3,
            days: [
              {
                dayNumber: 1,
                dayIndex: 1,
                title: 'Coastal Route',
                items: [
                  { id: 'bg-s1', name: 'My Khe Beach', category: 'Nature', lat: 16.0595, lng: 108.2464 },
                ],
              },
            ],
          },
        });
      }
      return Promise.resolve({});
    });

    const view = render(<App initialHasCompletedOnboarding={true} initialTab="plan" />);

    fireEvent.press(view.getByTestId('saved-trips-create-new-btn'));
    fireEvent.press(view.getByTestId('trending-destination-danang'));
    fireEvent.press(view.getByTestId('when-next-btn'));
    fireEvent.press(view.getByTestId('preferences-next-btn'));
    fireEvent.press(view.getByTestId('spots-continue-btn'));
    fireEvent.press(view.getByTestId('stay-continue-btn'));
    fireEvent.press(view.getByTestId('invite-share-view-plan-btn'));
    fireEvent.press(view.getByTestId('stay-gate-breakfast-no'));

    await waitFor(() => {
      expect(view.getByTestId('multi-agent-loading-overlay')).toBeTruthy();
    });

    // User switches to Flights tab while AI is still generating
    fireEvent.press(view.getByTestId('tab-btn-flights'));
    expect(view.getByTestId('flight-search-container')).toBeTruthy();
    expect(view.getByTestId('plan-generating-dot')).toBeTruthy();

    // AI finishes while user is still on Flights tab
    await act(async () => {
      resolveMultiAgent({
        source: 'MULTI_AGENT_AI',
        tripTitle: 'Da Nang Background Expedition',
        city: 'Đà Nẵng',
        daysCount: 3,
        days: [
          {
            dayNumber: 1,
            dayIndex: 1,
            title: 'Coastal Route',
            items: [
              { id: 'bg-s1', name: 'My Khe Beach', category: 'Nature', lat: 16.0595, lng: 108.2464 },
            ],
          },
        ],
      });
    });

    await waitFor(() => {
      expect(usePlacesStore.getState().isGeneratingMultiAgent).toBe(false);
      expect(view.queryByTestId('plan-generating-dot')).toBeNull();
      const saved = useItineraryStore.getState().trips;
      expect(saved.some((t) => (t.id || t._id) === 'saved-trip-bg-1')).toBe(true);
    });

    // Returning to Plan tab now shows the hub unlocked (no loading overlay)
    fireEvent.press(view.getByTestId('tab-btn-plan'));
    expect(view.queryByTestId('multi-agent-loading-overlay')).toBeNull();
  });
});
