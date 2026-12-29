import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  TextInput,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeStore } from '../../stores/theme.store';
import { useBookingStore } from '../../stores/booking.store';
import { usePaymentStore } from '../../stores/payment.store';
import { useAuthStore } from '../../stores/auth.store';
import { resolveCityIataCode } from '../../utils/tripBookings.util';
import { formatDisplayMoney, useCurrencyStore } from '../../stores/currency.store';
import {
  formatDurationLocalized,
  formatLocalizedShortDate,
  localizeCityName,
  useT,
} from '../../stores/language.store';
import LucideIcon from '../common/LucideIcon';
import CalendarPickerModal from '../common/CalendarPickerModal';

const DEFAULT_STAY_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600';

function addDaysYyyyMmDd(dateStr, days) {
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

function diffCalendarDays(startStr, endStr) {
  const m1 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(startStr || '').trim());
  const m2 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(endStr || '').trim());
  if (!m1 || !m2) return 1;
  const d1 = new Date(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
  const d2 = new Date(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
  return Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000) || 1);
}

const AIRPORT_TIMEZONES = {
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

function computeDefaultHotelCheckOut(ci, explicitEnd) {
  const cleanEnd = String(explicitEnd || '').slice(0, 10);
  if (cleanEnd && cleanEnd > ci) return cleanEnd;
  if (cleanEnd && cleanEnd === ci) return addDaysYyyyMmDd(ci, 1);
  return addDaysYyyyMmDd(ci, 3);
}

function normalizeOfferList(res, field) {
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res[field])) return res[field];
  if (res && res.data && Array.isArray(res.data[field])) return res.data[field];
  return null;
}

function extractClock(isoOrTime, iataCode) {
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
      } catch (_) {}
    }
  }
  if (raw.includes('T')) return raw.slice(11, 16);
  return raw.slice(0, 5);
}

function formatConfirmedFareMeta(flight, isVi, passengers) {
  const cabinRaw = String(flight?.cabinMarketingName || flight?.cabinClass || '').trim().toUpperCase();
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
  const parts = [];
  if (cabinLabel) parts.push(cabinLabel);
  if (flight?.baggageSummary) parts.push(String(flight.baggageSummary));
  parts.push(isVi ? `${Math.max(1, passengers)} hành khách` : `${Math.max(1, passengers)} pax`);
  return parts.join(' · ');
}

function formatMoneyQuote(amount, currency = 'VND', targetOverride = null) {
  return formatDisplayMoney(amount, currency, targetOverride);
}

export default function InPlanQuickBookModal({
  visible = false,
  initialKind = 'HOTEL',
  destinationCity = 'Đà Nẵng',
  countryCode = null,
  lat = null,
  lng = null,
  originIata = 'SGN',
  startDate = '',
  endDate = '',
  passengers = 1,
  onClose,
  onBookedFlight,
  onBookedHotel,
}) {
  const { mode, colors: themeColors } = useThemeStore();
  const displayCurrency = useCurrencyStore((s) => s.displayCurrency);
  void displayCurrency;
  const { t, language } = useT();
  const isVi = language === 'vi';
  const isDark = mode === 'dark';
  const authUser = useAuthStore((s) => s?.user);
  const {
    flights = [],
    hotels = [],
    isLoadingFlights = false,
    isLoadingHotels = false,
    searchFlights,
    searchHotels,
    bookFlightSandbox,
    bookHotelSandbox,
  } = useBookingStore();
  const {
    cards = [],
    selectedCardId = null,
    fetchCards,
    addCard,
    processCheckoutPayment,
  } = usePaymentStore();

  const defaultStart = startDate || addDaysYyyyMmDd('', 10);
  const defaultEnd = computeDefaultHotelCheckOut(defaultStart, endDate);

  const [kind, setKind] = useState(initialKind);
  const [selectedOrigin, setSelectedOrigin] = useState(originIata || 'SGN');
  const [flightDepartDate, setFlightDepartDate] = useState(defaultStart);
  const [hotelCheckInDate, setHotelCheckInDate] = useState(defaultStart);
  const [hotelCheckOutDate, setHotelCheckOutDate] = useState(defaultEnd);
  const [pickerTarget, setPickerTarget] = useState(null); // 'flightDepart' | 'hotelCheckIn' | 'hotelCheckOut' | null

  const [flightResult, setFlightResult] = useState({ key: '', list: null, error: '' });
  const [hotelResult, setHotelResult] = useState({ key: '', list: null, error: '' });
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [selectedHotel, setSelectedHotel] = useState(null);
  const [paymentMethod] = useState('CREDIT_CARD');
  const [quickCardNumber, setQuickCardNumber] = useState('');
  const [quickCardHolder, setQuickCardHolder] = useState('');
  const [isPaying, setIsPaying] = useState(false);
  const [payError, setPayError] = useState('');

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
    setPickerTarget(null);
    setSelectedFlight(null);
    setSelectedHotel(null);
    setFlightResult({ key: '', list: null, error: '' });
    setHotelResult({ key: '', list: null, error: '' });
    setPayError('');
    if (typeof fetchCards === 'function' && (!cards || cards.length === 0)) {
      Promise.resolve(fetchCards()).catch(() => {});
    }
  }, [visible, initialKind, originIata, startDate, endDate]);

  const triggerSearch = (
    targetKind = kind,
    orig = selectedOrigin,
    depDate = flightDepartDate,
    ciDate = hotelCheckInDate,
    coDate = hotelCheckOutDate
  ) => {
    setPayError('');
    if (targetKind === 'FLIGHT') {
      const qKey = `${orig || 'SGN'}->${destIata}:${depDate}:${passengers}`;
      setSelectedFlight(null);
      setFlightResult({ key: '', list: null, error: '' });
      const reqSeq = ++flightSeqRef.current;
      if (typeof searchFlights === 'function') {
        Promise.resolve(
          searchFlights({
            origin: orig || 'SGN',
            destination: destIata,
            departureDate: depDate,
            passengers: Math.max(1, passengers),
          })
        )
          .then((res) => {
            if (reqSeq !== flightSeqRef.current) return;
            const list = normalizeOfferList(res, 'flights');
            const storeState =
              typeof useBookingStore.getState === 'function' ? useBookingStore.getState() : null;
            const storeErr = storeState?.flightError || storeState?.error || '';
            if (storeErr && (!list || list.length === 0)) {
              setFlightResult({
                key: qKey,
                list: [],
                error: isVi
                  ? 'Không thể tải danh sách chuyến bay. Vui lòng thử lại.'
                  : 'Could not load flights. Please try again.',
              });
              return;
            }
            const resolvedList =
              list !== null
                ? list
                : Array.isArray(storeState?.flights)
                ? storeState.flights
                : flights;
            setFlightResult({ key: qKey, list: resolvedList, error: '' });
          })
          .catch(() => {
            if (reqSeq !== flightSeqRef.current) return;
            setFlightResult({
              key: qKey,
              list: [],
              error: isVi
                ? 'Không thể tải danh sách chuyến bay. Vui lòng thử lại.'
                : 'Could not load flights. Please try again.',
            });
          });
      }
    } else if (typeof searchHotels === 'function') {
      const qKey = `${destinationCity}:${ciDate}:${coDate}:${passengers}`;
      setSelectedHotel(null);
      setHotelResult({ key: '', list: null, error: '' });
      const reqSeq = ++hotelSeqRef.current;
      Promise.resolve(
        searchHotels({
          city: destinationCity || 'Đà Nẵng',
          ...(countryCode ? { countryCode } : {}),
          ...(typeof lat === 'number' ? { lat } : {}),
          ...(typeof lng === 'number' ? { lng } : {}),
          checkIn: ciDate,
          checkOut: coDate,
          guests: Math.max(1, passengers),
          rooms: 1,
        })
      )
        .then((res) => {
          if (reqSeq !== hotelSeqRef.current) return;
          const list = normalizeOfferList(res, 'hotels');
          const storeState =
            typeof useBookingStore.getState === 'function' ? useBookingStore.getState() : null;
          const storeErr = storeState?.hotelError || storeState?.error || '';
          if (storeErr && (!list || list.length === 0)) {
            setHotelResult({
              key: qKey,
              list: [],
              error: isVi
                ? 'Không thể tải danh sách khách sạn. Vui lòng thử lại.'
                : 'Could not load stays. Please try again.',
            });
            return;
          }
          const resolvedList =
            list !== null
              ? list
              : Array.isArray(storeState?.hotels)
              ? storeState.hotels
              : hotels;
          setHotelResult({ key: qKey, list: resolvedList, error: '' });
        })
        .catch(() => {
          if (reqSeq !== hotelSeqRef.current) return;
          setHotelResult({
            key: qKey,
            list: [],
            error: isVi
              ? 'Không thể tải danh sách khách sạn. Vui lòng thử lại.'
              : 'Could not load stays. Please try again.',
          });
        });
    }
  };

  useEffect(() => {
    if (!visible) return;
    triggerSearch(kind, selectedOrigin, flightDepartDate, hotelCheckInDate, hotelCheckOutDate);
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
        : ''
      : hotelResult.key === currentHotelQueryKey
      ? hotelResult.error
      : '';

  const defaultCard =
    cards.find((c) => c.id === selectedCardId) || cards.find((c) => c.isDefault) || cards[0] || null;
  const flightTotal = selectedFlight
    ? Number(selectedFlight.price?.amount || 0) * Math.max(1, passengers)
    : 0;
  const hotelTotal = selectedHotel
    ? Number(
        selectedHotel.totalPrice && selectedHotel.stayNights === nights
          ? selectedHotel.totalPrice
          : Number(selectedHotel.pricePerNight || 0) * nights
      )
    : 0;

  const handleSelectPickerDate = (pickedDate) => {
    const clean = String(pickedDate || '').slice(0, 10);
    if (!clean) {
      setPickerTarget(null);
      return;
    }
    if (pickerTarget === 'flightDepart') {
      setFlightDepartDate(clean);
    } else if (pickerTarget === 'hotelCheckIn') {
      setHotelCheckInDate(clean);
      if (!hotelCheckOutDate || hotelCheckOutDate <= clean) {
        setHotelCheckOutDate(addDaysYyyyMmDd(clean, 1));
      }
    } else if (pickerTarget === 'hotelCheckOut') {
      if (clean <= hotelCheckInDate) {
        setHotelCheckOutDate(addDaysYyyyMmDd(hotelCheckInDate, 1));
      } else {
        setHotelCheckOutDate(clean);
      }
    }
    setPickerTarget(null);
  };

  const handleConfirmPay = async () => {
    setPayError('');
    let cardToUse = defaultCard;
    if (paymentMethod === 'CREDIT_CARD' && !cardToUse) {
      if (quickCardNumber.replace(/\D/g, '').length >= 12 && typeof addCard === 'function') {
        cardToUse = addCard({
          cardNumber: quickCardNumber,
          cardHolder: quickCardHolder || authUser?.fullName || (isVi ? 'KHÁCH DU LỊCH' : 'GUEST TRAVELER'),
          expiryDate: '12/28',
        });
      } else {
        setPayError(
          isVi
            ? 'Vui lòng thêm thẻ thanh toán để hoàn tất đặt chỗ.'
            : 'Please add a payment card to complete booking.'
        );
        return;
      }
    }

    setIsPaying(true);
    try {
      const storePayFn =
        (typeof usePaymentStore.getState === 'function' && usePaymentStore.getState().processCheckoutPayment) ||
        processCheckoutPayment;

      if (kind === 'FLIGHT' && selectedFlight) {
        const receipt = await storePayFn({
          bookingType: 'FLIGHT',
          amount: flightTotal,
          currency: selectedFlight.price?.currency || 'VND',
          paymentMethod,
          cardLast4: paymentMethod === 'VNPAY' ? undefined : cardToUse?.last4,
          description: `${selectedFlight.airlineName} ${selectedFlight.origin} to ${selectedFlight.destination}`,
        });
        const ticket = bookFlightSandbox?.(
          { ...selectedFlight, departureDate: flightDepartDate },
          { fullName: authUser?.fullName || (isVi ? 'Hành khách' : 'Traveler'), email: authUser?.email || '' },
          null,
          [],
          flightTotal,
          'Classic',
          receipt
        );
        onBookedFlight?.(ticket);
        onClose?.();
        return;
      }

      if (kind === 'HOTEL' && selectedHotel) {
        const receipt = await storePayFn({
          bookingType: 'HOTEL',
          amount: hotelTotal,
          currency: selectedHotel.currency || 'VND',
          paymentMethod,
          cardLast4: paymentMethod === 'VNPAY' ? undefined : cardToUse?.last4,
          description: `${selectedHotel.name || selectedHotel.hotelName} (${nights} ${
            isVi ? 'đêm' : nights === 1 ? 'night' : 'nights'
          })`,
        });
        const stay = bookHotelSandbox?.(
          {
            ...selectedHotel,
            name: selectedHotel.name || selectedHotel.hotelName,
          },
          { fullName: authUser?.fullName || (isVi ? 'Hành khách' : 'Traveler'), email: authUser?.email || '' },
          hotelCheckInDate,
          hotelCheckOutDate,
          1,
          receipt
        );
        onBookedHotel?.(stay, selectedHotel);
        onClose?.();
      }
    } catch (err) {
      setPayError(
        err?.message ||
          (isVi ? 'Không thể xác thực thanh toán. Vui lòng thử lại.' : 'Payment could not be verified. Please retry.')
      );
    } finally {
      setIsPaying(false);
    }
  };

  const bg = themeColors.background || (isDark ? '#121316' : '#F8FAFC');
  const cardBg = themeColors.card || (isDark ? '#1C1D21' : '#FFFFFF');
  const surfaceBg = isDark ? '#16181D' : '#FFFFFF';
  const borderCol = themeColors.border || (isDark ? '#2A2D35' : '#E2E8F0');
  const textCol = themeColors.text || (isDark ? '#FFFFFF' : '#0E1B2C');
  const mutedCol = themeColors.textMuted || (isDark ? '#94A3B8' : '#64748B');

  const pickerInitialDate =
    pickerTarget === 'flightDepart'
      ? flightDepartDate
      : pickerTarget === 'hotelCheckOut'
      ? hotelCheckOutDate
      : hotelCheckInDate;

  const pickerMinDate =
    pickerTarget === 'hotelCheckOut'
      ? addDaysYyyyMmDd(hotelCheckInDate, 1)
      : '2025-01-01';

  const pickerTitle =
    pickerTarget === 'flightDepart'
      ? isVi
        ? 'Chọn ngày bay'
        : 'Select Departure Date'
      : pickerTarget === 'hotelCheckOut'
      ? isVi
        ? 'Chọn ngày trả phòng'
        : 'Select Check-out Date'
      : isVi
      ? 'Chọn ngày nhận phòng'
      : 'Select Check-in Date';

  const isLoading = kind === 'FLIGHT' ? isLoadingFlights : isLoadingHotels;

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <SafeAreaView testID="inplan-quickbook-modal" style={[styles.safe, { backgroundColor: bg }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: borderCol, backgroundColor: surfaceBg }]}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.eyebrow}>
                {isVi ? 'ĐẶT NHANH TRONG LỊCH TRÌNH' : 'IN-PLAN QUICK BOOK'}
              </Text>
              <Text style={[styles.title, { color: textCol }]}>
                {kind === 'FLIGHT'
                  ? isVi
                    ? `Chuyến bay tới ${localizedCity} (${destIata})`
                    : `Flights to ${localizedCity} (${destIata})`
                  : isVi
                  ? `Khách sạn tại ${localizedCity}`
                  : `Stays in ${localizedCity}`}
              </Text>
            </View>
            <TouchableOpacity
              testID="mob-quickbook-close-btn"
              onPress={onClose}
              style={[styles.closeBtn, { borderColor: borderCol }]}
            >
              <LucideIcon name="x" size={18} color={textCol} />
            </TouchableOpacity>
          </View>

          {/* Segmented Switch */}
          <View style={[styles.tabsRow, { backgroundColor: isDark ? '#1C1D21' : '#EAECEF', borderColor: borderCol }]}>
            <TouchableOpacity
              testID="mob-quickbook-tab-flight"
              onPress={() => setKind('FLIGHT')}
              style={[styles.tabPill, kind === 'FLIGHT' && styles.tabPillActiveDark]}
            >
              <LucideIcon name="plane" size={14} color={kind === 'FLIGHT' ? '#FFFFFF' : mutedCol} />
              <Text style={[styles.tabText, { color: kind === 'FLIGHT' ? '#FFFFFF' : mutedCol }]}>
                {t('plan.quickBookBookFlight')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="mob-quickbook-tab-hotel"
              onPress={() => setKind('HOTEL')}
              style={[styles.tabPill, kind === 'HOTEL' && styles.tabPillActiveTeal]}
            >
              <LucideIcon name="hotel" size={14} color={kind === 'HOTEL' ? '#FFFFFF' : mutedCol} />
              <Text style={[styles.tabText, { color: kind === 'HOTEL' ? '#FFFFFF' : mutedCol }]}>
                {t('plan.quickBookBookHotel')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Date Controls (Flights: Departure | Hotels: Check-in & Check-out + Nights) */}
          <View style={[styles.controlsWrap, { borderBottomColor: borderCol }]}>
            {kind === 'FLIGHT' ? (
              <>
                <TouchableOpacity
                  testID="mob-quickbook-depart-date-btn"
                  onPress={() => setPickerTarget('flightDepart')}
                  activeOpacity={0.8}
                  style={[styles.datePillCard, { backgroundColor: cardBg, borderColor: borderCol }]}
                >
                  <LucideIcon name="calendar" size={15} color="#0B7A75" />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.dateFieldLabel, { color: mutedCol }]}>
                      {isVi ? 'NGÀY BAY' : 'DEPARTURE'}
                    </Text>
                    <Text style={[styles.dateFieldValue, { color: textCol }]}>
                      {formatLocalizedShortDate(flightDepartDate, language)} · {flightDepartDate}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0B7A75' }}>
                    {isVi ? 'Đổi' : 'Edit'}
                  </Text>
                </TouchableOpacity>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.originRow}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {['SGN', 'HAN', 'DAD', 'SIN', 'BKK'].map((orig) => (
                    <TouchableOpacity
                      key={orig}
                      onPress={() => setSelectedOrigin(orig)}
                      style={[
                        styles.originChip,
                        {
                          backgroundColor: selectedOrigin === orig ? '#0E1B2C' : cardBg,
                          borderColor: selectedOrigin === orig ? '#0E1B2C' : borderCol,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '700',
                          color: selectedOrigin === orig ? '#FFFFFF' : textCol,
                        }}
                      >
                        {isVi ? `Từ ${orig}` : `From ${orig}`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            ) : (
              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    testID="mob-quickbook-checkin-btn"
                    onPress={() => setPickerTarget('hotelCheckIn')}
                    activeOpacity={0.8}
                    style={[styles.dateHalfCard, { backgroundColor: cardBg, borderColor: borderCol }]}
                  >
                    <Text style={[styles.dateFieldLabel, { color: mutedCol }]}>
                      {isVi ? 'NHẬN PHÒNG' : 'CHECK-IN'}
                    </Text>
                    <Text style={[styles.dateFieldValue, { color: textCol }]}>
                      {formatLocalizedShortDate(hotelCheckInDate, language)}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    testID="mob-quickbook-checkout-btn"
                    onPress={() => setPickerTarget('hotelCheckOut')}
                    activeOpacity={0.8}
                    style={[styles.dateHalfCard, { backgroundColor: cardBg, borderColor: borderCol }]}
                  >
                    <Text style={[styles.dateFieldLabel, { color: mutedCol }]}>
                      {isVi ? 'TRẢ PHÒNG' : 'CHECK-OUT'}
                    </Text>
                    <Text style={[styles.dateFieldValue, { color: textCol }]}>
                      {formatLocalizedShortDate(hotelCheckOutDate, language)}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#0B7A75' }}>
                    {isVi ? `${nights} đêm · ${passengers} khách` : `${nights} ${nights === 1 ? 'night' : 'nights'} · ${passengers} guests`}
                  </Text>
                  <Text style={{ fontSize: 11, color: mutedCol }}>
                    {hotelCheckInDate} → {hotelCheckOutDate}
                  </Text>
                </View>
              </View>
            )}

            {datesOutsideTripWindow ? (
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#B45309', marginTop: 4 }}>
                {isVi
                  ? 'Ngày bạn chọn nằm ngoài khung ngày chuyến đi; vé/phòng vẫn được đặt đúng ngày mới.'
                  : 'Selected dates are outside your trip window; your booking will still use these dates.'}
              </Text>
            ) : null}
          </View>

          {/* Offers List */}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 12 }}>
            {isLoading ? (
              <View style={{ paddingVertical: 28, alignItems: 'center', gap: 8 }}>
                <ActivityIndicator size="small" color="#0B7A75" />
                <Text style={{ fontSize: 12, color: mutedCol }}>
                  {kind === 'FLIGHT'
                    ? isVi
                      ? 'Đang cập nhật chuyến bay...'
                      : 'Refreshing flight options...'
                    : isVi
                    ? 'Đang cập nhật phòng trống...'
                    : 'Refreshing stay availability...'}
                </Text>
              </View>
            ) : activeSearchError ? (
              <View style={[styles.emptyCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#DC2626' }}>{activeSearchError}</Text>
                <TouchableOpacity
                  onPress={() => triggerSearch()}
                  style={[styles.retryBtn, { backgroundColor: '#0E1B2C' }]}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                    {isVi ? 'Thử lại' : 'Retry'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : kind === 'FLIGHT' ? (
              displayFlights.length === 0 ? (
                <View style={[styles.emptyCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
                  <Text style={{ color: mutedCol, fontSize: 12.5, textAlign: 'center' }}>
                    {isVi
                      ? `Chưa tìm thấy chuyến bay phù hợp cho ${selectedOrigin} → ${destIata} ngày ${formatLocalizedShortDate(flightDepartDate, language)}.`
                      : `No flights available for ${selectedOrigin} → ${destIata} on ${formatLocalizedShortDate(flightDepartDate, language)}.`}
                  </Text>
                </View>
              ) : (
                displayFlights.slice(0, 6).map((f) => {
                  const active = selectedFlight?.id === f.id;
                  const depClock = extractClock(f.departureTime, f.origin || selectedOrigin);
                  const arrClock = extractClock(f.arrivalTime, f.destination || destIata);
                  const carrierCode = String(
                    f.airlineCode || (f.flightNumber ? f.flightNumber.slice(0, 2) : 'VN')
                  ).toUpperCase();
                  const durationStr = formatDurationLocalized(f.durationMinutes || 95, language);
                  const stopsStr =
                    f.stops === 0
                      ? t('flights.direct')
                      : isVi
                      ? `${f.stops} điểm dừng`
                      : `${f.stops} stop${f.stops > 1 ? 's' : ''}`;

                  return (
                    <TouchableOpacity
                      key={f.id}
                      testID={`mob-quickbook-select-${f.id}`}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      onPress={() => setSelectedFlight(f)}
                      activeOpacity={0.85}
                      style={[
                        styles.richCard,
                        {
                          backgroundColor: cardBg,
                          borderColor: active ? '#0B7A75' : borderCol,
                          borderWidth: 1.5,
                        },
                      ]}
                    >
                      {/* Carrier Strip */}
                      <View style={styles.flightStrip}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                          <View style={styles.carrierBadge}>
                            <Text style={styles.carrierBadgeText}>{carrierCode}</Text>
                          </View>
                          <Text style={styles.flightStripTitle} numberOfLines={1}>
                            {f.airlineName || t('flights.carrierFallback')} · {f.flightNumber || '—'}
                          </Text>
                        </View>
                        <Text style={styles.flightDirectTag}>{stopsStr}</Text>
                      </View>

                      {/* Route Track */}
                      <View
                        testID={`qb-flight-route-track-${f.id}`}
                        style={styles.flightBody}
                      >
                        <View style={styles.stationCol}>
                          <Text style={[styles.stationTime, { color: textCol }]}>{depClock}</Text>
                          <Text style={styles.stationCode}>{f.origin}</Text>
                        </View>

                        <View style={styles.trackCol}>
                          <Text style={[styles.trackDuration, { color: mutedCol }]}>{durationStr}</Text>
                          <View style={styles.trackLineRow}>
                            <View style={[styles.trackDot, { backgroundColor: '#0B7A75' }]} />
                            <View style={[styles.trackDashed, { borderColor: borderCol }]} />
                            <Text style={[styles.trackPlane, { color: textCol }]}>✈</Text>
                            <View style={[styles.trackDashed, { borderColor: borderCol }]} />
                            <View style={[styles.trackDot, { backgroundColor: textCol }]} />
                          </View>
                        </View>

                        <View style={[styles.stationCol, { alignItems: 'flex-end' }]}>
                          <Text style={[styles.stationTime, { color: textCol }]}>{arrClock}</Text>
                          <Text style={styles.stationCode}>{f.destination}</Text>
                        </View>
                      </View>

                      {/* Card Footer */}
                      <View style={[styles.richCardFooter, { borderTopColor: borderCol }]}>
                        <Text style={[styles.fareSubText, { color: mutedCol }]}>
                          {formatConfirmedFareMeta(f, isVi, passengers)}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Text style={styles.cardPrice}>
                            {formatMoneyQuote(f.price?.amount || 0, f.price?.currency || 'VND')}
                          </Text>
                          <View
                            style={[
                              styles.selectCircle,
                              active
                                ? { backgroundColor: '#0B7A75', borderColor: '#0B7A75' }
                                : { borderColor: borderCol },
                            ]}
                          >
                            {active ? <LucideIcon name="check" size={12} color="#FFFFFF" strokeWidth={3} /> : null}
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )
            ) : displayHotels.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
                <Text style={{ color: mutedCol, fontSize: 12.5, textAlign: 'center' }}>
                  {isVi
                    ? `Chưa tìm thấy chỗ ở tại ${localizedCity} cho ${hotelCheckInDate} → ${hotelCheckOutDate}.`
                    : `No stays found in ${localizedCity} for ${hotelCheckInDate} → ${hotelCheckOutDate}.`}
                </Text>
              </View>
            ) : (
              displayHotels.slice(0, 6).map((h) => {
                const active = selectedHotel?.id === h.id;
                const imgUri =
                  h.thumbnailUrl || (Array.isArray(h.images) && h.images[0]) || DEFAULT_STAY_IMAGE;
                const nightPrice = Number(h.pricePerNight || h.price?.amount || 0);
                const stayTotal =
                  h.totalPrice && h.stayNights === nights
                    ? Number(h.totalPrice)
                    : nightPrice * nights;
                const scoreVal = h.reviewScore || h.rating;

                return (
                  <TouchableOpacity
                    key={h.id}
                    testID={`mob-quickbook-select-${h.id}`}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedHotel(h)}
                    activeOpacity={0.85}
                    style={[
                      styles.richCard,
                      {
                        backgroundColor: cardBg,
                        borderColor: active ? '#0B7A75' : borderCol,
                        borderWidth: 1.5,
                        padding: 12,
                        gap: 10,
                      },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                      <Image
                        testID={`qb-hotel-thumb-${h.id}`}
                        source={{ uri: imgUri }}
                        style={styles.hotelThumb}
                        resizeMode="cover"
                      />
                      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                          <Text style={[styles.hotelCardName, { color: textCol }]}>
                            {h.name || h.hotelName}
                          </Text>
                          <View
                            style={[
                              styles.selectCircle,
                              active
                                ? { backgroundColor: '#0B7A75', borderColor: '#0B7A75' }
                                : { borderColor: borderCol },
                            ]}
                          >
                            {active ? <LucideIcon name="check" size={12} color="#FFFFFF" strokeWidth={3} /> : null}
                          </View>
                        </View>

                        <Text style={{ fontSize: 11.5, color: mutedCol }}>
                          {h.address || localizeCityName(h.city || destinationCity, language)}
                        </Text>

                        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                          {h.starRating ? (
                            <Text style={{ fontSize: 11, fontWeight: '800', color: '#D97706' }}>
                              ★ {h.starRating}
                            </Text>
                          ) : null}
                          {scoreVal ? (
                            <View style={styles.scoreBadge}>
                              <Text style={styles.scoreBadgeText}>{Number(scoreVal).toFixed(1)}</Text>
                            </View>
                          ) : null}
                          {h.breakfastIncluded ? (
                            <View style={[styles.amenityTag, { backgroundColor: isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5' }]}>
                              <Text style={{ fontSize: 10.5, fontWeight: '700', color: isDark ? '#6EE7B7' : '#0B7A75' }}>
                                {isVi ? 'Bao gồm bữa sáng' : 'Breakfast incl.'}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    </View>

                    <View style={[styles.richCardFooter, { borderTopColor: borderCol, paddingHorizontal: 0, paddingBottom: 0, paddingTop: 10 }]}>
                      <Text style={{ fontSize: 11.5, color: mutedCol }}>
                        {formatMoneyQuote(nightPrice, h.currency || 'VND')} {t('hotels.perNightShort')}
                      </Text>
                      <Text style={styles.cardPrice}>
                        {isVi ? `Tổng cho ${nights} đêm: ` : `Total for ${nights} nights: `}
                        {formatMoneyQuote(stayTotal, h.currency || 'VND')}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>

          {/* Checkout Bar */}
          {((kind === 'FLIGHT' && selectedFlight) || (kind === 'HOTEL' && selectedHotel)) && (
            <View style={[styles.checkoutBar, { backgroundColor: cardBg, borderTopColor: borderCol }]}>
              <View style={styles.payRow}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: mutedCol }}>
                  {kind === 'HOTEL'
                    ? isVi
                      ? `Tổng (${nights} đêm · ${hotelCheckInDate} → ${hotelCheckOutDate})`
                      : `Total (${nights} nights · ${hotelCheckInDate} → ${hotelCheckOutDate})`
                    : t('plan.quickBookTotalEstimate')}
                </Text>
                <Text style={{ fontSize: 15, fontWeight: '900', color: textCol }}>
                  {kind === 'FLIGHT' && selectedFlight
                    ? formatMoneyQuote(flightTotal, selectedFlight.price?.currency || 'VND')
                    : selectedHotel
                    ? formatMoneyQuote(hotelTotal, selectedHotel.currency || 'VND')
                    : ''}
                </Text>
              </View>
              {paymentMethod === 'CREDIT_CARD' && !defaultCard && (
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                  <TextInput
                    value={quickCardNumber}
                    onChangeText={setQuickCardNumber}
                    placeholder={isVi ? 'Số thẻ (4242...)' : 'Card number (4242...)'}
                    placeholderTextColor={mutedCol}
                    style={[styles.cardInput, { borderColor: borderCol, color: textCol, flex: 1.3 }]}
                  />
                  <TextInput
                    value={quickCardHolder}
                    onChangeText={setQuickCardHolder}
                    placeholder={isVi ? 'Chủ thẻ' : 'Cardholder'}
                    placeholderTextColor={mutedCol}
                    style={[styles.cardInput, { borderColor: borderCol, color: textCol, flex: 1 }]}
                  />
                </View>
              )}
              {Boolean(payError) && (
                <Text style={{ color: '#DC2626', fontSize: 11.5, fontWeight: '700', marginBottom: 6 }}>
                  {payError}
                </Text>
              )}
              <TouchableOpacity
                testID="mob-quickbook-confirm-pay-btn"
                disabled={isPaying}
                onPress={handleConfirmPay}
                style={styles.confirmBtn}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' }}>
                  {isPaying
                    ? isVi
                      ? 'Đang xử lý thanh toán...'
                      : 'Processing Payment...'
                    : kind === 'HOTEL'
                    ? t('quickbook.confirmHotel')
                    : t('quickbook.confirmFlight')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </KeyboardAvoidingView>

        {pickerTarget ? (
          <CalendarPickerModal
            key={`${pickerTarget}-${pickerInitialDate}`}
            visible={true}
            selectedDate={pickerInitialDate}
            minDate={pickerMinDate}
            title={pickerTitle}
            onSelectDate={handleSelectPickerDate}
            onClose={() => setPickerTarget(null)}
          />
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1, color: '#0B7A75' },
  title: { fontSize: 16.5, fontWeight: '900', marginTop: 2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  tabPillActiveDark: { backgroundColor: '#0E1B2C' },
  tabPillActiveTeal: { backgroundColor: '#0B7A75' },
  tabText: { fontSize: 12.5, fontWeight: '800' },
  controlsWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  datePillCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  dateHalfCard: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    gap: 2,
  },
  dateFieldLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  dateFieldValue: { fontSize: 13, fontWeight: '800' },
  originRow: { maxHeight: 38 },
  originChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
    justifyContent: 'center',
  },
  emptyCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  richCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  flightStrip: {
    backgroundColor: '#0E1B2C',
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  carrierBadge: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  carrierBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  flightStripTitle: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800', flex: 1 },
  flightDirectTag: { color: '#5EEAD4', fontSize: 11, fontWeight: '800' },
  flightBody: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  stationCol: { minWidth: 52 },
  stationTime: { fontSize: 17, fontWeight: '900', letterSpacing: -0.3 },
  stationCode: { fontSize: 11.5, fontWeight: '800', color: '#0B7A75', marginTop: 1 },
  trackCol: { flex: 1, alignItems: 'center', gap: 4 },
  trackDuration: { fontSize: 11, fontWeight: '700' },
  trackLineRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  trackDot: { width: 6, height: 6, borderRadius: 3 },
  trackDashed: { flex: 1, borderBottomWidth: 1, borderStyle: 'dashed', marginHorizontal: 4 },
  trackPlane: { fontSize: 12 },
  richCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 8,
    flexWrap: 'wrap',
  },
  fareSubText: { fontSize: 11.5, fontWeight: '600' },
  cardPrice: { fontSize: 13.5, fontWeight: '900', color: '#0B7A75' },
  selectCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelThumb: { width: 72, height: 72, borderRadius: 12, backgroundColor: '#E2E8F0' },
  hotelCardName: { fontSize: 14, fontWeight: '800', lineHeight: 19, flex: 1 },
  scoreBadge: { backgroundColor: '#0E1B2C', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  scoreBadgeText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '800' },
  amenityTag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  checkoutBar: {
    padding: 16,
    borderTopWidth: 1,
  },
  payRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  cardInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
  },
  confirmBtn: {
    backgroundColor: '#0B7A75',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
});
