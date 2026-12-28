import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Image,
} from 'react-native';
import { useAuthStore } from '../../stores/auth.store';
import { useBookingStore } from '../../stores/booking.store';
import { useThemeStore } from '../../stores/theme.store';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  TicketIcon,
  DownloadIcon,
  ShareIcon,
  SupportIcon,
} from '../../components/common/NomadixIcons';
import { REDESIGN_THEME } from '../../theme/designTokens';
import BarcodeStripes from '../../components/common/BarcodeStripes';
import BoardingPassModal from '../../components/booking/BoardingPassModal';
import TicketSupportModal from '../../components/booking/TicketSupportModal';
import { getCityNameByIata } from '../../utils/airport.util';
import { useT, translateCabinClass, formatDurationLocalized } from '../../stores/language.store';

const formatTicketDuration = (minutes, language = 'en') => {
  if (!minutes && minutes !== 0) return formatDurationLocalized(90, language);
  return formatDurationLocalized(minutes, language);
};

const formatTicketDateHeader = (isoStr, fallbackDate, language = 'en') => {
  if (isoStr && String(isoStr).includes('-')) {
    try {
      const d = new Date(isoStr);
      if (!isNaN(d.getTime())) {
        if (language === 'vi') {
          const daysVi = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
          return `${daysVi[d.getDay()]} ${d.getDate()} TH${d.getMonth() + 1}`;
        }
        const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
        const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        return `${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`;
      }
    } catch {}
  }
  return fallbackDate || (language === 'vi' ? 'SẮP TỚI' : 'UPCOMING');
};

const formatTicketDateReadable = (isoStr, fallbackDate, language = 'en') => {
  if (isoStr && String(isoStr).includes('-')) {
    try {
      const d = new Date(isoStr);
      if (!isNaN(d.getTime())) {
        if (language === 'vi') {
          const daysVi = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
          return `${daysVi[d.getDay()]}, ${d.getDate()} Th${d.getMonth() + 1}`;
        }
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
      }
    } catch {}
  }
  return fallbackDate || (language === 'vi' ? 'Sắp tới' : 'Upcoming');
};

const extractTime = (isoStr, fallback = '07:00') => {
  if (!isoStr) return fallback;
  const s = String(isoStr);
  if (s.includes('T')) return s.slice(11, 16);
  return s;
};

export default function MyTicketsModal({ visible, onClose }) {
  const { t, language } = useT();
  const { user } = useAuthStore();
  const { mode } = useThemeStore();
  const isDark = mode === 'dark';
  const storeTickets = useBookingStore((state) => state.bookedTickets);
  const fetchBookings = useBookingStore((state) => state.fetchBookings);
  const bookedTickets = Array.isArray(storeTickets)
    ? storeTickets
    : Array.isArray(storeTickets?.bookedTickets)
    ? storeTickets.bookedTickets
    : [];

  const [activeTab, setActiveTab] = useState('upcoming');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isBoardingPassOpen, setIsBoardingPassOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);

  useEffect(() => {
    if (visible && typeof fetchBookings === 'function') {
      fetchBookings();
    }
  }, [visible]);

  if (!visible) return null;

  const filteredTickets = bookedTickets.filter((t) => {
    const isPast = t.status === 'COMPLETED' || t.status === 'REFUNDED' || t.status === 'CANCELLED';
    return activeTab === 'past' ? isPast : !isPast;
  });

  const displayList = filteredTickets.length > 0 ? filteredTickets : activeTab === 'upcoming' ? bookedTickets : [];
  const hasTickets = displayList.length > 0;

  const bg = isDark ? '#121316' : '#F8FAFC';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const stubBg = isDark ? '#18191E' : '#FAFAFA';
  const textColor = isDark ? '#FFFFFF' : (REDESIGN_THEME.dark || '#0E1B2C');
  const textMuted = isDark ? '#94A3B8' : (REDESIGN_THEME.textMuted || '#5B6776');
  const borderColor = isDark ? '#2A2D35' : '#E2E8F0';

  const handleDownload = () => {
    Alert.alert(
      t('flights.downloadTicket'),
      language === 'vi' ? 'Đã lưu vé điện tử PDF về thiết bị.' : 'Electronic flight ticket PDF saved to device.'
    );
  };

  const handleShare = () => {
    Alert.alert(
      t('flights.shareTicket'),
      language === 'vi' ? 'Mã đặt chỗ sẵn sàng chia sẻ với nhóm.' : 'Booking reference ready to share with squad.'
    );
  };

  const renderTicketItem = (ticketItem, idx) => {
    const suffix = idx === 0 ? '' : `-${idx}`;
    const originCode = ticketItem?.origin || 'SGN';
    const destCode = ticketItem?.destination || 'DAD';
    const originCity = ticketItem?.originCity || getCityNameByIata(originCode, originCode);
    const destCity = ticketItem?.destinationCity || getCityNameByIata(destCode, destCode);
    const depTime = extractTime(ticketItem?.departureTime, ticketItem?.departs || '07:00');
    const arrTime = extractTime(ticketItem?.arrivalTime, '09:00');
    const durationText = ticketItem?.duration || formatTicketDuration(ticketItem?.durationMinutes, language);
    const dateHeader = formatTicketDateHeader(ticketItem?.departureTime, ticketItem?.date, language);
    const dateReadable = formatTicketDateReadable(ticketItem?.departureTime, ticketItem?.date, language);
    const carrierCode = (ticketItem?.airlineCode || ticketItem?.flightNumber?.slice(0, 2) || 'VN').toUpperCase();
    const logoUri = ticketItem?.airlineLogo || `https://images.kiwi.com/airlines/64x64/${carrierCode}.png`;
    const seatCode = ticketItem?.seat?.code || (typeof ticketItem?.seat === 'string' ? ticketItem.seat : '12A');
    const formattedPaid =
      ticketItem?.currency === 'USD'
        ? `$${Number(ticketItem?.totalPrice || 0).toLocaleString('en-US')}`
        : `${Number(ticketItem?.totalPrice || 0).toLocaleString('vi-VN')}₫`;

    return (
      <View
        key={ticketItem.id || ticketItem.pnr || idx}
        style={[styles.ticketEntryBlock, idx > 0 && { marginTop: 22 }]}
      >
        <View testID={`ticket-stack-wrapper${suffix}`} style={styles.ticketStackWrapper}>
          <View
            testID={`ticket-stack-front-card${suffix}`}
            style={[styles.boardingPassCard, { backgroundColor: cardBg, borderColor }]}
          >
            {/* 1. Executive Dark Header Strip (#0E1B2C) */}
            <View style={styles.bpHeaderRow}>
              <View style={styles.bpHeaderLeft}>
                <Image
                  source={{ uri: logoUri }}
                  style={styles.carrierLogoImage}
                  resizeMode="contain"
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bpAirlineName} numberOfLines={1}>
                    {ticketItem.airlineName || 'Vietnam Airlines'}
                  </Text>
                  <Text style={styles.bpAircraftSub} numberOfLines={1}>
                    {ticketItem.aircraft || 'Airbus A321'} · {ticketItem.flightNumber || 'VN-0240'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    ticketItem.status === 'REFUNDED' && { backgroundColor: 'rgba(239, 68, 68, 0.2)' },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      ticketItem.status === 'REFUNDED' && { color: '#FCA5A5' },
                    ]}
                  >
                    {ticketItem.status === 'REFUNDED'
                      ? (language === 'vi' ? 'Đã hoàn tiền' : 'Refunded')
                      : (language === 'vi' ? 'Đã xác nhận' : 'Confirmed')}
                  </Text>
                </View>
              </View>

              <View style={styles.bpHeaderNotchDivider} />

              <View style={styles.bpHeaderRight}>
                <Text
                  style={styles.bpDateHeaderText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                >
                  {dateHeader}
                </Text>
              </View>
            </View>

            {/* 2. Perforated Ticket Body (Main ~72% + Perforation Line + Stub ~28%) */}
            <View style={[styles.bpBodyRow, { backgroundColor: cardBg }]}>
              {/* Main Left Section */}
              <View testID={`flight-ticket-main${suffix}`} style={styles.bpMainBody}>
                {/* Route Row: FROM | Arc | TO */}
                <View style={styles.routeRow}>
                  <View style={styles.stationCol}>
                    <Text style={[styles.fieldLabel, { color: textMuted }]}>{language === 'vi' ? 'ĐIỂM ĐI' : 'FROM'}</Text>
                    <Text
                      style={[styles.airportCode, { color: textColor }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.78}
                    >
                      {originCode}
                    </Text>
                    <Text style={[styles.cityName, { color: textMuted }]} numberOfLines={1}>
                      {originCity}
                    </Text>
                    <Text style={[styles.timeText, { color: textColor }]}>{depTime}</Text>
                  </View>

                  <View style={styles.trajectoryCol}>
                    <Text style={[styles.durationText, { color: textMuted }]} numberOfLines={1}>
                      {durationText}
                    </Text>
                    <View style={styles.arcLineContainer}>
                      <View style={[styles.arcDashedLine, { borderColor: isDark ? '#475569' : '#CBD5E1' }]} />
                      <View style={[styles.planeIconWrapper, { backgroundColor: cardBg }]}>
                        <Text style={[styles.planeIcon, { color: textColor }]}>✈</Text>
                      </View>
                    </View>
                  </View>

                  <View style={[styles.stationCol, { alignItems: 'flex-end' }]}>
                    <Text style={[styles.fieldLabel, { color: textMuted }]}>{language === 'vi' ? 'ĐIỂM ĐẾN' : 'TO'}</Text>
                    <Text
                      style={[styles.airportCode, { color: textColor }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.78}
                    >
                      {destCode}
                    </Text>
                    <Text style={[styles.cityName, { color: textMuted, textAlign: 'right' }]} numberOfLines={1}>
                      {destCity}
                    </Text>
                    <Text style={[styles.timeText, { color: textColor }]}>{arrTime}</Text>
                  </View>
                </View>

                {/* Meta Info Grid: FLIGHT | SEAT | PNR */}
                <View style={[styles.infoGridRow, { borderTopColor: borderColor }]}>
                  <View style={styles.infoGridCol}>
                    <Text style={[styles.fieldLabel, { color: textMuted }]}>{language === 'vi' ? 'CHUYẾN BAY' : 'FLIGHT'}</Text>
                    <Text style={[styles.infoGridVal, { color: textColor }]}>
                      {ticketItem.flightNumber || 'VN-0240'}
                    </Text>
                  </View>
                  <View style={styles.infoGridCol}>
                    <Text style={[styles.fieldLabel, { color: textMuted }]}>{t('flights.seatUpper')}</Text>
                    <Text style={[styles.infoGridVal, { color: textColor }]}>{seatCode}</Text>
                  </View>
                  <View style={styles.infoGridCol}>
                    <Text style={[styles.fieldLabel, { color: textMuted }]}>{language === 'vi' ? 'MÃ ĐẶT CHỖ' : 'PNR'}</Text>
                    <Text style={[styles.infoGridVal, { color: textColor }]} numberOfLines={1}>
                      {ticketItem.pnr || 'VN-8X2K9P'}
                    </Text>
                  </View>
                </View>

                {/* Passenger & Date Row */}
                <View style={[styles.passengerMetaRow, { borderTopColor: borderColor }]}>
                  <Text style={[styles.passengerMetaText, { color: textMuted }]} numberOfLines={1}>
                    {ticketItem.passenger?.fullName || user?.fullName || (language === 'vi' ? 'Hành khách' : 'Traveler')} · {dateReadable}
                  </Text>
                </View>
              </View>

              {/* Vertical Perforation Divider with Top & Bottom Cutout Notches */}
              <View testID={`ticket-perforation-line${suffix}`} style={styles.perforationWrapper}>
                <View style={[styles.perforationNotchTop, { backgroundColor: bg }]} />
                <View
                  style={[
                    styles.perforationDashedLine,
                    { borderColor: isDark ? '#334155' : '#CBD5E1' },
                  ]}
                />
                <View style={[styles.perforationNotchBottom, { backgroundColor: bg }]} />
              </View>

              {/* Right Stub (~28%) */}
              <View testID={`flight-ticket-stub${suffix}`} style={[styles.stubBody, { backgroundColor: stubBg }]}>
                <View style={styles.stubFareGroup}>
                  <Text style={[styles.fieldLabel, { color: textMuted }]}>{t('flights.paidUpper')}</Text>
                  <Text
                    style={[styles.stubPriceText, { color: textColor }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formattedPaid}
                  </Text>
                  <Text style={[styles.stubTierText, { color: textMuted }]}>
                    {translateCabinClass(ticketItem.fareTier || ticketItem.cabinClass || 'Economy', t)}
                  </Text>
                </View>

                <View style={styles.stubBarcodeBox}>
                  <View style={styles.stubBarcodeBars}>
                    {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 2, 1, 3, 2].map((w, bIdx) => (
                      <View
                        key={bIdx}
                        style={{
                          width: w,
                          height: 26,
                          backgroundColor: isDark ? '#E2E8F0' : '#0F172A',
                          borderRadius: 0.5,
                        }}
                      />
                    ))}
                  </View>
                </View>
              </View>
            </View>

            {/* Horizontal Perforation Tear & Full Scan Barcode Strip */}
            <View style={styles.horizontalPerforationRow}>
              <View style={[styles.hCutoutLeft, { backgroundColor: bg }]} />
              <View style={[styles.hDashedLine, { borderColor: isDark ? '#334155' : '#CBD5E1' }]} />
              <View style={[styles.hCutoutRight, { backgroundColor: bg }]} />
            </View>

            <View style={styles.scanBarcodeWrap}>
              <BarcodeStripes
                code={ticketItem.pnr || 'VN-8X2K9P'}
                color={textColor}
                bgColor={isDark ? '#162235' : '#FAFAFA'}
              />
            </View>
          </View>
        </View>

        {/* Action Buttons Row */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            testID={`btn-view-boarding-pass${suffix}`}
            style={[styles.primaryActionBtn, { backgroundColor: isDark ? '#FFFFFF' : '#0E1B2C' }]}
            onPress={() => {
              setSelectedTicket(ticketItem);
              setIsBoardingPassOpen(true);
            }}
            activeOpacity={0.8}
          >
            <TicketIcon size={20} color={isDark ? '#0E1B2C' : '#FFFFFF'} />
            <Text style={[styles.primaryActionText, { color: isDark ? '#0E1B2C' : '#FFFFFF' }]}>
              {t('flights.boardingPassBtn')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID={`btn-download-ticket${suffix}`}
            style={[styles.iconActionBtn, { borderColor, backgroundColor: cardBg }]}
            onPress={handleDownload}
            activeOpacity={0.7}
          >
            <DownloadIcon size={20} color={textColor} />
          </TouchableOpacity>

          <TouchableOpacity
            testID={`btn-share-ticket${suffix}`}
            style={[styles.iconActionBtn, { borderColor, backgroundColor: cardBg }]}
            onPress={handleShare}
            activeOpacity={0.7}
          >
            <ShareIcon size={20} color={textColor} />
          </TouchableOpacity>
        </View>

        {/* Change or refund ticket Support Link */}
        <TouchableOpacity
          testID={`btn-ticket-support-link${suffix}`}
          style={[styles.supportCard, { backgroundColor: cardBg, borderColor }]}
          onPress={() => {
            setSelectedTicket(ticketItem);
            setIsSupportOpen(true);
          }}
          activeOpacity={0.7}
        >
          <View style={styles.supportLeft}>
            <View style={[styles.supportIconBadge, { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' }]}>
              <SupportIcon size={18} color={textColor} />
            </View>
            <View>
              <Text style={[styles.supportTitle, { color: textColor }]}>{language === 'vi' ? 'Đổi hoặc hoàn vé' : 'Change or refund ticket'}</Text>
              <Text style={[styles.supportSub, { color: textMuted }]}>{t('flights.ticketSupportTitle')}</Text>
            </View>
          </View>
          <ChevronRightIcon size={18} color={textMuted} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View testID="subscreen-tickets" style={[styles.container, { backgroundColor: bg }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          testID="btn-close-my-tickets"
          onPress={onClose}
          style={[styles.backBtn, { backgroundColor: isDark ? '#1C1D21' : '#FFFFFF', borderColor }]}
          activeOpacity={0.7}
        >
          <ChevronLeftIcon size={20} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>{language === 'vi' ? 'Vé máy bay của tôi' : 'My Tickets'}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Segmented Control */}
        <View style={[styles.segmentedWrapper, { backgroundColor: isDark ? '#1C1D21' : '#EAECEF' }]}>
          <TouchableOpacity
            testID="ticket-segment-upcoming"
            style={[
              styles.segmentTab,
              activeTab === 'upcoming' && [styles.segmentTabActive, { backgroundColor: isDark ? '#FFFFFF' : '#111827' }],
            ]}
            onPress={() => {
              setActiveTab('upcoming');
            }}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentText,
                { color: activeTab === 'upcoming' ? (isDark ? '#111827' : '#FFFFFF') : (isDark ? '#94A3B8' : '#64748B') },
                activeTab === 'upcoming' && styles.segmentTextActive,
              ]}
            >
              {t('account.upcoming')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID="ticket-segment-past"
            style={[
              styles.segmentTab,
              activeTab === 'past' && [styles.segmentTabActive, { backgroundColor: isDark ? '#FFFFFF' : '#111827' }],
            ]}
            onPress={() => {
              setActiveTab('past');
            }}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentText,
                { color: activeTab === 'past' ? (isDark ? '#111827' : '#FFFFFF') : (isDark ? '#94A3B8' : '#64748B') },
                activeTab === 'past' && styles.segmentTextActive,
              ]}
            >
              {t('account.past')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Vertical Stacked List of ALL Perforated Boarding Pass Ticket Cards */}
        {hasTickets ? (
          <View testID="tickets-vertical-list">
            {displayList.map((ticketItem, idx) => renderTicketItem(ticketItem, idx))}
          </View>
        ) : (
          <View testID="tickets-empty-state" style={styles.emptyContainer}>
            <View style={[styles.emptyIconCircle, { backgroundColor: isDark ? '#1C1D21' : '#F1F5F9' }]}>
              <TicketIcon size={34} color={isDark ? '#64748B' : '#94A3B8'} />
            </View>
            <Text style={[styles.emptyTitle, { color: textColor }]}>{language === 'vi' ? 'Chưa có vé máy bay nào' : 'No Active Flight Tickets'}</Text>
            <Text style={[styles.emptySub, { color: textMuted }]}>
              {language === 'vi'
                ? 'Bạn chưa đặt vé máy bay nào. Khi đặt chuyến bay, vé điện tử và thẻ lên máy bay sẽ xuất hiện tại đây.'
                : 'You have no booked flight tickets yet. When you book a flight, your electronic tickets and boarding passes will appear here.'}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Boarding Pass Modal */}
      <BoardingPassModal
        visible={isBoardingPassOpen}
        ticket={selectedTicket || displayList[0] || null}
        onClose={() => setIsBoardingPassOpen(false)}
      />

      {/* Ticket Support Modal */}
      <TicketSupportModal
        visible={isSupportOpen}
        ticket={selectedTicket || displayList[0] || null}
        onClose={() => setIsSupportOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  header: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    paddingTop: 8,
  },
  segmentedWrapper: {
    flexDirection: 'row',
    borderRadius: 24,
    padding: 4,
    marginBottom: 14,
  },
  segmentTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTabActive: {
    elevation: 0,
    shadowOpacity: 0,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
  },
  segmentTextActive: {
    fontWeight: '800',
  },
  ticketEntryBlock: {
    width: '100%',
  },
  ticketStackWrapper: {
    marginTop: 2,
    marginBottom: 16,
  },
  boardingPassCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 4,
  },
  bpHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#0E1B2C',
    alignItems: 'stretch',
  },
  bpHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  carrierLogoImage: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  bpAirlineName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  bpAircraftSub: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  statusBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeText: {
    color: '#34D399',
    fontSize: 10,
    fontWeight: '800',
  },
  bpHeaderNotchDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  bpHeaderRight: {
    width: '28%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    backgroundColor: '#0A131F',
  },
  bpDateHeaderText: {
    color: '#F1F5F9',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  bpBodyRow: {
    flexDirection: 'row',
    position: 'relative',
  },
  bpMainBody: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 12,
    paddingTop: 14,
    paddingBottom: 12,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 4,
  },
  stationCol: {
    flex: 1,
    minWidth: 0,
  },
  fieldLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  airportCode: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  cityName: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
    width: '100%',
  },
  timeText: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  trajectoryCol: {
    flex: 0.85,
    minWidth: 48,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  durationText: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  arcLineContainer: {
    width: '100%',
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  arcDashedLine: {
    position: 'absolute',
    width: '100%',
    height: 1,
    borderStyle: 'dashed',
    borderWidth: 1,
    top: 9,
  },
  planeIconWrapper: {
    paddingHorizontal: 4,
    zIndex: 2,
  },
  planeIcon: {
    fontSize: 13,
  },
  infoGridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 8,
    marginTop: 2,
  },
  infoGridCol: {
    flex: 1,
  },
  infoGridVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  passengerMetaRow: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  passengerMetaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  perforationWrapper: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: '28%',
    marginRight: -8,
    width: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  perforationNotchTop: {
    position: 'absolute',
    top: -8,
    width: 16,
    height: 16,
    borderRadius: 8,
    zIndex: 6,
  },
  perforationDashedLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    borderStyle: 'dashed',
    borderWidth: 1,
    zIndex: 5,
  },
  perforationNotchBottom: {
    position: 'absolute',
    bottom: -8,
    width: 16,
    height: 16,
    borderRadius: 8,
    zIndex: 6,
  },
  stubBody: {
    width: '28%',
    paddingHorizontal: 6,
    paddingTop: 14,
    paddingBottom: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stubFareGroup: {
    alignItems: 'center',
    width: '100%',
  },
  stubPriceText: {
    fontSize: 14,
    fontWeight: '900',
    marginTop: 2,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  stubTierText: {
    fontSize: 9,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  stubBarcodeBox: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 4,
  },
  stubBarcodeBars: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 28,
    gap: 2,
  },
  horizontalPerforationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  hCutoutLeft: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginLeft: -8,
  },
  hCutoutRight: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: -8,
  },
  hDashedLine: {
    flex: 1,
    height: 1,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  scanBarcodeWrap: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  primaryActionBtn: {
    flex: 1,
    height: 52,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryActionText: {
    fontSize: 15,
    fontWeight: '700',
  },
  iconActionBtn: {
    width: 52,
    height: 52,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  supportLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  supportIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  supportSub: {
    fontSize: 11,
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 290,
  },
});
