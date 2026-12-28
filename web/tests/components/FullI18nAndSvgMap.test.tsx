import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TRANSLATIONS, useLanguageStore } from '../../src/stores/language.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { useExpenseStore } from '../../src/stores/expense.store';
import { usePlacesStore } from '../../src/stores/places.store';
import FlightsPage from '../../src/pages/booking/FlightsPage';
import TripWizardModal from '../../src/components/plan/TripWizardModal';
import ExpensesTab from '../../src/components/plan/ExpensesTab';
import SquadChatTab from '../../src/components/plan/SquadChatTab';
import ManageTab from '../../src/components/plan/ManageTab';
import StopDetailModal from '../../src/components/plan/StopDetailModal';
import LocationDetailModal from '../../src/components/explore/LocationDetailModal';
import LoginPage from '../../src/pages/auth/LoginPage';
import RegisterPage from '../../src/pages/auth/RegisterPage';
import ForgotPasswordPage from '../../src/pages/auth/ForgotPasswordPage';
import GoogleCallbackPage from '../../src/pages/auth/GoogleCallbackPage';
import MapboxRouteMap from '../../src/components/map/MapboxRouteMap';

describe('TD-184 Web RED: Complete VI/EN i18n Across Secondary Views/Modals + Non-Overlapping SVG Fallback Labels', () => {
  beforeEach(() => {
    localStorage.clear();
    useLanguageStore.getState().setLanguage('en');
    useAuthStore.setState({
      user: { id: 'u-184', fullName: 'Duc Nguyen', email: 'duc@nomadix.app', role: 'USER' },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-184',
    });
  });

  it('RED-TD184-I18N-WEB-01: TRANSLATIONS.en and TRANSLATIONS.vi stay 100% key-synchronized and cover every Web screen/modal live EN->VI->EN without losing user input', () => {
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    const viKeys = Object.keys(TRANSLATIONS.vi).sort();
    expect(enKeys).toEqual(viKeys);
    for (const k of enKeys) {
      expect(String((TRANSLATIONS.vi as Record<string, string>)[k]).trim().length).toBeGreaterThan(0);
    }

    // FlightsPage switches EN -> VI
    render(
      <MemoryRouter>
        <FlightsPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Find Flights')).toBeInTheDocument();
    act(() => {
      useLanguageStore.getState().setLanguage('vi');
    });
    expect(screen.getByRole('heading', { name: 'Tìm chuyến bay' })).toBeInTheDocument();
    expect(screen.getByText('Tuyến bay thẳng phổ biến')).toBeInTheDocument();

    // ExpensesTab, SquadChatTab, ManageTab, StopDetailModal, LocationDetailModal in VI
    const sampleTrip = {
      id: 'trip-184',
      title: 'Hà Nội Squad',
      destinationCity: 'Hà Nội',
      status: 'ACTIVE' as const,
      ownerId: 'u-184',
      inviteCode: 'nx184a',
      collaborators: [{ userId: 'u-184', fullName: 'Duc Nguyen', role: 'OWNER' as const, status: 'ACCEPTED' as const }],
      packingList: [],
      days: [{ dayNumber: 1, distanceKm: 5, items: [] }],
    };

    useExpenseStore.setState({
      expensesByTrip: { 'trip-184': [] },
      balancesByTrip: { 'trip-184': { totalSpend: 0, netBalances: [], settlements: [] } },
      messagesByTrip: {
        'trip-184': [
          {
            id: 'msg-1',
            tripId: 'trip-184',
            senderId: 'u-2',
            senderName: 'Linh',
            type: 'TEXT',
            content: 'Meet at Hoan Kiem Lake 19:00',
            createdAt: new Date().toISOString(),
          },
        ],
      },
      fetchTripExpenses: async () => [],
      fetchTripChat: async () => [],
    });

    const expView = render(<ExpensesTab trip={sampleTrip} isViewerReadOnly={false} />);
    expect(expView.getByText('Tổng chi tiêu nhóm')).toBeInTheDocument();

    const chatView = render(<SquadChatTab trip={sampleTrip} />);
    expect(chatView.getByPlaceholderText(/Nhắn tin cho nhóm/i)).toBeInTheDocument();
    // User-typed message stays untouched
    expect(chatView.getByText('Meet at Hoan Kiem Lake 19:00')).toBeInTheDocument();

    const manageView = render(<ManageTab trip={sampleTrip} isViewerReadOnly={false} />);
    expect(manageView.getByText('Mã mời tham gia')).toBeInTheDocument();

    const stopModal = render(
      <StopDetailModal
        visible={true}
        tripId="trip-184"
        dayNumber={1}
        stop={{
          id: 'st-1',
          name: 'Phở Gia Truyền Bát Đàn',
          category: 'Restaurant',
          isMeal: true,
          timeSlot: 'BREAKFAST',
        }}
        memories={[]}
        onClose={vi.fn()}
      />
    );
    expect(stopModal.getByText('Thêm ảnh')).toBeInTheDocument();

    usePlacesStore.setState({
      favoritePlaces: [],
      searchGlobalCities: async () => [],
      fetchSupportedCountries: async () => [],
      fetchFavoritePlaces: async () => [],
      resolveLocationCard: async () => ({
        place: { id: 'p-1', name: 'Phở Gia Truyền Bát Đàn', city: 'Hà Nội' },
        photos: [],
        userContributedPhotos: [],
        locatePhotos: [],
      }),
    });
    const locateModal = render(
      <LocationDetailModal
        visible={true}
        target={{ name: 'Phở Gia Truyền Bát Đàn', city: 'Hà Nội' }}
        onClose={vi.fn()}
      />
    );
    expect(locateModal.getByText('Yêu thích')).toBeInTheDocument();

    // TripWizardModal keeps user input across language flip
    const wizardView = render(<TripWizardModal visible={true} onClose={vi.fn()} onCreated={vi.fn()} />);
    const cityInput = wizardView.getByTestId('web-city-search-input') as HTMLInputElement;
    act(() => {
      useLanguageStore.getState().setLanguage('en');
    });
    fireEvent.change(cityInput, { target: { value: 'Hà Nội' } });
    act(() => {
      useLanguageStore.getState().setLanguage('vi');
    });
    expect((wizardView.getByTestId('web-city-search-input') as HTMLInputElement).value).toBe('Hà Nội');
    expect(wizardView.getByText('Bạn muốn đi đâu?')).toBeInTheDocument();
    act(() => {
      useLanguageStore.getState().setLanguage('en');
    });
    expect((wizardView.getByTestId('web-city-search-input') as HTMLInputElement).value).toBe('Hà Nội');
    act(() => {
      useLanguageStore.getState().setLanguage('vi');
    });

    // Auth Pages + GoogleCallbackPage
    const loginView = render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );
    expect(within(loginView.container).getByText('Đăng nhập')).toBeInTheDocument();

    const regView = render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );
    expect(within(regView.container).getByText('Tạo tài khoản')).toBeInTheDocument();

    const forgotView = render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>
    );
    expect(within(forgotView.container).getByText('Quên mật khẩu')).toBeInTheDocument();

    const cbView = render(
      <MemoryRouter initialEntries={['/auth/google/callback?error=access_denied']}>
        <Routes>
          <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(within(cbView.container).getByText(/Quay lại Đăng nhập/i)).toBeInTheDocument();
  });

  it('RED-TD184-SVG-HAN: SVG fallback separates pin circles and venue label bounding boxes cleanly when HAN airport skews downtown Hanoi stops', () => {
    const onSelectStop = vi.fn();
    const hanDay = {
      dayNumber: 1,
      distanceKm: 24.5,
      items: [
        {
          id: 'han-air',
          name: 'Arrival · VietJet Air VJ-0140 (HAN)',
          category: 'Flight',
          lat: 21.2187,
          lng: 105.8056,
        },
        {
          id: 'hn-1',
          name: 'Văn Miếu - Quốc Tử Giám',
          category: 'Culture',
          lat: 21.0289,
          lng: 105.8358,
        },
        {
          id: 'hn-2',
          name: 'Phở Gia Truyền Bát Đàn',
          category: 'Restaurant',
          isMeal: true,
          timeSlot: 'BREAKFAST',
          lat: 21.0334,
          lng: 105.8459,
        },
        {
          id: 'hn-3',
          name: 'Hồ Hoàn Kiếm & Đền Ngọc Sơn',
          category: 'Sights',
          lat: 21.0278,
          lng: 105.8523,
        },
        {
          id: 'hn-4',
          name: 'Cà Phê Giảng (Original Egg Coffee)',
          category: 'Cafes',
          isMeal: true,
          timeSlot: 'LUNCH',
          lat: 21.0352,
          lng: 105.8531,
        },
        {
          id: 'hn-5',
          name: "Pizza 4P's Tràng Tiền Heritage Bistro",
          category: 'Restaurant',
          isMeal: true,
          timeSlot: 'DINNER',
          lat: 21.0249,
          lng: 105.8562,
        },
      ],
    };

    const { container } = render(
      <MapboxRouteMap
        days={[hanDay]}
        selectedDayNumber={1}
        destinationCity="Hà Nội"
        onSelectStop={onSelectStop}
      />
    );

    const labels = Array.from(container.querySelectorAll('[data-testid^="web-svg-stop-label-"]'));
    expect(labels.length).toBe(6);

    const boxes = labels.map((el) => ({
      stopId: el.getAttribute('data-stop-id'),
      x: Number(el.getAttribute('data-box-x')),
      y: Number(el.getAttribute('data-box-y')),
      w: Number(el.getAttribute('data-box-w')),
      h: Number(el.getAttribute('data-box-h')),
    }));

    // Every label box stays inside SVG viewBox [0..400, 0..240]
    for (const b of boxes) {
      expect(Number.isFinite(b.x)).toBe(true);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(400);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y + b.h).toBeLessThanOrEqual(240);
    }

    // No two label boxes overlap each other
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        const overlapsX = a.x < b.x + b.w && a.x + a.w > b.x;
        const overlapsY = a.y < b.y + b.h && a.y + a.h > b.y;
        expect(overlapsX && overlapsY).toBe(false);
      }
    }

    // Clicking a label group still opens the exact corresponding stop & day
    fireEvent.click(labels[2]);
    expect(onSelectStop).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'hn-2', lat: 21.0334, lng: 105.8459 }),
      1
    );

    // Every label box stays >= 15.0 SVG units clear of every rendered pin center (r=13 + 1.5 stroke = 14.5)
    const pinCircles = Array.from(container.querySelectorAll('svg circle'));
    for (const b of boxes) {
      for (const c of pinCircles) {
        const px = Number(c.getAttribute('cx'));
        const py = Number(c.getAttribute('cy'));
        const closestX = Math.max(b.x, Math.min(px, b.x + b.w));
        const closestY = Math.max(b.y, Math.min(py, b.y + b.h));
        expect(Math.hypot(px - closestX, py - closestY)).toBeGreaterThanOrEqual(15);
      }
    }

    // High-density stress layout (16 stops) maintains bounds and zero label-box overlap
    const denseDay = {
      dayNumber: 2,
      distanceKm: 18,
      items: Array.from({ length: 16 }, (_, idx) => ({
        id: `dense-${idx + 1}`,
        name: `Stop Landmark #${idx + 1}`,
        category: idx % 3 === 0 ? 'Restaurant' : 'Sights',
        lat: 21.02 + (idx % 4) * 0.004,
        lng: 105.83 + Math.floor(idx / 4) * 0.005,
      })),
    };
    const denseRender = render(
      <MapboxRouteMap days={[denseDay]} selectedDayNumber={2} destinationCity="Hà Nội" />
    );
    const denseLabels = Array.from(
      denseRender.container.querySelectorAll('[data-testid^="web-svg-stop-label-dense-"]')
    ).map((el) => ({
      x: Number(el.getAttribute('data-box-x')),
      y: Number(el.getAttribute('data-box-y')),
      w: Number(el.getAttribute('data-box-w')),
      h: Number(el.getAttribute('data-box-h')),
    }));
    expect(denseLabels.length).toBe(16);
    for (let i = 0; i < denseLabels.length; i += 1) {
      const a = denseLabels[i];
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w).toBeLessThanOrEqual(400);
      expect(a.y).toBeGreaterThanOrEqual(0);
      expect(a.y + a.h).toBeLessThanOrEqual(240);
      for (let j = i + 1; j < denseLabels.length; j += 1) {
        const b = denseLabels[j];
        expect(a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y).toBe(false);
      }
    }
  });
});
