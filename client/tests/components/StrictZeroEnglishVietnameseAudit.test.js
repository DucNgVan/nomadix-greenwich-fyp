import React from 'react';
import { render, fireEvent, act, waitFor } from '@testing-library/react-native';
import renderer from 'react-test-renderer';
import {
  formatLocalizedShortDate,
  localizeCityName,
  localizeExpenseCategory,
  localizePlaceName,
  localizeTripPace,
  TRANSLATIONS,
  translateServerErrorMessage,
  useLanguageStore,
} from '../../src/stores/language.store';
import HomeScreen from '../../src/screens/home/HomeScreen';
import PlanScreen from '../../src/screens/plan/PlanScreen';
import LocationDetailModal from '../../src/components/explore/LocationDetailModal';
import { useBlueprintStore } from '../../src/stores/blueprint.store';
import { useThemeStore } from '../../src/stores/theme.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useBookingStore } from '../../src/stores/booking.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { useExpenseStore } from '../../src/stores/expense.store';
import { usePaymentStore } from '../../src/stores/payment.store';
import { useNotificationStore } from '../../src/stores/notification.store';
import { useSupportStore } from '../../src/stores/support.store';
import apiClient from '../../src/api/client';

import TripCardHero from '../../src/components/plan/TripCardHero';
import CalendarPickerModal from '../../src/components/common/CalendarPickerModal';
import SandboxBookingModal from '../../src/components/booking/SandboxBookingModal';
import NotificationToastBanner from '../../src/components/common/NotificationToastBanner';
import ItineraryMapbox from '../../src/components/map/ItineraryMapbox';
import RegisterScreen from '../../src/screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../../src/screens/auth/ForgotPasswordScreen';
import HelpSupportModal from '../../src/screens/account/HelpSupportModal';

import FlightSearchScreen from '../../src/screens/booking/FlightSearchScreen';
import HotelSearchScreen from '../../src/screens/booking/HotelSearchScreen';
import FlightCard from '../../src/components/booking/FlightCard';
import HotelCard from '../../src/components/booking/HotelCard';
import BoardingPassModal from '../../src/components/booking/BoardingPassModal';
import FlightFilterModal from '../../src/components/booking/FlightFilterModal';
import TicketSupportModal from '../../src/components/booking/TicketSupportModal';
import MultiAgentLoadingOverlay from '../../src/components/plan/MultiAgentLoadingOverlay';
import GroupScreen from '../../src/screens/group/GroupScreen';
import ProfileScreen from '../../src/screens/account/ProfileScreen';
import AccountSettingsModal from '../../src/screens/account/AccountSettingsModal';
import AppSettingsModal from '../../src/screens/account/AppSettingsModal';
import MyTicketsModal from '../../src/screens/account/MyTicketsModal';
import MyBookingsModal from '../../src/screens/account/MyBookingsModal';
import SavedAndFavoritesModal from '../../src/screens/account/SavedAndFavoritesModal';
import CulturalBadgesModal from '../../src/components/gamification/CulturalBadgesModal';
import TravelerProfileModal from '../../src/components/common/TravelerProfileModal';
import NotificationModal from '../../src/components/common/NotificationModal';
import AchievementBadgesGrid from '../../src/components/common/AchievementBadgesGrid';
import ServerStatusBanner from '../../src/components/common/ServerStatusBanner';

const LEAK_CHECK_SAMPLE_FLIGHT = {
  id: 'flt-vi-1',
  airlineCode: 'VJ',
  airlineName: 'VietJet Air',
  flightNumber: 'VJ-120',
  origin: 'SGN',
  destination: 'HAN',
  departureTime: '2026-11-14T07:00:00Z',
  arrivalTime: '2026-11-14T09:10:00Z',
  durationMinutes: 130,
  stops: 0,
  seatsLeft: 5,
  cabinClass: 'Economy',
  price: { amount: 1205550, currency: 'VND' },
};

const LEAK_CHECK_SAMPLE_HOTEL = {
  id: 'htl-vi-1',
  name: 'Vinpearl Resort & Spa',
  city: 'Da Nang',
  location: 'Non Nuoc Beach, Da Nang',
  starRating: 5,
  reviewScore: 9.4,
  pricePerNight: 2450000,
  totalPrice: 7350000,
  stayNights: 3,
  currency: 'VND',
};

describe('TD-186 Mobile RED: Zero English UI Leakage Across All Booking, Plan, Group, Support & Account Views in Vietnamese Mode', () => {
  beforeEach(() => {
    useThemeStore.setState({ mode: 'light' });
    useCurrencyStore.setState({ displayCurrency: 'VND' });
    useLanguageStore.getState().setLanguage('vi');
    useAuthStore.setState({
      user: { id: 'u-vi-1', fullName: 'Đức Nguyễn', email: 'duc@nomadix.app', role: 'USER' },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-vi-1',
    });
    useBookingStore.setState({
      flights: [LEAK_CHECK_SAMPLE_FLIGHT],
      hotels: [LEAK_CHECK_SAMPLE_HOTEL],
      bookedTickets: [
        {
          id: 'tkt-vi-1',
          pnr: 'NX7788',
          passengerName: 'DUC NGUYEN',
          flight: LEAK_CHECK_SAMPLE_FLIGHT,
          selectedSeat: '14A',
          totalPaid: 1205550,
          currency: 'VND',
          status: 'CONFIRMED',
        },
      ],
      bookedHotels: [
        {
          id: 'hb-vi-1',
          voucherCode: 'VCH-9988',
          hotelName: 'Vinpearl Resort & Spa',
          city: 'Da Nang',
          checkIn: '2026-11-14',
          checkOut: '2026-11-17',
          totalPrice: 7350000,
          currency: 'VND',
          status: 'CONFIRMED',
        },
      ],
      trendingDeals: [
        {
          origin: 'SGN',
          destination: 'DAD',
          airlineName: 'VietJet Air',
          airlineCode: 'VJ',
          durationMinutes: 80,
          stops: 0,
          savingsPct: 45,
          date: '2027-01-11',
          price: { amount: 1205550, currency: 'VND' },
        },
      ],
      popularDirectRoutes: [
        {
          origin: 'SGN',
          destination: 'DAD',
          durationMinutes: 80,
          airlineCode: 'VJ',
          price: { amount: 1205550, currency: 'VND' },
        },
      ],
      fetchFlightDiscovery: jest.fn().mockResolvedValue({}),
      searchFlights: jest.fn().mockResolvedValue([]),
      searchHotels: jest.fn().mockResolvedValue([]),
    });
    useItineraryStore.setState({
      trips: [
        {
          id: 'trip-vi-1',
          title: 'Đà Nẵng Squad',
          destinationCity: 'Đà Nẵng',
          ownerId: 'u-vi-1',
          collaborators: [{ userId: 'u-vi-1', fullName: 'Đức Nguyễn', role: 'OWNER', status: 'ACCEPTED' }],
          packingList: [{ id: 'pk-1', name: 'Kem chống nắng', category: 'Health', packed: false, assigneeIds: ['u-vi-1'] }],
          days: [{ dayNumber: 1, items: [] }],
        },
      ],
      currentTrip: null,
    });
    useExpenseStore.setState({
      expensesByTrip: {},
      debtsByTrip: {},
    });
    usePaymentStore.setState({ cards: [], fetchCards: jest.fn().mockResolvedValue([]) });
  });

  test('RED-TD186-MOB-01: FlightSearchScreen, HotelSearchScreen & all booking cards/modals render 100% Vietnamese in vi mode (reproducing 17.32.30 screenshot) and restore EN cleanly', () => {
    const flightView = render(<FlightSearchScreen />);

    // Exact English leaks visible in user screenshot 17.32.30 must NOT appear in VI mode
    [
      /^EXPLORE VIETNAM$/i,
      /^Find Flights$/i,
      /^One-way$/i,
      /^Round-trip$/i,
      /^FROM$/i,
      /^TO$/i,
      /1 traveller/i,
      /^Edit$/i,
      /^TRENDING FLIGHT DEALS$/i,
      /^LIVE NDC/i,
      /SAVE 45%/i,
      /LOWEST FARE/i,
      /· Direct/i,
      /^POPULAR DIRECT ROUTES$/i,
      /^NON-STOP$/i,
      /^per person$/i,
    ].forEach((rx) => {
      expect(flightView.queryByText(rx)).toBeNull();
    });

    const flightCard = render(<FlightCard flight={LEAK_CHECK_SAMPLE_FLIGHT} onSelect={jest.fn()} />);
    [/^FROM$/i, /^FLIGHT$/i, /^CLASS$/i, /^SEATS$/i, /^FARE$/i, /^per person$/i].forEach((rx) => {
      expect(flightCard.queryByText(rx)).toBeNull();
    });

    const hotelSearchView = render(<HotelSearchScreen />);
    [/^Explore By Vibe$/i, /^Featured Curated Stays$/i, /^Where to stay$/i, /^Book Now$/i, /^Destination City$/i].forEach((rx) => {
      expect(hotelSearchView.queryByText(rx)).toBeNull();
    });

    const hotelCard = render(<HotelCard hotel={LEAK_CHECK_SAMPLE_HOTEL} onSelect={jest.fn()} />);
    [/^Book Stay$/i, /^Book now$/i].forEach((rx) => {
      expect(hotelCard.queryByText(rx)).toBeNull();
    });

    const bpView = render(
      <BoardingPassModal
        visible={true}
        ticket={{
          id: 't1',
          pnr: 'NX7788',
          passengerName: 'DUC NGUYEN',
          flight: LEAK_CHECK_SAMPLE_FLIGHT,
          selectedSeat: '14A',
          cabinClass: 'Economy',
        }}
        onClose={jest.fn()}
      />
    );
    [/ELECTRONIC BOARDING PASS/i, /^PASSENGER$/i, /^SEAT$/i, /^CABIN CLASS$/i, /^BOOKING CODE \(PNR\)$/i, /^GATE$/i].forEach((rx) => {
      expect(bpView.queryByText(rx)).toBeNull();
    });

    const filterView = render(
      <FlightFilterModal
        visible={true}
        filters={{ sortBy: 'price', showDirect: true, showTransit: true, hasBaggage: false, maxPrice: null }}
        onApply={jest.fn()}
        onClose={jest.fn()}
      />
    );
    [/^Flight Filters$/i, /^SORT BY$/i, /^Cheapest$/i, /^Early Flight$/i, /^Late Flight$/i].forEach((rx) => {
      expect(filterView.queryByText(rx)).toBeNull();
    });

    const ticketSupport = render(
      <TicketSupportModal
        visible={true}
        ticket={{ id: 't1', pnr: 'NX7788', flight: LEAK_CHECK_SAMPLE_FLIGHT, status: 'CONFIRMED' }}
        onClose={jest.fn()}
      />
    );
    [/^Ticket Support & Refunds$/i, /^Cancel & Refund$/i, /^Change Flight$/i].forEach((rx) => {
      expect(ticketSupport.queryByText(rx)).toBeNull();
    });

    // Switching back to English restores canonical labels cleanly
    act(() => {
      useLanguageStore.getState().setLanguage('en');
    });
    expect(flightView.getByText('Find Flights')).toBeTruthy();
    expect(flightView.getByText('One-way')).toBeTruthy();
    expect(flightView.getByText('Round-trip')).toBeTruthy();
  });

  test('RED-TD186-MOB-02: Plan loading overlay, Group, Account, Profile & Common modals translate 100% in VI mode and places.store sends language="vi"', async () => {
    const loadingView = render(<MultiAgentLoadingOverlay visible={true} city="Hà Nội" />);
    [/AI MULTI-AGENT PLANNER/i, /PIPELINE PROGRESS/i, /Discovery & Ranking Agent/i, /15-Rule Critic & Enricher/i, /Choosing standout stops/i, /Arranging your days/i].forEach((rx) => {
      expect(loadingView.queryByText(rx)).toBeNull();
    });

    const groupView = render(<GroupScreen />);
    [/^Squad & Shared Ledger$/i, /^SQUAD MEMBERS$/i, /^TRIP BUDGET & EXPENSES$/i, /^Total Trip Spend$/i].forEach((rx) => {
      expect(groupView.queryByText(rx)).toBeNull();
    });

    const profileView = render(<ProfileScreen />);
    [/Payment Cards & Methods/i, /Theme, currency, language & alerts/i, /Ticket Support & Refunds/i, /Travel profile, explorer rank/i].forEach((rx) => {
      expect(profileView.queryByText(rx)).toBeNull();
    });

    const accSettings = render(<AccountSettingsModal visible={true} onClose={jest.fn()} />);
    [/^Account Settings$/i, /^PROFILE INFORMATION$/i, /^CONTACT DETAILS$/i].forEach((rx) => {
      expect(accSettings.queryByText(rx)).toBeNull();
    });

    const appSettings = render(<AppSettingsModal visible={true} onClose={jest.fn()} />);
    [/^Preferences & Settings$/i, /^NOTIFICATIONS & ALERTS$/i, /^Flight & hotel updates$/i].forEach((rx) => {
      expect(appSettings.queryByText(rx)).toBeNull();
    });

    const myTickets = render(<MyTicketsModal visible={true} onClose={jest.fn()} />);
    [/^Download Ticket$/i, /^Share Ticket$/i].forEach((rx) => {
      expect(myTickets.queryByText(rx)).toBeNull();
    });

    const myBookings = render(<MyBookingsModal visible={true} onClose={jest.fn()} />);
    [/^My Bookings$/i, /^Upcoming$/i, /^Cancelled$/i].forEach((rx) => {
      expect(myBookings.queryByText(rx)).toBeNull();
    });

    const savedModal = render(<SavedAndFavoritesModal visible={true} onClose={jest.fn()} onUsePlan={jest.fn()} />);
    expect(savedModal.queryByText(/^Use This Plan$/i)).toBeNull();

    const badgesModal = render(<CulturalBadgesModal visible={true} onClose={jest.fn()} />);
    [/^Cultural Badges & GPS$/i, /^TRAVELER STATUS$/i].forEach((rx) => {
      expect(badgesModal.queryByText(rx)).toBeNull();
    });

    const travelerModal = render(
      <TravelerProfileModal visible={true} userId="u-vi-1" seed={{ fullName: 'Đức Nguyễn' }} onClose={jest.fn()} />
    );
    [/^PUBLIC TRAVELER CARD$/i, /^Traveler Profile$/i, /^Check-ins$/i].forEach((rx) => {
      expect(travelerModal.queryByText(rx)).toBeNull();
    });

    const notifModal = render(<NotificationModal visible={true} notifications={[]} onClose={jest.fn()} />);
    [/^Notifications$/i, /^No notifications yet$/i].forEach((rx) => {
      expect(notifModal.queryByText(rx)).toBeNull();
    });

    const badgesGrid = render(<AchievementBadgesGrid badges={[]} />);
    [/^Achievements$/i, /No achievements unlocked yet/i].forEach((rx) => {
      expect(badgesGrid.queryByText(rx)).toBeNull();
    });

    const serverBanner = render(<ServerStatusBanner visible={true} onRetry={jest.fn()} />);
    expect(serverBanner.queryByText(/^Retry$/i)).toBeNull();

    // Verify Mobile places.store forwards language='vi' in multi-agent plan payload
    const origPost = apiClient.post;
    const postSpy = jest.fn().mockResolvedValue({ data: { data: { jobId: 'job-1' } } });
    const origGet = apiClient.get;
    const getSpy = jest.fn().mockResolvedValue({ data: { data: { status: 'COMPLETED', result: { days: [] } } } });
    apiClient.post = postSpy;
    apiClient.get = getSpy;
    try {
      await usePlacesStore.getState().generateMultiAgentPlan({ city: 'Hà Nội', daysCount: 2 });
      expect(postSpy).toHaveBeenCalledWith(
        '/places/multi-agent-plan/jobs',
        expect.objectContaining({ city: 'Hà Nội', language: 'vi' }),
        expect.anything()
      );
    } finally {
      apiClient.post = origPost;
      apiClient.get = origGet;
    }
  });

  test('RED-TD186-MOB-03: Verifies calendar date TZ safety, home.explorer parity, TripCardHero hook safety, CalendarPickerModal, SandboxBookingModal LỐI THOÁT, ItineraryMapbox aria-label, Auth errors, Refund notifications & Vietnamese Support KB', () => {
    expect(formatLocalizedShortDate('2026-11-14', 'en')).toContain('14');
    expect(formatLocalizedShortDate('2026-11-14', 'vi')).toContain('14');
    expect(TRANSLATIONS.en['home.explorer']).toBe('Explorer');
    expect(TRANSLATIONS.vi['home.explorer']).toBe('Nhà thám hiểm');

    // TripCardHero must not violate Rules of Hooks when transitioning trip null -> object
    const heroTree = render(<TripCardHero trip={null} onPress={jest.fn()} />);
    heroTree.rerender(
      <TripCardHero
        trip={{ id: 't-hero-1', title: 'Đà Nẵng', destinationCity: 'Đà Nẵng', ownerId: 'u-vi-1', days: [] }}
        onPress={jest.fn()}
      />
    );
    expect(heroTree.getByText('Đà Nẵng')).toBeTruthy();

    const calView = render(
      <CalendarPickerModal
        visible={true}
        selectedDate="2026-10-15"
        onSelectDate={jest.fn()}
        onClose={jest.fn()}
      />
    );
    expect(calView.getByText('Chọn ngày khởi hành')).toBeTruthy();
    expect(calView.getByText('T2')).toBeTruthy();
    expect(calView.getByText('Tháng 10 2026')).toBeTruthy();
    expect(calView.queryByText(/^MON$/)).toBeNull();
    expect(calView.queryByText(/^Select Departure Date$/)).toBeNull();

    const bookingModal = render(
      <SandboxBookingModal
        visible={true}
        flight={LEAK_CHECK_SAMPLE_FLIGHT}
        travellersCount={1}
        onClose={jest.fn()}
        onBookingSuccess={jest.fn()}
      />
    );
    fireEvent.press(bookingModal.getByTestId('booking-step-seats'));
    expect(bookingModal.queryByText(/EXIT/i)).toBeNull();
    expect(bookingModal.getAllByText(/LỐI THOÁT/).length).toBeGreaterThan(0);

    let mapTreeVi;
    renderer.act(() => {
      mapTreeVi = renderer.create(<ItineraryMapbox accessToken="" />);
    });
    expect(mapTreeVi.root.findByProps({ 'aria-label': 'Bản đồ toàn màn hình' })).toBeTruthy();

    act(() => {
      useLanguageStore.getState().setLanguage('en');
    });
    let mapTreeEn;
    renderer.act(() => {
      mapTreeEn = renderer.create(<ItineraryMapbox accessToken="" />);
    });
    expect(mapTreeEn.root.findByProps({ 'aria-label': 'toggle-fullscreen' })).toBeTruthy();

    act(() => {
      useLanguageStore.getState().setLanguage('vi');
    });

    expect(translateServerErrorMessage('Invalid email or password', 'vi')).toBe(
      'Email hoặc mật khẩu không đúng.'
    );
    act(() => {
      useAuthStore.setState({ error: 'Email is already registered' });
    });
    const regView = render(<RegisterScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} />);
    expect(regView.getByText('Email này đã được đăng ký.')).toBeTruthy();

    act(() => {
      useAuthStore.setState({ error: 'Invalid OTP code' });
    });
    const fpView = render(<ForgotPasswordScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} />);
    expect(fpView.getByText('Mã OTP không đúng hoặc đã hết hạn.')).toBeTruthy();

    const refundNotif = {
      id: 'mob-ref-1',
      type: 'REFUND',
      title: 'Refund Approved · TICK-9001',
      message: 'Refund of full eligible amount for booking NX7788 has been approved and dispatched.',
      read: false,
      createdAt: '2026-12-28T10:00:00Z',
    };
    act(() => {
      useNotificationStore.setState({
        notifications: [refundNotif],
        unreadCount: 1,
        activeBanner: refundNotif,
      });
    });
    const bannerView = render(<NotificationToastBanner />);
    expect(bannerView.getByText('Đã duyệt hoàn tiền · TICK-9001')).toBeTruthy();
    expect(bannerView.queryByText(/Refund Approved/i)).toBeNull();

    const notifModalView = render(<NotificationModal visible={true} onClose={jest.fn()} />);
    expect(notifModalView.getByText('Đã duyệt hoàn tiền · TICK-9001')).toBeTruthy();

    useSupportStore.getState().resetSupport();
    const helpView = render(<HelpSupportModal visible={true} onClose={jest.fn()} />);
    expect(helpView.getByText('Chuyến bay & Khách sạn')).toBeTruthy();
    expect(helpView.getByText('Làm thế nào để đổi hoặc hoàn vé máy bay?')).toBeTruthy();
    expect(helpView.queryByText(/How do I change or refund my flight ticket/i)).toBeNull();

    // Astra adversarial audit coverage: 2 passengers -> "Hành khách 2", OTP expired error, Flight Rescheduled push/toast
    expect(translateServerErrorMessage('Invalid or expired OTP code', 'vi')).toBe(
      'Mã OTP không đúng hoặc đã hết hạn.'
    );
    act(() => {
      useAuthStore.setState({ error: 'Invalid or expired OTP code' });
    });
    const fpExpired = render(<ForgotPasswordScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} />);
    expect(fpExpired.getByText('Mã OTP không đúng hoặc đã hết hạn.')).toBeTruthy();

    const twoPaxBooking = render(
      <SandboxBookingModal
        visible={true}
        flight={LEAK_CHECK_SAMPLE_FLIGHT}
        travellersCount={2}
        onClose={jest.fn()}
        onBookingSuccess={jest.fn()}
      />
    );
    fireEvent.press(twoPaxBooking.getByTestId('booking-step-passengers'));
    expect(twoPaxBooking.queryByText(/Companion 2/)).toBeNull();
    expect(twoPaxBooking.getByText('Hành khách 2')).toBeTruthy();

    const reschedNotif = {
      id: 'mob-resched-1',
      type: 'FLIGHT',
      title: 'Flight Rescheduled · NX7788',
      message: 'Your flight NX7788 has been updated (Revision #2). Please verify checked baggage & seat assignments.',
      read: false,
      createdAt: '2026-12-28T10:00:00Z',
    };
    act(() => {
      useNotificationStore.setState({
        notifications: [reschedNotif],
        unreadCount: 1,
        activeBanner: reschedNotif,
      });
    });
    const reschedBanner = render(<NotificationToastBanner />);
    expect(reschedBanner.getByText('Đổi lịch chuyến bay · NX7788')).toBeTruthy();
    expect(reschedBanner.queryByText(/Flight Rescheduled/i)).toBeNull();
  });

  test('RED-TD187-I18N-STRICT-LOCALE-ZERO-LEAK: Zero bilingual parentheses, unlocalized Hotel chips/subtitles/distances, Explore pace/category/city leaks, LocationDetailModal or PlanScreen leaks in Vietnamese mode', () => {
    const apiGetSpy = jest.spyOn(apiClient, 'get').mockResolvedValue({ data: {} });
    const apiPostSpy = jest.spyOn(apiClient, 'post').mockResolvedValue({ data: {} });
    try {
    expect(localizePlaceName('Marble Mountains (Ngũ Hành Sơn)', 'vi')).toBe('Ngũ Hành Sơn');
    expect(localizePlaceName('Marble Mountains (Ngũ Hành Sơn)', 'en')).toBe('Marble Mountains (Ngũ Hành Sơn)');
    expect(localizePlaceName('Dragon Bridge (Cầu Rồng)', 'vi')).toBe('Cầu Rồng');
    expect(localizePlaceName('Hội An Ancient Town (Phố cổ Hội An)', 'vi')).toBe('Phố cổ Hội An');
    expect(localizePlaceName('Văn Miếu - Quốc Tử Giám (Temple of Literature)', 'vi')).toBe('Văn Miếu - Quốc Tử Giám');
    expect(localizePlaceName('Văn Miếu - Quốc Tử Giám (Temple of Literature)', 'en')).toBe('Temple of Literature');

    expect(localizeCityName('Da Nang', 'vi')).toBe('Đà Nẵng');
    expect(localizeCityName('Ho Chi Minh', 'vi')).toBe('TP. Hồ Chí Minh');
    expect(localizeCityName('Vientiane', 'vi')).toBe('Viêng Chăn');
    expect(localizeTripPace('BALANCED', 'vi')).toBe('Cân bằng');
    expect(localizeExpenseCategory('food', 'vi')).toBe('Ăn uống');

    // HotelSearchScreen in VI must localize QUICK_CITIES, FEATURED_STAYS locations, and exact 0.8 / 1.2 / 2.1 km distances
    useBookingStore.setState({ flights: [], hotels: [] });
    const hotelVi = render(<HotelSearchScreen navigation={{ navigate: jest.fn() }} />);
    expect(hotelVi.getByTestId('city-chip-Da Nang')).toBeTruthy();
    expect(hotelVi.queryByText('Da Nang')).toBeNull();
    expect(hotelVi.getAllByText('Đà Nẵng').length).toBeGreaterThan(0);
    expect(hotelVi.getByText('Vịnh Đà Nẵng • Ven biển')).toBeTruthy();
    expect(hotelVi.getByText('Sông Hoài Phố cổ Hội An')).toBeTruthy();
    expect(hotelVi.queryByText(/Oceanfront/i)).toBeNull();
    expect(hotelVi.queryByText(/Ancient River/i)).toBeNull();
    expect(hotelVi.getByText('Cách vị trí GPS hiện tại 0.8 km')).toBeTruthy();
    expect(hotelVi.getByText('Cách vị trí GPS hiện tại 1.2 km')).toBeTruthy();
    expect(hotelVi.getByText('Cách vị trí GPS hiện tại 2.1 km')).toBeTruthy();

    // HomeScreen Explore Blueprint card & Locate card in VI mode
    useBlueprintStore.setState({
      isLoading: false,
      blueprints: [
        {
          id: 'bp-vi-audit',
          title: 'Khám phá Đà Nẵng 3 ngày',
          destinationCity: 'Da Nang',
          totalDays: 3,
          stopCount: 4,
          tripPace: 'BALANCED',
          budgetRangeLabel: '5.500.000 ₫',
          forkCount: 7,
          author: { id: 'au-1', displayName: 'Minh Anh', level: 2, levelTitle: 'Nhà thám hiểm', badges: [] },
          anonymizedExpenseSummary: {
            isVerifiedActualSpend: true,
            categoryBreakdown: [{ category: 'food', percent: 45 }],
          },
          days: [
            { dayNumber: 1, items: [{ name: 'Marble Mountains (Ngũ Hành Sơn)', startTime: '08:30' }] },
          ],
        },
      ],
      savedBlueprintIds: [],
    });
    usePlacesStore.setState({
      isLoading: false,
      places: [
        {
          id: 'loc-vi-1',
          name: 'Marble Mountains (Ngũ Hành Sơn)',
          city: 'Da Nang',
          category: 'Sights',
          description: 'Cụm núi đá vôi linh thiêng.',
        },
      ],
      favoritePlaces: [],
    });

    const homeVi = render(<HomeScreen onNavigateTab={jest.fn()} />);
    expect(homeVi.queryByText(/BALANCED/)).toBeNull();
    expect(homeVi.getByText(/3N · Cân bằng/)).toBeTruthy();
    expect(homeVi.getByText(/Ăn uống/)).toBeTruthy();
    expect(homeVi.getByText(/Đà Nẵng · 4 điểm dừng/)).toBeTruthy();
    expect(homeVi.getByText('Xem trước lịch trình từng ngày')).toBeTruthy();
    expect(homeVi.getByText('Dùng lịch trình này')).toBeTruthy();
    fireEvent.press(homeVi.getByTestId('blueprint-preview-toggle-bp-vi-audit'));
    expect(homeVi.queryByText('Marble Mountains (Ngũ Hành Sơn)')).toBeNull();
    expect(homeVi.getByText('Ngũ Hành Sơn')).toBeTruthy();

    fireEvent.press(homeVi.getByTestId('blueprint-tab-locate'));
    expect(homeVi.queryByText('Marble Mountains (Ngũ Hành Sơn)')).toBeNull();
    expect(homeVi.getByText('Ngũ Hành Sơn')).toBeTruthy();
    expect(homeVi.queryByText('Da Nang')).toBeNull();

    // LocationDetailModal in VI mode
    usePlacesStore.setState({
      resolveLocationCard: jest.fn().mockResolvedValue({
        place: {
          id: 'loc-vi-1',
          name: 'Marble Mountains (Ngũ Hành Sơn)',
          city: 'Da Nang',
          category: 'Sights',
          checkInCount: 154,
          description: '',
        },
        photos: [],
      }),
      favoritePlaces: [],
    });
    const locModalVi = render(
      <LocationDetailModal
        visible={true}
        target={{ id: 'loc-vi-1', name: 'Marble Mountains (Ngũ Hành Sơn)', city: 'Da Nang' }}
        onClose={jest.fn()}
      />
    );
    expect(locModalVi.queryByText(/Marble Mountains/i)).toBeNull();
    expect(locModalVi.getByText('Ngũ Hành Sơn')).toBeTruthy();
    expect(locModalVi.queryByText(/Verified travel destination indexed/i)).toBeNull();

    // PlanScreen itinerary stop in VI mode
    useItineraryStore.setState({
      currentTrip: {
        id: 'trip-vi-place-1',
        title: 'Hành trình Đà Nẵng',
        destination: 'Da Nang',
        destinationCity: 'Da Nang',
        daysCount: 1,
        days: [
          {
            dayNumber: 1,
            items: [
              { id: 'stp-vi-1', name: 'Marble Mountains (Ngũ Hành Sơn)', arrivalTime: '08:30', durationMinutes: 90 },
            ],
          },
        ],
      },
      trips: [],
    });
    const planVi = render(<PlanScreen />);
    expect(planVi.queryByText(/Marble Mountains/i)).toBeNull();
    expect(planVi.getByText('Ngũ Hành Sơn')).toBeTruthy();

    // SavedAndFavoritesModal in VI mode
    usePlacesStore.setState({
      favoritePlaces: [
        { id: 'loc-vi-1', name: 'Marble Mountains (Ngũ Hành Sơn)', city: 'Da Nang', category: 'Sights' },
      ],
    });
    const savedVi = render(<SavedAndFavoritesModal visible={true} onClose={jest.fn()} />);
    fireEvent.press(savedVi.getByTestId('saved-tab-places'));
    expect(savedVi.queryByText(/Marble Mountains/i)).toBeNull();
    expect(savedVi.getByText('Ngũ Hành Sơn')).toBeTruthy();
    } finally {
      apiGetSpy.mockRestore();
      apiPostSpy.mockRestore();
    }
  });
});
