import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PlanDetailPage from '../../src/pages/plan/PlanDetailPage';
import ExplorePage from '../../src/pages/explore/ExplorePage';
import { useLanguageStore } from '../../src/stores/language.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { useBookingStore } from '../../src/stores/booking.store';
import { useBlueprintStore } from '../../src/stores/blueprint.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { getWebCitySpotsCatalog } from '../../src/data/curatedPlaces';

describe('TD-183 Web RED: Full VI i18n, Clean Plan Details, Sequential Meal Numbering + Dining Symbol & Catalog Sync', () => {
  beforeEach(() => {
    localStorage.clear();
    useLanguageStore.getState().setLanguage('en');
    useAuthStore.setState({
      user: { id: 'u-183', fullName: 'Duc Nguyen', email: 'duc@nomadix.app', role: 'USER' },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-183',
    });
    useBookingStore.setState({ bookedTickets: [], bookedHotels: [] });
    useBlueprintStore.setState({ blueprints: [], fetchBlueprints: async () => [] });
    usePlacesStore.setState({ spots: [], favoritePlaces: [], fetchFavoritePlaces: async () => [] });

    const hanoiTrip = {
      id: 'trip-hn-183',
      title: 'Hà Nội Heritage Trip',
      destinationCity: 'Hà Nội',
      destinationCountry: 'Vietnam',
      startDate: '2027-05-10',
      endDate: '2027-05-12',
      status: 'ACTIVE' as const,
      privacyLevel: 'PRIVATE' as const,
      ownerId: 'u-183',
      collaborators: [
        { userId: 'u-183', fullName: 'Duc Nguyen', role: 'OWNER' as const, status: 'ACCEPTED' as const },
      ],
      survivalKit: {
        transitTip: 'GrabCar or metered taxi recommended for long hops.',
        cashAndSim: 'Keep VND cash for street food alleys.',
      },
      days: [
        {
          dayNumber: 1,
          distanceKm: 7.7,
          items: [
            {
              id: 'stop-1-bf',
              name: 'Phở Gia Truyền Bát Đàn',
              category: 'Restaurant',
              isMeal: true,
              mealType: 'Breakfast',
              timeSlot: 'BREAKFAST',
              startTime: '07:30',
              endTime: '08:30',
              durationMinutes: 60,
              rating: 4.7,
              lat: 21.0334,
              lng: 105.8459,
            },
            {
              id: 'stop-2-sight',
              name: 'Văn Miếu - Quốc Tử Giám',
              category: 'Sights',
              isMeal: false,
              timeSlot: 'MORNING',
              startTime: '09:00',
              endTime: '10:30',
              durationMinutes: 90,
              rating: 4.9,
              lat: 21.0276,
              lng: 105.8355,
            },
            {
              id: 'stop-3-lunch',
              name: 'Bún Chả Hương Liên',
              category: 'Restaurant',
              isMeal: true,
              mealType: 'Lunch',
              timeSlot: 'LUNCH',
              startTime: '12:00',
              endTime: '13:00',
              durationMinutes: 60,
              rating: 4.7,
              lat: 21.0183,
              lng: 105.8533,
            },
          ],
        },
      ],
    };

    useItineraryStore.setState({
      trips: [hanoiTrip],
      selectedTrip: hanoiTrip,
      selectTrip: async () => hanoiTrip,
    });
  });

  it('RED-TD183-WEB-I18N-01: Switching to Vietnamese translates PlanDetailPage & ExplorePage filter pills/labels completely with zero leftover English labels', () => {
    useLanguageStore.getState().setLanguage('vi');

    const planView = render(
      <MemoryRouter initialEntries={['/plan/trip-hn-183']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(planView.getByText('Lịch trình')).toBeInTheDocument();
    expect(planView.getByText('Chi phí')).toBeInTheDocument();
    expect(planView.getByText('Trò chuyện')).toBeInTheDocument();
    expect(planView.getByText('Quản lý')).toBeInTheDocument();
    expect(planView.getByText(/^Ngày\s*1$/i)).toBeInTheDocument();
    expect(planView.getByText(/Bản đồ lộ trình Ngày 1/i)).toBeInTheDocument();
    expect(planView.getByText(/^Danh sách$/i)).toBeInTheDocument();
    expect(planView.getByText(/^Bản đồ$/i)).toBeInTheDocument();
    expect(planView.getByText(/Bữa sáng/i)).toBeInTheDocument();
    expect(planView.getByText(/Bữa trưa/i)).toBeInTheDocument();
    expect(planView.queryByText(/^Add Stop$/i)).not.toBeInTheDocument();

    const exploreView = render(
      <MemoryRouter>
        <ExplorePage />
      </MemoryRouter>
    );
    expect(exploreView.getByText('Tất cả nhịp độ')).toBeInTheDocument();
    expect(exploreView.getByText('Tất cả thành phố')).toBeInTheDocument();
    expect(exploreView.queryByText('All Paces')).not.toBeInTheDocument();
    expect(exploreView.queryByText('All Cities')).not.toBeInTheDocument();
  });

  it('RED-TD183-WEB-DETAIL-02: PlanDetailPage removes redundant booking prompt bar, compacts hero clutter, and sequentially numbers meals 1, 2, 3 with a dining icon badge', () => {
    render(
      <MemoryRouter initialEntries={['/plan/trip-hn-183']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    // No redundant flight/hotel quick-book CTA bar at top of Plan Details
    expect(screen.queryByTestId('web-plan-booking-checklist')).not.toBeInTheDocument();

    // Sequential numbering (1, 2, 3) includes meal stops and marks dining stops with an explicit dining icon
    expect(screen.getByTestId('web-stop-index-stop-1-bf')).toHaveTextContent('1');
    expect(screen.getByTestId('web-stop-dining-icon-stop-1-bf')).toBeInTheDocument();
    expect(screen.getByTestId('web-stop-index-stop-2-sight')).toHaveTextContent('2');
    expect(screen.getByTestId('web-stop-index-stop-3-lunch')).toHaveTextContent('3');
    expect(screen.getByTestId('web-stop-dining-icon-stop-3-lunch')).toBeInTheDocument();
  });

  it('RED-TD183-WEB-SYNC-03: Curated Hanoi Web catalog includes branded Google Maps top-rated spots synchronized with backend/Mobile', () => {
    const hanoiCatalog = getWebCitySpotsCatalog('Hanoi', 'Vietnam');
    expect(hanoiCatalog.length).toBeGreaterThanOrEqual(8);
    expect(hanoiCatalog.some((s) => /Bát Đàn|Hương Liên|Cà Phê Giảng/i.test(s.name))).toBe(true);
    expect(hanoiCatalog.every((s) => Number(s.rating || 0) >= 4.4)).toBe(true);
  });
});
