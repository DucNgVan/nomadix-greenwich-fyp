import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import MyTicketsModal from '../../src/screens/account/MyTicketsModal';
import ProfileScreen from '../../src/screens/account/ProfileScreen';
import { useBookingStore } from '../../src/stores/booking.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useGamificationStore } from '../../src/stores/gamification.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import { useThemeStore } from '../../src/stores/theme.store';

describe('TDD RED: MyTicketsModal Vertical Stack (No Horizontal Selector) & Mobile Check-ins Sync', () => {
  const tickets = [
    {
      id: 'tkt-vj-1',
      pnr: 'VJ-TBFWJ9',
      airlineCode: 'VJ',
      airlineName: 'VietJet Air',
      flightNumber: 'VJ-0624',
      origin: 'SGN',
      destination: 'DAD',
      departureTime: '2027-01-01T14:55:00Z',
      arrivalTime: '2027-01-01T16:15:00Z',
      durationMinutes: 80,
      aircraft: 'Airbus A321',
      cabinClass: 'ECONOMY',
      seat: { code: '11A' },
      totalPrice: 1200420,
      currency: 'VND',
      status: 'CONFIRMED',
    },
    {
      id: 'tkt-vj-2',
      pnr: 'VJ-HOJQ1J',
      airlineCode: 'VJ',
      airlineName: 'VietJet Air',
      flightNumber: 'VJ-0634',
      origin: 'SGN',
      destination: 'DAD',
      departureTime: '2027-01-02T23:55:00Z',
      arrivalTime: '2027-01-03T01:15:00Z',
      durationMinutes: 80,
      aircraft: 'Airbus A321',
      cabinClass: 'ECONOMY',
      seat: { code: '1D' },
      totalPrice: 1200420,
      currency: 'VND',
      status: 'CONFIRMED',
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    useThemeStore.getState().setThemeMode('light');
    useBookingStore.setState({
      bookedTickets: tickets,
      bookedHotels: [],
      fetchBookings: jest.fn(),
    });
  });

  test('RED-TKT-VERT-01: MyTicketsModal omits horizontal selector pills and renders all booked tickets vertically from top to bottom', () => {
    const { getByTestId, queryByTestId, queryByText, getByText } = render(
      <MyTicketsModal visible={true} onClose={jest.fn()} />
    );

    // Must NOT render horizontal pill bar selector
    expect(queryByTestId('ticket-horizontal-selector')).toBeNull();
    expect(queryByText(/SGN → DAD · VJ-TBFWJ9/)).toBeNull();

    // BOTH tickets are visible simultaneously stacked vertically
    expect(getByTestId('ticket-stack-wrapper')).toBeTruthy();
    expect(getByTestId('ticket-stack-wrapper-1')).toBeTruthy();
    expect(getByText('VJ-TBFWJ9')).toBeTruthy();
    expect(getByText('VJ-HOJQ1J')).toBeTruthy();
    expect(getByTestId('btn-ticket-support-link')).toBeTruthy();
    expect(getByTestId('btn-ticket-support-link-1')).toBeTruthy();

    // Pressing support link on 2nd vertical ticket opens support modal with 2nd ticket PNR
    fireEvent.press(getByTestId('btn-ticket-support-link-1'));
    expect(getByText(/Duffel Ticket Support & Refunds • PNR: VJ-HOJQ1J/)).toBeTruthy();
  });

  test('RED-CHK-MOB-01: ProfileScreen uses synced gamificationStore checkinsCount even when user.checkinsCount is 0, and itineraryStore.toggleStopCompleted updates trip days & triggers gamification refresh', async () => {
    const apiClient = require('../../src/api/client').default;
    const origPatch = apiClient.patch;
    apiClient.patch = jest.fn().mockResolvedValue({
      data: {
        itinerary: {
          id: 'trip-chk-mob',
          days: [{ dayNumber: 1, items: [{ id: 's1', name: 'Bridge', completed: true }] }],
        },
      },
    });

    try {
      useAuthStore.setState({
        user: {
          id: 'usr-mob-chk',
          fullName: 'Nguyen Van Duc',
          email: 'duc@nomadix.app',
          tripsCount: 6,
          checkinsCount: 0,
        },
        accessToken: 'tok-123',
        isGuest: false,
      });

      const fetchProfileMock = jest.fn().mockImplementation(async () => {
        useGamificationStore.setState({ checkinsCount: 4, hasLoadedProfile: true });
      });

      useGamificationStore.setState({
        xp: 450,
        level: 2,
        checkinsCount: 4,
        hasLoadedProfile: true,
        earnedBadges: [],
        fetchProfile: fetchProfileMock,
      });

      useItineraryStore.setState({
        trips: [
          {
            id: 'trip-chk-mob',
            title: 'Da Nang',
            days: [{ dayNumber: 1, items: [{ id: 's1', name: 'Bridge', completed: false }] }],
          },
        ],
        currentTrip: {
          id: 'trip-chk-mob',
          title: 'Da Nang',
          days: [{ dayNumber: 1, items: [{ id: 's1', name: 'Bridge', completed: false }] }],
        },
      });

      const { getByTestId } = render(<ProfileScreen />);
      const checkinsBox = getByTestId('profile-stat-checkins');
      expect(checkinsBox.props.children[0].props.children).toBe(4);

      await useItineraryStore.getState().toggleStopCompleted('trip-chk-mob', 1, 's1', true);
      expect(apiClient.patch).toHaveBeenCalledWith(
        '/itineraries/trip-chk-mob',
        expect.objectContaining({
          days: expect.arrayContaining([
            expect.objectContaining({
              dayNumber: 1,
              items: expect.arrayContaining([
                expect.objectContaining({ id: 's1', completed: true }),
              ]),
            }),
          ]),
        })
      );
      await waitFor(() => expect(fetchProfileMock).toHaveBeenCalled());
    } finally {
      apiClient.patch = origPatch;
    }
  });
});
