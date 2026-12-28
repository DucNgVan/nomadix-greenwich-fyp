import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeStore } from '../../stores/theme.store';
import { useBookingStore } from '../../stores/booking.store';
import { usePaymentStore } from '../../stores/payment.store';
import { useAuthStore } from '../../stores/auth.store';
import { resolveCityIataCode } from '../../utils/tripBookings.util';
import { formatDisplayMoney, useCurrencyStore } from '../../stores/currency.store';
import { useT } from '../../stores/language.store';
import LucideIcon from '../common/LucideIcon';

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

  const [kind, setKind] = useState(initialKind);
  const [selectedOrigin, setSelectedOrigin] = useState(originIata || 'SGN');
  const [localFlights, setLocalFlights] = useState([]);
  const [localHotels, setLocalHotels] = useState([]);
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [selectedHotel, setSelectedHotel] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CREDIT_CARD');
  const [quickCardNumber, setQuickCardNumber] = useState('');
  const [quickCardHolder, setQuickCardHolder] = useState('');
  const [isPaying, setIsPaying] = useState(false);
  const [payError, setPayError] = useState('');

  const destIata = resolveCityIataCode(destinationCity);
  const safeStart = startDate || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
  const safeEnd = endDate || new Date(Date.now() + 13 * 86400000).toISOString().slice(0, 10);
  const nights = Math.max(
    1,
    Math.round((new Date(safeEnd).getTime() - new Date(safeStart).getTime()) / 86400000) || 1
  );

  useEffect(() => {
    if (!visible) return;
    setKind(initialKind);
    setSelectedOrigin(originIata || 'SGN');
    setSelectedFlight(null);
    setSelectedHotel(null);
    setPayError('');
    if (typeof fetchCards === 'function' && (!cards || cards.length === 0)) {
      Promise.resolve(fetchCards()).catch(() => {});
    }
  }, [visible, initialKind, originIata]);

  const triggerSearch = (targetKind = kind, orig = selectedOrigin) => {
    setPayError('');
    if (targetKind === 'FLIGHT') {
      if (typeof searchFlights === 'function') {
        Promise.resolve(
          searchFlights({
            origin: orig || 'SGN',
            destination: destIata,
            departureDate: safeStart,
            passengers: Math.max(1, passengers),
          })
        )
          .then((res) => {
            if (Array.isArray(res) && res.length > 0) setLocalFlights(res);
          })
          .catch(() => {});
      }
    } else if (typeof searchHotels === 'function') {
      Promise.resolve(
        searchHotels({
          city: destinationCity || 'Đà Nẵng',
          ...(countryCode ? { countryCode } : {}),
          ...(typeof lat === 'number' ? { lat } : {}),
          ...(typeof lng === 'number' ? { lng } : {}),
          checkIn: safeStart,
          checkOut: safeEnd,
          guests: Math.max(1, passengers),
          rooms: 1,
        })
      )
        .then((res) => {
          if (Array.isArray(res) && res.length > 0) setLocalHotels(res);
        })
        .catch(() => {});
    }
  };

  useEffect(() => {
    if (!visible) return;
    triggerSearch(kind, selectedOrigin);
  }, [visible, kind, destinationCity, safeStart, safeEnd]);

  if (!visible) return null;

  const displayFlights = flights.length > 0 ? flights : localFlights;
  const displayHotels = hotels.length > 0 ? hotels : localHotels;

  const defaultCard = cards.find((c) => c.id === selectedCardId) || cards.find((c) => c.isDefault) || cards[0] || null;
  const flightTotal = selectedFlight ? Number(selectedFlight.price?.amount || 0) * Math.max(1, passengers) : 0;
  const hotelTotal = selectedHotel ? Number(selectedHotel.pricePerNight || 0) * nights : 0;

  const handleConfirmPay = async () => {
    setPayError('');
    let cardToUse = defaultCard;
    if (paymentMethod === 'CREDIT_CARD' && !cardToUse) {
      if (quickCardNumber.replace(/\D/g, '').length >= 12 && typeof addCard === 'function') {
        cardToUse = addCard({
          cardNumber: quickCardNumber,
          cardHolder: quickCardHolder || authUser?.fullName || (language === 'vi' ? 'KHÁCH DU LỊCH' : 'GUEST TRAVELER'),
          expiryDate: '12/28',
        });
      } else {
        setPayError(
          language === 'vi'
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
          selectedFlight,
          { fullName: authUser?.fullName || (language === 'vi' ? 'Hành khách' : 'Traveler'), email: authUser?.email || '' },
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
            language === 'vi' ? 'đêm' : nights === 1 ? 'night' : 'nights'
          })`,
        });
        const stay = bookHotelSandbox?.(
          {
            ...selectedHotel,
            name: selectedHotel.name || selectedHotel.hotelName,
          },
          { fullName: authUser?.fullName || (language === 'vi' ? 'Hành khách' : 'Traveler'), email: authUser?.email || '' },
          safeStart,
          safeEnd,
          1,
          receipt
        );
        onBookedHotel?.(stay, selectedHotel);
        onClose?.();
      }
    } catch (err) {
      setPayError(
        err?.message ||
          (language === 'vi' ? 'Không thể xác thực thanh toán. Vui lòng thử lại.' : 'Payment could not be verified. Please retry.')
      );
    } finally {
      setIsPaying(false);
    }
  };

  const bg = themeColors.background || (isDark ? '#121316' : '#FFFFFF');
  const cardBg = themeColors.card || (isDark ? '#1C1D21' : '#F8FAFC');
  const borderCol = themeColors.border || (isDark ? '#2A2D35' : '#E2E8F0');
  const textCol = themeColors.text || (isDark ? '#FFFFFF' : '#0F172A');
  const mutedCol = themeColors.textMuted || (isDark ? '#94A3B8' : '#64748B');

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <SafeAreaView testID="inplan-quickbook-modal" style={[styles.safe, { backgroundColor: bg }]}>
        <View style={[styles.header, { borderBottomColor: borderCol }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>{language === 'vi' ? 'ĐẶT NHANH TRONG LỊCH TRÌNH' : 'IN-PLAN QUICK BOOK'}</Text>
            <Text style={[styles.title, { color: textCol }]}>
              {kind === 'FLIGHT'
                ? (language === 'vi' ? `Chuyến bay tới ${destinationCity} (${destIata})` : `Flights to ${destinationCity} (${destIata})`)
                : (language === 'vi' ? `Khách sạn tại ${destinationCity}` : `Stays in ${destinationCity}`)}
            </Text>
            <Text style={{ fontSize: 11, color: mutedCol, marginTop: 2 }}>
              {safeStart} → {safeEnd} · {language === 'vi' ? 'Gắn trực tiếp vào lịch trình của bạn' : 'Attaches directly to your itinerary'}
            </Text>
          </View>
          <TouchableOpacity testID="mob-quickbook-close-btn" onPress={onClose} style={[styles.closeBtn, { borderColor: borderCol }]}>
            <LucideIcon name="x" size={18} color={textCol} />
          </TouchableOpacity>
        </View>

        <View style={[styles.tabsRow, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <TouchableOpacity
            onPress={() => setKind('FLIGHT')}
            style={[styles.tabPill, kind === 'FLIGHT' && styles.tabPillActiveDark]}
          >
            <LucideIcon name="plane" size={14} color={kind === 'FLIGHT' ? '#FFFFFF' : mutedCol} />
            <Text style={[styles.tabText, { color: kind === 'FLIGHT' ? '#FFFFFF' : mutedCol }]}>{t('plan.quickBookBookFlight')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setKind('HOTEL')}
            style={[styles.tabPill, kind === 'HOTEL' && styles.tabPillActiveTeal]}
          >
            <LucideIcon name="hotel" size={14} color={kind === 'HOTEL' ? '#FFFFFF' : mutedCol} />
            <Text style={[styles.tabText, { color: kind === 'HOTEL' ? '#FFFFFF' : mutedCol }]}>{t('plan.quickBookBookHotel')}</Text>
          </TouchableOpacity>
        </View>

        {kind === 'FLIGHT' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.originRow} contentContainerStyle={{ gap: 8 }}>
            {['SGN', 'HAN', 'DAD', 'SIN', 'BKK'].map((orig) => (
              <TouchableOpacity
                key={orig}
                onPress={() => {
                  setSelectedOrigin(orig);
                  triggerSearch('FLIGHT', orig);
                }}
                style={[
                  styles.originChip,
                  {
                    backgroundColor: selectedOrigin === orig ? '#0E1B2C' : cardBg,
                    borderColor: selectedOrigin === orig ? '#0E1B2C' : borderCol,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: selectedOrigin === orig ? '#FFFFFF' : textCol }}>
                  {language === 'vi' ? `Từ ${orig}` : `From ${orig}`}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 10 }}>
          {kind === 'FLIGHT' ? (
            isLoadingFlights ? (
              <ActivityIndicator size="small" color="#0B7A75" style={{ marginVertical: 20 }} />
            ) : displayFlights.length === 0 ? (
              <Text style={{ color: mutedCol, fontSize: 12 }}>
                {language === 'vi'
                  ? `Chưa tìm thấy chuyến bay trực tuyến từ ${selectedOrigin} → ${destIata}.`
                  : `No live flights found for ${selectedOrigin} → ${destIata}.`}
              </Text>
            ) : (
              displayFlights.slice(0, 6).map((f) => {
                const active = selectedFlight?.id === f.id;
                return (
                  <TouchableOpacity
                    key={f.id}
                    testID={`mob-quickbook-select-${f.id}`}
                    onPress={() => setSelectedFlight(f)}
                    style={[
                      styles.itemCard,
                      {
                        backgroundColor: cardBg,
                        borderColor: active ? '#0B7A75' : borderCol,
                        borderWidth: active ? 2 : 1,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: textCol }}>
                        {f.airlineName} · {f.flightNumber}
                      </Text>
                      <Text style={{ fontSize: 11, color: mutedCol, marginTop: 2 }}>
                        {f.origin} → {f.destination} · {f.stops === 0 ? t('flights.direct') : t('flights.stopsCount', { count: f.stops })}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: '#0B7A75' }}>
                      {formatMoneyQuote(f.price?.amount || 0, f.price?.currency || 'VND')}
                    </Text>
                  </TouchableOpacity>
                );
              })
            )
          ) : isLoadingHotels ? (
            <ActivityIndicator size="small" color="#0B7A75" style={{ marginVertical: 20 }} />
          ) : displayHotels.length === 0 ? (
            <Text style={{ color: mutedCol, fontSize: 12 }}>
              {language === 'vi' ? `Chưa tìm thấy chỗ ở tại ${destinationCity}.` : `No stays found right now for ${destinationCity}.`}
            </Text>
          ) : (
            displayHotels.slice(0, 6).map((h) => {
              const active = selectedHotel?.id === h.id;
              return (
                <TouchableOpacity
                  key={h.id}
                  testID={`mob-quickbook-select-${h.id}`}
                  onPress={() => setSelectedHotel(h)}
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: cardBg,
                      borderColor: active ? '#0B7A75' : borderCol,
                      borderWidth: active ? 2 : 1,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: textCol }}>
                      {h.name || h.hotelName}
                    </Text>
                    <Text style={{ fontSize: 11, color: mutedCol, marginTop: 2 }}>
                      {h.city || destinationCity}
                      {h.breakfastIncluded ? ` · ${language === 'vi' ? 'Gồm bữa sáng' : 'Breakfast included'}` : ''}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: '#0B7A75' }}>
                      {formatMoneyQuote(h.pricePerNight || 0, h.currency || 'VND')}
                    </Text>
                    <Text style={{ fontSize: 10, color: mutedCol }}>{t('hotels.perNightShort')}</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>

        {((kind === 'FLIGHT' && selectedFlight) || (kind === 'HOTEL' && selectedHotel)) && (
          <View style={[styles.checkoutBar, { backgroundColor: cardBg, borderTopColor: borderCol }]}>
            <View style={styles.payRow}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: mutedCol }}>{t('plan.quickBookTotalEstimate')}</Text>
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
                  placeholder={language === 'vi' ? 'Số thẻ (4242...)' : 'Card number (4242...)'}
                  placeholderTextColor={mutedCol}
                  style={[styles.cardInput, { borderColor: borderCol, color: textCol, flex: 1.3 }]}
                />
                <TextInput
                  value={quickCardHolder}
                  onChangeText={setQuickCardHolder}
                  placeholder={language === 'vi' ? 'Chủ thẻ' : 'Cardholder'}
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
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
                {isPaying
                  ? (language === 'vi' ? 'Đang xử lý thanh toán...' : 'Processing Payment...')
                  : kind === 'HOTEL'
                  ? (language === 'vi' ? 'Xác nhận phòng & gắn vào lịch trình' : 'Confirm Stay & Attach to Plan')
                  : (language === 'vi' ? 'Xác nhận vé & gắn vào lịch trình' : 'Confirm Flight & Attach to Plan')}
              </Text>
            </TouchableOpacity>
          </View>
        )}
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
  title: { fontSize: 16, fontWeight: '900', marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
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
    paddingVertical: 8,
    borderRadius: 10,
  },
  tabPillActiveDark: { backgroundColor: '#0E1B2C' },
  tabPillActiveTeal: { backgroundColor: '#0B7A75' },
  tabText: { fontSize: 12, fontWeight: '800' },
  originRow: { maxHeight: 44, paddingHorizontal: 16, marginTop: 10 },
  originChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 14,
    gap: 10,
  },
  checkoutBar: {
    padding: 16,
    borderTopWidth: 1,
  },
  payRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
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
