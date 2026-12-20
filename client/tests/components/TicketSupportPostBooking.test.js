import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import TicketSupportModal from '../../src/components/booking/TicketSupportModal';
import { useBookingStore } from '../../src/stores/booking.store';
import { useAuthStore } from '../../src/stores/auth.store';

describe('TDD RED (TD-159): Mobile TicketSupportModal Post-Booking Conditions, 2-Step Quote & Manual Split', () => {
  const baseTicket = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    pnr: 'ZZ8899',
    duffelOrderId: 'ord_mob_001',
    airlineCode: 'ZZ',
    airlineName: 'Duffel Airways',
    flightNumber: 'ZZ-101',
    origin: 'SGN',
    destination: 'HAN',
    totalPrice: 3000000,
    status: 'CONFIRMED',
    postBookingStatus: 'BOOKED',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      user: { id: 'u-mob-1', fullName: 'Duc Nguyen', email: 'duc@nomadix.app' },
      isAuthenticated: true,
      accessToken: 'tok-mob',
    });
  });

  test('RED-PB-MOB-01: Respects availableActions, displays fallback text for null conditions, requires ack for 0/voucher quote, and supports partial split request', async () => {
    const fetchLiveStateMock = jest.fn().mockResolvedValue({
      bookingId: baseTicket.id,
      postBookingStatus: 'BOOKED',
      availableActions: ['cancel'],
      voluntaryCancelLocked: false,
      airlineInitiatedChanges: [],
      conditions: {
        refund_before_departure: null,
        change_before_departure: null,
      },
    });

    const requestCancellationQuoteMock = jest.fn().mockResolvedValue({
      cancellationId: 'ore_mob_quote_1',
      expiresAt: new Date(Date.now() + 8 * 60 * 1000).toISOString(),
      providerRefundAmount: 0,
      providerRefundCurrency: 'USD',
      estimatedCustomerRefundVnd: 0,
      nomadixServiceFeeRetained: 125000,
      refundTo: 'voucher',
      postBookingStatus: 'CANCEL_QUOTED',
    });

    const confirmCancellationMock = jest.fn().mockResolvedValue({
      postBookingStatus: 'VOUCHER_ISSUED',
      refundTo: 'voucher',
    });

    const submitManualPostBookingRequestMock = jest.fn().mockResolvedValue({
      ticketId: 'ticket-split-001',
      ticketNumber: 'TICK-1099',
    });

    useBookingStore.setState({
      bookedTickets: [baseTicket],
      fetchBookingLiveState: fetchLiveStateMock,
      requestCancellationQuote: requestCancellationQuoteMock,
      confirmCancellationQuote: confirmCancellationMock,
      submitManualPostBookingRequest: submitManualPostBookingRequestMock,
    });

    const { getByText, getByTestId, queryByTestId } = render(
      <TicketSupportModal visible={true} ticket={baseTicket} onClose={jest.fn()} />
    );

    // Null conditions must render explicit airline rules / confirm with support copy (never "Free")
    await waitFor(() => {
      expect(getByText(/Subject to airline fare rules/i)).toBeTruthy();
    });

    // Step 1: Request Live Quote
    const quoteBtn = getByTestId('btn-request-cancel-quote');
    await act(async () => {
      fireEvent.press(quoteBtn);
    });
    expect(requestCancellationQuoteMock).toHaveBeenCalledWith(baseTicket.id);

    // Quote breakdown + countdown + mandatory ack checkbox for 0 VND / voucher refund
    await waitFor(() => {
      expect(getByTestId('cancel-quote-countdown')).toBeTruthy();
      expect(getByTestId('checkbox-ack-zero-or-voucher')).toBeTruthy();
    });

    // Confirm button disabled until checkbox toggled
    const confirmBtn = getByTestId('btn-confirm-refund');
    expect(confirmBtn.props.accessibilityState?.disabled).toBe(true);

    await act(async () => {
      fireEvent.press(getByTestId('checkbox-ack-zero-or-voucher'));
    });
    await act(async () => {
      fireEvent.press(getByTestId('btn-confirm-refund'));
    });
    expect(confirmCancellationMock).toHaveBeenCalledWith(
      baseTicket.id,
      'ore_mob_quote_1',
      expect.objectContaining({ acknowledgedPolicy: true })
    );

    // Partial split / manual Back-Office button exists and submits request
    const splitBtn = getByTestId('btn-request-partial-split');
    expect(splitBtn).toBeTruthy();
    expect(queryByTestId('airline-change-lock-banner')).toBeNull();
  });

  test('RED-PB-MOB-02: Locks voluntary cancel and shows priority banner when airline_initiated_changes is pending', async () => {
    const fetchLiveStateMock = jest.fn().mockResolvedValue({
      bookingId: baseTicket.id,
      postBookingStatus: 'AIRLINE_CHANGE_PENDING',
      availableActions: [],
      voluntaryCancelLocked: true,
      airlineInitiatedChanges: [{ id: 'aic_mob_1' }],
      conditions: { refund_before_departure: null, change_before_departure: null },
    });

    useBookingStore.setState({
      bookedTickets: [baseTicket],
      fetchBookingLiveState: fetchLiveStateMock,
    });

    const { getByTestId, queryByTestId } = render(
      <TicketSupportModal visible={true} ticket={baseTicket} onClose={jest.fn()} />
    );

    await waitFor(() => {
      expect(getByTestId('airline-change-lock-banner')).toBeTruthy();
    });
    expect(queryByTestId('btn-request-cancel-quote')).toBeNull();
  });

  test('RED-PB-MOB-03: Searches Flow B flight change offers, shows ancillary warning, and confirms selected offer', async () => {
    const fetchLiveStateMock = jest.fn().mockResolvedValue({
      bookingId: baseTicket.id,
      postBookingStatus: 'BOOKED',
      availableActions: ['cancel', 'change'],
      voluntaryCancelLocked: false,
      airlineInitiatedChanges: [],
      conditions: {
        refund_before_departure: { allowed: true },
        change_before_departure: { allowed: true, penalty_amount: '0.00', penalty_currency: 'USD' },
      },
    });
    const requestOrderChangeOffersMock = jest.fn().mockResolvedValue({
      changeRequestId: 'ocr_mob_01',
      ancillariesMessage: 'Paid seats and checked bags may not transfer automatically.',
      offers: [
        {
          id: 'oco_mob_even',
          flightNumber: 'ZZ-888',
          departureTime: '2027-07-10T10:30:00Z',
          changeTotalVnd: 0,
          fareDifferenceVnd: 0,
          penaltyTotalVnd: 0,
          newTotalVnd: 3000000,
          nomadixChangeFeeVnd: 0,
          totalPayableVnd: 0,
        },
        {
          id: 'oco_mob_paid',
          flightNumber: 'ZZ-890',
          departureTime: '2027-07-10T15:00:00Z',
          changeTotalVnd: 3375000,
          fareDifferenceVnd: 2700000,
          penaltyTotalVnd: 675000,
          newTotalVnd: 4650000,
          nomadixChangeFeeVnd: 100000,
          totalPayableVnd: 3475000,
        },
      ],
    });
    const confirmOrderChangeOfferMock = jest.fn().mockResolvedValue({
      postBookingStatus: 'CHANGED',
      revisionCount: 1,
    });

    useBookingStore.setState({
      bookedTickets: [baseTicket],
      fetchBookingLiveState: fetchLiveStateMock,
      requestOrderChangeOffers: requestOrderChangeOffersMock,
      confirmOrderChangeOffer: confirmOrderChangeOfferMock,
    });

    const { getByText, getAllByText, getByTestId } = render(
      <TicketSupportModal visible={true} ticket={baseTicket} onClose={jest.fn()} />
    );

    await waitFor(() => {
      expect(getByText('Change Flight')).toBeTruthy();
    });
    await act(async () => {
      fireEvent.press(getByText('Change Flight'));
    });

    fireEvent.changeText(getByTestId('mob-input-change-date'), '2027-07-10');
    await act(async () => {
      fireEvent.press(getByTestId('mob-btn-search-change-offers'));
    });

    expect(requestOrderChangeOffersMock).toHaveBeenCalledWith(baseTicket.id, {
      newDepartureDate: '2027-07-10',
    });

    await waitFor(() => {
      expect(getByText(/Paid seats and checked bags may not transfer automatically/i)).toBeTruthy();
      expect(getByTestId('mob-change-offer-breakdown-oco_mob_paid')).toBeTruthy();
      expect(getAllByText(/Airline Penalty:/i).length).toBeGreaterThanOrEqual(2);
      expect(getAllByText(/New Ticket:/i).length).toBeGreaterThanOrEqual(2);
      expect(getByTestId('mob-btn-confirm-change-oco_mob_even')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('mob-btn-confirm-change-oco_mob_even'));
    });
    expect(confirmOrderChangeOfferMock).toHaveBeenCalledWith(
      baseTicket.id,
      expect.objectContaining({ orderChangeOfferId: 'oco_mob_even' })
    );
  });

  test('RED-PB-MOB-04: Lets traveler respond to Flow C airline-initiated schedule change on mobile', async () => {
    const fetchLiveStateMock = jest.fn().mockResolvedValue({
      bookingId: baseTicket.id,
      postBookingStatus: 'AIRLINE_CHANGE_PENDING',
      availableActions: [],
      voluntaryCancelLocked: true,
      airlineInitiatedChanges: [{ id: 'aic_mob_99' }],
      conditions: { refund_before_departure: null, change_before_departure: null },
    });
    const respondToAirlineChangeMock = jest.fn().mockResolvedValue({
      postBookingStatus: 'CHANGED',
    });

    useBookingStore.setState({
      bookedTickets: [baseTicket],
      fetchBookingLiveState: fetchLiveStateMock,
      respondToAirlineChange: respondToAirlineChangeMock,
    });

    const { getByTestId } = render(
      <TicketSupportModal visible={true} ticket={baseTicket} onClose={jest.fn()} />
    );

    await waitFor(() => {
      expect(getByTestId('mob-btn-accept-airline-change')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('mob-btn-accept-airline-change'));
    });

    expect(respondToAirlineChangeMock).toHaveBeenCalledWith(baseTicket.id, 'aic_mob_99', 'ACCEPT');
  });

  test('RED-PB-MOB-05: bookFlightSandbox forwards issueDuffelOrder, offerId, providerPrice and passengerIds to /bookings/flights', async () => {
    const clientMod = require('../../src/api/client');
    const apiClient = clientMod.default;
    clientMod.setAuthToken?.('tok-mob');
    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValue({
      ticket: { id: 'bk-mob-164', pnr: 'DFMOB1', duffelOrderId: 'ord_mob_real_164', status: 'CONFIRMED' },
    });

    await useBookingStore.getState().bookFlightSandbox(
      {
        id: 'off_mob_duffel_164',
        provider: 'DUFFEL',
        airlineCode: 'ZZ',
        airlineName: 'Duffel Airways',
        flightNumber: 'ZZ-777',
        origin: 'LHR',
        destination: 'JFK',
        departureTime: '2027-07-01T08:00:00Z',
        arrivalTime: '2027-07-01T11:30:00Z',
        durationMinutes: 450,
        stops: 0,
        price: { currency: 'VND', amount: 4500000 },
        providerPrice: { amount: 180, currency: 'USD' },
        fxRateApplied: 25000,
        sliceIds: ['sli_m_1'],
        passengerIds: ['pas_m_1'],
        conditions: {
          refund_before_departure: { allowed: true, penalty_amount: '15.00', penalty_currency: 'USD' },
          change_before_departure: null,
        },
      },
      { fullName: 'Duc Nguyen', email: 'duc@nomadix.app', phone: '+84901234567' },
      null,
      [],
      null,
      'classic',
      { transactionReference: 'NX-MOB-164', cardLast4: '4242' }
    );

    expect(postSpy).toHaveBeenCalledWith(
      '/bookings/flights',
      expect.objectContaining({
        issueDuffelOrder: true,
        offerId: 'off_mob_duffel_164',
        providerAmount: 180,
        providerCurrency: 'USD',
        passengerIds: ['pas_m_1'],
      })
    );
    postSpy.mockRestore();
  });
});
