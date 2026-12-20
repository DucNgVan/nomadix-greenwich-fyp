const request = require('supertest');
const app = require('../../src/app');
const { generateAccessToken } = require('../../src/services/token.service');
const normalizerService = require('../../src/services/normalizer.service');
const duffelProvider = require('../../src/providers/duffel.provider');
const paymentProvider = require('../../src/providers/payment.provider');
const paymentRepository = require('../../src/repositories/payment.repository');
const bookingRepository = require('../../src/repositories/booking.repository');
const supportRepository = require('../../src/repositories/support.repository');

describe('TDD RED (TD-164): Automatic Duffel Order Issuance, VNPay/Card Gateway Refund & Hotel Refund Pipeline', () => {
  const userId = `u-td164-${Date.now()}`;
  const userToken = generateAccessToken({
    userId,
    email: 'traveler.td164@nomadix.app',
    fullName: 'Nguyen Van Duc',
    role: 'traveler',
  });
  const adminToken = generateAccessToken({
    userId: 'agent-desk-01',
    email: 'support.desk@nomadix.app',
    fullName: 'Alex Danvers',
    role: 'ADMIN',
  });

  const prevDuffelToken = process.env.DUFFEL_API_TOKEN;
  const prevVnpTmn = process.env.VNPAY_TMN_CODE;
  const prevVnpHash = process.env.VNPAY_HASH_SECRET;

  afterEach(() => {
    jest.restoreAllMocks();
    if (prevDuffelToken === undefined) delete process.env.DUFFEL_API_TOKEN;
    else process.env.DUFFEL_API_TOKEN = prevDuffelToken;

    if (prevVnpTmn === undefined) delete process.env.VNPAY_TMN_CODE;
    else process.env.VNPAY_TMN_CODE = prevVnpTmn;

    if (prevVnpHash === undefined) delete process.env.VNPAY_HASH_SECRET;
    else process.env.VNPAY_HASH_SECRET = prevVnpHash;
  });

  test('RED-TD164-01: Normalizer preserves Duffel metadata & POST /bookings/flights auto-issues real Duffel Order via getOffer + createOrder', async () => {
    process.env.DUFFEL_API_TOKEN = 'duffel_test_td164';

    const normalized = normalizerService.normalizeFlight({
      id: 'off_live_td164_001',
      provider: 'DUFFEL',
      airlineCode: 'ZZ',
      airlineName: 'Duffel Airways',
      flightNumber: 'ZZ-510',
      origin: 'LHR',
      destination: 'JFK',
      departureTime: '2027-07-01T08:00:00Z',
      arrivalTime: '2027-07-01T11:30:00Z',
      durationMinutes: 450,
      stops: 0,
      cabinClass: 'economy',
      conditions: {
        refund_before_departure: { allowed: true, penalty_amount: '25.00', penalty_currency: 'USD' },
        change_before_departure: { allowed: true, penalty_amount: '30.00', penalty_currency: 'USD' },
      },
      sliceIds: ['sli_td164_1'],
      passengerIds: ['pas_td164_1'],
      providerPrice: { amount: 185.5, currency: 'USD' },
      fxRateApplied: 25000,
      price: { currency: 'VND', amount: 4637500 },
    });

    expect(normalized.providerPrice).toEqual({ amount: 185.5, currency: 'USD' });
    expect(normalized.fxRateApplied).toBe(25000);
    expect(normalized.passengerIds).toEqual(['pas_td164_1']);
    expect(normalized.sliceIds).toEqual(['sli_td164_1']);
    expect(normalized.conditions?.refund_before_departure?.allowed).toBe(true);

    // Even when client omits passengerIds/providerAmount (e.g. VNPay return resume),
    // backend fetches live Duffel offer & automatically creates real Duffel order.
    const getOfferSpy = jest.spyOn(duffelProvider, 'getOffer').mockResolvedValue({
      id: 'off_live_td164_001',
      total_amount: '185.50',
      total_currency: 'USD',
      passengers: [{ id: 'pas_fetched_164' }],
      slices: [{ id: 'sli_fetched_164' }],
      conditions: {
        refund_before_departure: { allowed: true, penalty_amount: '25.00', penalty_currency: 'USD' },
        change_before_departure: { allowed: true, penalty_amount: '30.00', penalty_currency: 'USD' },
      },
    });

    const createOrderSpy = jest.spyOn(duffelProvider, 'createOrder').mockResolvedValue({
      id: 'ord_live_issued_164',
      booking_reference: 'DF164Z',
      total_amount: '185.50',
      total_currency: 'USD',
      available_actions: ['cancel', 'change'],
      conditions: {
        refund_before_departure: { allowed: true, penalty_amount: '25.00', penalty_currency: 'USD' },
        change_before_departure: { allowed: true, penalty_amount: '30.00', penalty_currency: 'USD' },
      },
      slices: [{ id: 'sli_fetched_164' }],
      airline_initiated_changes: [],
    });

    const res = await request(app)
      .post('/api/v1/bookings/flights')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        pnr: 'NXTEMP',
        paymentRef: `NX-PAY-TD164-${Date.now()}`,
        totalAmount: 4637500,
        currency: 'VND',
        flight: {
          id: 'off_live_td164_001',
          provider: 'DUFFEL',
          airlineCode: 'ZZ',
          airlineName: 'Duffel Airways',
          flightNumber: 'ZZ-510',
          origin: 'LHR',
          destination: 'JFK',
          departureTime: '2027-07-01T08:00:00Z',
          arrivalTime: '2027-07-01T11:30:00Z',
          durationMinutes: 450,
          stops: 0,
        },
        passengers: [{ fullName: 'Nguyen Van Duc', email: 'traveler.td164@nomadix.app', seat: '14A' }],
      });

    expect(res.status).toBe(201);
    expect(getOfferSpy).toHaveBeenCalledWith('off_live_td164_001');
    expect(createOrderSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        offerId: 'off_live_td164_001',
        amount: '185.50',
        currency: 'USD',
        passengers: [expect.objectContaining({ id: 'pas_fetched_164' })],
      })
    );
    expect(res.body.data.ticket.duffelOrderId).toBe('ord_live_issued_164');
    expect(res.body.data.ticket.pnr).toBe('DF164Z');
  });

  test('RED-TD164-02: Admin COMPLETE_REFUND executes VNPay/Card Gateway Refund API and records gateway settlement on ledger (with graceful sandbox fallback)', async () => {
    process.env.DUFFEL_API_TOKEN = 'duffel_test_td164';
    process.env.VNPAY_TMN_CODE = '6PUN19O7';
    process.env.VNPAY_HASH_SECRET = 'VNPAY_SANDBOX_SECRET_TEST_123456';

    const paymentRef = `NX-VNP-164-${Date.now()}`;
    await paymentRepository.saveReceipt({
      userId,
      transactionReference: paymentRef,
      bookingType: 'FLIGHT',
      paymentMethod: 'VNPAY',
      providerMode: 'LIVE',
      gatewayTransactionId: '14889900',
      amount: 3000000,
      currency: 'VND',
      description: 'Duffel LHR to JFK refund test',
      status: 'PAID',
      paidAt: '2026-12-20T07:00:00Z',
    });

    const { ticket: booking } = await bookingRepository.createFlightBooking(userId, {
      pnr: 'RF164A',
      paymentRef,
      totalAmount: 3000000,
      currency: 'VND',
      provider: 'DUFFEL',
      duffelOrderId: 'ord_ref_164',
      providerAmount: 115,
      providerCurrency: 'USD',
      fxRateApplied: 25000,
      serviceFee: 125000,
      conditionsSnapshot: {
        refund_before_departure: { allowed: true, penalty_amount: '10.00', penalty_currency: 'USD' },
        change_before_departure: null,
      },
      availableActions: ['cancel'],
      flight: {
        id: 'off_ref_164',
        airlineCode: 'ZZ',
        airlineName: 'Duffel Airways',
        flightNumber: 'ZZ-101',
        origin: 'SGN',
        destination: 'HAN',
        departureTime: '2027-07-05T08:00:00Z',
        arrivalTime: '2027-07-05T10:15:00Z',
        durationMinutes: 135,
      },
      passengers: [{ fullName: 'Nguyen Van Duc', email: 'traveler.td164@nomadix.app', seat: '12A' }],
    });

    jest.spyOn(duffelProvider, 'getOrder').mockResolvedValue({
      id: 'ord_ref_164',
      available_actions: ['cancel'],
      conditions: { refund_before_departure: { allowed: true, penalty_amount: '10.00', penalty_currency: 'USD' } },
      airline_initiated_changes: [],
    });
    jest.spyOn(duffelProvider, 'createOrderCancellation').mockResolvedValue({
      id: 'ore_live_164',
      order_id: 'ord_ref_164',
      refund_amount: '105.00',
      refund_currency: 'USD',
      refund_to: 'balance',
      expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    });
    jest.spyOn(duffelProvider, 'confirmOrderCancellation').mockResolvedValue({
      id: 'ore_live_164',
      confirmed_at: new Date().toISOString(),
      refund_amount: '105.00',
      refund_currency: 'USD',
      refund_to: 'balance',
    });

    const refundGatewaySpy = jest
      .spyOn(paymentProvider, 'refundGatewayTransaction')
      .mockResolvedValue({
        dispatched: true,
        gateway: 'VNPAY',
        status: 'DISPATCHED_TO_GATEWAY',
        refundTransactionId: 'VNP-RF-998877',
        responseCode: '00',
        message: 'Refund accepted by VNPay Sandbox',
      });

    // Step 1-2 Customer cancels on Duffel
    const qRes = await request(app)
      .post(`/api/v1/bookings/${booking.id}/cancellations/quote`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(qRes.status).toBe(200);

    const cRes = await request(app)
      .post(`/api/v1/bookings/${booking.id}/cancellations/ore_live_164/confirm`)
      .set('Authorization', `Bearer ${userToken}`)
      .set('Idempotency-Key', `idem-164-${Date.now()}`)
      .send({ acknowledgedPolicy: true });
    expect(cRes.status).toBe(200);

    // Step 3 Admin reconciles COMPLETE_REFUND -> executes gateway refund too
    const recRes = await request(app)
      .post(`/api/v1/support/admin/bookings/${booking.id}/reconcile`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        action: 'COMPLETE_REFUND',
        refundAmountVnd: 2500000,
        note: 'Duffel balance settled, disburse to VNPay customer',
      });

    expect(recRes.status).toBe(200);
    expect(refundGatewaySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentMethod: 'VNPAY',
        transactionReference: paymentRef,
        refundAmountVnd: 2500000,
      })
    );
    expect(recRes.body.data.booking.postBookingStatus).toBe('REFUNDED');
    expect(recRes.body.data.gatewayRefund?.refundTransactionId).toBe('VNP-RF-998877');
    expect(recRes.body.data.gatewayRefund?.status).toBe('DISPATCHED_TO_GATEWAY');

    const receiptAfter = await paymentRepository.findReceiptByRef(paymentRef);
    expect(receiptAfter.status).toBe('REFUNDED');
  });

  test('RED-TD164-03: Hotel booking supports user cancel/refund request and Admin reconciliation to REFUNDED', async () => {
    const { stay } = await bookingRepository.createHotelBooking(userId, {
      voucherCode: `HTL-164-${Date.now().toString().slice(-4)}`,
      paymentRef: `NX-PAY-HTL-${Date.now()}`,
      checkIn: '2027-08-01',
      checkOut: '2027-08-04',
      guests: 2,
      rooms: 1,
      totalAmount: 4200000,
      currency: 'VND',
      hotel: {
        id: 'htl_nuitee_164',
        name: 'Sala Danang Beach Hotel',
        city: 'Da Nang',
      },
    });

    const reqRes = await request(app)
      .post(`/api/v1/bookings/${stay.id}/manual-request`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        requestType: 'HOTEL_REFUND_REQUEST',
        details: 'Change of travel plans, please cancel free-cancellation room.',
      });

    expect(reqRes.status).toBe(201);
    expect(reqRes.body.data.ticketId).toBeTruthy();

    const recRes = await request(app)
      .post(`/api/v1/support/admin/bookings/${stay.id}/reconcile`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        action: 'COMPLETE_REFUND',
        refundAmountVnd: 4200000,
        note: 'Nuitée property confirmed free cancellation',
      });

    expect(recRes.status).toBe(200);
    expect(recRes.body.data.booking.postBookingStatus).toBe('REFUNDED');

    const ticket = await supportRepository.findTicketById(reqRes.body.data.ticketId);
    expect(ticket?.bookingRef).toBe(stay.voucherCode);
  });

  test('RED-TD164-04: paymentProvider.refundGatewayTransaction signs VNPay 2.1.0 HMAC-SHA512 refund payload and falls back safely when Sandbox declines', async () => {
    process.env.VNPAY_TMN_CODE = '6PUN19O7';
    process.env.VNPAY_HASH_SECRET = 'VNPAY_SANDBOX_SECRET_TEST_123456';

    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        vnp_ResponseCode: '99',
        vnp_Message: 'Sandbox refund requires merchant activation',
      }),
    });

    const fallback = await paymentProvider.refundGatewayTransaction({
      paymentMethod: 'VNPAY',
      transactionReference: 'NX-VNP-SIGN-164',
      gatewayTransactionId: '14998811',
      amountVnd: 3000000,
      refundAmountVnd: 2500000,
      paidAt: '2026-12-20T07:00:00Z',
      createdBy: 'Alex Danvers',
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [calledUrl, init] = fetchSpy.mock.calls[0];
    expect(calledUrl).toContain('/merchant_webapi/api/transaction');
    const sent = JSON.parse(init.body);
    expect(sent.vnp_Command).toBe('refund');
    expect(sent.vnp_Version).toBe('2.1.0');
    expect(sent.vnp_TransactionType).toBe('03'); // Partial refund (2.5M < 3.0M)
    expect(sent.vnp_Amount).toBe(250000000);
    expect(sent.vnp_SecureHash).toMatch(/^[0-9a-f]{128}$/i);

    expect(fallback.dispatched).toBe(false);
    expect(fallback.status).toBe('MANUAL_GATEWAY_FALLBACK');
    expect(fallback.responseCode).toBe('99');
  });
});
