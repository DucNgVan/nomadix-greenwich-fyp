import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import apiClient from '../../src/api/client';
import ProfilePage from '../../src/pages/profile/ProfilePage';
import { useAuthStore } from '../../src/stores/auth.store';
import { useBookingStore, type BookedHotel, type BookedTicket } from '../../src/stores/booking.store';
import { useGamificationStore } from '../../src/stores/gamification.store';
import { usePaymentStore } from '../../src/stores/payment.store';
import { useCurrencyStore } from '../../src/stores/currency.store';
import { useSupportStore } from '../../src/stores/support.store';

describe('TDD RED (TD-164): Web Real Duffel Order Flag & Hotel Cancel/Refund Workflow', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      user: { id: 'u-web-164', fullName: 'Duc Nguyen', email: 'duc@nomadix.app', role: 'traveler' },
      accessToken: 'tok-web-164',
      isAuthenticated: true,
    });
    useGamificationStore.setState({
      level: 3,
      xp: 900,
      nextLevelXp: 1200,
      tripsCount: 2,
      checkinsCount: 6,
      earnedBadges: [],
      fetchProfile: vi.fn().mockResolvedValue(null),
    });
    usePaymentStore.setState({ cards: [], fetchCards: vi.fn().mockResolvedValue([]) });
    useCurrencyStore.setState({ displayCurrency: 'VND' } as any);
  });

  it('RED-TD164-WEB-01: recordBookedTicket preserves Duffel offer metadata and sends issueDuffelOrder: true', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      ticket: {
        id: 'bk-srv-164',
        pnr: 'DFWEB1',
        duffelOrderId: 'ord_web_real_164',
        status: 'CONFIRMED',
        postBookingStatus: 'BOOKED',
      },
    } as never);

    useBookingStore.setState({ bookedTickets: [], bookedHotels: [] });

    const ticket: BookedTicket = {
      id: 'tkt-web-164',
      pnr: 'NXTEMP',
      flight: {
        id: 'off_web_duffel_164',
        provider: 'DUFFEL',
        airlineCode: 'IB',
        airlineName: 'Iberia',
        flightNumber: 'IB-3175',
        origin: 'LHR',
        destination: 'JFK',
        departureTime: '2027-07-01T08:00:00Z',
        arrivalTime: '2027-07-01T11:30:00Z',
        durationMinutes: 450,
        stops: 0,
        cabinClass: 'ECONOMY',
        price: { amount: 5375000, currency: 'VND' },
        providerPrice: { amount: 215, currency: 'EUR' },
        fxRateApplied: 25000,
        sliceIds: ['sli_w_1'],
        passengerIds: ['pas_w_1'],
        conditions: {
          refund_before_departure: { allowed: true, penalty_amount: '40.00', penalty_currency: 'EUR' },
          change_before_departure: null,
        },
      },
      passengers: [{ fullName: 'Duc Nguyen', email: 'duc@nomadix.app', seat: '12A' }],
      totalAmount: 5375000,
      paymentRef: 'NX-PAY-WEB-164',
      bookedAt: new Date().toISOString(),
      status: 'CONFIRMED',
    };

    useBookingStore.getState().recordBookedTicket(ticket);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        '/bookings/flights',
        expect.objectContaining({
          issueDuffelOrder: true,
          offerId: 'off_web_duffel_164',
          providerAmount: 215,
          providerCurrency: 'EUR',
          passengerIds: ['pas_w_1'],
          sliceIds: ['sli_w_1'],
        })
      );
    });
  });

  it('RED-TD164-WEB-02: ProfilePage exposes Request Cancel / Refund button on booked Hotel stays and submits refund request', async () => {
    const stay: BookedHotel = {
      id: 'htl-bk-164',
      voucherCode: 'HTL-164Z',
      hotel: {
        id: 'htl-1',
        name: 'InterContinental Danang',
        city: 'Da Nang',
        pricePerNight: 3200000,
        currency: 'VND',
      },
      checkIn: '2027-08-10',
      checkOut: '2027-08-12',
      guests: 2,
      rooms: 1,
      guestName: 'Duc Nguyen',
      paymentRef: 'NX-HTL-PAY-164',
      totalAmount: 6400000,
      bookedAt: new Date().toISOString(),
      status: 'CONFIRMED',
    };

    const manualSpy = vi.fn().mockResolvedValue({
      ticketId: 'tick-htl-164',
      ticketNumber: 'TICK-1640',
    });

    useBookingStore.setState({
      bookedTickets: [],
      bookedHotels: [stay],
      fetchBookings: vi.fn().mockResolvedValue({ bookedTickets: [], bookedHotels: [stay] }),
      submitManualPostBookingRequest: manualSpy,
    });
    useSupportStore.setState({
      tickets: [],
      fetchTickets: vi.fn().mockResolvedValue(undefined),
    } as any);

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );

    const openBookingsBtn = screen.getByTestId('web-profile-open-bookings');
    fireEvent.click(openBookingsBtn);

    const cancelHotelBtn = await screen.findByTestId('web-btn-hotel-refund-htl-bk-164');
    fireEvent.click(cancelHotelBtn);

    await waitFor(() => {
      expect(manualSpy).toHaveBeenCalledWith('htl-bk-164', expect.objectContaining({
        requestType: 'HOTEL_REFUND_REQUEST',
      }));
    });
  });
});
