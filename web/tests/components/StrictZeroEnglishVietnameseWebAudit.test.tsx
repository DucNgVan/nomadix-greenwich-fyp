import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, act, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import apiClient from '../../src/api/client';
import {
  formatLocalizedShortDate,
  translateServerErrorMessage,
  TRANSLATIONS,
  useLanguageStore,
} from '../../src/stores/language.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useBookingStore } from '../../src/stores/booking.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useItineraryStore, TripItinerary } from '../../src/stores/itinerary.store';
import { useGamificationStore } from '../../src/stores/gamification.store';
import { usePaymentStore } from '../../src/stores/payment.store';
import { useSupportStore } from '../../src/stores/support.store';
import { useNotificationStore } from '../../src/stores/notification.store';
import { useConnectivityStore } from '../../src/stores/connectivity.store';

import FlightsPage from '../../src/pages/booking/FlightsPage';
import HotelsPage from '../../src/pages/booking/HotelsPage';
import PaymentReturnPage from '../../src/pages/booking/PaymentReturnPage';
import FlightTicketCard from '../../src/components/booking/FlightTicketCard';
import TicketPostBookingModal from '../../src/components/booking/TicketPostBookingModal';
import MultiAgentLoadingOverlay from '../../src/components/plan/MultiAgentLoadingOverlay';
import PlanDetailPage from '../../src/pages/plan/PlanDetailPage';
import PlanHubPage from '../../src/pages/plan/PlanHubPage';
import JoinTripPage from '../../src/pages/plan/JoinTripPage';
import AddStopModal from '../../src/components/plan/AddStopModal';
import SwapStopModal from '../../src/components/plan/SwapStopModal';
import TripPrivacyConsentModal from '../../src/components/plan/TripPrivacyConsentModal';
import HelpSupportModal from '../../src/components/support/HelpSupportModal';
import ProfilePage from '../../src/pages/profile/ProfilePage';
import NotificationModal from '../../src/components/common/NotificationModal';
import NotificationToastBanner from '../../src/components/common/NotificationToastBanner';
import StopDetailModal from '../../src/components/plan/StopDetailModal';
import AchievementsGrid from '../../src/components/common/AchievementsGrid';
import ReportSafetyModal from '../../src/components/common/ReportSafetyModal';
import ServerStatusBanner from '../../src/components/common/ServerStatusBanner';
import ExplorePage from '../../src/pages/explore/ExplorePage';
import ExpensesTab from '../../src/components/plan/ExpensesTab';
import ManageTab from '../../src/components/plan/ManageTab';
import SquadChatTab from '../../src/components/plan/SquadChatTab';
import InPlanQuickBookModal from '../../src/components/plan/InPlanQuickBookModal';
import TripWizardModal from '../../src/components/plan/TripWizardModal';
import AppShell from '../../src/components/layout/AppShell';
import LoginPage from '../../src/pages/auth/LoginPage';
import RegisterPage from '../../src/pages/auth/RegisterPage';
import ForgotPasswordPage from '../../src/pages/auth/ForgotPasswordPage';
import { useBlueprintStore } from '../../src/stores/blueprint.store';
import { useExpenseStore } from '../../src/stores/expense.store';

const sampleTrip: TripItinerary = {
  id: 'trip-web-vi-186',
  title: 'Hà Nội 2 Ngày',
  destinationCity: 'Hà Nội',
  ownerId: 'u-vi-web',
  collaborators: [{ userId: 'u-vi-web', fullName: 'Đức Nguyễn', role: 'OWNER', status: 'ACCEPTED' }],
  packingList: [],
  aiAgentMeta: {
    source: 'MULTI_AGENT_AI',
    iterations: 2,
    budgetPlan: { allocation: { diningAndCoffee: 900000, sightseeingAndTickets: 600000, localTransit: 400000 } },
    survivalKit: { transportGuide: 'Di chuyển GrabCar', connectivityAndPayment: 'eSIM 4G' },
  },
  days: [
    {
      dayNumber: 1,
      distanceKm: 8.2,
      startPoint: { name: 'Melia Hanoi', lat: 21.0252, lng: 105.8473 },
      items: [
        {
          id: 'arr-han',
          name: 'VietJet Air VJ-120 (HAN)',
          activityType: 'FLIGHT_ARRIVAL',
          category: 'Flight',
          startTime: '09:00',
          endTime: '09:30',
          bestTimeToVisit: 'MORNING',
          transitToNext: { distanceKm: 22, durationMinutes: 35, mode: 'Taxi' },
        },
        {
          id: 'htl-bf',
          name: 'Melia Hanoi',
          category: 'Breakfast',
          isMeal: true,
          isHotelMeal: true,
          timeSlot: 'BREAKFAST',
          startTime: '07:30',
          estimatedCost: 0,
        },
      ],
    },
  ],
};

describe('TD-186 Web RED: Strict Zero English UI Leakage in Vietnamese Mode Across All Web Views & Multi-Agent Store', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    useCurrencyStore.setState({ displayCurrency: 'VND' });
    useLanguageStore.getState().setLanguage('vi');
    useAuthStore.setState({
      user: { id: 'u-vi-web', fullName: 'Đức Nguyễn', email: 'duc@nomadix.app', role: 'OWNER' },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-web-vi',
    });
    useBookingStore.setState({
      flights: [
        {
          id: 'f-vi-1',
          airlineCode: 'VJ',
          airlineName: 'VietJet Air',
          flightNumber: 'VJ-120',
          origin: 'SGN',
          destination: 'HAN',
          departureTime: '2026-11-14T07:00:00Z',
          arrivalTime: '2026-11-14T09:10:00Z',
          durationMinutes: 130,
          stops: 0,
          cabinClass: 'Economy',
          price: { amount: 1205550, currency: 'VND' },
        },
      ],
      hotels: [],
      bookedTickets: [],
      bookedHotels: [],
      searchFlights: vi.fn().mockResolvedValue([]),
      fetchFlightDiscovery: vi.fn().mockResolvedValue({ trendingDeals: [], popularDirectRoutes: [] }),
      searchHotels: vi.fn().mockResolvedValue([]),
    });
    useItineraryStore.setState({
      trips: [sampleTrip],
      selectedTrip: sampleTrip,
      selectTrip: vi.fn().mockResolvedValue(sampleTrip),
      fetchDayAlternatives: vi.fn().mockResolvedValue([]),
    });
    useGamificationStore.setState({
      level: 3,
      xp: 900,
      nextLevelXp: 1200,
      tripsCount: 4,
      checkinsCount: 8,
      earnedBadges: [],
      fetchProfile: vi.fn().mockResolvedValue(null),
    });
    usePaymentStore.setState({ cards: [], fetchCards: vi.fn().mockResolvedValue([]) });
    useSupportStore.setState({ tickets: [], fetchTickets: vi.fn().mockResolvedValue([]) });
    useNotificationStore.setState({ notifications: [], unreadCount: 0, markAllAsRead: vi.fn(), fetchNotifications: vi.fn().mockResolvedValue([]) });
    useConnectivityStore.setState({ status: 'offline', lastError: null });
  });

  it('RED-TD186-WEB-01: FlightsPage, HotelsPage, Loading Overlay, PlanDetailPage, PlanHubPage, Modals & Profile contain zero English UI text in vi mode', () => {
    const flightsView = render(
      <MemoryRouter>
        <FlightsPage />
      </MemoryRouter>
    );
    expect(flightsView.queryByText(/^Economy$/)).toBeNull();
    expect(flightsView.queryByText(/^Business$/)).toBeNull();
    expect(flightsView.queryByText(/^First Class$/)).toBeNull();

    const hotelsView = render(
      <MemoryRouter>
        <HotelsPage />
      </MemoryRouter>
    );
    expect(hotelsView.queryByText(/^Where to stay$/)).toBeNull();
    expect(hotelsView.queryByText(/^Edit Stay Search$/)).toBeNull();

    const ticketCard = render(
      <FlightTicketCard
        flight={{
          id: 'f-c1',
          airlineCode: 'VJ',
          airlineName: 'VietJet Air',
          flightNumber: 'VJ-120',
          origin: 'SGN',
          destination: 'HAN',
          departureTime: '2026-11-14T07:00:00Z',
          arrivalTime: '2026-11-14T09:10:00Z',
          durationMinutes: 130,
          stops: 0,
          price: { amount: 1205550, currency: 'VND' },
        }}
        onSelect={vi.fn()}
      />
    );
    [/^FROM$/, /^FLIGHT$/, /^CLASS$/, /^SEATS$/, /^FARE$/].forEach((rx) => {
      expect(ticketCard.queryByText(rx)).toBeNull();
    });

    const postBookView = render(
      <TicketPostBookingModal
        ticket={{
          id: 't1',
          pnr: 'NX7788',
          status: 'CONFIRMED',
          passengerName: 'DUC NGUYEN',
          totalAmount: 1205550,
          currency: 'VND',
          flight: {
            id: 'f-c1',
            airlineCode: 'VJ',
            airlineName: 'VietJet Air',
            flightNumber: 'VJ-120',
            origin: 'SGN',
            destination: 'HAN',
            departureTime: '2026-11-14T07:00:00Z',
            arrivalTime: '2026-11-14T09:10:00Z',
            durationMinutes: 130,
            stops: 0,
            price: { amount: 1205550, currency: 'VND' },
          },
        } as unknown as never}
        onClose={vi.fn()}
      />
    );
    expect(postBookView.queryByText(/Change Flight Date/i)).toBeNull();
    expect(postBookView.queryByText(/Request Fee-Free Refund/i)).toBeNull();

    const loadingView = render(<MultiAgentLoadingOverlay visible={true} city="Hà Nội" />);
    [/^Nomadix Multi-Agent AI$/, /^Pipeline Progress$/, /Scout & Discovery Agent/, /Choosing standout stops/, /Arranging your days/].forEach((rx) => {
      expect(loadingView.queryByText(rx)).toBeNull();
    });

    const planDetailView = render(
      <MemoryRouter initialEntries={['/plan/trip-web-vi-186']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(planDetailView.queryByText(/^Flight Arrival$/)).toBeNull();
    expect(planDetailView.queryByText(/· Hotel$/)).toBeNull();
    expect(planDetailView.queryByText(/^Best:/)).toBeNull();
    expect(planDetailView.queryByText(/Budget Allocation/i)).toBeNull();

    const addStopView = render(
      <AddStopModal visible={true} tripId="trip-web-vi-186" dayNumber={1} city="Hà Nội" onClose={vi.fn()} />
    );
    [/^Add Custom Stop$/, /^Place \/ Activity Name$/, /^Start Time$/].forEach((rx) => {
      expect(addStopView.queryByText(rx)).toBeNull();
    });

    const swapStopView = render(
      <SwapStopModal
        visible={true}
        tripId="trip-web-vi-186"
        dayNumber={1}
        stop={sampleTrip.days[0].items[0]}
        allDays={sampleTrip.days}
        onClose={vi.fn()}
      />
    );
    expect(swapStopView.queryByText(/^Corridor Alternatives$/)).toBeNull();
    expect(swapStopView.queryByText(/^Cross-Day Swap$/)).toBeNull();

    const consentView = render(
      <TripPrivacyConsentModal visible={true} trip={sampleTrip} memories={[]} onClose={vi.fn()} />
    );
    expect(consentView.queryByText(/^Allow Anonymous POI Grounding$/)).toBeNull();
    expect(consentView.queryByText(/^Interactive Web Recap Link$/)).toBeNull();

    const supportView = render(<HelpSupportModal visible={true} onClose={vi.fn()} />);
    expect(supportView.queryByText(/^Open New Live Ticket$/)).toBeNull();

    const profileView = render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );
    expect(profileView.queryByText(/^Edit account settings$/)).toBeNull();
    expect(profileView.queryByText(/^Verified explorer milestones$/)).toBeNull();
    [
      /^Profile$/,
      /^My Tickets$/,
      /^My Bookings$/,
      /^Saved & Favorites$/,
      /^Payment Methods$/,
      /^Currency Converter$/,
      /^Account Settings$/,
      /^Legal & Privacy$/,
      /^Trips$/,
      /^Check-ins$/,
      /^Badges$/,
    ].forEach((rx) => {
      expect(profileView.queryByText(rx)).toBeNull();
    });

    const joinView = render(
      <MemoryRouter initialEntries={['/join/nx12345']}>
        <Routes>
          <Route path="/join/:inviteCode" element={<JoinTripPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(joinView.queryByText(/Sending Join Request/i)).toBeNull();

    const payReturnView = render(
      <MemoryRouter initialEntries={['/payment-return']}>
        <PaymentReturnPage />
      </MemoryRouter>
    );
    expect(payReturnView.queryByText(/Verifying VNPay Signature/i)).toBeNull();

    const notifView = render(<NotificationModal visible={true} onClose={vi.fn()} />);
    expect(notifView.queryByText(/^No notifications yet$/)).toBeNull();

    const achView = render(<AchievementsGrid badges={[]} />);
    expect(achView.queryByText(/^Verified explorer milestones$/)).toBeNull();

    const safetyView = render(
      <ReportSafetyModal visible={true} targetId="bp-1" targetTitle="Test" onClose={vi.fn()} />
    );
    expect(safetyView.queryByText(/^Report Public Plan$/)).toBeNull();

    const bannerView = render(<ServerStatusBanner />);
    expect(bannerView.queryByText(/^Retry$/)).toBeNull();
  });

  it('RED-TD186-WEB-02: Web places.store forwards active language="vi" in generateMultiAgentPlan payload', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ jobId: 'web-job-1' } as unknown as never);
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
      status: 'COMPLETED',
      result: { days: [], tripTitle: 'Hà Nội 2 ngày' },
    } as unknown as never);

    await act(async () => {
      await usePlacesStore.getState().generateMultiAgentPlan({ city: 'Hà Nội', daysCount: 2 });
    });

    expect(postSpy).toHaveBeenCalledWith(
      '/places/multi-agent-plan/jobs',
      expect.objectContaining({ city: 'Hà Nội', language: 'vi' }),
      expect.anything()
    );
    expect(getSpy).toHaveBeenCalled();
  });

  it('RED-TD186-WEB-03: ExplorePage, TripWizardModal (Steps 1-5), ExpensesTab, ManageTab, SquadChatTab, InPlanQuickBookModal, AppShell & Auth pages contain zero English UI leakage in vi mode', () => {
    useBlueprintStore.setState({
      blueprints: [],
      fetchBlueprints: vi.fn().mockResolvedValue([]),
    });
    useExpenseStore.setState({
      expensesByTrip: {},
      balancesByTrip: {},
      messagesByTrip: {},
      fetchTripExpenses: vi.fn().mockResolvedValue([]),
      fetchTripChat: vi.fn().mockResolvedValue([]),
    });
    usePlacesStore.setState({
      spots: [],
      cities: [],
      supportedCountries: [],
      favoritePlaces: [],
      searchGlobalCities: vi.fn().mockResolvedValue([]),
      fetchSupportedCountries: vi.fn().mockResolvedValue([]),
      searchCitySpots: vi.fn().mockResolvedValue([]),
      fetchFavoritePlaces: vi.fn().mockResolvedValue([]),
    });

    const exploreView = render(
      <MemoryRouter>
        <ExplorePage />
      </MemoryRouter>
    );
    [/^Discover Worldwide$/i, /^All Paces$/, /^All Cities$/].forEach((rx) => {
      expect(exploreView.queryByText(rx)).toBeNull();
    });

    const expensesView = render(<ExpensesTab trip={sampleTrip} isOwner={true} />);
    [/^Log Expense$/, /^Balances & Settlements$/, /^No expenses logged yet/].forEach((rx) => {
      expect(expensesView.queryByText(rx)).toBeNull();
    });

    const manageView = render(<ManageTab trip={sampleTrip} isOwner={true} />);
    [/^Squad Member$/, /^Member Role$/, /^USER$/].forEach((rx) => {
      expect(manageView.queryByText(rx)).toBeNull();
    });

    const chatView = render(<SquadChatTab trip={sampleTrip} />);
    expect(chatView.queryByText(/^No messages yet/i)).toBeNull();

    const quickBookView = render(
      <InPlanQuickBookModal
        visible={true}
        initialKind="FLIGHT"
        destinationCity="Hà Nội"
        startDate="2026-12-20"
        endDate="2026-12-22"
        onClose={vi.fn()}
      />
    );
    [/^Book Flight$/, /^Book Hotel$/, /^Refresh$/, /^Payment Method$/].forEach((rx) => {
      expect(quickBookView.queryByText(rx)).toBeNull();
    });

    const shellView = render(
      <MemoryRouter>
        <AppShell>
          <div>Nội dung</div>
        </AppShell>
      </MemoryRouter>
    );
    expect(shellView.queryByText(/Privacy-First Travel Planner/i)).toBeNull();
    expect(shellView.queryByText(/^Log out$/)).toBeNull();

    const loginView = render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );
    expect(loginView.queryByText(/^Log In$/)).toBeNull();
    expect(loginView.queryByText(/Continue as Guest/i)).toBeNull();

    const registerView = render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );
    expect(registerView.queryByPlaceholderText(/Enter your full name/i)).toBeNull();
    expect(registerView.queryByText(/^Create Account$/)).toBeNull();

    const forgotView = render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>
    );
    expect(forgotView.queryByText(/Reset Password/i)).toBeNull();

    const wizardView = render(
      <MemoryRouter>
        <TripWizardModal visible={true} onClose={vi.fn()} />
      </MemoryRouter>
    );
    // Step 1
    expect(wizardView.queryByText(/^Travel Readiness$/)).toBeNull();
    expect(wizardView.queryByText(/Quick Book Flight/i)).toBeNull();
    expect(wizardView.queryByText(/Quick Book Hotel/i)).toBeNull();
    expect(wizardView.queryByText(/Day/)).toBeNull();

    // Step 2
    fireEvent.click(wizardView.getByTestId('web-wizard-next-btn'));
    [/^Hotel$/, /^Airbnb \/ Loft$/, /^Friends$/, /^City Center$/].forEach((rx) => {
      expect(wizardView.queryByText(rx)).toBeNull();
    });

    // Step 3
    fireEvent.click(wizardView.getByTestId('web-wizard-next-btn'));
    [/^RELAXED$/, /^BALANCED$/, /^PACKED$/, /^Beaches & Nature$/].forEach((rx) => {
      expect(wizardView.queryByText(rx)).toBeNull();
    });

    // Step 4
    fireEvent.click(wizardView.getByTestId('web-wizard-next-btn'));
    [/^Sights$/, /^Food$/, /^Culture$/, /^Nature$/, /^Tap highlights/].forEach((rx) => {
      expect(wizardView.queryByText(rx)).toBeNull();
    });

    // Step 5
    fireEvent.click(wizardView.getByTestId('web-wizard-next-btn'));
    [/^Trip Title$/, /^Destination$/, /^Depart$/, /^Travelers$/, /^Base Hub$/, /^Must-Include$/].forEach((rx) => {
      expect(wizardView.queryByText(rx)).toBeNull();
    });
  });

  it('RED-TD186-WEB-04: Verifies Profile aria-label, QuickBook HOTEL, Flights checkout, bestTimeToVisit & StopDetailModal, Auth errors/DOB aria-labels, Refund notifications & live HelpSupport KB VI mapping', async () => {
    expect(formatLocalizedShortDate('2026-11-14', 'en')).toContain('14');
    expect(formatLocalizedShortDate('2026-11-14', 'vi')).toContain('14');

    const profileView = render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );
    expect(profileView.queryByLabelText(/^Edit account settings$/)).toBeNull();
    expect(profileView.getByLabelText(/^Chỉnh sửa cài đặt tài khoản$/)).toBeTruthy();

    const quickHotelView = render(
      <InPlanQuickBookModal
        visible={true}
        initialKind="HOTEL"
        destinationCity="Hà Nội"
        startDate="2026-12-20"
        endDate="2026-12-22"
        onClose={vi.fn()}
      />
    );
    [/^Searching hotels/i, /^No hotel results/i, /^Done$/].forEach((rx) => {
      expect(quickHotelView.queryByText(rx)).toBeNull();
    });

    const flightsView = render(
      <MemoryRouter>
        <FlightsPage />
      </MemoryRouter>
    );
    expect(flightsView.queryByText(/^Done$/)).toBeNull();
    expect(flightsView.queryByText(/^Checkout$/)).toBeNull();

    const mealTrip: TripItinerary = {
      ...sampleTrip,
      id: 'trip-web-meals-vi',
      days: [
        {
          dayNumber: 1,
          distanceKm: 5.5,
          items: [
            {
              id: 'm-lunch',
              name: 'Phở Thìn',
              category: 'Food',
              bestTimeToVisit: 'LUNCH',
              bestTimeReason: 'Ít đông trước 11h30',
              startTime: '11:30',
              endTime: '12:30',
            },
            {
              id: 'm-sunset',
              name: 'Hồ Tây',
              category: 'Sights',
              bestTimeToVisit: 'SUNSET',
              startTime: '17:15',
              endTime: '18:15',
            },
            {
              id: 'm-dinner',
              name: 'Chả Cá Thăng Long',
              category: 'Food',
              bestTimeToVisit: 'DINNER',
              startTime: '19:00',
              endTime: '20:30',
            },
          ],
        },
      ],
    };
    useItineraryStore.setState({ trips: [mealTrip], selectedTrip: mealTrip });
    const planView = render(
      <MemoryRouter initialEntries={['/plan/trip-web-meals-vi']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(planView.getAllByText(/Bữa trưa/i).length).toBeGreaterThan(0);
    expect(planView.getAllByText(/Hoàng hôn/i).length).toBeGreaterThan(0);
    expect(planView.getAllByText(/Bữa tối/i).length).toBeGreaterThan(0);
    expect(planView.queryByText(/Best: LUNCH/)).toBeNull();

    const stopModal = render(
      <StopDetailModal
        visible={true}
        tripId="trip-web-meals-vi"
        dayNumber={1}
        stop={mealTrip.days[0].items[0]}
        memories={[]}
        onClose={vi.fn()}
      />
    );
    expect(stopModal.getByText(/Gợi ý khung giờ đẹp:/)).toBeTruthy();
    expect(stopModal.queryByText(/Best Time Tip:/)).toBeNull();

    useAuthStore.setState({ error: 'Invalid email or password' });
    const loginView = render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );
    expect(loginView.getByText('Email hoặc mật khẩu không đúng.')).toBeTruthy();
    loginView.unmount();

    useAuthStore.setState({ error: 'Email is already registered' });
    const regVi = render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );
    expect(regVi.getByText('Email này đã được đăng ký.')).toBeTruthy();
    expect(regVi.getByLabelText('Ngày sinh')).toBeTruthy();
    expect(regVi.getByLabelText('Tháng sinh')).toBeTruthy();
    expect(regVi.getByLabelText('Năm sinh')).toBeTruthy();
    regVi.unmount();

    act(() => {
      useLanguageStore.getState().setLanguage('en');
    });
    const regEn = render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );
    expect(regEn.getByLabelText('Birth Day')).toBeTruthy();
    expect(regEn.getByLabelText('Birth Month')).toBeTruthy();
    expect(regEn.getByLabelText('Birth Year')).toBeTruthy();
    regEn.unmount();

    act(() => {
      useLanguageStore.getState().setLanguage('vi');
    });

    const refundNotif = {
      id: 'n-ref-1',
      type: 'REFUND',
      title: 'Refund Approved · TICK-9001',
      message: 'Refund of 1.200.000 VND for booking NX7788 has been approved and dispatched.',
      read: false,
      createdAt: '2026-12-28T10:00:00Z',
    };
    useNotificationStore.setState({
      notifications: [refundNotif],
      unreadCount: 1,
      activeBanner: refundNotif,
    });
    const toastView = render(<NotificationToastBanner />);
    expect(toastView.getByText('Đã duyệt hoàn tiền · TICK-9001')).toBeTruthy();
    expect(toastView.queryByText(/Refund Approved/i)).toBeNull();
    toastView.unmount();

    cleanup();
    const notifView = render(<NotificationModal visible={true} onClose={vi.fn()} />);
    expect(notifView.getByText('Đã duyệt hoàn tiền · TICK-9001')).toBeTruthy();
    notifView.unmount();

    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((url: string) => {
      if (url.includes('/support/kb')) {
        return Promise.resolve({
          articles: [
            {
              id: 'kb-flight-change-refund',
              category: 'BOOKING',
              title: 'How do I change or refund my flight ticket?',
              summary: 'Self-service fare rules via My Tickets.',
            },
          ],
        } as unknown as never);
      }
      return Promise.resolve({ tickets: [] } as unknown as never);
    });
    const kbView = render(<HelpSupportModal visible={true} onClose={vi.fn()} />);
    expect(kbView.getByPlaceholderText(/AI Lập lịch trình/)).toBeTruthy();
    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith('/support/kb?language=vi');
      expect(kbView.getByText('Chuyến bay & Khách sạn')).toBeTruthy();
      expect(kbView.getByText('Làm thế nào để đổi hoặc hoàn vé máy bay?')).toBeTruthy();
    });
    kbView.unmount();

    // Astra adversarial audit coverage:
    expect(translateServerErrorMessage('Invalid or expired OTP code', 'vi')).toBe(
      'Mã OTP không đúng hoặc đã hết hạn.'
    );

    const reschedNotif = {
      id: 'n-resched-1',
      type: 'FLIGHT',
      title: 'Flight Rescheduled · NX7788',
      message: 'Your flight NX7788 has been updated (Revision #2). Please verify checked baggage & seat assignments.',
      read: false,
      createdAt: '2026-12-28T10:00:00Z',
    };
    useNotificationStore.setState({
      notifications: [reschedNotif],
      unreadCount: 1,
      activeBanner: reschedNotif,
    });
    const reschedToast = render(<NotificationToastBanner />);
    expect(reschedToast.getByText('Đổi lịch chuyến bay · NX7788')).toBeTruthy();
    expect(reschedToast.queryByText(/Flight Rescheduled/i)).toBeNull();
    reschedToast.unmount();

    const regionFlightView = render(
      <MemoryRouter>
        <FlightsPage />
      </MemoryRouter>
    );
    const originIn = regionFlightView.getByTestId('web-flight-origin-input');
    fireEvent.focus(originIn);
    expect(regionFlightView.queryByText(/^All Global$/)).toBeNull();
    expect(regionFlightView.getByText(/^Toàn cầu$/)).toBeTruthy();
    regionFlightView.unmount();

    const catStopModal = render(
      <StopDetailModal
        visible={true}
        tripId="trip-web-meals-vi"
        dayNumber={1}
        stop={{ ...mealTrip.days[0].items[0], category: 'Food' }}
        memories={[]}
        onClose={vi.fn()}
      />
    );
    expect(catStopModal.getByText(/Ẩm thực/)).toBeTruthy();
    expect(catStopModal.queryByText(/· Food$/)).toBeNull();
    catStopModal.unmount();

    const enStoredTrip: TripItinerary = {
      ...mealTrip,
      id: 'trip-en-opened-in-vi',
      aiAgentMeta: {
        survivalKit: {
          transportGuide: 'Use official ride-hailing apps (Grab / Green SM) calibrated for Hanoi.',
          connectivityAndPayment: 'Keep 500k–1M VND for street vendors.',
          scamAndSafetyAlerts: ['Always confirm dish or souvenir pricing before ordering at unmarked stalls.'],
        },
      },
    };
    useItineraryStore.setState({ trips: [enStoredTrip], selectedTrip: enStoredTrip });
    const enOpenedView = render(
      <MemoryRouter initialEntries={['/plan/trip-en-opened-in-vi']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );
    fireEvent.click(enOpenedView.getByTestId('web-concierge-toggle-btn'));
    expect(enOpenedView.queryByText(/Use official ride-hailing apps/i)).toBeNull();
    expect(enOpenedView.getByText(/Dùng ứng dụng đặt xe chính thức/i)).toBeTruthy();
    enOpenedView.unmount();
  });
});
