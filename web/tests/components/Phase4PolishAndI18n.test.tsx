import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ExplorePage from '../../src/pages/explore/ExplorePage';
import ProfilePage from '../../src/pages/profile/ProfilePage';
import AppShell from '../../src/components/layout/AppShell';
import MapboxRouteMap from '../../src/components/map/MapboxRouteMap';
import { useAuthStore } from '../../src/stores/auth.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useBlueprintStore } from '../../src/stores/blueprint.store';
import { useBookingStore } from '../../src/stores/booking.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';

describe('TD-182 Phase 4 Web RED: Explore Header, Multi-Currency, Multi-Language i18n & Map Pin De-Overlap', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: { id: 'u-p4', fullName: 'Duc Nguyen', email: 'duc@nomadix.app', level: 2 },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-p4',
    });
    useBlueprintStore.setState({
      blueprints: [],
      fetchBlueprints: async () => [],
    });
    usePlacesStore.setState({
      spots: [],
      favoritePlaces: [],
      searchCitySpots: async () => [],
      fetchFavoritePlaces: async () => [],
    });
    useBookingStore.setState({ bookedTickets: [], bookedHotels: [] });
    useItineraryStore.setState({ trips: [] });
  });

  it('RED-TD182-WEB-P4-EXPLORE: ExplorePage renders standardized DISCOVER WORLDWIDE + Explore heading cleanly', () => {
    render(
      <MemoryRouter>
        <ExplorePage />
      </MemoryRouter>
    );

    expect(screen.getByText(/DISCOVER WORLDWIDE/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Explore/i })).toBeInTheDocument();
    expect(screen.queryByText('NOMADIX')).not.toBeInTheDocument();
  });

  it('RED-TD182-WEB-P4-CURRENCY: Persisted displayCurrency, destination currency suggestions, and accurate USD<->VND formatting', async () => {
    const {
      suggestCurrencyForDestination,
      formatDisplayMoney,
    } = await import('../../src/stores/currency.store');

    expect(suggestCurrencyForDestination('Tokyo', 'Japan')).toBe('JPY');
    expect(suggestCurrencyForDestination('London', 'United Kingdom')).toBe('GBP');
    expect(suggestCurrencyForDestination('Mérida', 'Mexico')).toBe('MXN');

    useCurrencyStore.getState().setDisplayCurrency?.('USD');
    expect(useCurrencyStore.getState().displayCurrency).toBe('USD');
    expect(formatDisplayMoney(254500, 'VND')).toMatch(/\$10(\.00)?/);
    expect(formatDisplayMoney(100, 'USD')).toMatch(/\$100(\.00)?/);
    expect(formatDisplayMoney(100, 'USD', 'VND')).toBe('2,545,000 ₫');

    // ProfilePage exposes interactive display currency selector that persists choice
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByTestId('web-settings-currency-EUR'));
    expect(useCurrencyStore.getState().displayCurrency).toBe('EUR');
    expect(localStorage.getItem('nomadix_display_currency')).toBe('EUR');
  });

  it('RED-TD182-WEB-P4-I18N: Complete EN<->VI translation parity + live UI switching across AppShell, ExplorePage, and ProfilePage', async () => {
    const { useLanguageStore, TRANSLATIONS } = await import('../../src/stores/language.store');

    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    const viKeys = Object.keys(TRANSLATIONS.vi).sort();
    expect(viKeys).toEqual(enKeys);
    expect(enKeys.length).toBeGreaterThanOrEqual(35);

    useLanguageStore.getState().setLanguage('vi');
    expect(localStorage.getItem('nomadix_language')).toBe('vi');

    render(
      <MemoryRouter initialEntries={['/explore']}>
        <AppShell>
          <ExplorePage />
        </AppShell>
      </MemoryRouter>
    );

    expect(screen.getAllByText('Chuyến bay').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Khách sạn').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Khám phá').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Lịch trình').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Hồ sơ').length).toBeGreaterThan(0);
  });

  it('RED-TD182-WEB-P4-MAP: MapboxRouteMap SVG pins separate co-located stops deterministically by >= 24px without mutating source coordinates', () => {
    const overlappingStops = [
      { id: 's1', name: 'Stop 1', lat: 20.97537, lng: -89.61696 },
      { id: 's2', name: 'Stop 2', lat: 20.97537, lng: -89.61696 },
      { id: 's3', name: 'Stop 3', lat: 20.97542, lng: -89.61701 },
    ];
    const snapBefore = JSON.stringify(overlappingStops);

    const { container } = render(
      <MapboxRouteMap
        destinationCity="Mérida"
        days={[{ dayNumber: 1, distanceKm: 1.2, items: overlappingStops }]}
        selectedDayNumber={1}
      />
    );

    expect(JSON.stringify(overlappingStops)).toBe(snapBefore);

    const circles = Array.from(container.querySelectorAll('svg[viewBox="0 0 400 240"] circle'));
    expect(circles.length).toBe(3);
    const pts = circles.map((c) => ({
      x: Number(c.getAttribute('cx')),
      y: Number(c.getAttribute('cy')),
    }));
    for (let i = 0; i < pts.length; i += 1) {
      for (let j = i + 1; j < pts.length; j += 1) {
        const dist = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        expect(dist).toBeGreaterThanOrEqual(24);
      }
    }
  });
});
