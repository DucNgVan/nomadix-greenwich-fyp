const crypto = require('crypto');

const ZERO_DECIMAL_CURRENCIES = new Set(['VND', 'JPY', 'KRW']);

/**
 * Formats timestamp strictly in Vietnam Time (UTC+7) required by VNPay v2.1.0,
 * even when backend runs in UTC on Render / Docker.
 */
function formatVnpDate(date = new Date(), addMinutes = 0) {
  const vnTime = new Date(date.getTime() + 7 * 60 * 60 * 1000 + addMinutes * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return (
    vnTime.getUTCFullYear() +
    pad(vnTime.getUTCMonth() + 1) +
    pad(vnTime.getUTCDate()) +
    pad(vnTime.getUTCHours()) +
    pad(vnTime.getUTCMinutes()) +
    pad(vnTime.getUTCSeconds())
  );
}

function sanitizeVnpOrderInfo(description = 'Nomadix Travel Booking') {
  const ascii = String(description || 'Nomadix Travel Booking')
    .replace(/→|->/g, ' to ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s\-_.:/()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (ascii || 'Nomadix Travel Booking').slice(0, 200);
}

function sanitizeVnpIp(rawIp = '') {
  const candidate = String(rawIp || '').split(',')[0].trim().replace(/^::ffff:/i, '');
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(candidate)) {
    return candidate;
  }
  return '127.0.0.1';
}

function buildVnpaySignData(params = {}) {
  const sortedKeys = Object.keys(params)
    .filter(
      (k) =>
        k.startsWith('vnp_') &&
        k !== 'vnp_SecureHash' &&
        k !== 'vnp_SecureHashType' &&
        params[k] !== undefined &&
        params[k] !== null &&
        String(params[k]) !== ''
    )
    .sort();
  return sortedKeys
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k])).replace(/%20/g, '+')}`)
    .join('&');
}

function signVnpayParams(params, hashSecret) {
  const signData = buildVnpaySignData(params);
  return {
    signData,
    secureHash: crypto
      .createHmac('sha512', String(hashSecret || '').trim())
      .update(Buffer.from(signData, 'utf-8'))
      .digest('hex'),
  };
}

class PaymentProvider {
  isStripeLive() {
    return Boolean(process.env.STRIPE_SECRET_KEY);
  }

  isVnpayLive() {
    return Boolean(process.env.VNPAY_TMN_CODE && process.env.VNPAY_HASH_SECRET);
  }

  isMomoLive() {
    return Boolean(
      process.env.MOMO_PARTNER_CODE &&
        process.env.MOMO_ACCESS_KEY &&
        process.env.MOMO_SECRET_KEY
    );
  }

  getCapabilities() {
    return {
      gateways: {
        STRIPE: {
          mode: this.isStripeLive() ? 'LIVE' : 'SANDBOX',
          webhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
        },
        CREDIT_CARD: {
          mode: this.isStripeLive() ? 'LIVE' : 'SANDBOX',
          tokenizedOnly: true,
        },
        VNPAY: {
          mode: this.isVnpayLive() ? 'LIVE' : 'SANDBOX',
          signatureAlgorithm: 'HMAC-SHA512',
        },
        MOMO: {
          mode: this.isMomoLive() ? 'LIVE' : 'SANDBOX',
          signatureAlgorithm: 'HMAC-SHA256',
        },
      },
    };
  }

  async createGatewayIntent({
    paymentMethod,
    amount,
    currency = 'VND',
    transactionReference,
    description = 'Nomadix Travel Booking',
    returnUrl = null,
    ipAddress = '127.0.0.1',
    locale = 'vn',
    bankCode = null,
  }) {
    const method = String(paymentMethod || 'STRIPE').toUpperCase();
    const curr = String(currency || 'VND').toUpperCase();
    const defaultWebOrigin = String(process.env.WEB_APP_URL || 'https://nomadix-web.onrender.com')
      .trim()
      .replace(/\/+$/, '');
    const resolvedReturnUrl = String(
      returnUrl || process.env.PAYMENT_RETURN_URL || `${defaultWebOrigin}/payment/return`
    ).trim();

    if ((method === 'STRIPE' || method === 'CREDIT_CARD') && this.isStripeLive()) {
      const stripeAmount = ZERO_DECIMAL_CURRENCIES.has(curr)
        ? Math.round(Number(amount))
        : Math.round(Number(amount) * 100);
      const bodyParams = new URLSearchParams({
        amount: String(stripeAmount),
        currency: curr.toLowerCase(),
        description,
        'metadata[transactionReference]': transactionReference,
      });

      const response = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: bodyParams.toString(),
      });

      if (!response.ok) {
        const text = typeof response.text === 'function' ? await response.text() : '';
        throw new Error(`Stripe PaymentIntent failed (${response.status}): ${text}`);
      }

      const data = await response.json();
      return {
        providerMode: 'LIVE',
        gatewayTransactionId: data.id,
        clientSecret: data.client_secret,
        checkoutUrl: null,
      };
    }

    if (method === 'VNPAY' && this.isVnpayLive()) {
      const baseUrl =
        process.env.VNPAY_URL || 'https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html';
      const now = new Date();
      const vnpLocale = String(locale || '').toLowerCase() === 'en' ? 'en' : 'vn';
      const vnpParams = {
        vnp_Version: '2.1.0',
        vnp_Command: 'pay',
        vnp_TmnCode: String(process.env.VNPAY_TMN_CODE).trim(),
        vnp_Amount: String(Math.round(Number(amount) * 100)),
        vnp_CurrCode: 'VND',
        vnp_TxnRef: transactionReference,
        vnp_OrderInfo: sanitizeVnpOrderInfo(description),
        vnp_OrderType: 'other',
        vnp_Locale: vnpLocale,
        vnp_ReturnUrl: resolvedReturnUrl,
        vnp_IpAddr: sanitizeVnpIp(ipAddress),
        vnp_CreateDate: formatVnpDate(now, 0),
        vnp_ExpireDate: formatVnpDate(now, 15),
      };
      if (bankCode && String(bankCode).trim()) {
        vnpParams.vnp_BankCode = String(bankCode).trim().toUpperCase();
      }

      const { signData, secureHash } = signVnpayParams(vnpParams, process.env.VNPAY_HASH_SECRET);

      return {
        providerMode: 'LIVE',
        gatewayTransactionId: transactionReference,
        clientSecret: null,
        checkoutUrl: `${baseUrl}?${signData}&vnp_SecureHash=${secureHash}`,
      };
    }

    if (method === 'MOMO' && this.isMomoLive()) {
      const partnerCode = process.env.MOMO_PARTNER_CODE;
      const accessKey = process.env.MOMO_ACCESS_KEY;
      const secretKey = process.env.MOMO_SECRET_KEY;
      const endpoint =
        process.env.MOMO_API_URL || 'https://test-payment.momo.vn/v2/gateway/api/create';
      const ipnUrl = process.env.MOMO_IPN_URL || 'https://nomadix.app/api/v1/payments/webhook';
      const requestType = 'captureWallet';
      const extraData = '';
      const momoAmount = String(Math.round(Number(amount)));

      const rawSignature = [
        `accessKey=${accessKey}`,
        `amount=${momoAmount}`,
        `extraData=${extraData}`,
        `ipnUrl=${ipnUrl}`,
        `orderId=${transactionReference}`,
        `orderInfo=${description}`,
        `partnerCode=${partnerCode}`,
        `redirectUrl=${resolvedReturnUrl}`,
        `requestId=${transactionReference}`,
        `requestType=${requestType}`,
      ].join('&');

      const signature = crypto
        .createHmac('sha256', secretKey)
        .update(rawSignature)
        .digest('hex');

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerCode,
          accessKey,
          requestId: transactionReference,
          amount: momoAmount,
          orderId: transactionReference,
          orderInfo: description,
          redirectUrl: resolvedReturnUrl,
          ipnUrl,
          extraData,
          requestType,
          signature,
          lang: 'en',
        }),
      });

      if (!response.ok) {
        const text = typeof response.text === 'function' ? await response.text() : '';
        throw new Error(`MoMo gateway failed (${response.status}): ${text}`);
      }

      const data = await response.json();
      return {
        providerMode: 'LIVE',
        gatewayTransactionId: data.requestId || transactionReference,
        clientSecret: null,
        checkoutUrl:
          data.payUrl || `https://pay.nomadix.app/gateway/momo/${transactionReference}`,
      };
    }

    return {
      providerMode: 'SANDBOX',
      gatewayTransactionId: transactionReference,
      clientSecret: `pi_${crypto.randomBytes(12).toString('hex')}_secret_${crypto.randomBytes(8).toString('hex')}`,
      checkoutUrl:
        method === 'VNPAY' || method === 'MOMO'
          ? `https://pay.nomadix.app/gateway/${method.toLowerCase()}/${transactionReference}`
          : null,
    };
  }

  verifyVnpayParams(queryParams = {}) {
    const secret = String(process.env.VNPAY_HASH_SECRET || '').trim();
    const receivedHash = String(queryParams.vnp_SecureHash || '').trim().toLowerCase();
    if (!secret || !receivedHash) return false;

    const { secureHash } = signVnpayParams(queryParams, secret);
    const sigBuf = Buffer.from(receivedHash, 'utf8');
    const expBuf = Buffer.from(secureHash.toLowerCase(), 'utf8');
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  }

  verifyWebhookSignature({ provider = 'STRIPE', payload, signature }) {
    const normalized = String(provider || 'STRIPE').toUpperCase();
    const secretMap = {
      STRIPE: process.env.STRIPE_WEBHOOK_SECRET || process.env.PAYMENT_WEBHOOK_SECRET,
      VNPAY: process.env.VNPAY_HASH_SECRET || process.env.PAYMENT_WEBHOOK_SECRET,
      MOMO: process.env.MOMO_SECRET_KEY || process.env.PAYMENT_WEBHOOK_SECRET,
    };
    const secret = secretMap[normalized] || process.env.PAYMENT_WEBHOOK_SECRET;
    if (!secret || !signature) return false;

    const rawBody = typeof payload === 'string' ? payload : JSON.stringify(payload || {});
    const algo = normalized === 'VNPAY' ? 'sha512' : 'sha256';
    const expected = crypto.createHmac(algo, secret).update(rawBody).digest('hex');

    const sigBuf = Buffer.from(String(signature).trim(), 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  }

  /**
   * Dispatch refund back to original payment gateway (VNPay 2.1.0 merchant_webapi refund or Card/MoMo sandbox).
   * Falls back cleanly to MANUAL_GATEWAY_FALLBACK if VNPay Sandbox account lacks automated refund activation.
   */
  async refundGatewayTransaction({
    paymentMethod = 'CREDIT_CARD',
    transactionReference,
    gatewayTransactionId = null,
    amountVnd = 0,
    refundAmountVnd = 0,
    paidAt = null,
    createdBy = 'Nomadix Back-Office',
    ipAddress = '127.0.0.1',
    orderInfo = null,
  } = {}) {
    const method = String(paymentMethod || 'CREDIT_CARD').toUpperCase();
    const safeRefundVnd = Math.max(0, Math.round(Number(refundAmountVnd || amountVnd || 0)));

    if (!transactionReference || safeRefundVnd <= 0) {
      return {
        dispatched: false,
        gateway: method,
        status: 'SKIPPED_ZERO_OR_NO_REF',
        refundTransactionId: null,
        responseCode: 'SKIPPED',
        message: 'No positive gateway refund amount or reference.',
      };
    }

    if (method === 'VNPAY' && this.isVnpayLive()) {
      const tmnCode = String(process.env.VNPAY_TMN_CODE || '').trim();
      const hashSecret = String(process.env.VNPAY_HASH_SECRET || '').trim();
      const refundApiUrl =
        process.env.VNPAY_API_URL || 'https://sandbox.vnpayment.vn/merchant_webapi/api/transaction';
      const vnpRequestId = `RF${Date.now()}${crypto.randomBytes(3).toString('hex')}`.slice(0, 32);
      const vnpVersion = '2.1.0';
      const vnpCommand = 'refund';
      const vnpTxnType = Number(amountVnd) > 0 && safeRefundVnd < Math.round(Number(amountVnd)) ? '03' : '02';
      const vnpTxnRef = String(transactionReference).slice(0, 100);
      const vnpAmount = String(safeRefundVnd * 100);
      const vnpTxnNo = gatewayTransactionId ? String(gatewayTransactionId).replace(/\D/g, '') : '';
      const origDateObj = paidAt ? new Date(paidAt) : new Date();
      const vnpTxnDate = formatVnpDate(Number.isNaN(origDateObj.getTime()) ? new Date() : origDateObj, 0);
      const vnpCreateDate = formatVnpDate(new Date(), 0);
      const vnpCreateBy = sanitizeVnpOrderInfo(createdBy || 'NomadixAdmin').slice(0, 40) || 'NomadixAdmin';
      const vnpIpAddr = sanitizeVnpIp(ipAddress);
      const vnpOrderInfo = sanitizeVnpOrderInfo(orderInfo || `Refund booking ${vnpTxnRef}`);

      // VNPay 2.1.0 merchant_webapi strictly signs fields in fixed pipe-delimited positional order
      const signData = [
        vnpRequestId,
        vnpVersion,
        vnpCommand,
        tmnCode,
        vnpTxnType,
        vnpTxnRef,
        vnpAmount,
        vnpTxnNo,
        vnpTxnDate,
        vnpCreateBy,
        vnpCreateDate,
        vnpIpAddr,
        vnpOrderInfo,
      ].join('|');

      const vnpSecureHash = crypto
        .createHmac('sha512', hashSecret)
        .update(Buffer.from(signData, 'utf-8'))
        .digest('hex');

      const bodyPayload = {
        vnp_RequestId: vnpRequestId,
        vnp_Version: vnpVersion,
        vnp_Command: vnpCommand,
        vnp_TmnCode: tmnCode,
        vnp_TransactionType: vnpTxnType,
        vnp_TxnRef: vnpTxnRef,
        vnp_Amount: Number(vnpAmount),
        vnp_TransactionNo: vnpTxnNo,
        vnp_TransactionDate: vnpTxnDate,
        vnp_CreateBy: vnpCreateBy,
        vnp_CreateDate: vnpCreateDate,
        vnp_IpAddr: vnpIpAddr,
        vnp_OrderInfo: vnpOrderInfo,
        vnp_SecureHash: vnpSecureHash,
      };

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const res = await fetch(refundApiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(bodyPayload),
          signal: controller.signal,
        });
        clearTimeout(timer);
        const data = await res.json().catch(() => ({}));
        const rspCode = String(data?.vnp_ResponseCode || res.status || '');
        if (res.ok && rspCode === '00') {
          return {
            dispatched: true,
            gateway: 'VNPAY',
            status: 'DISPATCHED_TO_GATEWAY',
            refundTransactionId: data.vnp_TransactionNo || vnpRequestId,
            responseCode: rspCode,
            message: data.vnp_Message || 'Refund accepted by VNPay gateway',
          };
        }

        if (process.env.NODE_ENV !== 'test') {
          console.warn(
            `[VNPay] Refund sandbox response (${rspCode}): ${data?.vnp_Message || 'Manual disbursement required'}`
          );
        }
        return {
          dispatched: false,
          gateway: 'VNPAY',
          status: 'MANUAL_GATEWAY_FALLBACK',
          refundTransactionId: null,
          responseCode: rspCode || 'ERR',
          message:
            data?.vnp_Message ||
            'VNPay Sandbox declined automatic refund API; Finance team must finalize payout in VNPay Portal.',
        };
      } catch (err) {
        clearTimeout(timer);
        return {
          dispatched: false,
          gateway: 'VNPAY',
          status: 'MANUAL_GATEWAY_FALLBACK',
          refundTransactionId: null,
          responseCode: 'NETWORK_ERROR',
          message: err.message || 'VNPay refund API unreachable',
        };
      }
    }

    // Credit Card / MoMo / Stripe Sandbox simulated settlement
    const simId = `RF-${method.slice(0, 3)}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    return {
      dispatched: true,
      gateway: method,
      status: 'DISPATCHED_TO_GATEWAY',
      refundTransactionId: simId,
      responseCode: '00',
      message: `Sandbox refund dispatched via ${method}`,
    };
  }
}

module.exports = new PaymentProvider();
