import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import AccordionTripWizardModal from '../../src/components/plan/AccordionTripWizardModal';
import PlanScreen from '../../src/screens/plan/PlanScreen';
import { useBookingStore } from '../../src/stores/booking.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useExpenseStore } from '../../src/stores/expense.store';
import { usePaymentStore } from '../../src/stores/payment.store';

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
    usePaymentStore.setState({
      cards: [
        {
          id: 'card-mob-qb',
          last4: '4242',
          brand: 'VISA',
          cardHolder: 'DUC NGUYEN',
          expiryDate: '12/29',
          isDefault: true,
        },
      ],
      selectedCardId: 'card-mob-qb',
      processCheckoutPayment: jest.fn().mockResolvedValue({
        transactionReference: 'NX-MOB-QB-1',
        status: 'SUCCESS',
      }),
    });
  });

  test('RED-TD180-MOB-01: AccordionTripWizardModal detects CONFIRMED flight & hotel bookings, shows non-blocking booking CTA when missing, and PlanScreen shows booking checklist', async () => {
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

    // Empty bookings scenario -> displays Editorial readiness prompt + opens In-Place Quick Book modal WITHOUT leaving Wizard/Plan!
    const searchHotelsSpy = jest.fn().mockResolvedValue([
      {
        id: 'mob-qh-dad-1',
        name: 'Pullman Danang Beach Resort',
        hotelName: 'Pullman Danang Beach Resort',
        city: 'Đà Nẵng',
        address: '101 Vo Nguyen Giap, Da Nang',
        pricePerNight: 2950000,
        currency: 'VND',
        breakfastIncluded: true,
        lat: 16.0389,
        lng: 108.2484,
      },
    ]);
    useBookingStore.setState({
      bookedTickets: [],
      bookedHotels: [],
      searchHotels: searchHotelsSpy,
      startBookingFromPlan: startBookingSpy,
    });

    const missingView = render(
      <AccordionTripWizardModal visible={true} onClose={jest.fn()} onComplete={jest.fn()} />
    );
    fireEvent.press(missingView.getByTestId('trending-destination-danang'));
    expect(missingView.getByTestId('wizard-missing-bookings-card')).toBeTruthy();
    fireEvent.press(missingView.getByTestId('wizard-book-hotel-btn'));
    expect(startBookingSpy).not.toHaveBeenCalled();
    expect(missingView.getByTestId('inplan-quickbook-modal')).toBeTruthy();

    // Selecting & booking inside Quick Book syncs Stay in place and keeps Wizard open
    await waitFor(() => {
      expect(missingView.getByTestId('mob-quickbook-select-mob-qh-dad-1')).toBeTruthy();
    }, { timeout: 4000 });
    fireEvent.press(missingView.getByTestId('mob-quickbook-select-mob-qh-dad-1'));
    fireEvent.press(missingView.getByTestId('mob-quickbook-confirm-pay-btn'));

    await waitFor(() => {
      expect(missingView.queryByTestId('inplan-quickbook-modal')).toBeNull();
    }, { timeout: 4000 });
    expect(useBookingStore.getState().bookedHotels).toHaveLength(1);
    expect(missingView.getByTestId('wizard-booked-hotel-card')).toBeTruthy();

    // PlanScreen detail checklist displays Editorial Travel Readiness card with ZERO raw emoji text & opens Quick Book in place
    const linkSpy = jest.fn().mockResolvedValue(true);
    useItineraryStore.setState({
      currentTrip: {
        id: 'trip-mob-180',
        title: 'Da Nang Checklist Trip',
        destinationCity: 'Đà Nẵng',
        startDate: '2027-05-01',
        endDate: '2027-05-04',
        days: [{ dayNumber: 1, items: [] }],
      },
      linkBookingToTrip: linkSpy,
    });
    const planView = render(<PlanScreen />);
    expect(planView.getByTestId('plan-booking-checklist')).toBeTruthy();
    expect(planView.queryByText(/🏨/)).toBeNull();
    fireEvent.press(planView.getByTestId('checklist-book-hotel-btn'));
    expect(startBookingSpy).not.toHaveBeenCalled();
    expect(planView.getByTestId('inplan-quickbook-modal')).toBeTruthy();
  });

  test('RED-TD182-MOB-P2-STARTDATE: AccordionTripWizardModal uses explicit startDate consistently for matching and onComplete payload', () => {
    useBookingStore.setState({
      bookedTickets: [
        {
          id: 'flt-june',
          pnr: 'VN-JUNE',
          airlineName: 'Vietnam Airlines',
          flightNumber: 'VN 101',
          origin: 'HAN',
          destination: 'DAD',
          originCity: 'Hanoi',
          destinationCity: 'Da Nang',
          departureTime: '2027-06-01T10:00:00+07:00',
          arrivalTime: '2027-06-01T11:20:00+07:00',
          status: 'CONFIRMED',
        },
        {
          id: 'flt-aug',
          pnr: 'VN-AUG15',
          airlineName: 'Vietnam Airlines',
          flightNumber: 'VN 135',
          origin: 'HAN',
          destination: 'DAD',
          originCity: 'Hanoi',
          destinationCity: 'Da Nang',
          departureTime: '2027-08-15T12:00:00+07:00',
          arrivalTime: '2027-08-15T13:20:00+07:00',
          status: 'CONFIRMED',
        },
      ],
      bookedHotels: [],
    });

    const onComplete = jest.fn();
    const { getByTestId, getByText } = render(
      <AccordionTripWizardModal
        visible={true}
        startDate="2027-08-15"
        onClose={jest.fn()}
        onComplete={onComplete}
      />
    );

    fireEvent.press(getByTestId('trending-destination-danang'));
    expect(getByText(/VN-AUG15/)).toBeTruthy();

    fireEvent.press(getByTestId('when-next-btn'));
    fireEvent.press(getByTestId('preferences-next-btn'));
    fireEvent.press(getByTestId('spot-card-my-khe'));
    fireEvent.press(getByTestId('spots-continue-btn'));
    fireEvent.press(getByTestId('stay-breakfast-no'));
    fireEvent.press(getByTestId('stay-continue-btn'));
    fireEvent.press(getByTestId('invite-share-view-plan-btn'));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        startDate: '2027-08-15',
      })
    );
  });
});
