import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import AccordionTripWizardModal from '../../src/components/plan/AccordionTripWizardModal';
import StopMemoryModal from '../../src/components/plan/StopMemoryModal';
import PlanScreen from '../../src/screens/plan/PlanScreen';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useAuthStore } from '../../src/stores/auth.store';

describe('TD-170 TDD RED: Mobile Perfectionist AI Planner (Preferences Note, Survival Kit Brief, Rainy Backup)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ user: { id: 'u-mob-1', fullName: 'Duc Nguyen' }, accessToken: 'tok' });
    usePlacesStore.setState({
      places: [],
      favoritePlaces: [],
      fetchPlaces: jest.fn().mockResolvedValue([]),
      fetchFavoritePlaces: jest.fn().mockResolvedValue([]),
      searchGlobalCities: jest.fn().mockResolvedValue([]),
    });
  });

  test('RED-TD170-MOB-01: AccordionTripWizardModal captures preferencesNote and StopMemoryModal & PlanScreen render rainyFallback, insiderTip, and Concierge Brief', () => {
    const onComplete = jest.fn();
    const wizardView = render(
      <AccordionTripWizardModal visible={true} onClose={jest.fn()} onComplete={onComplete} />
    );

    fireEvent.press(wizardView.getByTestId('accordion-pill-preferences'));
    const prefInput = wizardView.getByTestId('wizard-preferences-input');
    expect(prefInput).toBeTruthy();
    fireEvent.changeText(prefInput, 'Vegetarian food only and avoid steep hikes');

    fireEvent.press(wizardView.getByText('Explore Spots →'));
    fireEvent.press(wizardView.getByText(/Continue \(\d+ Spots Selected\)/i));
    fireEvent.press(wizardView.getByTestId('stay-continue-btn'));
    fireEvent.press(wizardView.getByTestId('invite-share-view-plan-btn'));
    fireEvent.press(wizardView.getByTestId('stay-gate-breakfast-no'));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        preferencesNote: 'Vegetarian food only and avoid steep hikes',
      })
    );

    const sampleTrip = {
      id: 'trip-mob-perf-1',
      title: 'Da Nang Perfection Plan',
      destinationCity: 'Da Nang',
      country: 'Vietnam',
      totalDays: 2,
      tripPace: 'BALANCED',
      aiAgentMeta: {
        source: 'MULTI_AGENT_AI',
        survivalKit: {
          transportGuide: 'Use Grab Car or Green SM taxi between coastal bridges',
          connectivityAndPayment: 'Keep 500k VND cash for local markets; QR Pay widely supported',
          scamAndSafetyAlerts: ['Agree seafood weights before cooking'],
        },
        budgetPlan: {
          totalBudget: 3500000,
          allocation: {
            diningAndCoffee: 1100000,
            sightseeingAndTickets: 900000,
            localTransit: 400000,
            accommodationReserve: 800000,
            contingencyBuffer: 300000,
          },
        },
      },
      days: [
        {
          dayNumber: 1,
          title: 'Day 1: Coastal Landmarks',
          items: [
            {
              id: 'stop-beach',
              name: 'My Khe Beach',
              category: 'Beach',
              startTime: '08:30',
              endTime: '10:00',
              openingHours: '05:00-22:00',
              insiderTip: 'Visit North end before 09:00 for calm shade.',
              rainyFallback: {
                name: 'Museum of Cham Sculpture',
                category: 'Museum',
                isIndoor: true,
              },
              transitToNext: { mode: 'DRIVING', distanceKm: 3.4, durationMinutes: 12, estimatedFareVnd: 45000 },
            },
          ],
        },
      ],
    };

    useItineraryStore.setState({
      trips: [sampleTrip],
      currentTrip: sampleTrip,
      fetchTrips: jest.fn(),
    });

    const planView = render(<PlanScreen />);
    expect(planView.getByTestId('plan-concierge-brief-card')).toBeTruthy();

    const stopModal = render(
      <StopMemoryModal
        visible={true}
        trip={sampleTrip}
        dayNumber={1}
        stop={sampleTrip.days[0].items[0]}
        onClose={jest.fn()}
      />
    );
    expect(stopModal.getByTestId('stop-rainy-fallback-box')).toBeTruthy();
    expect(stopModal.getByText(/Museum of Cham Sculpture/i)).toBeTruthy();
    expect(stopModal.getByText(/Visit North end before 09:00/i)).toBeTruthy();
  });
});
