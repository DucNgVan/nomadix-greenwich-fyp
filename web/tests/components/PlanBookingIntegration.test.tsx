import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import TripWizardModal from '../../src/components/plan/TripWizardModal';
import PlanDetailPage from '../../src/pages/plan/PlanDetailPage';
import FlightsPage from '../../src/pages/booking/FlightsPage';
import { useAuthStore } from '../../src/stores/auth.store';
import { useBookingStore } from '../../src/stores/booking.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { usePaymentStore } from '../../src/stores/payment.store';

describe('TD-180 Web RED: Plan Booking Auto-Detection, Prefill Flow & Checklist Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();

    useAuthStore.setState({
      user: { id: 'u-web-180', fullName: 'Duc Nguyen', email: 'duc@nomadix.app' },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-web-180',
    });

    usePaymentStore.setState({
      cards: [],
    });

    useBookingStore.setState({
      flights: [],
      hotels: [],
      bookedTickets: [],
      bookedHotels: [],
      trendingDeals: [],
      popularDirectRoutes: [],
      fetchBookings: vi.fn().mockResolvedValue({ bookedTickets: [], bookedHotels: [] }),
      fetchFlightDiscovery: vi.fn().mockResolvedValue({ trendingDeals: [], popularDirectRoutes: [] }),
      searchFlights: vi.fn().mockResolvedValue([]),
      searchHotels: vi.fn().mockResolvedValue([]),
    });

    usePlacesStore.setState({
      spots: [],
      favoritePlaces: [],
      isPlanningAi: false,
      activePlanningCity: '',
      agentProgress: null,
      planGenerationError: null,
      completedPlanNotice: null,
      supportedCountries: [],
      searchGlobalCities: vi.fn().mockResolvedValue([
        {
          id: 'vte-la',
          name: 'Vientiane',
          country: 'Laos',
          countryCode: 'LA',
          flag: '🇱🇦',
          lat: 17.9667,
          lng: 102.6,
        },
      ]),
      fetchSupportedCountries: vi.fn().mockResolvedValue([]),
      searchCitySpots: vi.fn().mockResolvedValue([]),
      launchAndSaveAiPlan: vi.fn().mockResolvedValue({
        id: 'trip-vte-linked',
        title: 'Vientiane Trip',
        destinationCity: 'Vientiane',
        days: [{ dayNumber: 1, items: [] }],
      }),
    });

    useItineraryStore.setState({
      trips: [],
      selectedTrip: null,
      fetchTrips: vi.fn().mockResolvedValue([]),
      selectTrip: vi.fn().mockResolvedValue(null),
    });
  });

  it('RED-TD180-WEB-01: Detects matching CONFIRMED Flight & Hotel bookings in TripWizardModal and forwards linkedBookings into AI launch', async () => {
    useBookingStore.setState({
      bookedTickets: [
        {
          id: 'bk-flt-vte',
          pnr: 'QV-VTE01',
          status: 'CONFIRMED',
          flight: {
            id: 'flt-vte-1',
            airlineName: 'Lao Airlines',
            flightNumber: 'QV 312',
            origin: 'SGN',
            destination: 'VTE',
            originCity: 'Ho Chi Minh City',
            destinationCity: 'Vientiane',
            departureTime: '2027-04-10T12:15:00+07:00',
            arrivalTime: '2027-04-10T14:00:00+07:00',
            durationMinutes: 105,
            stops: 0,
            price: { amount: 2800000, currency: 'VND' },
          },
          passengers: [{ fullName: 'Duc Nguyen', seat: '12A' }],
          totalAmount: 2800000,
          paymentRef: 'pay-vte-1',
          bookedAt: '2026-12-20T09:00:00Z',
        },
      ],
      bookedHotels: [
        {
          id: 'bk-htl-vte',
          voucherCode: 'HTL-VTE88',
          hotel: {
            id: 'htl-lao-plaza',
            name: 'Lao Plaza Hotel',
            city: 'Vientiane',
            address: '63 Samsenthai Rd, Vientiane',
            pricePerNight: 2100000,
          },
          checkIn: '2027-04-10',
          checkOut: '2027-04-13',
          guests: 2,
          rooms: 1,
          guestName: 'Duc Nguyen',
          totalAmount: 6300000,
          paymentRef: 'pay-vte-2',
          bookedAt: '2026-12-20T09:05:00Z',
          status: 'CONFIRMED',
        },
      ],
    });

    const launchSpy = vi.fn().mockResolvedValue({
      id: 'trip-vte-linked',
      title: 'Vientiane Linked Expedition',
      destinationCity: 'Vientiane',
      days: [{ dayNumber: 1, items: [] }],
    });
    usePlacesStore.setState({ launchAndSaveAiPlan: launchSpy });

    const { container } = render(
      <MemoryRouter>
        <TripWizardModal visible={true} onClose={vi.fn()} onCreated={vi.fn()} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId('web-city-search-input'), { target: { value: 'Vientiane' } });
    const startInput = container.querySelector('input[type="date"]') as HTMLInputElement;
    if (startInput) {
      fireEvent.change(startInput, { target: { value: '2027-04-10' } });
    }

    await waitFor(() => {
      expect(screen.getByTestId('web-wizard-matched-bookings')).toBeInTheDocument();
    });
    expect(screen.getByText(/QV-VTE01/)).toBeInTheDocument();
    expect(screen.getByText(/Lao Plaza Hotel/)).toBeInTheDocument();

    // Advance to Stay (Step 2) -> booked hotel prefilled, answer breakfast and advance through Step 5
    fireEvent.click(screen.getByTestId('web-wizard-next-btn'));
    expect((screen.getByTestId('web-stay-name-input') as HTMLInputElement).value).toBe('Lao Plaza Hotel');
    fireEvent.click(screen.getByTestId('web-stay-breakfast-no'));
    fireEvent.click(screen.getByTestId('web-wizard-next-btn')); // -> 3
    fireEvent.click(screen.getByTestId('web-wizard-next-btn')); // -> 4
    fireEvent.click(screen.getByTestId('web-wizard-next-btn')); // -> 5
    fireEvent.click(screen.getByTestId('web-wizard-generate-btn'));

    await waitFor(() => {
      expect(launchSpy).toHaveBeenCalledTimes(1);
    });
    const callArg = launchSpy.mock.calls[0][0];
    expect(callArg.linkedBookings?.arrivalFlight?.pnr).toBe('QV-VTE01');
    expect(callArg.linkedBookings?.hotelBooking?.voucherCode).toBe('HTL-VTE88');
  });

  it('RED-TD180-WEB-02: Shows Editorial readiness question + In-Plan Quick Book actions without leaving /plan, and PlanDetailPage opens in-place Quick Book modal', async () => {
    const searchFlightsMock = vi.fn().mockResolvedValue([
      {
        id: 'qf-vte-1',
        airlineName: 'Vietnam Airlines',
        flightNumber: 'VN 921',
        origin: 'SGN',
        destination: 'VTE',
        departureTime: '2027-04-10T09:00:00+07:00',
        arrivalTime: '2027-04-10T11:00:00+07:00',
        durationMinutes: 120,
        stops: 0,
        price: { amount: 2750000, currency: 'VND' },
      },
    ]);
    const searchHotelsMock = vi.fn().mockResolvedValue([
      {
        id: 'qh-vte-1',
        name: 'Settha Palace Vientiane',
        city: 'Vientiane',
        address: '6 Pang Kham St, Vientiane',
        pricePerNight: 2400000,
        currency: 'VND',
        breakfastIncluded: true,
        lat: 17.9675,
        lng: 102.6092,
      },
    ]);
    useBookingStore.setState({
      searchFlights: searchFlightsMock,
      searchHotels: searchHotelsMock,
    });
    usePaymentStore.setState({
      cards: [
        {
          id: 'card-quick-1',
          last4: '4242',
          brand: 'VISA',
          holderName: 'Duc Nguyen',
          expiry: '12/29',
          isDefault: true,
        },
      ],
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/plan']}>
        <Routes>
          <Route
            path="/plan"
            element={<TripWizardModal visible={true} onClose={vi.fn()} onCreated={vi.fn()} />}
          />
          <Route path="/flights" element={<FlightsPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId('web-city-search-input'), { target: { value: 'Vientiane' } });
    const startInput = container.querySelector('input[type="date"]') as HTMLInputElement;
    if (startInput) {
      fireEvent.change(startInput, { target: { value: '2027-04-10' } });
    }

    await waitFor(() => {
      expect(screen.getByTestId('web-wizard-booking-gaps')).toBeInTheDocument();
    });
    expect(screen.getByTestId('web-wizard-book-flight-btn')).toBeInTheDocument();
    expect(screen.getByTestId('web-wizard-book-hotel-btn')).toBeInTheDocument();
    expect(screen.getByTestId('web-wizard-origin-select')).toBeInTheDocument();

    // Non-blocking: Next step remains enabled even without bookings
    expect(screen.getByTestId('web-wizard-next-btn')).not.toBeDisabled();

    // Clicking "Book Hotel" MUST open In-Plan Quick Book Modal WITHOUT leaving /plan or closing Wizard!
    fireEvent.click(screen.getByTestId('web-wizard-book-hotel-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('web-inplan-quickbook-modal')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('web-flights-return-to-plan-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('web-city-search-input')).toBeInTheDocument();

    // Selecting & booking the hotel inside Quick Book stays inside Wizard & auto-fills Step 2 Stay!
    await waitFor(() => {
      expect(screen.getByTestId('quickbook-select-qh-vte-1')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId('quickbook-select-qh-vte-1'));
    fireEvent.click(screen.getByTestId('quickbook-confirm-pay-btn'));

    await waitFor(() => {
      expect(screen.queryByTestId('web-inplan-quickbook-modal')).not.toBeInTheDocument();
    });
    expect(useBookingStore.getState().bookedHotels).toHaveLength(1);

    fireEvent.click(screen.getByTestId('web-wizard-next-btn'));
    expect((screen.getByTestId('web-stay-name-input') as HTMLInputElement).value).toBe('Settha Palace Vientiane');

    // PlanDetailPage no longer displays the redundant booking checklist buttons (booking lives inside the Plan Wizard)
    const tripNoBookings = {
      id: 'trip-vte-no-bk',
      title: 'Vientiane Unbooked Trip',
      destinationCity: 'Vientiane',
      startDate: '2027-04-10',
      endDate: '2027-04-13',
      status: 'ACTIVE' as const,
      ownerId: 'u-web-180',
      collaborators: [
        { userId: 'u-web-180', fullName: 'Duc Nguyen', role: 'OWNER' as const, status: 'ACCEPTED' as const },
      ],
      days: [{ dayNumber: 1, items: [] }],
    };
    useItineraryStore.setState({
      trips: [tripNoBookings],
      selectedTrip: tripNoBookings,
      selectTrip: vi.fn().mockResolvedValue(tripNoBookings),
    });

    render(
      <MemoryRouter initialEntries={['/plan/trip-vte-no-bk']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByTestId('web-plan-booking-checklist')).not.toBeInTheDocument();
    expect(screen.queryByTestId('web-checklist-book-flight-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('web-checklist-book-hotel-btn')).not.toBeInTheDocument();
  });

  it('RED-TD182-WEB-P3-FAILCLOSED: usePaymentStore fails closed on HTTP card decline and PaymentReturnPage preserves VNPay key until trip link succeeds', async () => {
    const apiModule = await import('../../src/api/client');
    const postSpy = vi.spyOn(apiModule.default, 'post').mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 402, data: { message: 'Card declined by issuer' } },
    });

    await expect(
      usePaymentStore.getState().processCheckoutPayment({
        bookingType: 'FLIGHT',
        amount: 2500000,
        currency: 'VND',
        paymentMethod: 'STRIPE',
        cardLast4: '4242',
      })
    ).rejects.toBeTruthy();

    postSpy.mockRestore();

    // PaymentReturnPage keeps PENDING_VNPAY_BOOKING_KEY if itinerary attachment fails, allowing retry!
    const { PENDING_VNPAY_BOOKING_KEY } = await import('../../src/stores/payment.store');
    const PaymentReturnPage = (await import('../../src/pages/booking/PaymentReturnPage')).default;
    const failingLink = vi.fn().mockRejectedValueOnce(new Error('Network error linking trip')).mockResolvedValueOnce(true);
    useItineraryStore.setState({ linkBookingToTrip: failingLink });

    sessionStorage.setItem(
      PENDING_VNPAY_BOOKING_KEY,
      JSON.stringify({
        kind: 'HOTEL',
        tripId: 'trip-vnp-attach-1',
        returnPath: '/plan/trip-vnp-attach-1',
        payload: {
          id: 'htl-vnp-1',
          voucherCode: 'HTL-VNP99',
          hotel: { id: 'h-vnp', name: 'Mérida Sanctuary', city: 'Mérida', pricePerNight: 2100000 },
          checkIn: '2027-04-10',
          checkOut: '2027-04-12',
          guests: 2,
          rooms: 1,
          guestName: 'Duc Nguyen',
          totalAmount: 4200000,
          paymentRef: 'NX-VNP-PEND',
          bookedAt: '2026-12-26T00:00:00Z',
        },
      })
    );

    const verifySpy = vi.spyOn(apiModule.default, 'post').mockResolvedValueOnce({
      receipt: {
        transactionReference: 'NX-PAY-VNP-LINK',
        bookingType: 'HOTEL',
        amount: 4200000,
        currency: 'VND',
        paymentMethod: 'VNPAY',
        status: 'SUCCESS',
        paidAt: '2026-12-26T01:00:00Z',
      },
    });

    render(
      <MemoryRouter
        initialEntries={[
          '/payment/return?vnp_TxnRef=NX-PAY-VNP-LINK&vnp_ResponseCode=00&vnp_SecureHash=validhash',
        ]}
      >
        <Routes>
          <Route path="/payment/return" element={<PaymentReturnPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('vnpay-link-retry-btn')).toBeInTheDocument();
    });
    expect(sessionStorage.getItem(PENDING_VNPAY_BOOKING_KEY)).not.toBeNull();

    fireEvent.click(screen.getByTestId('vnpay-link-retry-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('vnpay-return-success')).toBeInTheDocument();
    });
    expect(sessionStorage.getItem(PENDING_VNPAY_BOOKING_KEY)).toBeNull();
    verifySpy.mockRestore();
  });

  it('RED-TD188-WEB-01: TripWizardModal readiness uses 2-column 1-row grid and InPlanQuickBookModal updates dates, invalidates stale offers & submits edited hotel dates', async () => {
    const searchFlightsMock = vi.fn().mockImplementation(async ({ departureDate }) => [
      {
        id: `web-qb-flt-${departureDate}`,
        airlineCode: 'VN',
        airlineName: 'Vietnam Airlines',
        flightNumber: 'VN-921',
        origin: 'SGN',
        destination: 'VTE',
        departureTime: `${departureDate}T09:00:00Z`,
        arrivalTime: `${departureDate}T10:50:00Z`,
        durationMinutes: 110,
        stops: 0,
        price: { amount: 2950000, currency: 'VND' },
      },
    ]);
    const searchHotelsMock = vi.fn().mockImplementation(async ({ checkIn, checkOut }) => [
      {
        id: `web-qb-htl-${checkIn}`,
        name: 'Settha Palace Vientiane',
        city: 'Vientiane',
        address: '06 Pang Kham, Vientiane',
        starRating: 5,
        rating: 9.2,
        breakfastIncluded: true,
        pricePerNight: 2100000,
        currency: 'VND',
        thumbnailUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600',
        checkIn,
        checkOut,
      },
    ]);
    const processPayMock = vi.fn().mockResolvedValue({
      status: 'COMPLETED',
      transactionReference: 'NX-WEB-QB-188',
    });

    useBookingStore.setState({
      bookedTickets: [],
      bookedHotels: [],
      searchFlights: searchFlightsMock,
      searchHotels: searchHotelsMock,
    });
    usePaymentStore.setState({
      cards: [{ id: 'c-w-188', brand: 'VISA', last4: '4242', holderName: 'DUC', expiry: '12/28', isDefault: true }],
      processCheckoutPayment: processPayMock,
    });

    const { container } = render(
      <MemoryRouter>
        <TripWizardModal visible={true} onClose={vi.fn()} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByTestId('web-city-search-input'), { target: { value: 'Vientiane' } });
    const startInput = container.querySelector('input[type="date"]') as HTMLInputElement;
    if (startInput) fireEvent.change(startInput, { target: { value: '2027-04-10' } });

    await waitFor(() => {
      expect(screen.getByTestId('web-wizard-readiness-actions-row')).toBeInTheDocument();
    });
    expect(screen.getByTestId('web-wizard-readiness-actions-row').className).toMatch(/grid-cols-2/);

    fireEvent.click(screen.getByTestId('web-wizard-book-flight-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('web-quickbook-modal')).toBeInTheDocument();
      expect(screen.getByTestId('quickbook-select-web-qb-flt-2027-04-10')).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/Departure|Ngày bay/i)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('quickbook-select-web-qb-flt-2027-04-10'));
    fireEvent.change(screen.getByTestId('web-quickbook-depart-date'), { target: { value: '2027-04-11' } });
    await waitFor(() => {
      expect(searchFlightsMock).toHaveBeenCalledWith(expect.objectContaining({ departureDate: '2027-04-11' }));
    });
    expect(screen.getByTestId('quickbook-confirm-pay-btn')).toBeDisabled();

    fireEvent.click(screen.getByTestId('web-quickbook-tab-hotel'));
    await waitFor(() => {
      expect(screen.getByTestId('quickbook-select-web-qb-htl-2027-04-10')).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/Check-in|Nhận phòng/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Check-out|Trả phòng/i)).toBeInTheDocument();

    // Real store failure returning [] while setting error in store surfaces Retry button
    searchHotelsMock.mockImplementationOnce(async () => {
      useBookingStore.setState({ error: 'Network timeout' });
      return [];
    });
    fireEvent.change(screen.getByTestId('web-quickbook-checkout-date'), { target: { value: '2027-04-14' } });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Retry|Thử lại/i })).toBeInTheDocument();
    });
    useBookingStore.setState({ error: null });

    fireEvent.change(screen.getByTestId('web-quickbook-checkout-date'), { target: { value: '2027-04-15' } });
    await waitFor(() => {
      expect(searchHotelsMock).toHaveBeenCalledWith(expect.objectContaining({ checkOut: '2027-04-15' }));
    });
    fireEvent.click(screen.getByTestId('quickbook-select-web-qb-htl-2027-04-10'));
    fireEvent.click(screen.getByTestId('quickbook-confirm-pay-btn'));

    await waitFor(() => {
      expect(useBookingStore.getState().bookedHotels[0]).toEqual(
        expect.objectContaining({ checkIn: '2027-04-10', checkOut: '2027-04-15' })
      );
    });
  });
});
