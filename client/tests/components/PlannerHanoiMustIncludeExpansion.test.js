import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import PlanScreen from '../../src/screens/plan/PlanScreen';
import { MOCK_CITIES, MOCK_SPOTS_BY_CITY } from '../../src/data/mockPlanData';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useAuthStore } from '../../src/stores/auth.store';

describe('TD-172 TDD RED: Global City Coords in MOCK_CITIES, Multi-Day Must-Include Expansion & applyAiPlan Array Support', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ user: { id: 'u-mob-hn', fullName: 'Duc Nguyen' }, accessToken: 'tok' });
    useItineraryStore.setState({
      trips: [],
      currentTrip: null,
      isLoading: false,
      error: null,
      createTrip: jest.fn(async (payload) => ({
        id: 'trip-created-hn-1',
        ...payload,
      })),
    });
  });

  test('RED-TD172-FE-01: MOCK_CITIES provides valid GPS coordinates for every listed city (incl. Hà Nội) and PlanScreen fallback merges additional Hanoi spots instead of shrinking a 3-day trip to 4 stops', async () => {
    // 1. Every city in MOCK_CITIES must expose finite lat/lng so Mobile never sends cityCoords: null
    const missingCoords = MOCK_CITIES.filter(
      (c) => !Number.isFinite(Number(c.lat)) || !Number.isFinite(Number(c.lng))
    );
    expect(missingCoords.map((c) => c.name)).toEqual([]);

    const hnSpots = (MOCK_SPOTS_BY_CITY['Hà Nội']?.categories || []).flatMap((cat) => cat.spots || []);
    expect(hnSpots.length).toBeGreaterThanOrEqual(8);

    // Simulate backend fallback / failure while user selected 4 must-include spots for a 3-day Hanoi trip
    usePlacesStore.setState({
      places: [],
      favoritePlaces: [],
      fetchPlaces: jest.fn().mockResolvedValue([]),
      fetchFavoritePlaces: jest.fn().mockResolvedValue([]),
      searchGlobalCities: jest.fn().mockResolvedValue([]),
      generateMultiAgentPlan: jest.fn().mockResolvedValue(null),
    });

    const { getByTestId } = render(<PlanScreen />);

    fireEvent.press(getByTestId('saved-trips-create-new-btn'));
    fireEvent.press(getByTestId('trending-destination-hanoi'));
    fireEvent.press(getByTestId('when-next-btn'));
    fireEvent.press(getByTestId('preferences-next-btn'));

    // Expand landmarks & pick 4 Hanoi spots
    fireEvent.press(getByTestId('category-see-all-landmarks'));
    fireEvent.press(getByTestId('spot-card-temple-literature'));
    fireEvent.press(getByTestId('spot-card-hoa-lo-prison'));
    fireEvent.press(getByTestId('spot-card-turtle-tower'));
    fireEvent.press(getByTestId('spot-card-pho-bat-dan'));

    fireEvent.press(getByTestId('spots-continue-btn'));
    fireEvent.press(getByTestId('stay-continue-btn'));
    fireEvent.press(getByTestId('invite-share-view-plan-btn'));
    fireEvent.press(getByTestId('stay-gate-breakfast-no'));

    await waitFor(() => {
      const trips = useItineraryStore.getState().trips;
      expect(trips.length).toBeGreaterThanOrEqual(1);
    });

    const savedTrip = useItineraryStore.getState().trips[0];
    const totalStops = (savedTrip.days || []).reduce((sum, d) => sum + (d.items?.length || 0), 0);
    expect(totalStops).toBeGreaterThanOrEqual(8);
  });

  test('RED-TD172-FE-02: useItineraryStore.applyAiPlan cleanly handles day array payloads from PlanScreen', () => {
    const trip = {
      id: 'trip-apply-arr',
      title: 'Hanoi Sprint',
      startDate: '2026-12-25',
      days: [{ dayNumber: 1, dayIndex: 1, items: [] }],
    };
    useItineraryStore.setState({ trips: [trip], currentTrip: trip });

    const aiDaysArray = [
      {
        dayNumber: 1,
        dayIndex: 1,
        title: 'Day 1',
        items: [
          { id: 's1', name: 'Hoan Kiem Lake', startTime: '08:30', durationMinutes: 90 },
          { id: 's2', name: 'Pho Bat Dan', startTime: '12:00', durationMinutes: 60 },
        ],
      },
      {
        dayNumber: 2,
        dayIndex: 2,
        title: 'Day 2',
        items: [{ id: 's3', name: 'Temple of Literature', startTime: '09:00', durationMinutes: 120 }],
      },
    ];

    expect(() => {
      useItineraryStore.getState().applyAiPlan('trip-apply-arr', aiDaysArray);
    }).not.toThrow();

    const updated = useItineraryStore.getState().currentTrip;
    expect(updated.days).toHaveLength(2);
    expect(updated.days[0].items.map((i) => i.name)).toEqual([
      'Hoan Kiem Lake',
      'Pho Bat Dan',
    ]);
    expect(updated.days[1].items.map((i) => i.name)).toEqual(['Temple of Literature']);
  });
});
