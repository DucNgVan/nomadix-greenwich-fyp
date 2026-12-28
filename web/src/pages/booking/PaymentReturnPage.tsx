import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, ExternalLink, ShieldCheck } from 'lucide-react';
import apiClient from '../../api/client';
import { PENDING_VNPAY_BOOKING_KEY } from '../../stores/payment.store';
import { BookedHotel, BookedTicket, useBookingStore } from '../../stores/booking.store';
import { useItineraryStore } from '../../stores/itinerary.store';
import { buildLinkedBookingsPayload } from '../../utils/tripBookings';
import { formatVND } from '../../utils/format';
import { formatDisplayMoney, useCurrencyStore } from '../../stores/currency.store';
import { useT } from '../../stores/language.store';

const ALLOWED_MOBILE_RETURN_SCHEMES = /^(nomadix|exp|exps):\/\//i;

interface VerifiedReceipt {
  transactionReference: string;
  bookingType?: string;
  amount?: number;
  currency?: string;
  paymentMethod?: string;
  status?: string;
  paidAt?: string;
  vnpBankCode?: string | null;
  vnpTransactionNo?: string | null;
}

interface PendingBookingPayload {
  kind: 'FLIGHT' | 'HOTEL';
  tripId?: string;
  wizardDraft?: Record<string, unknown>;
  returnPath?: string;
  payload: BookedTicket | BookedHotel;
}

interface PaymentReturnPageProps {
  onMobileRedirect?: (deepLinkUrl: string) => void;
}

export default function PaymentReturnPage({ onMobileRedirect }: PaymentReturnPageProps) {
  const { language } = useT();
  const isVi = language === 'vi';
  useCurrencyStore((s) => s.displayCurrency);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [phase, setPhase] = useState<'loading' | 'relaying' | 'success' | 'error'>('loading');
  const [receipt, setReceipt] = useState<VerifiedReceipt | null>(null);
  const [bookingKind, setBookingKind] = useState<'FLIGHT' | 'HOTEL' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [linkWarning, setLinkWarning] = useState<string>('');
  const [pendingToRetry, setPendingToRetry] = useState<PendingBookingPayload | null>(null);
  const [planReturnPath, setPlanReturnPath] = useState<string>('');
  const [relayTarget, setRelayTarget] = useState<string>('');
  const handledRef = useRef(false);

  const attachPendingBooking = async (
    pending: PendingBookingPayload,
    txRef: string
  ): Promise<boolean> => {
    setLinkWarning('');
    if (pending?.kind === 'FLIGHT' && pending.payload) {
      setBookingKind('FLIGHT');
      const ticketPayload = {
        ...(pending.payload as BookedTicket),
        paymentRef: txRef,
      };
      useBookingStore.getState().recordBookedTicket(ticketPayload);
      useBookingStore.getState().markPlanBookingCompleted({
        kind: 'FLIGHT',
        bookingId: ticketPayload.id,
      });
      if (pending.tripId) {
        const linked = buildLinkedBookingsPayload({ arrivalFlight: ticketPayload });
        if (linked) {
          await useItineraryStore.getState().linkBookingToTrip(pending.tripId, linked);
        }
      }
      if (pending.returnPath) setPlanReturnPath(pending.returnPath);
      return true;
    }
    if (pending?.kind === 'HOTEL' && pending.payload) {
      setBookingKind('HOTEL');
      const hotelPayload = {
        ...(pending.payload as BookedHotel),
        paymentRef: txRef,
      };
      useBookingStore.getState().recordBookedHotel(hotelPayload);
      useBookingStore.getState().markPlanBookingCompleted({
        kind: 'HOTEL',
        bookingId: hotelPayload.id,
      });
      if (pending.tripId) {
        const linked = buildLinkedBookingsPayload({ hotelBooking: hotelPayload });
        if (linked) {
          await useItineraryStore.getState().linkBookingToTrip(pending.tripId, linked);
        }
      }
      if (pending.returnPath) setPlanReturnPath(pending.returnPath);
      return true;
    }
    return false;
  };

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const mobileReturn = searchParams.get('mobileReturn');
    if (mobileReturn && ALLOWED_MOBILE_RETURN_SCHEMES.test(mobileReturn)) {
      const forwarded = new URLSearchParams();
      searchParams.forEach((value, key) => {
        if (key !== 'mobileReturn') {
          forwarded.append(key, value);
        }
      });
      const qs = forwarded.toString();
      const separator = mobileReturn.includes('?') ? '&' : '?';
      const deepLinkUrl = qs ? `${mobileReturn}${separator}${qs}` : mobileReturn;
      setRelayTarget(deepLinkUrl);
      setPhase('relaying');

      if (typeof onMobileRedirect === 'function') {
        onMobileRedirect(deepLinkUrl);
      } else if (typeof window !== 'undefined') {
        window.location.replace(deepLinkUrl);
      }
      return;
    }

    const vnpParams: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      if (key !== 'mobileReturn') {
        vnpParams[key] = value;
      }
    });

    if (!vnpParams.vnp_TxnRef || !vnpParams.vnp_SecureHash) {
      setErrorMessage(
        isVi ? 'Thiếu tham số xác thực VNPay.' : 'Missing VNPay verification parameters.'
      );
      setPhase('error');
      return;
    }

    apiClient
      .post('/payments/vnpay/verify-return', vnpParams)
      .then(async (res: unknown) => {
        const data = res as { receipt?: VerifiedReceipt };
        const verified = data?.receipt || (res as VerifiedReceipt);
        setReceipt(verified);

        // Finalize pending booking durably BEFORE clearing PENDING_VNPAY_BOOKING_KEY
        const rawPending = sessionStorage.getItem(PENDING_VNPAY_BOOKING_KEY);
        if (rawPending) {
          let pending: PendingBookingPayload | null = null;
          try {
            pending = JSON.parse(rawPending) as PendingBookingPayload;
          } catch {
            pending = null;
          }
          if (pending) {
            try {
              await attachPendingBooking(pending, verified.transactionReference);
              sessionStorage.removeItem(PENDING_VNPAY_BOOKING_KEY);
            } catch {
              setPendingToRetry(pending);
              setLinkWarning(
                isVi
                  ? 'Thanh toán thành công, nhưng việc gắn đặt chỗ vào lịch trình gặp lỗi. Vui lòng thử lại.'
                  : 'Payment succeeded, but attaching this booking to your itinerary failed. Please retry.'
              );
            }
          }
        }

        setPhase('success');
      })
      .catch((err: unknown) => {
        const msg =
          (err as { message?: string })?.message ||
          (isVi
            ? 'Không thể xác thực giao dịch VNPay hoặc giao dịch đã bị từ chối.'
            : 'VNPay payment could not be verified or was declined.');
        setErrorMessage(msg);
        setPhase('error');
      });
  }, [searchParams, onMobileRedirect, isVi]);

  return (
    <div className="min-h-screen bg-[#F5F6F2] dark:bg-[#121316] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-[24px] bg-white dark:bg-[#1C1D21] border border-[#E2E8F0] dark:border-[#2A2D35] p-6 text-center space-y-5 shadow-md">
        {phase === 'loading' && (
          <div data-testid="vnpay-return-loading" className="py-8 space-y-3">
            <Loader2 className="w-10 h-10 text-[#0B7A75] animate-spin mx-auto" />
            <h1 className="text-lg font-extrabold text-[#0E1B2C] dark:text-white">
              {isVi ? 'Đang xác thực chữ ký VNPay...' : 'Verifying VNPay Signature...'}
            </h1>
            <p className="text-xs text-slate-500">
              {isVi
                ? 'Đang kiểm tra mã kiểm soát HMAC-SHA512 và xác nhận biên lai giao dịch của bạn.'
                : 'Checking HMAC-SHA512 checksum and confirming your transaction receipt.'}
            </p>
          </div>
        )}

        {phase === 'relaying' && (
          <div data-testid="vnpay-return-relaying" className="py-6 space-y-4">
            <ShieldCheck className="w-11 h-11 text-[#0B7A75] mx-auto" />
            <div>
              <h1 className="text-lg font-extrabold text-[#0E1B2C] dark:text-white">
                {isVi ? 'Đang quay lại ứng dụng Nomadix' : 'Returning to Nomadix Mobile App'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {isVi
                  ? 'Đang hoàn tất xác minh VNPay an toàn trong ứng dụng Nomadix.'
                  : 'Completing secure VNPay verification inside the Nomadix app.'}
              </p>
            </div>
            {relayTarget && (
              <a
                href={relayTarget}
                className="inline-flex items-center justify-center gap-1.5 px-5 h-10 rounded-xl bg-[#0B7A75] text-white text-xs font-extrabold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{isVi ? 'Mở ứng dụng Nomadix' : 'Open Nomadix App'}</span>
              </a>
            )}
          </div>
        )}

        {phase === 'success' && (
          <div data-testid="vnpay-return-success" className="py-3 space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <div>
              <h1 className="text-xl font-black text-[#0E1B2C] dark:text-white">
                {isVi ? 'Đã xác nhận thanh toán!' : 'Payment Confirmed!'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {isVi
                  ? 'Đã xác thực qua chữ ký VNPay HMAC-SHA512 & lưu vào tài khoản Nomadix của bạn.'
                  : 'Verified via VNPay HMAC-SHA512 signature & saved to your Nomadix account.'}
              </p>
            </div>

            {receipt && (
              <div className="rounded-2xl bg-[#0E1B2C] text-white p-4 text-left space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">{isVi ? 'Mã tham chiếu' : 'Reference'}</span>
                  <span className="font-mono font-bold">{receipt.transactionReference}</span>
                </div>
                {receipt.amount !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isVi ? 'Số tiền đã thanh toán' : 'Amount Paid'}</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {formatDisplayMoney(receipt.amount, receipt.currency || 'VND') || formatVND(receipt.amount)}
                    </span>
                  </div>
                )}
                {receipt.vnpBankCode && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isVi ? 'Ngân hàng' : 'Bank'}</span>
                    <span className="font-bold">{receipt.vnpBankCode}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">{isVi ? 'Cổng thanh toán' : 'Gateway'}</span>
                  <span className="font-bold">{receipt.paymentMethod || 'VNPAY'}</span>
                </div>
              </div>
            )}

            {linkWarning && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 space-y-2 text-xs text-amber-800 dark:text-amber-200">
                <div className="font-bold">{linkWarning}</div>
                {pendingToRetry && receipt && (
                  <button
                    type="button"
                    data-testid="vnpay-link-retry-btn"
                    onClick={async () => {
                      try {
                        await attachPendingBooking(pendingToRetry, receipt.transactionReference);
                        sessionStorage.removeItem(PENDING_VNPAY_BOOKING_KEY);
                        setPendingToRetry(null);
                      } catch {
                        // Keep warning visible & key preserved for next retry
                      }
                    }}
                    className="px-4 h-9 rounded-lg bg-[#0B7A75] text-white font-extrabold"
                  >
                    {isVi ? 'Thử gắn lại vào chuyến đi' : 'Retry Attach to Trip'}
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
              {(planReturnPath || useBookingStore.getState().planBookingFlow) && (
                <button
                  type="button"
                  onClick={() => {
                    const flow = useBookingStore.getState().planBookingFlow;
                    navigate(
                      planReturnPath ||
                        (flow?.mode === 'TRIP_DETAIL' && flow.tripId
                          ? `/plan/${encodeURIComponent(flow.tripId)}`
                          : '/plan')
                    );
                  }}
                  className="px-5 h-10 rounded-xl bg-[#0E1B2C] text-white text-xs font-extrabold"
                >
                  {isVi ? 'Quay lại Lịch trình chuyến đi' : 'Return to Trip Plan'}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  navigate(
                    bookingKind === 'HOTEL' || receipt?.bookingType === 'HOTEL'
                      ? '/profile?modal=bookings'
                      : '/profile?modal=tickets'
                  )
                }
                className="px-5 h-10 rounded-xl bg-[#0B7A75] text-white text-xs font-extrabold"
              >
                {bookingKind === 'HOTEL' || receipt?.bookingType === 'HOTEL'
                  ? isVi
                    ? 'Xem đặt phòng của tôi'
                    : 'View My Bookings'
                  : isVi
                  ? 'Xem vé của tôi'
                  : 'View My Tickets'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="px-4 h-10 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs font-bold"
              >
                {isVi ? 'Quay lại Khám phá' : 'Back to Explore'}
              </button>
            </div>
          </div>
        )}

        {phase === 'error' && (
          <div data-testid="vnpay-return-error" className="py-4 space-y-4">
            <XCircle className="w-12 h-12 text-red-500 mx-auto" />
            <div>
              <h1 className="text-lg font-extrabold text-[#0E1B2C] dark:text-white">
                {isVi ? 'Thanh toán chưa hoàn tất' : 'Payment Not Completed'}
              </h1>
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errorMessage}</p>
            </div>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/flights')}
                className="px-4 h-10 rounded-xl bg-[#0E1B2C] text-white text-xs font-extrabold"
              >
                {isVi ? 'Quay lại Vé máy bay' : 'Back to Flights'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/hotels')}
                className="px-4 h-10 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs font-bold"
              >
                {isVi ? 'Quay lại Khách sạn' : 'Back to Hotels'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
