import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import PlanScreen from '../../src/screens/plan/PlanScreen';
import HomeScreen from '../../src/screens/home/HomeScreen';
import { useLanguageStore } from '../../src/stores/language.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { useBookingStore } from '../../src/stores/booking.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useThemeStore } from '../../src/stores/theme.store';
import { getCitySpotsCatalog } from '../../src/data/mockPlanData';

describe('TD-183 Mobile RED: Full VI i18n, Clean Plan Details, List/Map Segmented Switch & Sequential Meal Numbering + Symbol', () => {
  beforeEach(() => {
    useLanguageStore.getState().setLanguage('en');
    useThemeStore.setState({ mode: 'light' });
    useAuthStore.setState({
      user: { id: 'u-mob-183', fullName: 'Duc Nguyen', email: 'duc@nomadix.app', role: 'USER' },
      isAuthenticated: true,
      isGuest: false,
    });
    useBookingStore.setState({ bookedTickets: [], bookedHotels: [] });

    const hanoiTrip = {
      id: 'trip-mob-hn-183',
      title: 'Hà Nội Heritage Trip',
      destination: 'Hà Nội',
      destinationCity: 'Hà Nội',
      country: 'Vietnam',
      daysCount: 3,
      tripPace: 'BALANCED',
      totalDistanceKm: 18.6,
      privacyLevel: 'PRIVATE',
      ownerId: 'u-mob-183',
      survivalKit: {
        transitTip: 'GrabCar recommended for cross-district hops.',
        cashAndSim: 'Carry VND for traditional food lanes.',
      },
      days: [
        {
          dayNumber: 1,
          dayIndex: 1,
          distanceKm: 7.7,
          items: [
            {
              id: 'mob-bf-1',
              name: 'Phở Gia Truyền Bát Đàn',
              category: 'Restaurant',
              isMeal: true,
              mealType: 'Breakfast',
              timeSlot: 'BREAKFAST',
              startTime: '07:30',
              arrivalTime: '07:30',
              endTime: '08:30',
              durationMinutes: 60,
              lat: 21.0334,
              lng: 105.8459,
            },
            {
              id: 'mob-sight-2',
              name: 'Văn Miếu - Quốc Tử Giám',
              category: 'Culture',
              isMeal: false,
              timeSlot: 'MORNING',
              startTime: '09:00',
              arrivalTime: '09:00',
              endTime: '10:30',
              durationMinutes: 90,
              lat: 21.0276,
              lng: 105.8355,
            },
            {
              id: 'mob-lunch-3',
              name: 'Bún Chả Hương Liên',
              category: 'Restaurant',
              isMeal: true,
              mealType: 'Lunch',
              timeSlot: 'LUNCH',
              startTime: '12:00',
              arrivalTime: '12:00',
              endTime: '13:00',
              durationMinutes: 60,
              lat: 21.0183,
              lng: 105.8533,
            },
          ],
        },
      ],
    };

    useItineraryStore.setState({
      trips: [hanoiTrip],
      currentTrip: hanoiTrip,
      fetchTrips: jest.fn().mockResolvedValue([hanoiTrip]),
      fetchTripDetails: jest.fn(),
    });
  });

  test('RED-TD183-MOB-I18N-01: Switching to Vietnamese translates PlanScreen & HomeScreen completely without leftover English headings or labels', () => {
    useLanguageStore.getState().setLanguage('vi');
    const planView = render(<PlanScreen />);

    expect(planView.queryByText('Trip Overview')).toBeNull();
    expect(planView.queryByText('Map & Places')).toBeNull();
    expect(planView.queryByText('Optimal Route')).toBeNull();
    expect(planView.queryByText('+ Add Stop')).toBeNull();
    expect(planView.getByText('Chi tiết chuyến đi')).toBeTruthy();
    expect(planView.getByText('Lịch trình')).toBeTruthy();
    expect(planView.getByText('Chi phí')).toBeTruthy();
    expect(planView.getByText('Trò chuyện')).toBeTruthy();
    expect(planView.getByText('Quản lý')).toBeTruthy();
    expect(planView.getByText('Danh sách')).toBeTruthy();
    expect(planView.getByText('Bản đồ')).toBeTruthy();
    expect(planView.getByText(/Bữa sáng/i)).toBeTruthy();
    expect(planView.getByText(/Bữa trưa/i)).toBeTruthy();

    const homeView = render(<HomeScreen />);
    expect(homeView.queryByText('All Paces')).toBeNull();
    expect(homeView.queryByText('All Cities')).toBeNull();
    expect(homeView.getByText('Tất cả nhịp độ')).toBeTruthy();
    expect(homeView.getByText('Tất cả thành phố')).toBeTruthy();
  });

  test('RED-TD183-MOB-DETAIL-02: PlanScreen removes booking CTA checklist and cluttered Ready badge, adds clear List/Map segmented control, and numbers meals 1, 2, 3 with a dining symbol', () => {
    const view = render(<PlanScreen />);

    // 1. Booking prompt bar removed from Plan Details (already asked in Wizard)
    expect(view.queryByTestId('plan-booking-checklist')).toBeNull();

    // 2. Cluttered Ready / Coffee overlay labels removed for cleaner hierarchy
    expect(view.queryByText(/^Ready$/)).toBeNull();

    // 3. Explicit List / Map segmented toggle buttons exist and switch cleanly
    const listToggle = view.getByTestId('plan-view-mode-list');
    const mapToggle = view.getByTestId('plan-view-mode-map');
    expect(listToggle).toBeTruthy();
    expect(mapToggle).toBeTruthy();

    // 4. Meal stops keep sequential numbers (1, 2, 3) AND render dining utensils badge
    expect(view.getByTestId('itinerary-stop-index-mob-bf-1').props.children).toBe(1);
    expect(view.getByTestId('itinerary-stop-dining-badge-mob-bf-1')).toBeTruthy();
    expect(view.getByTestId('itinerary-stop-index-mob-sight-2').props.children).toBe(2);
    expect(view.getByTestId('itinerary-stop-index-mob-lunch-3').props.children).toBe(3);
    expect(view.getByTestId('itinerary-stop-dining-badge-mob-lunch-3')).toBeTruthy();

    // 5. Concierge brief starts collapsed so stops stay visible right away, and toggles open cleanly
    expect(view.queryByText(/GrabCar recommended/i)).toBeNull();
    fireEvent.press(view.getByTestId('plan-concierge-toggle-btn'));
    expect(view.getByText(/GrabCar recommended/i)).toBeTruthy();

    // 6. Tapping Map switches straight to Map view
    fireEvent.press(mapToggle);
    expect(view.getByTestId('itinerary-route-map-container')).toBeTruthy();
  });

  test('RED-TD183-MOB-SYNC-03: Mobile Hanoi catalog exposes identical branded Google Maps venues (>= 4.4 rating)', () => {
    const hanoiCatalog = getCitySpotsCatalog('Hanoi', 'Vietnam');
    const allSpots = (hanoiCatalog.categories || []).flatMap((c) => c.spots || []);
    expect(allSpots.length).toBeGreaterThanOrEqual(8);
    expect(allSpots.some((s) => /Bát Đàn|Hương Liên|Cà Phê Giảng/i.test(s.name))).toBe(true);
    expect(allSpots.every((s) => Number(s.rating || 0) >= 4.4)).toBe(true);
  });
});
