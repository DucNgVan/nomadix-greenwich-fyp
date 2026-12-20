const bookingRepository = require('../repositories/booking.repository');
const duffelProvider = require('../providers/duffel.provider');

class UserBookingService {
  async listUserBookings(userId) {
    return bookingRepository.listUserBookings(userId);
  }

  async createFlightBooking(userId, payload = {}) {
    if (!payload || typeof payload !== 'object') {
      const err = new Error('Flight booking payload is required');
      err.code = 'INVALID_BOOKING_PAYLOAD';
      err.statusCode = 400;
      throw err;
    }

    let enrichedPayload = { ...payload };
    const offerId = String(payload.offerId || payload.flight?.id || '').trim();
    const isDuffelOffer =
      offerId.startsWith('off_') &&
      (payload.provider === 'DUFFEL' ||
        payload.flight?.provider === 'DUFFEL' ||
        payload.issueDuffelOrder === true);
    const shouldIssueDuffel =
      isDuffelOffer &&
      !payload.duffelOrderId &&
      payload.issueDuffelOrder !== false &&
      Boolean(process.env.DUFFEL_API_TOKEN);

    if (shouldIssueDuffel) {
      try {
        let providerAmount =
          payload.providerAmount ?? payload.flight?.providerPrice?.amount ?? null;
        let providerCurrency =
          payload.providerCurrency || payload.flight?.providerPrice?.currency || 'USD';
        let resolvedPassengerIds = Array.isArray(payload.passengerIds) && payload.passengerIds.length > 0
          ? payload.passengerIds
          : Array.isArray(payload.flight?.passengerIds)
          ? payload.flight.passengerIds
          : [];
        let resolvedSliceIds = Array.isArray(payload.sliceIds) && payload.sliceIds.length > 0
          ? payload.sliceIds
          : Array.isArray(payload.flight?.sliceIds)
          ? payload.flight.sliceIds
          : [];
        let resolvedConditions = payload.conditionsSnapshot || payload.flight?.conditions || null;

        // If client omitted live offer amounts or passenger IDs (e.g. after VNPay redirect),
        // fetch live offer details directly from Duffel before issuing order.
        if (!providerAmount || resolvedPassengerIds.length === 0) {
          const liveOffer = await duffelProvider.getOffer(offerId);
          if (liveOffer) {
            if (!providerAmount && liveOffer.total_amount) {
              providerAmount = liveOffer.total_amount;
              providerCurrency = liveOffer.total_currency || providerCurrency;
            }
            if (resolvedPassengerIds.length === 0 && Array.isArray(liveOffer.passengers)) {
              resolvedPassengerIds = liveOffer.passengers.map((p) => p && p.id).filter(Boolean);
            }
            if (resolvedSliceIds.length === 0 && Array.isArray(liveOffer.slices)) {
              resolvedSliceIds = liveOffer.slices.map((s) => s && s.id).filter(Boolean);
            }
            if (!resolvedConditions && liveOffer.conditions) {
              resolvedConditions = liveOffer.conditions;
            }
          }
        }

        const rawPassengers =
          Array.isArray(payload.passengers) && payload.passengers.length > 0
            ? payload.passengers
            : [{ fullName: 'Nomadix Traveler', email: payload.contactEmail || 'traveler@nomadix.app' }];

        const duffelPax = rawPassengers.map((p, idx) => {
          const parts = String(p.fullName || 'Nomadix Traveler').trim().split(/\s+/);
          const givenName = parts.slice(0, -1).join(' ') || parts[0] || 'Nomadix';
          const familyName = parts.length > 1 ? parts[parts.length - 1] : parts[0] || 'Traveler';
          const rawTitle = String(p.title || 'mr').toLowerCase().replace(/\./g, '');
          const safeTitle = ['mr', 'ms', 'mrs', 'miss', 'dr'].includes(rawTitle) ? rawTitle : 'mr';
          const rawDob = String(p.dob || '').trim();
          const safeDob = /^\d{4}-\d{2}-\d{2}$/.test(rawDob) ? rawDob : '1996-01-15';
          const rawPhone = String(p.phone || payload.contactPhone || '').trim();
          const safePhone = /^\+\d{8,15}$/.test(rawPhone) ? rawPhone : '+84901234567';

          return {
            id: p.duffelPassengerId || resolvedPassengerIds[idx] || `pas_${idx}`,
            given_name: givenName,
            family_name: familyName,
            born_on: safeDob,
            gender: safeTitle === 'ms' || safeTitle === 'mrs' || safeTitle === 'miss' ? 'f' : 'm',
            title: safeTitle,
            email: p.email || payload.contactEmail || 'traveler@nomadix.app',
            phone_number: safePhone,
          };
        });

        const paxToSend =
          resolvedPassengerIds.length > 0
            ? resolvedPassengerIds.map((pid, idx) => ({
                ...(duffelPax[idx] || duffelPax[0]),
                id: pid,
              }))
            : duffelPax;

        if (providerAmount && paxToSend.length > 0) {
          const order = await duffelProvider.createOrder({
            offerId,
            amount: String(providerAmount),
            currency: providerCurrency,
            passengers: paxToSend,
          });
          if (order?.id) {
            enrichedPayload = {
              ...enrichedPayload,
              provider: 'DUFFEL',
              duffelOrderId: order.id,
              pnr: order.booking_reference || enrichedPayload.pnr,
              conditionsSnapshot: order.conditions ?? resolvedConditions,
              availableActions: Array.isArray(order.available_actions)
                ? order.available_actions
                : enrichedPayload.availableActions,
              airlineInitiatedChanges: Array.isArray(order.airline_initiated_changes)
                ? order.airline_initiated_changes
                : [],
              sliceIds: Array.isArray(order.slices)
                ? order.slices.map((s) => s.id).filter(Boolean)
                : resolvedSliceIds,
              providerAmount: parseFloat(order.total_amount) || Number(providerAmount),
              providerCurrency: order.total_currency || providerCurrency,
            };
          }
        }
      } catch (err) {
        if (process.env.NODE_ENV !== 'test') {
          console.warn('[UserBookingService] Live Duffel order issuance skipped:', err.message);
        }
      }
    }

    return bookingRepository.createFlightBooking(userId, enrichedPayload);
  }

  async createHotelBooking(userId, payload = {}) {
    if (!payload || typeof payload !== 'object') {
      const err = new Error('Hotel booking payload is required');
      err.code = 'INVALID_BOOKING_PAYLOAD';
      err.statusCode = 400;
      throw err;
    }
    return bookingRepository.createHotelBooking(userId, payload);
  }

  async updateBookingStatus(userId, bookingId, status) {
    return bookingRepository.updateBookingStatus(userId, bookingId, status);
  }
}

module.exports = new UserBookingService();
