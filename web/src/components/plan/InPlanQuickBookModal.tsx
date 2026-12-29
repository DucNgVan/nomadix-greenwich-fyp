import React, { useEffect, useRef, useState } from 'react';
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
  Calendar,
  Check,
  Star,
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
import {
  formatDurationLocalized,
  localizeCityName,
  useT,
} from '../../stores/language.store';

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

const DEFAULT_STAY_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600';

type QuickBookHotelItem = UnifiedHotel & {
  stayNights?: number;
  images?: string[];
  rating?: number;
};

function addDaysYyyyMmDd(dateStr: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  const base = m
    ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    : new Date();
  base.setDate(base.getDate() + days);
  const yr = base.getFullYear();
  const mo = String(base.getMonth() + 1).padStart(2, '0');
  const da = String(base.getDate()).padStart(2, '0');
  return `${yr}-${mo}-${da}`;
}

function diffCalendarDays(startStr: string, endStr: string): number {
  const m1 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(startStr || '').trim());
  const m2 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(endStr || '').trim());
  if (!m1 || !m2) return 1;
  const d1 = new Date(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
  const d2 = new Date(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
  return Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000) || 1);
}

const AIRPORT_TIMEZONES: Record<string, string> = {
  SGN: 'Asia/Ho_Chi_Minh', HAN: 'Asia/Ho_Chi_Minh', DAD: 'Asia/Ho_Chi_Minh',
  CXR: 'Asia/Ho_Chi_Minh', PQC: 'Asia/Ho_Chi_Minh', HPH: 'Asia/Ho_Chi_Minh', VCA: 'Asia/Ho_Chi_Minh',
  VTE: 'Asia/Vientiane', LPQ: 'Asia/Vientiane',
  BKK: 'Asia/Bangkok', DMK: 'Asia/Bangkok', CNX: 'Asia/Bangkok', HKT: 'Asia/Bangkok',
  PNH: 'Asia/Phnom_Penh', REP: 'Asia/Phnom_Penh',
  SIN: 'Asia/Singapore', KUL: 'Asia/Kuala_Lumpur', CGK: 'Asia/Jakarta', DPS: 'Asia/Makassar', MNL: 'Asia/Manila',
  NRT: 'Asia/Tokyo', HND: 'Asia/Tokyo', KIX: 'Asia/Tokyo',
  ICN: 'Asia/Seoul', GMP: 'Asia/Seoul',
  PEK: 'Asia/Shanghai', PVG: 'Asia/Shanghai', HKG: 'Asia/Hong_Kong', TPE: 'Asia/Taipei',
  LHR: 'Europe/London', LGW: 'Europe/London', CDG: 'Europe/Paris', ORY: 'Europe/Paris',
  FRA: 'Europe/Berlin', AMS: 'Europe/Amsterdam', FCO: 'Europe/Rome',
  JFK: 'America/New_York', EWR: 'America/New_York', ORD: 'America/Chicago',
  LAX: 'America/Los_Angeles', SFO: 'America/Los_Angeles',
  SYD: 'Australia/Sydney', MEL: 'Australia/Melbourne', DXB: 'Asia/Dubai',
};

function computeDefaultHotelCheckOut(ci: string, explicitEnd?: string): string {
  const cleanEnd = String(explicitEnd || '').slice(0, 10);
  if (cleanEnd && cleanEnd > ci) return cleanEnd;
  if (cleanEnd && cleanEnd === ci) return addDaysYyyyMmDd(ci, 1);
  return addDaysYyyyMmDd(ci, 3);
}

function formatAirportClock(isoOrTime?: string, iataCode?: string): string {
  const raw = String(isoOrTime || '').trim();
  if (!raw) return '--:--';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:[Zz]|[+-]\d{2}:?\d{2})$/.test(raw)) {
    const tz = AIRPORT_TIMEZONES[String(iataCode || '').toUpperCase()];
    if (tz) {
      try {
        const d = new Date(raw);
        if (!Number.isNaN(d.getTime())) {
          return new Intl.DateTimeFormat('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: tz,
          }).format(d);
        }
      } catch {
        // fallback below
      }
    }
  }
  if (raw.includes('T')) return raw.slice(11, 16);
  return raw.slice(0, 5);
}

function formatConfirmedFareMeta(
  flight: UnifiedFlight & { cabinMarketingName?: string },
  isVi: boolean,
  passengers: number
): string {
  const cabinRaw = String(flight.cabinMarketingName || flight.cabinClass || '').trim().toUpperCase();
  const cabinLabel =
    cabinRaw === 'BUSINESS'
      ? isVi
        ? 'Thương gia'
        : 'Business'
      : cabinRaw === 'PREMIUM_ECONOMY'
      ? isVi
        ? 'Phổ thông đặc biệt'
        : 'Premium Economy'
      : cabinRaw === 'FIRST'
      ? isVi
        ? 'Hạng nhất'
        : 'First Class'
      : cabinRaw === 'ECONOMY'
      ? isVi
        ? 'Phổ thông'
        : 'Economy'
      : '';
  const parts: string[] = [];
  if (cabinLabel) parts.push(cabinLabel);
  if (flight.baggageSummary) parts.push(String(flight.baggageSummary));
  parts.push(isVi ? `${Math.max(1, passengers)} hành khách` : `${Math.max(1, passengers)} pax`);
  return parts.join(' · ');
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

  const defaultStart = startDate || addDaysYyyyMmDd('', 10);
  const defaultEnd = computeDefaultHotelCheckOut(defaultStart, endDate);

  const [kind, setKind] = useState<'FLIGHT' | 'HOTEL'>(initialKind);
  const [selectedOrigin, setSelectedOrigin] = useState(originIata || 'SGN');
  const [flightDepartDate, setFlightDepartDate] = useState(defaultStart);
  const [hotelCheckInDate, setHotelCheckInDate] = useState(defaultStart);
  const [hotelCheckOutDate, setHotelCheckOutDate] = useState(defaultEnd);

  const [flightResult, setFlightResult] = useState<{
    key: string;
    list: UnifiedFlight[] | null;
    error: string | null;
  }>({ key: '', list: null, error: null });
  const [hotelResult, setHotelResult] = useState<{
    key: string;
    list: UnifiedHotel[] | null;
    error: string | null;
  }>({ key: '', list: null, error: null });
  const [selectedFlight, setSelectedFlight] = useState<UnifiedFlight | null>(null);
  const [selectedHotel, setSelectedHotel] = useState<UnifiedHotel | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'STRIPE' | 'VNPAY'>('STRIPE');
  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [quickCardNumber, setQuickCardNumber] = useState('');
  const [quickCardHolder, setQuickCardHolder] = useState('');
  const [quickCardExpiry, setQuickCardExpiry] = useState('12/28');
  const [payError, setPayError] = useState<string | null>(null);

  const flightSeqRef = useRef(0);
  const hotelSeqRef = useRef(0);

  const destIata = resolveCityIataCode(destinationCity);
  const localizedCity = localizeCityName(destinationCity, language) || destinationCity;
  const nights = diffCalendarDays(hotelCheckInDate, hotelCheckOutDate);
  const hasStartWindow = Boolean(startDate && endDate);
  const datesOutsideTripWindow =
    hasStartWindow &&
    (kind === 'FLIGHT'
      ? flightDepartDate < startDate || flightDepartDate > endDate
      : hotelCheckInDate > endDate || hotelCheckOutDate < startDate);

  const currentFlightQueryKey = `${selectedOrigin}->${destIata}:${flightDepartDate}:${passengers}`;
  const currentHotelQueryKey = `${destinationCity}:${hotelCheckInDate}:${hotelCheckOutDate}:${passengers}`;

  useEffect(() => {
    if (!visible) return;
    const initStart = startDate || addDaysYyyyMmDd('', 10);
    const initEnd = computeDefaultHotelCheckOut(initStart, endDate);
    setKind(initialKind);
    setSelectedOrigin(originIata || 'SGN');
    setFlightDepartDate(initStart);
    setHotelCheckInDate(initStart);
    setHotelCheckOutDate(initEnd);
    setSelectedFlight(null);
    setSelectedHotel(null);
    setFlightResult({ key: '', list: null, error: null });
    setHotelResult({ key: '', list: null, error: null });
    setPayError(null);
    const defCard = cards.find((c) => c.isDefault) || cards[0];
    setSelectedCardId(defCard?.id || '');
    if (cards.length === 0) {
      fetchCards?.();
    }
  }, [visible, initialKind, originIata, startDate, endDate]);

  useEffect(() => {
    if (!visible) return;
    const defCard = cards.find((c) => c.isDefault) || cards[0];
    if (defCard && !selectedCardId) {
      setSelectedCardId(defCard.id);
    }
  }, [visible, cards]);

  const runSearch = async (
    targetKind = kind,
    orig = selectedOrigin,
    depDate = flightDepartDate,
    ciDate = hotelCheckInDate,
    coDate = hotelCheckOutDate
  ) => {
    setPayError(null);
    if (targetKind === 'FLIGHT') {
      const qKey = `${orig || 'SGN'}->${destIata}:${depDate}:${passengers}`;
      setSelectedFlight(null);
      setFlightResult({ key: '', list: null, error: null });
      const reqSeq = ++flightSeqRef.current;
      try {
        const res = await searchFlights?.({
          origin: orig || 'SGN',
          destination: destIata,
          departureDate: depDate,
          passengers: Math.max(1, passengers),
        });
        if (reqSeq !== flightSeqRef.current) return;
        const list = Array.isArray(res) ? res : null;
        const storeState = useBookingStore.getState();
        if (storeState.error && (!list || list.length === 0)) {
          setFlightResult({
            key: qKey,
            list: [],
            error: isVi
              ? 'Không thể tải danh sách chuyến bay. Vui lòng thử lại.'
              : 'Could not load flights. Please retry.',
          });
          return;
        }
        const resolved = list !== null ? list : storeState.flights;
        setFlightResult({ key: qKey, list: resolved, error: null });
      } catch {
        if (reqSeq !== flightSeqRef.current) return;
        setFlightResult({
          key: qKey,
          list: [],
          error: isVi
            ? 'Không thể tải danh sách chuyến bay. Vui lòng thử lại.'
            : 'Could not load flights. Please retry.',
        });
      }
    } else {
      const qKey = `${destinationCity}:${ciDate}:${coDate}:${passengers}`;
      setSelectedHotel(null);
      setHotelResult({ key: '', list: null, error: null });
      const reqSeq = ++hotelSeqRef.current;
      try {
        const res = await searchHotels?.({
          city: destinationCity || 'Da Nang',
          ...(countryCode ? { countryCode } : {}),
          ...(typeof lat === 'number' ? { lat } : {}),
          ...(typeof lng === 'number' ? { lng } : {}),
          checkIn: ciDate,
          checkOut: coDate,
          guests: Math.max(1, passengers),
          rooms: 1,
        });
        if (reqSeq !== hotelSeqRef.current) return;
        const list = Array.isArray(res) ? res : null;
        const storeState = useBookingStore.getState();
        if (storeState.error && (!list || list.length === 0)) {
          setHotelResult({
            key: qKey,
            list: [],
            error: isVi
              ? 'Không thể tải danh sách khách sạn. Vui lòng thử lại.'
              : 'Could not load stays. Please retry.',
          });
          return;
        }
        const resolved = list !== null ? list : storeState.hotels;
        setHotelResult({ key: qKey, list: resolved, error: null });
      } catch {
        if (reqSeq !== hotelSeqRef.current) return;
        setHotelResult({
          key: qKey,
          list: [],
          error: isVi
            ? 'Không thể tải danh sách khách sạn. Vui lòng thử lại.'
            : 'Could not load stays. Please retry.',
        });
      }
    }
  };

  useEffect(() => {
    if (!visible) return;
    runSearch(kind, selectedOrigin, flightDepartDate, hotelCheckInDate, hotelCheckOutDate);
  }, [visible, kind, selectedOrigin, destinationCity, flightDepartDate, hotelCheckInDate, hotelCheckOutDate]);

  if (!visible) return null;

  const displayFlights =
    flightResult.key === currentFlightQueryKey && Array.isArray(flightResult.list)
      ? flightResult.list
      : [];
  const displayHotels =
    hotelResult.key === currentHotelQueryKey && Array.isArray(hotelResult.list)
      ? hotelResult.list
      : [];
  const activeSearchError =
    kind === 'FLIGHT'
      ? flightResult.key === currentFlightQueryKey
        ? flightResult.error
        : null
      : hotelResult.key === currentHotelQueryKey
      ? hotelResult.error
      : null;

  const flightTotal = selectedFlight
    ? Number(selectedFlight.price?.amount || 0) * Math.max(1, passengers)
    : 0;
  const selectedHotelExt = selectedHotel as QuickBookHotelItem | null;
  const hotelTotal = selectedHotelExt
    ? Number(
        selectedHotelExt.totalPrice && selectedHotelExt.stayNights === nights
          ? selectedHotelExt.totalPrice
          : Number(selectedHotelExt.pricePerNight || 0) * nights
      )
    : 0;

  const hasActiveSelection =
    (kind === 'FLIGHT' && Boolean(selectedFlight)) ||
    (kind === 'HOTEL' && Boolean(selectedHotel));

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
          flight: {
            ...selectedFlight,
            departureTime: selectedFlight.departureTime || flightDepartDate,
          },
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
          checkIn: hotelCheckInDate,
          checkOut: hotelCheckOutDate,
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
        data-testid="web-quickbook-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl nx-card p-5 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B7A75]">
              {t('quickbook.eyebrow')}
            </div>
            <h3 className="text-base font-black text-[#0E1B2C] dark:text-white">
              {kind === 'FLIGHT'
                ? isVi
                  ? `Chuyến bay tới ${localizedCity} (${destIata})`
                  : `Flights to ${localizedCity} (${destIata})`
                : isVi
                ? `Khách sạn tại ${localizedCity}`
                : `Stays in ${localizedCity}`}
            </h3>
            <p className="text-[11px] text-slate-500">
              {kind === 'FLIGHT' ? flightDepartDate : `${hotelCheckInDate} → ${hotelCheckOutDate}`} ·{' '}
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
            className="w-8 h-8 rounded-full border border-[#E3E6E0] dark:border-[#2A2D35] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Kind Switcher */}
        <div className="inline-flex rounded-xl bg-[#F5F6F2] dark:bg-[#121316] p-1 border border-[#E3E6E0] dark:border-[#2A2D35]">
          <button
            type="button"
            data-testid="web-quickbook-tab-flight"
            onClick={() => setKind('FLIGHT')}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 ${
              kind === 'FLIGHT' ? 'bg-[#0E1B2C] text-white' : 'text-slate-500'
            }`}
          >
            <Plane className="w-3.5 h-3.5" />
            <span>{isVi ? 'Đặt vé bay' : 'Book flight'}</span>
          </button>
          <button
            type="button"
            data-testid="web-quickbook-tab-hotel"
            onClick={() => setKind('HOTEL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 ${
              kind === 'HOTEL' ? 'bg-[#0B7A75] text-white' : 'text-slate-500'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>{isVi ? 'Đặt khách sạn' : 'Book hotel'}</span>
          </button>
        </div>

        {/* Date Pickers & Origin Bar */}
        {kind === 'FLIGHT' ? (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-5">
              <label
                htmlFor="qb-flight-origin-select"
                className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1"
              >
                {isVi ? 'Sân bay khởi hành' : 'From Airport'}
              </label>
              <select
                id="qb-flight-origin-select"
                aria-label={isVi ? 'Sân bay khởi hành' : 'Quick book origin airport'}
                value={selectedOrigin}
                onChange={(e) => setSelectedOrigin(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] text-xs font-bold"
              >
                <option value="SGN">{isVi ? 'Từ SGN (TP. Hồ Chí Minh)' : 'From SGN (Ho Chi Minh)'}</option>
                <option value="HAN">{isVi ? 'Từ HAN (Hà Nội)' : 'From HAN (Hanoi)'}</option>
                <option value="DAD">{isVi ? 'Từ DAD (Đà Nẵng)' : 'From DAD (Da Nang)'}</option>
                <option value="SIN">{isVi ? 'Từ SIN (Singapore)' : 'From SIN (Singapore)'}</option>
                <option value="BKK">{isVi ? 'Từ BKK (Bangkok)' : 'From BKK (Bangkok)'}</option>
              </select>
            </div>
            <div className="sm:col-span-5">
              <label
                htmlFor="qb-flight-depart-date"
                className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1"
              >
                <Calendar className="w-3 h-3 inline mr-1 text-[#0B7A75]" />
                {isVi ? 'Ngày bay' : 'Departure'}
              </label>
              <input
                id="qb-flight-depart-date"
                type="date"
                data-testid="web-quickbook-depart-date"
                value={flightDepartDate}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v) setFlightDepartDate(v);
                }}
                className="w-full h-9 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] text-xs font-bold"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={() => runSearch('FLIGHT', selectedOrigin, flightDepartDate, hotelCheckInDate, hotelCheckOutDate)}
                className="w-full h-9 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs font-extrabold inline-flex items-center justify-center gap-1"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{isVi ? 'Tìm' : 'Refresh'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-4">
              <label
                htmlFor="qb-hotel-checkin-date"
                className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1"
              >
                {isVi ? 'Nhận phòng' : 'Check-in'}
              </label>
              <input
                id="qb-hotel-checkin-date"
                type="date"
                data-testid="web-quickbook-checkin-date"
                value={hotelCheckInDate}
                onChange={(e) => {
                  const v = e.target.value;
                  if (!v) return;
                  setHotelCheckInDate(v);
                  if (hotelCheckOutDate <= v) {
                    setHotelCheckOutDate(addDaysYyyyMmDd(v, 1));
                  }
                }}
                className="w-full h-9 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] text-xs font-bold"
              />
            </div>
            <div className="sm:col-span-4">
              <label
                htmlFor="qb-hotel-checkout-date"
                className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1"
              >
                {isVi ? 'Trả phòng' : 'Check-out'}
              </label>
              <input
                id="qb-hotel-checkout-date"
                type="date"
                data-testid="web-quickbook-checkout-date"
                value={hotelCheckOutDate}
                min={addDaysYyyyMmDd(hotelCheckInDate, 1)}
                onChange={(e) => {
                  const v = e.target.value;
                  if (!v) return;
                  setHotelCheckOutDate(v <= hotelCheckInDate ? addDaysYyyyMmDd(hotelCheckInDate, 1) : v);
                }}
                className="w-full h-9 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] text-xs font-bold"
              />
            </div>
            <div className="sm:col-span-4 flex items-center justify-between gap-2 h-9 px-3 rounded-xl bg-[#F5F6F2] dark:bg-[#121316] border border-[#E3E6E0] dark:border-[#2A2D35] text-xs font-extrabold text-[#0B7A75]">
              <span>
                {isVi ? `${nights} đêm · ${passengers} khách` : `${nights} ${nights === 1 ? 'night' : 'nights'} · ${passengers} guests`}
              </span>
            </div>
          </div>
        )}

        {datesOutsideTripWindow && (
          <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
            {isVi
              ? 'Ngày bạn chọn nằm ngoài khung ngày lịch trình; đặt chỗ vẫn sử dụng ngày mới này.'
              : 'Selected dates are outside your trip window; your booking will use these updated dates.'}
          </div>
        )}

        {/* Search Results List */}
        {kind === 'FLIGHT' ? (
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-0.5">
            {isLoadingFlights && (
              <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B7A75]" />
                {isVi ? 'Đang tìm chuyến bay trực tiếp...' : 'Searching live flights...'}
              </div>
            )}
            {activeSearchError && (
              <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-3">
                <span>{activeSearchError}</span>
                <button
                  type="button"
                  onClick={() => runSearch('FLIGHT', selectedOrigin, flightDepartDate, hotelCheckInDate, hotelCheckOutDate)}
                  className="px-3 py-1.5 rounded-lg bg-[#0E1B2C] text-white font-bold"
                >
                  {isVi ? 'Thử lại' : 'Retry'}
                </button>
              </div>
            )}
            {!isLoadingFlights && !activeSearchError && displayFlights.length === 0 && (
              <div className="p-4 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs text-slate-500">
                {isVi
                  ? `Không tìm thấy chuyến bay trực tiếp cho chặng ${selectedOrigin} → ${destIata}. Hãy thử chọn sân bay xuất phát hoặc ngày khác ở trên.`
                  : `No live flights found for ${selectedOrigin} → ${destIata}. Try another origin or date above.`}
              </div>
            )}
            {displayFlights.slice(0, 6).map((f) => {
              const isSelected = selectedFlight?.id === f.id;
              const depClock = formatAirportClock(f.departureTime, f.origin || selectedOrigin);
              const arrClock = formatAirportClock(f.arrivalTime, f.destination || destIata);
              return (
                <button
                  key={f.id}
                  type="button"
                  data-testid={`quickbook-select-${f.id}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedFlight(f)}
                  className={`w-full text-left rounded-2xl border overflow-hidden transition ${
                    isSelected
                      ? 'border-[#0B7A75] ring-2 ring-[#0B7A75]/20'
                      : 'border-[#E3E6E0] dark:border-[#2A2D35] hover:border-slate-400'
                  }`}
                >
                  <div className="bg-[#0E1B2C] text-white px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-extrabold">
                    <span className="truncate">
                      {f.airlineName} · {f.flightNumber}
                    </span>
                    <span className="text-[#5EEAD4] text-[11px] shrink-0">
                      {f.stops === 0
                        ? isVi
                          ? 'Bay thẳng'
                          : 'Direct'
                        : isVi
                        ? `${f.stops} điểm dừng`
                        : `${f.stops} stop`}
                    </span>
                  </div>
                  <div className="p-3.5 bg-white dark:bg-[#1C1D21] space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-base font-black text-[#0E1B2C] dark:text-white">{depClock}</div>
                        <div className="text-[11px] font-extrabold text-[#0B7A75]">{f.origin}</div>
                      </div>
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <span className="text-[10.5px] font-bold text-slate-500">
                          {formatDurationLocalized(f.durationMinutes || 95, language)}
                        </span>
                        <div className="w-full flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0B7A75]" />
                          <div className="flex-1 border-b border-dashed border-slate-300 dark:border-slate-600" />
                          <Plane className="w-3.5 h-3.5 text-[#0E1B2C] dark:text-white" />
                          <div className="flex-1 border-b border-dashed border-slate-300 dark:border-slate-600" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0E1B2C] dark:bg-white" />
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-base font-black text-[#0E1B2C] dark:text-white">{arrClock}</div>
                        <div className="text-[11px] font-extrabold text-[#0B7A75]">{f.destination}</div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#E3E6E0] dark:border-[#2A2D35] flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-500">
                        {formatConfirmedFareMeta(f, isVi, passengers)}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-[#0B7A75]">
                          {formatQuoteAmount(f.price?.amount || 0, f.price?.currency || 'VND')}
                        </span>
                        <span
                          className={`w-5 h-5 rounded-full border inline-flex items-center justify-center ${
                            isSelected
                              ? 'bg-[#0B7A75] border-[#0B7A75] text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-0.5">
            {isLoadingHotels && (
              <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B7A75]" />
                {isVi
                  ? `Đang tìm khách sạn thực tế tại ${localizedCity}...`
                  : `Searching real stays in ${localizedCity}...`}
              </div>
            )}
            {activeSearchError && (
              <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-3">
                <span>{activeSearchError}</span>
                <button
                  type="button"
                  onClick={() => runSearch('HOTEL', selectedOrigin, flightDepartDate, hotelCheckInDate, hotelCheckOutDate)}
                  className="px-3 py-1.5 rounded-lg bg-[#0E1B2C] text-white font-bold"
                >
                  {isVi ? 'Thử lại' : 'Retry'}
                </button>
              </div>
            )}
            {!isLoadingHotels && !activeSearchError && displayHotels.length === 0 && (
              <div className="p-4 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] text-xs text-slate-500">
                {isVi
                  ? `Hiện chưa tìm thấy khách sạn phù hợp tại ${localizedCity}.`
                  : `No hotels found right now for ${localizedCity}.`}
              </div>
            )}
            {displayHotels.slice(0, 6).map((h) => {
              const hExt = h as QuickBookHotelItem;
              const isSelected = selectedHotel?.id === h.id;
              const imgUri =
                h.thumbnailUrl || h.heroPhoto || (Array.isArray(hExt.images) && hExt.images[0]) || DEFAULT_STAY_IMAGE;
              const nightRate = Number(h.pricePerNight || 0);
              const stayTotal =
                h.totalPrice && hExt.stayNights === nights ? Number(h.totalPrice) : nightRate * nights;
              const ratingVal = h.reviewScore || hExt.rating;

              return (
                <button
                  key={h.id}
                  type="button"
                  data-testid={`quickbook-select-${h.id}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedHotel(h)}
                  className={`w-full text-left p-3.5 rounded-2xl border bg-white dark:bg-[#1C1D21] transition space-y-2.5 ${
                    isSelected
                      ? 'border-[#0B7A75] ring-2 ring-[#0B7A75]/20'
                      : 'border-[#E3E6E0] dark:border-[#2A2D35] hover:border-slate-400'
                  }`}
                >
                  <div className="flex gap-3">
                    <img
                      src={imgUri}
                      alt={h.name}
                      className="w-[72px] h-[72px] rounded-xl object-cover shrink-0 bg-slate-200"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white leading-snug">
                          {h.name}
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full border inline-flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-[#0B7A75] border-[#0B7A75] text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0 text-[#0B7A75]" />
                        <span>{h.address || localizeCityName(h.city || destinationCity, language)}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {h.starRating && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-amber-600">
                            <Star className="w-3 h-3 fill-current" /> {h.starRating}
                          </span>
                        )}
                        {ratingVal && (
                          <span className="px-1.5 py-0.5 rounded bg-[#0E1B2C] text-white text-[10px] font-extrabold">
                            {Number(ratingVal).toFixed(1)}
                          </span>
                        )}
                        {h.breakfastIncluded && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-300 font-bold">
                            <Coffee className="w-3 h-3" /> {isVi ? 'Bao gồm bữa sáng' : 'Breakfast Incl.'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-[#E3E6E0] dark:border-[#2A2D35] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 font-semibold">
                      {formatQuoteAmount(nightRate, h.currency || 'VND')} {isVi ? '/ đêm' : '/ night'}
                    </span>
                    <span className="font-black text-[#0B7A75]">
                      {isVi ? `Tổng cho ${nights} đêm: ` : `Total for ${nights} nights: `}
                      {formatQuoteAmount(stayTotal, h.currency || 'VND')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Payment & Checkout Section */}
        <div className="rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] p-3.5 space-y-3">
          {hasActiveSelection ? (
            <>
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
            </>
          ) : (
            <div className="text-xs font-semibold text-slate-500 text-center">
              {kind === 'FLIGHT'
                ? isVi
                  ? 'Chọn 1 chuyến bay phía trên để tiếp tục đặt chỗ.'
                  : 'Select a flight card above to continue.'
                : isVi
                ? 'Chọn 1 khách sạn phía trên để tiếp tục đặt chỗ.'
                : 'Select a hotel card above to continue.'}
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
            disabled={!hasActiveSelection || isProcessing}
            onClick={handleConfirmPay}
            className="w-full h-10 rounded-xl bg-[#0B7A75] hover:bg-[#09645F] text-white text-xs font-extrabold flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {kind === 'HOTEL'
                ? t('quickbook.confirmHotel')
                : t('quickbook.confirmFlight')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
