import React, { useEffect, useState } from 'react';
import {
  X,
  Plane,
  Building2,
  CreditCard,
  ShieldCheck,
  Loader2,
  Coffee,
  MapPin,
  Search,
} from 'lucide-react';
import {
  BookedHotel,
  BookedTicket,
  UnifiedFlight,
  UnifiedHotel,
  useBookingStore,
} from '../../stores/booking.store';
import { PENDING_VNPAY_BOOKING_KEY, usePaymentStore } from '../../stores/payment.store';
import { useAuthStore } from '../../stores/auth.store';
import { resolveCityIataCode } from '../../utils/tripBookings';
import { formatDisplayMoney, useCurrencyStore } from '../../stores/currency.store';
import { useT } from '../../stores/language.store';

interface InPlanQuickBookModalProps {
  visible: boolean;
  initialKind: 'FLIGHT' | 'HOTEL';
  destinationCity: string;
  countryCode?: string;
  lat?: number;
  lng?: number;
  originIata?: string;
  startDate: string;
  endDate: string;
  passengers?: number;
  tripId?: string;
  wizardDraft?: Record<string, unknown>;
  onClose: () => void;
  onBookedFlight?: (ticket: BookedTicket) => void;
  onBookedHotel?: (hotel: BookedHotel) => void;
}

function formatQuoteAmount(amount: number, currency = 'VND', targetOverride?: string): string {
  return formatDisplayMoney(amount, currency, targetOverride);
}

export default function InPlanQuickBookModal({
  visible,
  initialKind,
  destinationCity,
  countryCode,
  lat,
  lng,
  originIata = 'SGN',
  startDate,
  endDate,
  passengers = 1,
  tripId,
  wizardDraft,
  onClose,
  onBookedFlight,
  onBookedHotel,
}: InPlanQuickBookModalProps) {
  const displayCurrency = useCurrencyStore((s) => s.displayCurrency);
  void displayCurrency;
  const { t, language } = useT();
  const isVi = language === 'vi';
  const authUser = useAuthStore((s) => s.user);
  const {
    flights = [],
    hotels = [],
    isLoadingFlights,
    isLoadingHotels,
    searchFlights,
    searchHotels,
    recordBookedTicket,
    recordBookedHotel,
  } = useBookingStore();
  const {
    cards = [],
    isProcessing,
    fetchCards,
    addCard,
    processCheckoutPayment,
  } = usePaymentStore();

  const [kind, setKind] = useState<'FLIGHT' | 'HOTEL'>(initialKind);
  const [selectedOrigin, setSelectedOrigin] = useState(originIata || 'SGN');
  const [localFlights, setLocalFlights] = useState<UnifiedFlight[]>([]);
  const [localHotels, setLocalHotels] = useState<UnifiedHotel[]>([]);
  const [selectedFlight, setSelectedFlight] = useState<UnifiedFlight | null>(null);
  const [selectedHotel, setSelectedHotel] = useState<UnifiedHotel | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'STRIPE' | 'VNPAY'>('STRIPE');
  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [quickCardNumber, setQuickCardNumber] = useState('');
  const [quickCardHolder, setQuickCardHolder] = useState('');
  const [quickCardExpiry, setQuickCardExpiry] = useState('12/28');
  const [payError, setPayError] = useState<string | null>(null);

  const destIata = resolveCityIataCode(destinationCity);
  const nights = Math.max(
    1,
    Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000) || 1
  );

  useEffect(() => {
    if (!visible) return;
    setKind(initialKind);
    setSelectedOrigin(originIata || 'SGN');
    setSelectedFlight(null);
    setSelectedHotel(null);
    setPayError(null);
    const defCard = cards.find((c) => c.isDefault) || cards[0];
    setSelectedCardId(defCard?.id || '');
    if (cards.length === 0) {
      fetchCards?.();
    }
  }, [visible, initialKind, originIata]);

  useEffect(() => {
    if (!visible) return;
    const defCard = cards.find((c) => c.isDefault) || cards[0];
    if (defCard && !selectedCardId) {
      setSelectedCardId(defCard.id);
    }
  }, [visible, cards]);

  const runSearch = async (targetKind = kind, orig = selectedOrigin) => {
    setPayError(null);
    if (targetKind === 'FLIGHT') {
      const res = await searchFlights?.({
        origin: orig || 'SGN',
        destination: destIata,
        departureDate: startDate,
        passengers: Math.max(1, passengers),
      });
      if (Array.isArray(res) && res.length > 0) {
        setLocalFlights(res);
      }
    } else {
      const res = await searchHotels?.({
        city: destinationCity || 'Da Nang',
        ...(countryCode ? { countryCode } : {}),
        ...(typeof lat === 'number' ? { lat } : {}),
        ...(typeof lng === 'number' ? { lng } : {}),
        checkIn: startDate,
        checkOut: endDate,
        guests: Math.max(1, passengers),
        rooms: 1,
      });
      if (Array.isArray(res) && res.length > 0) {
        setLocalHotels(res);
      }
    }
  };

  useEffect(() => {
    if (!visible) return;
    runSearch(kind, selectedOrigin);
  }, [visible, kind, destinationCity, startDate, endDate]);

  if (!visible) return null;

  const displayFlights = flights.length > 0 ? flights : localFlights;
  const displayHotels = hotels.length > 0 ? hotels : localHotels;

  const flightTotal = selectedFlight
    ? Number(selectedFlight.price?.amount || 0) * Math.max(1, passengers)
    : 0;
  const hotelTotal = selectedHotel ? Number(selectedHotel.pricePerNight || 0) * nights : 0;

  const handleConfirmPay = async () => {
    setPayError(null);
    let chosenCard = cards.find((c) => c.id === selectedCardId) || cards[0];
    if (paymentMethod === 'STRIPE' && !chosenCard) {
      if (quickCardNumber.replace(/\D/g, '').length >= 12) {
        chosenCard = addCard({
          number: quickCardNumber,
          holderName: quickCardHolder || authUser?.fullName || (isVi ? 'Du khách' : 'Traveler'),
          expiry: quickCardExpiry || '12/28',
        });
      } else {
        setPayError(
          isVi
            ? 'Vui lòng chọn hoặc nhập thẻ để hoàn tất thanh toán.'
            : 'Please select or enter a card to complete checkout.'
        );
        return;
      }
    }

    try {
      if (kind === 'FLIGHT' && selectedFlight) {
        const payRes = await processCheckoutPayment({
          bookingType: 'FLIGHT',
          amount: flightTotal,
          currency: selectedFlight.price?.currency || 'VND',
          paymentMethod,
          cardLast4: paymentMethod === 'VNPAY' ? undefined : chosenCard?.last4,
          description: `${selectedFlight.airlineName} ${selectedFlight.origin} to ${selectedFlight.destination}`,
        });

        const ticketDraft: BookedTicket = {
          id: `tkt-qb-${Date.now()}`,
          pnr: `NX${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          flight: selectedFlight,
          passengers: [
            {
              fullName: authUser?.fullName || (isVi ? 'Du khách' : 'Traveler'),
              email: authUser?.email,
              seat: '12A',
            },
          ],
          totalAmount: flightTotal,
          paymentRef: payRes.transactionReference,
          cardLast4: paymentMethod === 'VNPAY' ? undefined : chosenCard?.last4,
          bookedAt: new Date().toISOString(),
          status: 'CONFIRMED',
        };

        if (payRes.status === 'REDIRECT_REQUIRED' && payRes.checkoutUrl) {
          sessionStorage.setItem(
            PENDING_VNPAY_BOOKING_KEY,
            JSON.stringify({
              kind: 'FLIGHT',
              tripId,
              wizardDraft,
              returnPath:
                typeof window !== 'undefined' ? window.location.pathname : tripId ? `/plan/${tripId}` : '/plan',
              payload: ticketDraft,
            })
          );
          window.location.assign(payRes.checkoutUrl);
          return;
        }

        recordBookedTicket(ticketDraft);
        onBookedFlight?.(ticketDraft);
        onClose();
        return;
      }

      if (kind === 'HOTEL' && selectedHotel) {
        const payRes = await processCheckoutPayment({
          bookingType: 'HOTEL',
          amount: hotelTotal,
          currency: selectedHotel.currency || 'VND',
          paymentMethod,
          cardLast4: paymentMethod === 'VNPAY' ? undefined : chosenCard?.last4,
          description: `${selectedHotel.name} (${nights} ${
            isVi ? 'đêm' : nights === 1 ? 'night' : 'nights'
          })`,
        });

        const hotelDraft: BookedHotel = {
          id: `htl-qb-${Date.now()}`,
          voucherCode: `NX-HTL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          hotel: selectedHotel,
          checkIn: startDate,
          checkOut: endDate,
          guests: Math.max(1, passengers),
          rooms: 1,
          guestName: authUser?.fullName || (isVi ? 'Du khách' : 'Traveler'),
          totalAmount: hotelTotal,
          paymentRef: payRes.transactionReference,
          cardLast4: paymentMethod === 'VNPAY' ? undefined : chosenCard?.last4,
          bookedAt: new Date().toISOString(),
          status: 'CONFIRMED',
        };

        if (payRes.status === 'REDIRECT_REQUIRED' && payRes.checkoutUrl) {
          sessionStorage.setItem(
            PENDING_VNPAY_BOOKING_KEY,
            JSON.stringify({
              kind: 'HOTEL',
              tripId,
              wizardDraft,
              returnPath:
                typeof window !== 'undefined' ? window.location.pathname : tripId ? `/plan/${tripId}` : '/plan',
              payload: hotelDraft,
            })
          );
          window.location.assign(payRes.checkoutUrl);
          return;
        }

        recordBookedHotel(hotelDraft);
        onBookedHotel?.(hotelDraft);
        onClose();
      }
    } catch (err: unknown) {
      setPayError(
        (err as Error)?.message ||
          (isVi ? 'Không thể hoàn tất thanh toán. Vui lòng thử lại.' : 'Payment could not be completed. Please retry.')
      );
    }
  };

  return (
    <div
      data-testid="web-inplan-quickbook-modal"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl nx-card p-5 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B7A75]">
              {t('quickbook.eyebrow')}
            </div>
            <h3 className="text-base font-black text-[#0E1B2C] dark:text-white">
              {kind === 'FLIGHT'
                ? isVi
                  ? `Chuyến bay tới ${destinationCity} (${destIata})`
                  : `Flights to ${destinationCity} (${destIata})`
                : isVi
                ? `Khách sạn tại ${destinationCity}`
                : `Stays in ${destinationCity}`}
            </h3>
            <p className="text-[11px] text-slate-500">
              {startDate} → {endDate} ·{' '}
              {isVi
                ? 'Gắn trực tiếp vào lịch trình mà không mất tiến độ hiện tại'
                : 'Instant attachment to your plan without losing progress'}
            </p>
          </div>
          <button
            type="button"
            data-testid="quickbook-close-btn"
            aria-label={isVi ? 'Đóng' : 'Close'}
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#E3E6E0] dark:border-[#2A2D35] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Kind Switcher */}
        <div className="inline-flex rounded-xl bg-[#F5F6F2] dark:bg-[#121316] p-1 border border-[#E3E6E0] dark:border-[#2A2D35]">
          <button
            type="button"
            onClick={() => setKind('FLIGHT')}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 ${
              kind === 'FLIGHT' ? 'bg-[#0E1B2C] text-white' : 'text-slate-500'
            }`}
          >
            <Plane className="w-3.5 h-3.5" />
            <span>{isVi ? 'Đặt vé máy bay' : 'Book Flight'}</span>
          </button>
          <button
            type="button"
            onClick={() => setKind('HOTEL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 ${
              kind === 'HOTEL' ? 'bg-[#0B7A75] text-white' : 'text-slate-500'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>{isVi ? 'Đặt khách sạn' : 'Book Hotel'}</span>
          </button>
        </div>

        {kind === 'FLIGHT' && (
          <div className="flex items-center gap-2">
            <select
              aria-label={isVi ? 'Sân bay khởi hành' : 'Quick book origin airport'}
              value={selectedOrigin}
              onChange={(e) => {
                setSelectedOrigin(e.target.value);
                runSearch('FLIGHT', e.target.value);
              }}
              className="h-9 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] text-xs font-bold"
            >
              <option value="SGN">{isVi ? 'Từ SGN (TP. Hồ Chí Minh)' : 'From SGN (Ho Chi Minh)'}</option>
              <option value="HAN">{isVi ? 'Từ HAN (Hà Nội)' : 'From HAN (Hanoi)'}</option>
              <option value="DAD">{isVi ? 'Từ DAD (Đà Nẵng)' : 'From DAD (Da Nang)'}</option>
              <option value="SIN">{isVi ? 'Từ SIN (Singapore)' : 'From SIN (Singapore)'}</option>
              <option value="BKK">{isVi ? 'Từ BKK (Bangkok)' : 'From BKK (Bangkok)'}</option>
            </select>
            <button
              type="button"
              onClick={() => runSearch('FLIGHT', selectedOrigin)}
              className="h-9 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs font-extrabold inline-flex items-center gap-1"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{isVi ? 'Làm mới' : 'Refresh'}</span>
            </button>
          </div>
        )}

        {/* Search Results List */}
        {kind === 'FLIGHT' ? (
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {isLoadingFlights && (
              <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B7A75]" />
                {isVi ? 'Đang tìm chuyến bay trực tiếp...' : 'Searching live flights...'}
              </div>
            )}
            {!isLoadingFlights && displayFlights.length === 0 && (
              <div className="p-4 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs text-slate-500">
                {isVi
                  ? `Không tìm thấy chuyến bay trực tiếp cho chặng ${selectedOrigin} → ${destIata}. Hãy thử chọn sân bay xuất phát khác ở trên.`
                  : `No live flights found for ${selectedOrigin} → ${destIata}. Try another origin airport above.`}
              </div>
            )}
            {displayFlights.slice(0, 6).map((f) => {
              const isSelected = selectedFlight?.id === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  data-testid={`quickbook-select-${f.id}`}
                  onClick={() => setSelectedFlight(f)}
                  className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'border-[#0B7A75] bg-emerald-50/50 dark:bg-emerald-950/25'
                      : 'border-[#E3E6E0] dark:border-[#2A2D35]'
                  }`}
                >
                  <div>
                    <div className="text-xs font-extrabold text-[#0E1B2C] dark:text-white">
                      {f.airlineName} · {f.flightNumber}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {f.origin} → {f.destination} ·{' '}
                      {f.stops === 0
                        ? isVi
                          ? 'Bay thẳng'
                          : 'Direct'
                        : isVi
                        ? `${f.stops} điểm dừng`
                        : `${f.stops} stop`}{' '}
                      · {f.durationMinutes} {isVi ? 'phút' : 'min'}
                    </div>
                  </div>
                  <div className="text-xs font-black text-[#0B7A75]">
                    {formatQuoteAmount(f.price?.amount || 0, f.price?.currency || 'VND')}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {isLoadingHotels && (
              <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B7A75]" />
                {isVi
                  ? `Đang tìm khách sạn thực tế tại ${destinationCity}...`
                  : `Searching real stays in ${destinationCity}...`}
              </div>
            )}
            {!isLoadingHotels && displayHotels.length === 0 && (
              <div className="p-4 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs text-slate-500">
                {isVi
                  ? `Hiện chưa tìm thấy khách sạn phù hợp tại ${destinationCity}.`
                  : `No hotels found right now for ${destinationCity}.`}
              </div>
            )}
            {displayHotels.slice(0, 6).map((h) => {
              const isSelected = selectedHotel?.id === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  data-testid={`quickbook-select-${h.id}`}
                  onClick={() => setSelectedHotel(h)}
                  className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'border-[#0B7A75] bg-emerald-50/50 dark:bg-emerald-950/25'
                      : 'border-[#E3E6E0] dark:border-[#2A2D35]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#0E1B2C] dark:text-white truncate">
                      {h.name}
                    </div>
                    <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {h.city || destinationCity}
                      </span>
                      {h.breakfastIncluded && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-bold">
                          <Coffee className="w-3 h-3" /> {isVi ? 'Kèm bữa sáng' : 'Breakfast Included'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-black text-[#0B7A75]">
                      {formatQuoteAmount(h.pricePerNight || 0, h.currency || 'VND')}
                    </div>
                    <div className="text-[10px] text-slate-500">{isVi ? '/ đêm' : '/ night'}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Payment & Checkout Section */}
        {((kind === 'FLIGHT' && selectedFlight) || (kind === 'HOTEL' && selectedHotel)) && (
          <div className="rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="text-slate-600 dark:text-slate-300">
                {isVi ? 'Phương thức thanh toán' : 'Payment Method'}
              </span>
              <span className="text-sm font-black text-[#0E1B2C] dark:text-white">
                {kind === 'FLIGHT' && selectedFlight
                  ? formatQuoteAmount(
                      flightTotal,
                      selectedFlight.price?.currency || 'VND',
                      paymentMethod === 'VNPAY' ? 'VND' : undefined
                    )
                  : selectedHotel
                  ? formatQuoteAmount(
                      hotelTotal,
                      selectedHotel.currency || 'VND',
                      paymentMethod === 'VNPAY' ? 'VND' : undefined
                    )
                  : ''}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('STRIPE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 border ${
                  paymentMethod === 'STRIPE'
                    ? 'border-[#0B7A75] bg-white dark:bg-[#1C1D21] text-[#0B7A75]'
                    : 'border-transparent text-slate-500'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>{isVi ? 'Thẻ đã lưu' : 'Saved Card'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('VNPAY')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 border ${
                  paymentMethod === 'VNPAY'
                    ? 'border-[#0B7A75] bg-white dark:bg-[#1C1D21] text-[#0B7A75]'
                    : 'border-transparent text-slate-500'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>VNPay QR (VND)</span>
              </button>
            </div>

            {paymentMethod === 'STRIPE' && cards.length === 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  value={quickCardNumber}
                  onChange={(e) => setQuickCardNumber(e.target.value)}
                  placeholder={isVi ? 'Số thẻ (4242...)' : 'Card number (4242...)'}
                  className="h-9 px-3 rounded-lg border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] text-xs"
                />
                <input
                  value={quickCardHolder}
                  onChange={(e) => setQuickCardHolder(e.target.value)}
                  placeholder={isVi ? 'Tên chủ thẻ' : 'Cardholder name'}
                  className="h-9 px-3 rounded-lg border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] text-xs"
                />
                <input
                  value={quickCardExpiry}
                  onChange={(e) => setQuickCardExpiry(e.target.value)}
                  placeholder={isVi ? 'MM/YY (Hết hạn)' : 'MM/YY'}
                  className="h-9 px-3 rounded-lg border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] text-xs"
                />
              </div>
            )}

            {paymentMethod === 'STRIPE' && cards.length > 0 && (
              <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {isVi ? 'Thanh toán bằng thẻ kết thúc bởi ••••' : 'Charging card ending in ••••'}{' '}
                {(cards.find((c) => c.id === selectedCardId) || cards[0])?.last4}
              </div>
            )}

            {payError && (
              <div data-testid="quickbook-error" className="text-xs font-bold text-red-600">
                {payError}
              </div>
            )}

            <button
              type="button"
              data-testid="quickbook-confirm-pay-btn"
              disabled={isProcessing}
              onClick={handleConfirmPay}
              className="w-full h-10 rounded-xl bg-[#0B7A75] hover:bg-[#09645F] text-white text-xs font-extrabold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {kind === 'HOTEL'
                  ? t('quickbook.confirmHotel')
                  : t('quickbook.confirmFlight')}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
