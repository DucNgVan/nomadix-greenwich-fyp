import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { MOCK_COUNTRIES, MOCK_CITIES, getCitySpotsCatalog } from '../../src/data/mockPlanData';
import AccordionTripWizardModal from '../../src/components/plan/AccordionTripWizardModal';
import { usePlacesStore } from '../../src/stores/places.store';

describe('TD-174 TDD RED: Global Countries/Cities Support & Zero New York Coordinate Leak', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usePlacesStore.setState({
      places: [],
      favoritePlaces: [],
      globalCities: [],
      fetchPlaces: jest.fn().mockResolvedValue([]),
      fetchFavoritePlaces: jest.fn().mockResolvedValue([]),
      searchGlobalCities: jest.fn().mockResolvedValue([]),
    });
  });

  test('RED-TD174-MOB-01: MOCK_COUNTRIES covers Laos/global nations and getCitySpotsCatalog NEVER outputs hardcoded New York (40.71xx, -74.00xx) coords for non-NYC cities', () => {
    expect(MOCK_COUNTRIES.some((c) => c.code === 'LA')).toBe(true);
    expect(MOCK_COUNTRIES.length).toBeGreaterThanOrEqual(25);
    expect(MOCK_CITIES.some((c) => /vientiane|vieng chan|viêng chăn/i.test(c.name) && c.code === 'LA')).toBe(true);

    // 1. Dynamic fallback WITH cityCoords must anchor near cityCoords, NEVER Manhattan 40.71xx / -74.00xx
    const withCoordsCatalog = getCitySpotsCatalog('Viengchan', 'Laos', { lat: 17.9667, lng: 102.6 });
    const allWithCoords = (withCoordsCatalog.categories || []).flatMap((c) => c.spots || []);
    expect(allWithCoords.length).toBeGreaterThan(0);
    for (const sp of allWithCoords) {
      expect(Math.abs(Number(sp.lat) - 17.9667)).toBeLessThan(0.2);
      expect(Math.abs(Number(sp.lng) - 102.6)).toBeLessThan(0.2);
      expect(Math.abs(Number(sp.lat) - 40.7128)).toBeGreaterThan(5);
    }

    // 2. Dynamic fallback WITHOUT cityCoords for unknown city must omit coords (null/undefined), NEVER emit New York coords
    const unknownCatalog = getCitySpotsCatalog('UnknownTownXYZ', 'Worldwide');
    const allUnknown = (unknownCatalog.categories || []).flatMap((c) => c.spots || []);
    expect(allUnknown.length).toBeGreaterThan(0);
    for (const sp of allUnknown) {
      if (sp.lat !== undefined && sp.lat !== null) {
        expect(Math.abs(Number(sp.lat) - 40.714)).toBeGreaterThan(5);
      }
    }
  });

  test('RED-TD174-MOB-02: AccordionTripWizardModal filtering country LA selects Vientiane and produces zero New York coords in onComplete payload', () => {
    const onComplete = jest.fn();
    const view = render(
      <AccordionTripWizardModal visible={true} onClose={jest.fn()} onComplete={onComplete} />
    );

    fireEvent.press(view.getByTestId('country-filter-LA'));
    fireEvent.press(view.getByTestId('trending-destination-vientiane'));
    fireEvent.press(view.getByTestId('when-next-btn'));
    fireEvent.press(view.getByTestId('preferences-next-btn'));
    fireEvent.press(view.getByTestId('spots-continue-btn'));
    fireEvent.press(view.getByTestId('stay-continue-btn'));
    fireEvent.press(view.getByTestId('invite-share-view-plan-btn'));
    fireEvent.press(view.getByTestId('stay-gate-breakfast-no'));

    expect(onComplete).toHaveBeenCalledTimes(1);
    const payload = onComplete.mock.calls[0][0];
    expect(payload.country).toMatch(/lào|laos/i);
    expect(Math.abs(Number(payload.cityCoords?.lat) - 17.9667)).toBeLessThan(0.2);
    for (const sp of payload.selectedSpotDetails || []) {
      if (sp.lat !== undefined && sp.lat !== null) {
        expect(Math.abs(Number(sp.lat) - 40.714)).toBeGreaterThan(5);
      }
    }
  });
});
