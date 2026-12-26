import {
  doesLocationMatchCity,
  matchBookingsForTrip,
} from '../../../src/utils/tripBookings.util';

describe('TD-182 Phase 2 RED Mobile: Strict Booking Matchers', () => {
  test('RED-TD182-MOB-P2-01: Prevents Changi/Hanoi substring collision & Laos country alias collision, and requires real hotel-night overlap', () => {
    expect(doesLocationMatchCity('Singapore Changi Airport', 'Hanoi')).toBe(false);
    expect(doesLocationMatchCity('Luang Prabang', 'Vientiane')).toBe(false);
    expect(doesLocationMatchCity('VTE', 'Vientiane')).toBe(true);

    const matched = matchBookingsForTrip({
      destinationCity: 'Vientiane',
      startDate: '2027-05-10',
      daysCount: 3,
      bookedTickets: [
        {
          id: 't-lpq',
          pnr: 'QV-LPQ',
          status: 'CONFIRMED',
          origin: 'HAN',
          destination: 'LPQ',
          destinationCity: 'Luang Prabang',
          departureTime: '2027-05-10T03:00:00Z',
          arrivalTime: '2027-05-10T04:15:00Z',
        },
        {
          id: 't-vte-far',
          pnr: 'QV-FAR',
          status: 'CONFIRMED',
          origin: 'HAN',
          destination: 'VTE',
          destinationCity: 'Vientiane',
          departureTime: '2027-05-25T03:00:00Z',
          arrivalTime: '2027-05-25T04:15:00Z',
        },
        {
          id: 't-vte-exact',
          pnr: 'QV-EXACT',
          status: 'CONFIRMED',
          origin: 'HAN',
          destination: 'VTE',
          destinationCity: 'Vientiane',
          departureTime: '2027-05-10T03:00:00Z',
          arrivalTime: '2027-05-10T04:15:00Z',
        },
      ],
      bookedHotels: [
        {
          id: 'h-expired',
          voucherNumber: 'HTL-EXPIRED',
          hotelName: 'Past CheckOut Hotel',
          city: 'Vientiane',
          checkIn: '2027-05-01',
          checkOut: '2027-05-04',
          status: 'CONFIRMED',
        },
      ],
    });

    expect(matched.arrivalFlight?.pnr).toBe('QV-EXACT');
    expect(matched.returnFlight).toBeNull();
    expect(matched.hotelBooking).toBeNull();
  });

  test('RED-TD182-MOB-P2-02: Converts UTC Z timestamps to airport-local timezone when matching closest arrival/departure day', () => {
    const matched = matchBookingsForTrip({
      destinationCity: 'Vientiane',
      startDate: '2027-04-10',
      daysCount: 3,
      bookedTickets: [
        {
          id: 't-utc-midnight',
          pnr: 'QV-MIDNIGHT',
          status: 'CONFIRMED',
          origin: 'SGN',
          destination: 'VTE',
          departureTime: '2027-04-09T18:30:00Z',
          arrivalTime: '2027-04-09T20:15:00Z', // 2027-04-10 03:15 in Asia/Vientiane
        },
        {
          id: 't-other-day',
          pnr: 'QV-APRIL11',
          status: 'CONFIRMED',
          origin: 'SGN',
          destination: 'VTE',
          departureTime: '2027-04-11T05:00:00Z',
          arrivalTime: '2027-04-11T07:00:00Z',
        },
      ],
      bookedHotels: [],
    });

    expect(matched.arrivalFlight?.pnr).toBe('QV-MIDNIGHT');
  });
});
