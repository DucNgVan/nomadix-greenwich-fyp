import { describe, it, expect } from 'vitest';
import {
  doesLocationMatchCity,
  matchBookingsForTrip,
} from '../../src/utils/tripBookings';

describe('TD-182 Phase 2 RED: Strict City/Airport Booking Matchers (No Substring/Country Noise or Same-Ticket Reuse)', () => {
  it('RED-TD182-WEB-P2-01: Rejects 3-letter substring false positives (Changi SIN vs Hanoi HAN) and shared-country noise (Luang Prabang vs Vientiane)', () => {
    expect(doesLocationMatchCity('Singapore Changi Airport', 'Hanoi')).toBe(false);
    expect(doesLocationMatchCity('SIN', 'Hanoi')).toBe(false);
    expect(doesLocationMatchCity('Luang Prabang', 'Vientiane')).toBe(false);
    expect(doesLocationMatchCity('LPQ', 'Vientiane')).toBe(false);
    expect(doesLocationMatchCity('VTE', 'Vientiane')).toBe(true);
    expect(doesLocationMatchCity('Wattay International Airport (VTE)', 'Vientiane')).toBe(true);
  });

  it('RED-TD182-WEB-P2-02: Disallows same flight ID for both directions, sorts by closest boundary date, and rejects non-overlapping hotel dates', () => {
    const res = matchBookingsForTrip({
      destinationCity: 'Vientiane',
      startDate: '2027-04-10',
      daysCount: 3, // Ends 2027-04-12
      bookedTickets: [
        {
          id: 'flt-wrong-sin',
          pnr: 'SQ-SIN',
          status: 'CONFIRMED',
          flight: {
            id: 'f-sin',
            airlineName: 'Singapore Airlines',
            flightNumber: 'SQ 191',
            origin: 'Hanoi',
            destination: 'Singapore Changi Airport',
            departureTime: '2027-04-10T08:00:00Z',
            arrivalTime: '2027-04-10T12:00:00Z',
            durationMinutes: 240,
            stops: 0,
            price: { amount: 3500000, currency: 'VND' },
          },
          passengers: [{ fullName: 'Test Traveler' }],
          totalAmount: 3500000,
          paymentRef: 'pay-1',
          bookedAt: '2027-01-01T00:00:00Z',
        },
        {
          id: 'flt-far-date',
          pnr: 'QV-FAR',
          status: 'CONFIRMED',
          flight: {
            id: 'f-vte-far',
            airlineName: 'Lao Airlines',
            flightNumber: 'QV 310',
            origin: 'SGN',
            destination: 'VTE',
            departureTime: '2027-04-28T05:00:00Z',
            arrivalTime: '2027-04-28T07:00:00Z',
            durationMinutes: 120,
            stops: 0,
            price: { amount: 2500000, currency: 'VND' },
          },
          passengers: [{ fullName: 'Test Traveler' }],
          totalAmount: 2500000,
          paymentRef: 'pay-2',
          bookedAt: '2027-01-01T00:00:00Z',
        },
        {
          id: 'flt-exact-in',
          pnr: 'QV-EXACT-IN',
          status: 'CONFIRMED',
          flight: {
            id: 'f-vte-in',
            airlineName: 'Lao Airlines',
            flightNumber: 'QV 312',
            origin: 'SGN',
            destination: 'VTE',
            departureTime: '2027-04-10T05:00:00Z', // 12:00 +07:00
            arrivalTime: '2027-04-10T07:00:00Z',   // 14:00 +07:00
            durationMinutes: 120,
            stops: 0,
            price: { amount: 2600000, currency: 'VND' },
          },
          passengers: [{ fullName: 'Test Traveler' }],
          totalAmount: 2600000,
          paymentRef: 'pay-3',
          bookedAt: '2027-01-01T00:00:00Z',
        },
      ],
      bookedHotels: [
        {
          id: 'htl-past',
          voucherCode: 'HTL-PAST',
          status: 'CONFIRMED',
          hotel: {
            id: 'h-1',
            name: 'Old Past Hotel',
            city: 'Vientiane',
            address: 'Vientiane',
            pricePerNight: 1200000,
          },
          guests: 2,
          rooms: 1,
          guestName: 'Test Traveler',
          totalAmount: 4800000,
          paymentRef: 'pay-h1',
          bookedAt: '2027-01-01T00:00:00Z',
          checkIn: '2027-04-01',
          checkOut: '2027-04-05', // Ends before 2027-04-10!
        },
      ],
    });

    expect(res.arrivalFlight?.pnr).toBe('QV-EXACT-IN');
    // Only 1 valid outbound ticket exists (plus far-date outbound); neither should duplicate or become returnFlight
    expect(res.returnFlight?.id).not.toBe(res.arrivalFlight?.id);
    expect(res.returnFlight).toBeNull();
    // Hotel ending before trip start must NOT match
    expect(res.hotelBooking).toBeNull();
  });

  it('RED-TD182-WEB-P2-03: Resolves UTC Z flight timestamps in destination/origin airport local timezone for Day 1 / Final Day comparison', () => {
    // Flight leaves SGN 2027-04-09T18:30:00Z (= 2027-04-10 01:30 +07:00) and arrives VTE 2027-04-09T20:15:00Z (= 2027-04-10 03:15 +07:00)
    // A naive UTC date slice sees '2027-04-09' instead of '2027-04-10' (Day 1)!
    const res = matchBookingsForTrip({
      destinationCity: 'Vientiane',
      startDate: '2027-04-10',
      daysCount: 3, // Ends 2027-04-12
      bookedTickets: [
        {
          id: 'flt-utc-midnight',
          pnr: 'QV-MIDNIGHT',
          status: 'CONFIRMED',
          flight: {
            id: 'f-utc-1',
            airlineName: 'Lao Airlines',
            flightNumber: 'QV 901',
            origin: 'SGN',
            destination: 'VTE',
            departureTime: '2027-04-09T18:30:00Z',
            arrivalTime: '2027-04-09T20:15:00Z',
            durationMinutes: 105,
            stops: 0,
            price: { amount: 2400000, currency: 'VND' },
          },
          passengers: [{ fullName: 'Test Traveler' }],
          totalAmount: 2400000,
          paymentRef: 'pay-u1',
          bookedAt: '2027-01-01T00:00:00Z',
        },
        {
          id: 'flt-utc-wrong-day',
          pnr: 'QV-APRIL11',
          status: 'CONFIRMED',
          flight: {
            id: 'f-utc-2',
            airlineName: 'Lao Airlines',
            flightNumber: 'QV 903',
            origin: 'SGN',
            destination: 'VTE',
            departureTime: '2027-04-11T05:00:00Z',
            arrivalTime: '2027-04-11T07:00:00Z',
            durationMinutes: 120,
            stops: 0,
            price: { amount: 2400000, currency: 'VND' },
          },
          passengers: [{ fullName: 'Test Traveler' }],
          totalAmount: 2400000,
          paymentRef: 'pay-u2',
          bookedAt: '2027-01-01T00:00:00Z',
        },
      ],
      bookedHotels: [],
    });

    expect(res.arrivalFlight?.pnr).toBe('QV-MIDNIGHT');
  });
});
