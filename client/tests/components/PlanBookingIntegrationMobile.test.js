import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import AccordionTripWizardModal from '../../src/components/plan/AccordionTripWizardModal';
import PlanScreen from '../../src/screens/plan/PlanScreen';
import { useBookingStore } from '../../src/stores/booking.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useExpenseStore } from '../../src/stores/expense.store';

describe('TD-180 Mobile RED: Auto Booking Detection, Prefill Jump & Checklist Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useBookingStore.setState({
      bookedTickets: [],
      bookedHotels: [],
      planBookingFlow: null,
      fetchBookings: jest.fn().mockResolvedValue({ bookedTickets: [], bookedHotels: [] }),
    });
    useItineraryStore.setState({
      trips: [],
      currentTrip: null,
      isLoading: false,
      error: null,
      fetchTrips: jest.fn().mockResolvedValue([]),
      fetchTripDetails: jest.fn(),
      createTrip: jest.fn(),
    });
    usePlacesStore.setState({
      places: [],
      favoritePlaces: [],
      supportedCountries: [],
      globalCityResults: [],
      searchGlobalCities: jest.fn().mockResolvedValue([]),
      fetchSupportedCountries: jest.fn().mockResolvedValue([]),
    });
    useExpenseStore.setState({
      expenses: [],
      debtSummary: { balances: {}, settlements: [] },
      fetchExpenses: jest.fn(),
      fetchDebtSummary: jest.fn(),
    });
  });

  test('RED-TD180-MOB-01: AccordionTripWizardModal detects CONFIRMED flight & hotel bookings, shows non-blocking booking CTA when missing, and PlanScreen shows booking checklist', () => {
    const startBookingSpy = jest.fn();
    useBookingStore.setState({
      bookedTickets: [
        {
          id: 'mob-flt-dad',
          pnr: 'VN-DAD77',
          airlineName: 'Vietnam Airlines',
          flightNumber: 'VN 131',
          origin: 'HAN',
          destination: 'DAD',
          originCity: 'Hanoi',
          destinationCity: 'Da Nang',
          departureTime: '2027-05-01T12:00:00+07:00',
          arrivalTime: '2027-05-01T13:20:00+07:00',
          status: 'CONFIRMED',
        },
      ],
      bookedHotels: [
        {
          id: 'mob-htl-dad',
          voucherNumber: 'HTL-DAD55',
          hotelName: 'Novotel Danang Premier',
          city: 'Da Nang',
          address: '36 Bach Dang, Da Nang',
          checkIn: '2027-05-01',
          checkOut: '2027-05-04',
          nights: 3,
          status: 'CONFIRMED',
        },
      ],
      startBookingFromPlan: startBookingSpy,
    });

    const onComplete = jest.fn();
    const matchedView = render(
      <AccordionTripWizardModal visible={true} onClose={jest.fn()} onComplete={onComplete} />
    );

    // Step 1: Select Da Nang -> matched bookings cards must render immediately
    fireEvent.press(matchedView.getByTestId('trending-destination-danang'));
    expect(matchedView.getByTestId('wizard-booked-flight-card')).toBeTruthy();
    expect(matchedView.getByTestId('wizard-booked-hotel-card')).toBeTruthy();

    // Advance & complete -> forwards linkedBookings into onComplete payload
    fireEvent.press(matchedView.getByTestId('when-next-btn'));
    fireEvent.press(matchedView.getByTestId('preferences-next-btn'));
    fireEvent.press(matchedView.getByTestId('spot-card-my-khe'));
    fireEvent.press(matchedView.getByTestId('spots-continue-btn'));
    fireEvent.press(matchedView.getByTestId('stay-breakfast-no'));
    fireEvent.press(matchedView.getByTestId('stay-continue-btn'));
    fireEvent.press(matchedView.getByTestId('invite-share-view-plan-btn'));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        linkedBookings: expect.objectContaining({
          arrivalFlight: expect.objectContaining({ pnr: 'VN-DAD77' }),
          hotelBooking: expect.objectContaining({ voucherCode: 'HTL-DAD55' }),
        }),
      })
    );

    // Empty bookings scenario -> displays non-blocking missing CTA buttons & triggers prefill
    useBookingStore.setState({
      bookedTickets: [],
      bookedHotels: [],
      startBookingFromPlan: startBookingSpy,
    });

    const missingView = render(
      <AccordionTripWizardModal visible={true} onClose={jest.fn()} onComplete={jest.fn()} />
    );
    fireEvent.press(missingView.getByTestId('trending-destination-danang'));
    expect(missingView.getByTestId('wizard-missing-bookings-card')).toBeTruthy();
    fireEvent.press(missingView.getByTestId('wizard-book-flight-btn'));
    expect(startBookingSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'FLIGHT', mode: 'WIZARD' })
    );

    // PlanScreen detail checklist displays missing/linked flight & stay section
    useItineraryStore.setState({
      currentTrip: {
        id: 'trip-mob-180',
        title: 'Da Nang Checklist Trip',
        destinationCity: 'Đà Nẵng',
        startDate: '2027-05-01',
        endDate: '2027-05-04',
        days: [{ dayNumber: 1, items: [] }],
      },
    });
    const planView = render(<PlanScreen />);
    expect(planView.getByTestId('plan-booking-checklist')).toBeTruthy();
  });
});
