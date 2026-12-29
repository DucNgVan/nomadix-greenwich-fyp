import React from 'react';
import { StyleSheet } from 'react-native';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import apiClient from '../../src/api/client';
import AccordionTripWizardModal from '../../src/components/plan/AccordionTripWizardModal';
import InPlanQuickBookModal from '../../src/components/plan/InPlanQuickBookModal';
import MultiAgentLoadingOverlay from '../../src/components/plan/MultiAgentLoadingOverlay';
import PlanScreen from '../../src/screens/plan/PlanScreen';
import FlightSearchScreen from '../../src/screens/booking/FlightSearchScreen';
import HotelSearchScreen from '../../src/screens/booking/HotelSearchScreen';
import SavedAndFavoritesModal from '../../src/screens/account/SavedAndFavoritesModal';
import { useAuthStore } from '../../src/stores/auth.store';
import { useBookingStore } from '../../src/stores/booking.store';
import { usePaymentStore } from '../../src/stores/payment.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { useThemeStore } from '../../src/stores/theme.store';
import {
  useLanguageStore,
  localizeTripTitle,
  localizePlanningStageLabel,
  computeTripTotalDistanceKm,
} from '../../src/stores/language.store';

describe('TD-188 RED: Astra UX/UI Layout, 1-Row Readiness, Quick Book Date Picker & Cards, Calm Loading & Zero Vietnamese Wrapping Defects', () => {
  let apiGetSpy;
  let apiPostSpy;

  beforeEach(() => {
    apiGetSpy = jest.spyOn(apiClient, 'get').mockResolvedValue({ data: {} });
    apiPostSpy = jest.spyOn(apiClient, 'post').mockResolvedValue({ data: {} });
    useThemeStore.getState().setThemeMode('light');
    useLanguageStore.getState().setLanguage('vi');
    useAuthStore.setState({
      user: { id: 'u-td188-1', fullName: 'Đức Nguyễn', email: 'duc@nomadix.app', role: 'USER' },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-td188',
    });
    usePaymentStore.setState({
      cards: [{ id: 'card-1', brand: 'VISA', last4: '4242', isDefault: true }],
      selectedCardId: 'card-1',
    });
  });

  afterEach(() => {
    apiGetSpy?.mockRestore();
    apiPostSpy?.mockRestore();
    useLanguageStore.getState().setLanguage('en');
  });

  test('RED-TD188-UI-01: AccordionTripWizardModal renders Travel Readiness booking CTAs cleanly side-by-side on ONE non-wrapping row', () => {
    useBookingStore.setState({ bookedTickets: [], bookedHotels: [] });
    usePlacesStore.setState({
      countries: [{ code: 'LA', name: 'Laos', flag: '🇱🇦' }],
      cities: [{ id: 'vte', name: 'Vientiane', country: 'Laos', countryCode: 'LA', lat: 17.9757, lng: 102.6331 }],
    });

    const view = render(<AccordionTripWizardModal visible={true} onClose={jest.fn()} onComplete={jest.fn()} />);
    fireEvent.changeText(view.getByTestId('destination-search-input'), 'Vientiane');
    fireEvent.press(view.getByText('Vientiane'));

    const actionsRow = view.getByTestId('wizard-readiness-actions-row');
    const rowStyle = StyleSheet.flatten(actionsRow.props.style);
    expect(rowStyle.flexDirection).toBe('row');
    expect(rowStyle.flexWrap).toBe('nowrap');

    const flightBtn = view.getByTestId('wizard-book-flight-btn');
    const hotelBtn = view.getByTestId('wizard-book-hotel-btn');
    expect(StyleSheet.flatten(flightBtn.props.style).flexBasis).toBe(0);
    expect(StyleSheet.flatten(hotelBtn.props.style).flexBasis).toBe(0);
    expect(view.getByText('Đặt vé bay')).toBeTruthy();
    expect(view.getByText('Đặt khách sạn')).toBeTruthy();
    expect(view.getByText(/Chặng bay · SGN → VTE/)).toBeTruthy();
  });

  test('RED-TD188-UI-02: InPlanQuickBookModal supports date selection, invalidates stale offers on date change, renders rich cards, and forwards edited dates to checkout', async () => {
    const searchFlightsSpy = jest.fn().mockImplementation(async ({ departureDate }) => [
      {
        id: `qb-flt-${departureDate}`,
        airlineCode: 'VJ',
        airlineName: 'VietJet Air',
        flightNumber: 'VJ-1831',
        origin: 'SGN',
        destination: 'VTE',
        departureTime: `${departureDate}T08:15:00Z`,
        arrivalTime: `${departureDate}T10:05:00Z`,
        durationMinutes: 110,
        stops: 0,
        price: { amount: 2745630, currency: 'VND' },
      },
    ]);
    const searchHotelsSpy = jest.fn().mockImplementation(async ({ checkIn, checkOut }) => [
      {
        id: `qb-htl-${checkIn}`,
        name: 'Settha Palace Vientiane',
        hotelName: 'Settha Palace Vientiane',
        city: 'Viêng Chăn',
        address: '06 Pang Kham St, Viêng Chăn',
        starRating: 5,
        reviewScore: 9.2,
        breakfastIncluded: true,
        pricePerNight: 2100000,
        currency: 'VND',
        thumbnailUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600',
        checkIn,
        checkOut,
      },
    ]);
    const bookHotelSpy = jest.fn((hotel, _guest, ci, co) => ({
      id: 'bk-htl-188',
      hotel,
      checkIn: ci,
      checkOut: co,
    }));
    const paySpy = jest.fn().mockResolvedValue({ status: 'SUCCESS', transactionReference: 'NX-PAY-188' });
    usePaymentStore.setState({ processCheckoutPayment: paySpy });
    useBookingStore.setState({
      flights: [],
      hotels: [],
      searchFlights: searchFlightsSpy,
      searchHotels: searchHotelsSpy,
      bookHotelSandbox: bookHotelSpy,
    });

    const onBookedHotel = jest.fn();
    const view = render(
      <InPlanQuickBookModal
        visible={true}
        initialKind="FLIGHT"
        destinationCity="Vientiane"
        startDate="2027-01-08"
        endDate="2027-01-10"
        onClose={jest.fn()}
        onBookedHotel={onBookedHotel}
      />
    );

    await waitFor(() => {
      expect(view.getByTestId('mob-quickbook-select-qb-flt-2027-01-08')).toBeTruthy();
    });

    // Rich Flight ticket card elements visible (carrier strip, IATA route, duration/stops)
    expect(view.getByTestId('qb-flight-route-track-qb-flt-2027-01-08')).toBeTruthy();
    expect(view.getByTestId('mob-quickbook-depart-date-btn')).toBeTruthy();

    // Select an offer, then switch departure date -> stale offer must invalidate & re-fetch
    fireEvent.press(view.getByTestId('mob-quickbook-select-qb-flt-2027-01-08'));
    expect(view.getByTestId('mob-quickbook-confirm-pay-btn')).toBeTruthy();

    fireEvent.press(view.getByTestId('mob-quickbook-depart-date-btn'));
    fireEvent.press(view.getByTestId('cal-day-2027-01-09'));

    await waitFor(() => {
      expect(searchFlightsSpy).toHaveBeenCalledWith(
        expect.objectContaining({ departureDate: '2027-01-09' })
      );
    });
    expect(view.queryByTestId('mob-quickbook-confirm-pay-btn')).toBeNull();

    // Switch to Hotel tab -> Check-in / Check-out pickers & rich hotel card with thumbnail/stars/amenities/nights summary
    fireEvent.press(view.getByTestId('mob-quickbook-tab-hotel'));
    await waitFor(() => {
      expect(view.getByTestId('mob-quickbook-select-qb-htl-2027-01-08')).toBeTruthy();
    });
    expect(view.getByTestId('mob-quickbook-checkin-btn')).toBeTruthy();
    expect(view.getByTestId('mob-quickbook-checkout-btn')).toBeTruthy();
    expect(view.getByTestId('qb-hotel-thumb-qb-htl-2027-01-08')).toBeTruthy();
    expect(view.getByText(/Tổng cho 2 đêm/)).toBeTruthy();

    // Change Check-out date to 2027-01-12 (4 nights) and verify checkout carries updated dates
    fireEvent.press(view.getByTestId('mob-quickbook-checkout-btn'));
    fireEvent.press(view.getByTestId('cal-day-2027-01-12'));

    await waitFor(() => {
      expect(searchHotelsSpy).toHaveBeenCalledWith(
        expect.objectContaining({ checkOut: '2027-01-12' })
      );
    });
    expect(view.getByText(/Tổng cho 4 đêm/)).toBeTruthy();

    fireEvent.press(view.getByTestId('mob-quickbook-select-qb-htl-2027-01-08'));
    await act(async () => {
      fireEvent.press(view.getByTestId('mob-quickbook-confirm-pay-btn'));
    });

    await waitFor(() => {
      expect(bookHotelSpy).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Settha Palace Vientiane' }),
        expect.anything(),
        '2027-01-08',
        '2027-01-12',
        1,
        expect.anything()
      );
    });
  });

  test('RED-TD188-UI-03: MultiAgentLoadingOverlay replaces AI jargon with calm editorial travel copy in EN & VI', () => {
    usePlacesStore.setState({
      agentProgress: {
        stage: 'SYNTH_CRITIC_V2',
        label: 'Critic auto-repair pass 2/4: resolving rule checks...',
        progressPct: 54,
      },
    });
    const viView = render(<MultiAgentLoadingOverlay visible={true} city="Vientiane" />);
    expect(viView.getByText('Lịch trình Viêng Chăn')).toBeTruthy();
    expect(viView.getByText('Đang sắp xếp từng ngày')).toBeTruthy();
    expect(viView.queryByText(/Đa tác nhân|Tác nhân|15 Quy tắc|Critic auto-repair/i)).toBeNull();
    expect(viView.getByTestId('multi-agent-progress-percent')).toBeTruthy();
    expect(viView.getByTestId('ma-background-hint')).toBeTruthy();

    act(() => {
      useLanguageStore.getState().setLanguage('en');
    });
    expect(viView.getByText('Your Vientiane itinerary')).toBeTruthy();
    expect(viView.getAllByText('Arranging your days').length).toBeGreaterThanOrEqual(2);
    expect(viView.queryByText(/Multi-Agent|Discovery & Ranking Agent|15-Rule Critic/i)).toBeNull();
  });

  test('RED-TD188-UI-04: PlanScreen fixes clipped header, 0km sum bug (6.9 + 34.3 = 41.2 km), separates day rail from Add Stop, calms Travel Notes, and stops truncating meal titles', () => {
    useItineraryStore.setState({
      trips: [],
      currentTrip: {
        id: 'trip-vte-188',
        title: 'Vientiane Expedition',
        destination: 'Vientiane',
        destinationCity: 'Vientiane',
        country: 'Lào',
        daysCount: 3,
        totalDistanceKm: 0,
        ownerId: 'u-td188-1',
        collaborators: [{ userId: 'u-td188-1', role: 'OWNER', status: 'ACCEPTED' }],
        aiAgentMeta: {
          iterations: 4,
          survivalKit: {
            transportGuide: 'Tuk-tuk hoac Grab trong trung tam.',
            connectivityAndPayment: 'Dung Kip Lao hoac the.',
          },
        },
        days: [
          {
            dayNumber: 1,
            distanceKm: 6.9,
            items: [
              {
                id: 'meal-bf-188',
                isMeal: true,
                mealType: 'BREAKFAST',
                name: 'Bữa sáng tại Vientiane Grand Boutique Hotel',
                startTime: '07:30',
                durationMinutes: 45,
                estimatedCost: 0,
              },
            ],
          },
          { dayNumber: 2, distanceKm: 34.3, items: [] },
          { dayNumber: 3, distanceKm: 4.0, items: [] },
        ],
      },
    });

    const planView = render(<PlanScreen />);
    expect(planView.getByText('VIÊNG CHĂN')).toBeTruthy();
    expect(planView.getByText('Hành trình Viêng Chăn')).toBeTruthy();
    expect(planView.queryByText(/^0 km/)).toBeNull();
    expect(planView.getByText(/45\.2 km/)).toBeTruthy();

    // Header actions sit inside bounded 16px-padded container; privacy badge sits cleanly in meta row
    expect(planView.getByTestId('trip-detail-invite-btn')).toBeTruthy();
    expect(planView.getByTestId('plan-header-meta-row')).toBeTruthy();

    // Compact Day 1 / Day 2 / Day 3 chips (not crowded with distance text & Add Stop inside same toolbar)
    expect(planView.getByText('Ngày 1')).toBeTruthy();
    expect(planView.getByText('Ngày 2')).toBeTruthy();
    expect(planView.getByText('Ngày 3')).toBeTruthy();

    // Calm travel notes heading (no 4x AI verified jargon)
    expect(planView.getByText('Lưu ý cho chuyến đi')).toBeTruthy();
    expect(planView.queryByText(/AI đã kiểm chứng|Cố vấn AI/i)).toBeNull();

    // Meal card title wraps without numberOfLines={1} truncation
    const mealTitle = planView.getByText('Bữa sáng tại Vientiane Grand Boutique Hotel');
    expect(mealTitle.props.numberOfLines).toBeUndefined();
  });

  test('RED-TD188-UI-05: FlightSearch, HotelSearch & SavedAndFavoritesModal avoid Vietnamese text wrapping/clipping defects', () => {
    const flightView = render(<FlightSearchScreen navigation={{ navigate: jest.fn() }} />);
    fireEvent.press(flightView.getByTestId('flight-edit-search-btn'));
    const prefRowStyle = StyleSheet.flatten(flightView.getByTestId('flight-pref-checkbox-row').props.style);
    expect(prefRowStyle.flexWrap).toBe('wrap');

    const hotelView = render(<HotelSearchScreen navigation={{ navigate: jest.fn() }} />);
    const nearbyStyle = StyleSheet.flatten(hotelView.getByTestId('nearby-hotel-nearby-1').props.style);
    expect(nearbyStyle.height).toBeUndefined();
    expect(nearbyStyle.minHeight).toBeGreaterThanOrEqual(108);

    const savedView = render(<SavedAndFavoritesModal visible={true} onClose={jest.fn()} />);
    expect(savedView.getByText('Lịch trình')).toBeTruthy();
    expect(savedView.getByText('Đã thích')).toBeTruthy();
    expect(savedView.getByText('Địa điểm')).toBeTruthy();
  });

  test('RED-TD188-ASTRA-REG: guards custom trip names, QUEUED stage copy, complete 1-day distance sum, 1-night same-day checkout default & non-stale empty date results', async () => {
    // 1. Custom trip titles preserved; QUEUED AI jargon localized; complete 1-day distance sum beats stale explicit total
    expect(localizeTripTitle('Anniversary Trip', 'Vientiane', 'vi')).toBe('Anniversary Trip');
    expect(localizeTripTitle('Vientiane Expedition', 'Vientiane', 'vi')).toBe('Hành trình Viêng Chăn');
    expect(
      localizePlanningStageLabel('QUEUED', 'Initializing Nomadix AI Planner for Vientiane...', 'vi')
    ).toBe('Đang chuẩn bị lịch trình');
    expect(
      computeTripTotalDistanceKm({ daysCount: 1, totalDistanceKm: 12, days: [{ distanceKm: 6 }] })
    ).toBe(6);

    // 2. Same start & end date (1-day trip) defaults hotel checkout to +1 day (1 night), not 3 nights
    useBookingStore.setState({
      flights: [
        {
          id: 'stale-global-flt',
          airlineName: 'Stale Carrier',
          flightNumber: 'XX-999',
          origin: 'SGN',
          destination: 'VTE',
          departureTime: '2027-02-01T09:00:00+07:00',
          arrivalTime: '2027-02-01T10:50:00+07:00',
          stops: 0,
          price: { amount: 1500000, currency: 'VND' },
        },
      ],
      hotels: [],
      flightError: null,
      hotelError: null,
      searchFlights: jest.fn().mockResolvedValue({ flights: [] }),
      searchHotels: jest.fn().mockResolvedValue({
        hotels: [
          {
            id: 'htl-1night',
            name: 'Lao Poet Hotel',
            pricePerNight: 1800000,
            currency: 'VND',
          },
        ],
      }),
    });

    const qb = render(
      <InPlanQuickBookModal
        visible={true}
        initialKind="HOTEL"
        destinationCity="Vientiane"
        startDate="2027-02-01"
        endDate="2027-02-01"
        onClose={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(qb.getByTestId('mob-quickbook-select-htl-1night')).toBeTruthy();
    });
    expect(qb.getByText(/Tổng cho 1 đêm/)).toBeTruthy();

    // 3. Switching to Flight with empty server [] never falls back to stale global flights
    fireEvent.press(qb.getByTestId('mob-quickbook-tab-flight'));
    await waitFor(() => {
      expect(qb.getByText(/Chưa tìm thấy chuyến bay phù hợp/)).toBeTruthy();
    });
    expect(qb.queryByTestId('mob-quickbook-select-stale-global-flt')).toBeNull();
  });
});
