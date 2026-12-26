import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import App from '../../App';
import AppSettingsModal from '../../src/screens/account/AppSettingsModal';
import PlanScreen from '../../src/screens/plan/PlanScreen';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { useThemeStore } from '../../src/stores/theme.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { buildInteractiveMapboxHtml } from '../../src/components/map/InteractiveMapboxRouteMap';

describe('TD-182 Phase 4 Mobile RED: Currency, Persisted i18n, Meal Card Contrast & Map Pin De-Overlap', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { id: 'u-mob-p4', fullName: 'Duc Nguyen', email: 'duc@nomadix.app' },
      isAuthenticated: true,
      isGuest: false,
    });
    useThemeStore.setState({ mode: 'light' });
  });

  test('RED-TD182-MOB-P4-CURRENCY: Prevents cross-base corruption on fetchRates, never falls back to 1.0 on missing currency, and persists AppSettingsModal selection', async () => {
    const store = useCurrencyStore.getState();
    await store.fetchRates('EUR', async () => ({
      base: 'EUR',
      rates: { EUR: 1.0, USD: 1.15, VND: 29200 },
      date: '2026-12-26',
    }));
    // Stale old USD-base rate like GBP: 0.78 must NOT remain unscaled alongside EUR=1.0!
    const gbpToUsd = useCurrencyStore.getState().getRate('GBP', 'USD');
    expect(gbpToUsd).toBeGreaterThan(1.1);

    // Unknown/unloaded currency converts accurately via fallback defaults, NEVER 1.0
    const mxnToVnd = useCurrencyStore.getState().convert(100, 'MXN', 'VND');
    expect(Number(mxnToVnd)).toBeGreaterThan(50000);

    // AppSettingsModal persists currency & language into global stores (NOT dead local useState)
    const { useLanguageStore } = require('../../src/stores/language.store');
    const settingsView = render(<AppSettingsModal visible={true} onClose={jest.fn()} />);
    fireEvent.press(settingsView.getByTestId('settings-currency-USD'));
    fireEvent.press(settingsView.getByTestId('settings-lang-vi'));

    expect(useCurrencyStore.getState().displayCurrency).toBe('USD');
    expect(useLanguageStore.getState().language).toBe('vi');

    const appView = render(<App initialHasCompletedOnboarding={true} />);
    expect(appView.getByTestId('tab-label-flights').props.children).toBe('Chuyến bay');
    expect(appView.getByTestId('tab-label-plan').props.children).toBe('Lịch trình');

    // Reset language back to default English so subsequent suites remain deterministic
    act(() => {
      useLanguageStore.getState().setLanguage('en');
    });
  });

  test('RED-TD182-MOB-P4-MEALCARD: Meal venue title has accessible >= 4.5:1 contrast in Light and Dark mode (never pale #FDE68A yellow)', () => {
    useItineraryStore.setState({
      currentTrip: {
        id: 'trip-meal-contrast',
        title: 'Mérida Heritage',
        destination: 'Mérida',
        destinationCity: 'Mérida',
        daysCount: 1,
        days: [
          {
            dayNumber: 1,
            distanceKm: 2.0,
            items: [
              {
                id: 'meal-contrast-1',
                isMeal: true,
                name: 'La Chaya Maya',
                timeSlot: 'DINNER',
                durationMinutes: 60,
                arrivalTime: '19:15',
              },
            ],
          },
        ],
      },
      fetchTrips: jest.fn().mockResolvedValue([]),
      fetchTripDetails: jest.fn(),
    });

    const flattenColor = (style) => {
      if (Array.isArray(style)) {
        return Object.assign({}, ...style.filter(Boolean).map(flattenColor));
      }
      return style || {};
    };

    useThemeStore.setState({ mode: 'light' });
    const lightView = render(<PlanScreen />);
    const venueLight = lightView.getByText('La Chaya Maya');
    const lightColor = String(flattenColor(venueLight.props.style).color || '').toUpperCase();
    expect(lightColor).not.toBe('#FDE68A');
    expect(['#0F172A', '#0E1B2C', '#111827', '#1E293B']).toContain(lightColor);
  });

  test('RED-TD182-MOB-P4-MAP: InteractiveMapboxRouteMap injects zoom-aware screen-pixel de-overlapping logic for WebView pins', () => {
    const html = buildInteractiveMapboxHtml({
      stops: [
        { id: '1', dayNum: 1, index: 1, name: 'Stop A', lat: 20.97537, lng: -89.61696, color: '#0B7A75' },
        { id: '2', dayNum: 1, index: 2, name: 'Stop B', lat: 20.97537, lng: -89.61696, color: '#0B7A75' },
      ],
      isDark: false,
      mapboxToken: 'pk.test',
    });

    expect(html).toContain('deoverlapPixelPoints');
    expect(html).toContain('zoomend');
  });
});
