import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import TripWizardModal from '../../src/components/plan/TripWizardModal';
import PlanDetailPage from '../../src/pages/plan/PlanDetailPage';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useMemoryStore } from '../../src/stores/memory.store';

describe('TD-170 TDD RED: Web Perfectionist AI Planner (Preferences Input, Packing Sync, Concierge Brief & Rainy Backup)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      user: { id: 'u-w1', fullName: 'Nguyen Van Duc', email: 'duc@nomadix.app' },
    });
    useMemoryStore.setState({
      memoriesByTrip: {},
      fetchTripMemories: vi.fn().mockResolvedValue([]),
    });
    usePlacesStore.setState({
      cities: [],
      spots: [],
      favoritePlaces: [],
      searchGlobalCities: vi.fn().mockResolvedValue([]),
      searchCitySpots: vi.fn().mockResolvedValue([]),
      fetchFavoritePlaces: vi.fn().mockResolvedValue([]),
      generateMultiAgentPlan: vi.fn().mockResolvedValue({
        source: 'MULTI_AGENT_AI',
        tripTitle: 'Kyoto Zen Deep Dive',
        packingItems: [{ title: 'Compact umbrella', category: 'Weather' }],
        aiAgentMeta: {
          source: 'MULTI_AGENT_AI',
          critiquePassed: true,
          iterations: 3,
          budgetPlan: {
            totalBudget: 4000000,
            allocation: {
              diningAndCoffee: 1400000,
              sightseeingAndTickets: 1200000,
              localTransit: 500000,
              accommodationReserve: 700000,
              contingencyBuffer: 200000,
            },
          },
          survivalKit: {
            transportGuide: 'Use ICOCA card for Kyoto trains & buses',
            connectivityAndPayment: 'Carry Yen cash for temple entrance fees',
            scamAndSafetyAlerts: ['Reserve Nishiki workshops early'],
          },
        },
        days: [
          {
            dayNumber: 1,
            title: 'Eastern Temples',
            items: [
              {
                id: 'kyo-1',
                name: 'Kiyomizu-dera',
                category: 'Culture',
                startTime: '08:30',
                endTime: '10:30',
                openingHours: '06:00-18:00',
                insiderTip: 'Arrive before 08:30 to beat tour buses.',
                rainyFallback: { name: 'Kyoto National Museum', category: 'Museum', isIndoor: true },
                transitToNext: { mode: 'DRIVING', distanceKm: 3.1, durationMinutes: 14, estimatedFareVnd: 58000 },
              },
            ],
          },
        ],
      }),
    });
  });

  it('RED-TD170-WEB-01: TripWizardModal Step 3 accepts strict preferencesNote rules and passes them into generateMultiAgentPlan', () => {
    const createTrip = vi.fn().mockResolvedValue({ id: 'trip-kyo-1' });
    useItineraryStore.setState({ createTrip });

    render(
      <MemoryRouter>
        <TripWizardModal visible={true} onClose={vi.fn()} onCreated={vi.fn()} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('3. Pace & Squad'));
    const prefInput = screen.getByTestId('web-wizard-preferences-input');
    expect(prefInput).toBeInTheDocument();
    fireEvent.change(prefInput, { target: { value: 'Vegetarian only, zero steep stairs' } });

    fireEvent.click(screen.getByText('5. Launch'));
    fireEvent.click(screen.getByText(/Generate with 5-Agent AI/i));

    expect(usePlacesStore.getState().generateMultiAgentPlan).toHaveBeenCalledWith(
      expect.objectContaining({
        preferencesNote: 'Vegetarian only, zero steep stairs',
      })
    );
  });

  it('RED-TD170-WEB-02: PlanDetailPage renders AI Concierge Brief & Survival Kit and Stop card surfaces indoor rainyFallback & insiderTip', () => {
    useItineraryStore.setState({
      trips: [
        {
          id: 'trip-kyo-1',
          title: 'Kyoto Zen Deep Dive',
          destinationCity: 'Kyoto',
          status: 'ACTIVE',
          startDate: '2027-04-10',
          endDate: '2027-04-11',
          collaborators: [{ userId: 'u-w1', fullName: 'Nguyen Van Duc', role: 'OWNER', status: 'ACCEPTED' }],
          aiAgentMeta: {
            source: 'MULTI_AGENT_AI',
            survivalKit: {
              transportGuide: 'Use ICOCA card for Kyoto trains & buses',
              connectivityAndPayment: 'Carry Yen cash for temple entrance fees',
              scamAndSafetyAlerts: ['Reserve workshops in advance'],
            },
          },
          days: [
            {
              dayNumber: 1,
              title: 'Eastern Temples',
              distanceKm: 4.5,
              items: [
                {
                  id: 'kyo-1',
                  name: 'Kiyomizu-dera',
                  category: 'Culture',
                  startTime: '08:30',
                  endTime: '10:30',
                  insiderTip: 'Arrive before 08:30 to beat tour buses.',
                  rainyFallback: { name: 'Kyoto National Museum', category: 'Museum', isIndoor: true },
                },
              ],
            },
          ],
        },
      ],
      fetchTrips: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/plan/trip-kyo-1']}>
        <Routes>
          <Route path="/plan/:tripId" element={<PlanDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('web-concierge-brief-card')).toBeInTheDocument();
    expect(screen.getByTestId('web-concierge-toggle-btn')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('web-concierge-toggle-btn'));
    expect(screen.getByText(/ICOCA card/i)).toBeInTheDocument();
    expect(screen.getByText(/Kyoto National Museum/i)).toBeInTheDocument();
  });

  it('RED-TD172-WEB-01: TripWizardModal fallback expands 4 selected spots with additional city catalog spots for a 3-day trip instead of stopping at 4', async () => {
    const mockCreateTrip = vi.fn().mockResolvedValue({
      id: 'trip-web-hn-1',
      title: 'Hanoi 3-Day Test',
      days: [],
    });

    const hnCatalog = Array.from({ length: 10 }, (_, idx) => ({
      id: `hn-spot-${idx + 1}`,
      name: `Hanoi Stop ${idx + 1}`,
      category: idx % 2 === 0 ? 'Sights' : 'Food',
      lat: 21.028 + idx * 0.002,
      lng: 105.85 + idx * 0.002,
    }));

    useItineraryStore.setState({
      trips: [],
      createTrip: mockCreateTrip,
    });

    usePlacesStore.setState({
      cities: [
        { id: 'city-hanoi-vn', name: 'Hanoi', country: 'Vietnam', countryCode: 'VN', flag: '🇻🇳', lat: 21.0285, lng: 105.8542 },
      ],
      spots: hnCatalog,
      favoritePlaces: [],
      searchGlobalCities: vi.fn().mockResolvedValue([
        { id: 'city-hanoi-vn', name: 'Hanoi', country: 'Vietnam', countryCode: 'VN', flag: '🇻🇳', lat: 21.0285, lng: 105.8542 },
      ]),
      searchCitySpots: vi.fn().mockResolvedValue(hnCatalog),
      fetchFavoritePlaces: vi.fn().mockResolvedValue([]),
      generateMultiAgentPlan: vi.fn().mockResolvedValue(null),
    });

    render(<TripWizardModal visible={true} onClose={vi.fn()} onCreated={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /4\. Spots/i }));
    for (let i = 1; i <= 4; i += 1) {
      fireEvent.click(screen.getByText(`Hanoi Stop ${i}`));
    }
    fireEvent.click(screen.getByRole('button', { name: /5\. Launch/i }));
    fireEvent.click(screen.getByRole('button', { name: /Generate with 5-Agent AI/i }));

    await vi.waitFor(() => {
      expect(mockCreateTrip).toHaveBeenCalledTimes(1);
    });

    const createdPayload = mockCreateTrip.mock.calls[0][0];
    const totalStops = (createdPayload.days || []).reduce(
      (sum: number, d: { items?: unknown[] }) => sum + (d.items?.length || 0),
      0
    );
    expect(totalStops).toBeGreaterThanOrEqual(8);
  });

  it('RED-TD174-WEB-01: TripWizardModal forwards country filter/search and sanitizes foreign-continent spot coordinates away from New York onto target cityCenter', async () => {
    const mockCreateTrip = vi.fn().mockResolvedValue({
      id: 'trip-web-la-1',
      title: 'Vientiane Laos Escape',
      days: [],
    });

    useItineraryStore.setState({
      trips: [],
      createTrip: mockCreateTrip,
    });

    usePlacesStore.setState({
      cities: [
        { id: 'city-vientiane-la', name: 'Vientiane', country: 'Laos', countryCode: 'LA', flag: '🇱🇦', lat: 17.9667, lng: 102.6 },
      ],
      spots: [
        { id: 'tainted-ny', name: 'Viengchan Artisan Craft & Souvenir Lane', category: 'Shopping', lat: 40.7165, lng: -74.0015 },
        { id: 'vte-1', name: 'Pha That Luang', category: 'Culture', lat: 17.9757, lng: 102.6363 },
      ],
      favoritePlaces: [],
      searchGlobalCities: vi.fn().mockResolvedValue([
        { id: 'city-vientiane-la', name: 'Vientiane', country: 'Laos', countryCode: 'LA', flag: '🇱🇦', lat: 17.9667, lng: 102.6 },
      ]),
      searchCitySpots: vi.fn().mockResolvedValue([
        { id: 'tainted-ny', name: 'Viengchan Artisan Craft & Souvenir Lane', category: 'Shopping', lat: 40.7165, lng: -74.0015 },
        { id: 'vte-1', name: 'Pha That Luang', category: 'Culture', lat: 17.9757, lng: 102.6363 },
      ]),
      fetchFavoritePlaces: vi.fn().mockResolvedValue([]),
      generateMultiAgentPlan: vi.fn().mockResolvedValue(null),
    });

    render(<TripWizardModal visible={true} onClose={vi.fn()} onCreated={vi.fn()} />);

    const searchInput = screen.getByPlaceholderText(/Search any city worldwide/i);
    fireEvent.focus(searchInput);
    fireEvent.change(searchInput, { target: { value: 'Vientiane' } });
    fireEvent.click(screen.getByTestId('web-city-option-Vientiane'));

    fireEvent.click(screen.getByRole('button', { name: /4\. Spots/i }));
    fireEvent.click(screen.getByText('Viengchan Artisan Craft & Souvenir Lane'));
    fireEvent.click(screen.getByRole('button', { name: /5\. Launch/i }));
    fireEvent.click(screen.getByRole('button', { name: /Generate with 5-Agent AI/i }));

    await vi.waitFor(() => {
      expect(mockCreateTrip).toHaveBeenCalledTimes(1);
    });

    const payload = mockCreateTrip.mock.calls[0][0];
    const items = (payload.days || []).flatMap((d: { items?: Array<{ lat?: number; lng?: number }> }) => d.items || []);
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(Math.abs(Number(item.lat) - 17.9667)).toBeLessThan(0.5);
      expect(Math.abs(Number(item.lng) - 102.6)).toBeLessThan(0.5);
    }
  });
});
