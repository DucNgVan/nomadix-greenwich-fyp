import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  User,
  Camera,
  CreditCard,
  Ticket,
  Building2,
  ArrowLeftRight,
  Headphones,
  LogOut,
  Plus,
  Trash2,
  Plane,
  ChevronRight,
  ShieldCheck,
  Bookmark,
  Heart,
  MapPin,
} from 'lucide-react';
import { useAuthStore } from '../../stores/auth.store';
import { useGamificationStore } from '../../stores/gamification.store';
import { useBookingStore } from '../../stores/booking.store';
import { usePaymentStore, isValidLuhnCard } from '../../stores/payment.store';
import {
  useCurrencyStore,
  AVAILABLE_CURRENCIES,
  formatDisplayMoney,
} from '../../stores/currency.store';
import { useThemeStore } from '../../stores/theme.store';
import { useT } from '../../stores/language.store';
import { useNotificationStore } from '../../stores/notification.store';
import { useBlueprintStore } from '../../stores/blueprint.store';
import { usePlacesStore } from '../../stores/places.store';
import { formatVND, getInitials, getLevelFrameSpec } from '../../utils/format';
import AchievementsGrid from '../../components/common/AchievementsGrid';
import HelpSupportModal from '../../components/support/HelpSupportModal';
import TicketPostBookingModal from '../../components/booking/TicketPostBookingModal';
import LocationDetailModal, { LocationCardTarget } from '../../components/explore/LocationDetailModal';
import type { BookedTicket } from '../../stores/booking.store';

type ProfilePanel = null | 'account' | 'cards' | 'tickets' | 'bookings' | 'saved' | 'currency' | 'legal';

export default function ProfilePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, sessionExpired, updateProfile, fetchCurrentUser, logout } = useAuthStore();
  const {
    level,
    xp,
    nextLevelXp,
    tripsCount,
    checkinsCount,
    earnedBadges,
    fetchProfile,
  } = useGamificationStore();
  const {
    bookedTickets,
    bookedHotels,
    fetchBookings,
    submitManualPostBookingRequest,
  } = useBookingStore();
  const [hotelRefundBusyId, setHotelRefundBusyId] = useState<string | null>(null);
  const [hotelRefundReceipts, setHotelRefundReceipts] = useState<Record<string, string>>({});
  const {
    cards,
    fetchCards,
    addCard,
    syncAddCard,
    removeCard,
    syncRemoveCard,
    setDefaultCard,
    syncSetDefaultCard,
  } = usePaymentStore();
  const { rates, fetchRates, displayCurrency, setDisplayCurrency } = useCurrencyStore();
  const { mode: theme, toggleTheme } = useThemeStore();
  const { t, language, setLanguage } = useT();
  const isVi = language === 'vi';
  const pendingNavigationTarget = useNotificationStore((s) => s.pendingNavigationTarget);
  const clearPendingNavigationTarget = useNotificationStore((s) => s.clearPendingNavigationTarget);

  const {
    blueprints = [],
    savedBlueprintIds = [],
    likedBlueprintIds = [],
    fetchBlueprints,
    toggleSaveBlueprint,
    toggleLikeBlueprint,
    forkBlueprint,
  } = useBlueprintStore();
  const {
    favoritePlaces = [],
    fetchFavoritePlaces,
    toggleFavoritePlace,
  } = usePlacesStore();

  const [savedSubTab, setSavedSubTab] = useState<'plans' | 'liked' | 'places'>('plans');
  const [locationTarget, setLocationTarget] = useState<LocationCardTarget | null>(null);

  const initialModal = searchParams.get('modal');
  const [activePanel, setActivePanel] = useState<ProfilePanel>(
    initialModal === 'tickets'
      ? 'tickets'
      : initialModal === 'bookings'
      ? 'bookings'
      : null
  );
  const [supportOpen, setSupportOpen] = useState(initialModal === 'support');
  const [supportInitialTicketId, setSupportInitialTicketId] = useState<string | null>(
    pendingNavigationTarget?.modal === 'support' ? pendingNavigationTarget?.ticketId || null : null
  );
  const [managingTicket, setManagingTicket] = useState<BookedTicket | null>(null);

  // Account Settings & Avatar state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);
  const accountRowRef = useRef<HTMLDivElement | null>(null);

  // Add Card state (CVV is validated locally only — never sent to server per PCI-DSS)
  const [cardNum, setCardNum] = useState('');
  const [cardHolder, setCardHolder] = useState(user?.fullName || '');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardError, setCardError] = useState<string | null>(null);
  const [cardSaving, setCardSaving] = useState(false);

  // Currency Converter state
  const [convAmount, setConvAmount] = useState('100');
  const [fromCurr, setFromCurr] = useState('USD');
  const [toCurr, setToCurr] = useState('VND');

  useEffect(() => {
    if (typeof fetchCurrentUser === 'function') {
      fetchCurrentUser();
    }
    if (typeof fetchCards === 'function') {
      fetchCards();
    }
    if (typeof fetchBookings === 'function') {
      fetchBookings();
    }
    if (typeof fetchBlueprints === 'function') {
      fetchBlueprints();
    }
    if (typeof fetchFavoritePlaces === 'function') {
      fetchFavoritePlaces();
    }
    fetchProfile();
    fetchRates();
  }, [user?.id, fetchCurrentUser, fetchCards, fetchBookings, fetchBlueprints, fetchFavoritePlaces, fetchProfile, fetchRates]);

  useEffect(() => {
    setFullName(user?.fullName || '');
    setPhoneNumber(user?.phoneNumber || user?.phone || '');
    setCardHolder(user?.fullName || '');
  }, [user?.fullName, user?.phoneNumber, user?.phone]);

  useEffect(() => {
    const m = searchParams.get('modal');
    if (m === 'tickets') setActivePanel('tickets');
    else if (m === 'bookings') setActivePanel('bookings');
    else if (m === 'support') {
      if (pendingNavigationTarget?.modal === 'support' && pendingNavigationTarget?.ticketId) {
        setSupportInitialTicketId(pendingNavigationTarget.ticketId);
        clearPendingNavigationTarget?.();
      }
      setSupportOpen(true);
    }
  }, [searchParams, pendingNavigationTarget, clearPendingNavigationTarget]);

  const frame = getLevelFrameSpec(level, null, language);
  const progressPct =
    nextLevelXp === null
      ? 100
      : Math.min(100, Math.round((xp / Math.max(1, nextLevelXp)) * 100));
  const convertedValue =
    (Number(convAmount || 0) / (rates[fromCurr] || 1)) * (rates[toCurr] || 1);

  const defaultCard = cards.find((c) => c.isDefault) || cards[0] || null;
  const latestTicket = bookedTickets[0] || null;
  const ticketSubtitle = latestTicket
    ? `${latestTicket.flight.origin} → ${latestTicket.flight.destination} · ${isVi ? 'Mã đặt chỗ' : 'PNR'} ${latestTicket.pnr}`
    : isVi
    ? 'Chưa có vé máy bay đang hoạt động'
    : 'No active flight tickets';
  const latestStay = bookedHotels[0] || null;
  const hotelSubtitle = latestStay
    ? isVi
      ? `${bookedHotels.length} đặt phòng sắp tới · ${latestStay.hotel.name}`
      : `${bookedHotels.length} upcoming stay${bookedHotels.length > 1 ? 's' : ''} · ${latestStay.hotel.name}`
    : isVi
    ? 'Chưa có đặt phòng khách sạn'
    : 'No active hotel bookings';
  const cardSubtitle = defaultCard
    ? `${defaultCard.brand} •••• ${defaultCard.last4} · ${
        isVi
          ? defaultCard.isDefault
            ? 'Thẻ mặc định'
            : 'Đã lưu'
          : defaultCard.isDefault
          ? 'Default card'
          : 'Saved'
      }`
    : isVi
    ? 'Chưa có thẻ đã lưu · Nhấn để thêm'
    : 'No saved cards · Tap to add';

  const handleAvatarSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      try {
        if (dataUrl.startsWith('data:image/')) {
          await updateProfile({ avatarFileData: dataUrl });
          setSavedNotice(isVi ? 'Đã cập nhật ảnh đại diện!' : 'Profile photo updated!');
          setTimeout(() => setSavedNotice(null), 2500);
        }
      } catch (err: unknown) {
        setSavedNotice(
          (err as Error)?.message ||
            (isVi
              ? 'Không thể tải lên ảnh đại diện. Vui lòng thử lại.'
              : 'Failed to upload profile photo. Please try again.')
        );
        setTimeout(() => setSavedNotice(null), 3500);
      } finally {
        setAvatarUploading(false);
      }
    };
    reader.onerror = () => setAvatarUploading(false);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await updateProfile({
      fullName: fullName.trim(),
      phoneNumber: phoneNumber.trim(),
    });
    if (ok) {
      setSavedNotice(isVi ? 'Đã lưu cài đặt tài khoản!' : 'Account settings saved!');
      setTimeout(() => setSavedNotice(null), 2500);
    }
  };

  const openPanel = (panel: ProfilePanel) => {
    setActivePanel((cur) => (cur === panel ? null : panel));
    if (searchParams.get('modal')) setSearchParams({}, { replace: true });
  };

  const handleHeaderEditAccount = () => {
    setActivePanel('account');
    if (searchParams.get('modal')) setSearchParams({}, { replace: true });
    if (typeof accountRowRef.current?.scrollIntoView === 'function') {
      accountRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-6">
      {sessionExpired && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 px-4 py-3 flex items-center justify-between gap-3 text-xs font-bold text-amber-900 dark:text-amber-200">
          <span>
            {isVi
              ? 'Phiên truy cập 15 phút đã hết hạn. Vui lòng đăng nhập lại để làm mới dữ liệu riêng tư.'
              : 'Your 15-minute access session expired. Sign in again to refresh live private data.'}
          </span>
          <button
            type="button"
            onClick={() => logout()}
            className="px-3 py-1.5 rounded-lg bg-[#0E1B2C] text-white text-xs font-extrabold shrink-0"
          >
            {isVi ? 'Đăng nhập lại' : 'Sign In Again'}
          </button>
        </div>
      )}

      {/* 1:1 Mobile Profile Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isVi ? 'TÀI KHOẢN' : 'ACCOUNT'}
          </p>
          <h1 className="text-2xl font-black tracking-tight text-[#0E1B2C] dark:text-white">
            {isVi ? 'Hồ sơ' : 'Profile'}
          </h1>
        </div>
        <button
          type="button"
          onClick={handleHeaderEditAccount}
          aria-label={isVi ? 'Chỉnh sửa cài đặt tài khoản' : 'Edit account settings'}
          className="w-10 h-10 rounded-full border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] flex items-center justify-center hover:bg-slate-50 dark:hover:bg-[#24262E] transition"
        >
          <User className="w-4 h-4 text-[#0E1B2C] dark:text-white" />
        </button>
      </div>

      {/* 1:1 Mobile Refined Hero Personal Card (Avatar + Level XP + 3 Stat Boxes Combined) */}
      <div className="rounded-[22px] bg-white dark:bg-[#1C1D21] border border-[#E2E8F0] dark:border-[#2A2D35] p-5 space-y-4 shadow-sm">
        <input
          ref={avatarFileInputRef}
          data-testid="web-avatar-file-input"
          type="file"
          accept="image/*"
          onChange={handleAvatarSelected}
          className="hidden"
        />
        {savedNotice && activePanel !== 'account' && (
          <div className="text-xs font-bold text-[#0B7A75] dark:text-emerald-400">{savedNotice}</div>
        )}
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            data-testid="web-avatar-upload-btn"
            onClick={() => avatarFileInputRef.current?.click()}
            disabled={avatarUploading}
            aria-label={isVi ? 'Cập nhật ảnh đại diện' : 'Update profile photo'}
            title={isVi ? 'Nhấn để cập nhật ảnh đại diện' : 'Click to update profile photo'}
            className="relative group shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-[#0B7A75]"
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                style={{ borderColor: frame.color }}
                className="w-14 h-14 rounded-full object-cover border-[3px]"
              />
            ) : (
              <div
                style={{ borderColor: frame.color }}
                className="w-14 h-14 rounded-full bg-[#0E1B2C] text-white border-[3px] flex items-center justify-center text-lg font-black"
              >
                {getInitials(user?.fullName || 'N')}
              </div>
            )}
            <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] border-2 border-white dark:border-[#1C1D21] flex items-center justify-center shadow-sm group-hover:scale-105 transition">
              <Camera className="w-3 h-3" />
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-extrabold truncate text-[#0E1B2C] dark:text-white">
              {user?.fullName || (isVi ? 'Du khách Nomadix' : 'Nomadix Traveler')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
            <p style={{ color: frame.color }} className="text-[11px] font-extrabold mt-0.5">
              {frame.label}
            </p>
          </div>

          <span className="px-3 py-1 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-xs font-extrabold text-[#0F172A] dark:text-slate-100 shrink-0">
            {isVi
              ? user?.role === 'ADMIN'
                ? 'Quản trị viên'
                : 'Nhà thám hiểm'
              : user?.role || 'Explorer'}
          </span>
        </div>

        {/* Explorer Level & XP Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>
              {isVi
                ? `Cấp thám hiểm ${level} • ${xp.toLocaleString()} XP`
                : `Explorer Level ${level} • ${xp.toLocaleString()} XP`}
            </span>
            <span className="font-mono text-[11px] text-slate-500">{progressPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#2A2D35] overflow-hidden">
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full rounded-full bg-[#0F172A] dark:bg-white transition-all"
            />
          </div>
        </div>

        {/* 3 Compact Stat Boxes Inside Hero Card */}
        <div className="grid grid-cols-3 gap-2.5 pt-0.5 text-center">
          <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#121316] border border-[#E2E8F0] dark:border-[#2A2D35] py-3 px-2">
            <div className="text-lg font-black text-[#0E1B2C] dark:text-white">{tripsCount}</div>
            <div className="text-[11px] font-semibold text-slate-500">{isVi ? 'Chuyến đi' : 'Trips'}</div>
          </div>
          <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#121316] border border-[#E2E8F0] dark:border-[#2A2D35] py-3 px-2">
            <div className="text-lg font-black text-[#0E1B2C] dark:text-white">{checkinsCount}</div>
            <div className="text-[11px] font-semibold text-slate-500">{isVi ? 'Điểm đến' : 'Check-ins'}</div>
          </div>
          <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#121316] border border-[#E2E8F0] dark:border-[#2A2D35] py-3 px-2">
            <div className="text-lg font-black text-[#0E1B2C] dark:text-white">
              {earnedBadges.length}
            </div>
            <div className="text-[11px] font-semibold text-slate-500">{isVi ? 'Huy hiệu' : 'Badges'}</div>
          </div>
        </div>
      </div>

      {/* Achievements 2-Column Collectible Showcase (1:1 Mobile, strictly titled "Achievements") */}
      <div className="rounded-[22px] bg-white dark:bg-[#1C1D21] border border-[#E2E8F0] dark:border-[#2A2D35] p-5 shadow-sm">
        <AchievementsGrid badges={earnedBadges} frameColor={frame.color} />
      </div>

      {/* Region 1: SERVICES & BOOKINGS (Inline Accordion Expansion Directly Beneath Each Row) */}
      <section className="space-y-2">
        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
          {isVi ? 'DỊCH VỤ & ĐẶT CHỖ' : 'SERVICES & BOOKINGS'}
        </h3>
        <div className="rounded-[22px] bg-white dark:bg-[#1C1D21] border border-[#E2E8F0] dark:border-[#2A2D35] divide-y divide-[#F1F5F9] dark:divide-[#262932] overflow-hidden">
          <div>
            <button
              type="button"
              data-testid="web-profile-open-tickets"
              aria-expanded={activePanel === 'tickets'}
              onClick={() => openPanel('tickets')}
              className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#22252D] transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center shrink-0">
                <Ticket className="w-4.5 h-4.5 text-[#0F172A] dark:text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
                  {isVi ? 'Vé máy bay của tôi' : 'My Tickets'}
                </div>
                <div className="text-xs text-slate-500 truncate">{ticketSubtitle}</div>
              </div>
              {bookedTickets.length > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-[#0F172A] dark:bg-[#1E293B] text-white text-[11px] font-extrabold shrink-0">
                  {isVi ? `${bookedTickets.length} vé` : `${bookedTickets.length} active`}
                </span>
              )}
              <ChevronRight
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  activePanel === 'tickets' ? 'rotate-90 text-[#0B7A75]' : ''
                }`}
              />
            </button>
            {activePanel === 'tickets' && (
              <div
                data-testid="web-profile-panel-tickets"
                className="px-4 py-4 bg-[#F8FAFC] dark:bg-[#16181D] border-t border-[#E2E8F0]/80 dark:border-[#2A2D35]"
              >
                {bookedTickets.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {isVi ? 'Chưa có vé máy bay nào được đặt.' : 'No booked flights yet.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {bookedTickets.map((tkt) => {
                      const rawTicketStatus = tkt.postBookingStatus || tkt.status || 'BOOKED';
                      const ticketStatusLabel = isVi
                        ? rawTicketStatus === 'CANCELLED'
                          ? 'ĐÃ HỦY'
                          : rawTicketStatus === 'REFUNDED'
                          ? 'ĐÃ HOÀN TIỀN'
                          : rawTicketStatus === 'MANUAL_REVIEW'
                          ? 'ĐANG XÉT DUYỆT'
                          : rawTicketStatus === 'CHANGED'
                          ? 'ĐÃ ĐỔI CHUYẾN'
                          : 'ĐÃ XUẤT VÉ'
                        : rawTicketStatus;
                      return (
                      <div
                        key={tkt.id}
                        className="rounded-2xl bg-[#0E1B2C] text-white p-5 space-y-3 border border-white/10"
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                          <span>{tkt.flight.airlineName}</span>
                          <span className="font-mono font-black">{tkt.pnr}</span>
                        </div>
                        <div className="flex items-center justify-between font-mono text-2xl font-black">
                          <span>{tkt.flight.origin}</span>
                          <Plane className="w-5 h-5 text-emerald-400" />
                          <span>{tkt.flight.destination}</span>
                        </div>
                        <div className="pt-2 border-t border-white/15 flex items-center justify-between text-xs text-slate-300">
                          <span>
                            {tkt.passengers?.[0]?.fullName} · {isVi ? 'Ghế' : 'Seat'}{' '}
                            {tkt.passengers?.[0]?.seat || '12A'}
                          </span>
                          <span className="font-mono font-bold text-white">
                            {formatDisplayMoney(tkt.totalAmount, tkt.flight?.price?.currency || 'VND')}
                          </span>
                        </div>
                        <div className="pt-2 flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-mono font-bold text-emerald-200">
                            {ticketStatusLabel}
                          </span>
                          <button
                            type="button"
                            data-testid={`web-ticket-manage-${tkt.id}`}
                            onClick={() => setManagingTicket(tkt)}
                            className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-extrabold transition"
                          >
                            {isVi ? 'Quản lý / Hoàn vé' : 'Manage / Refund'}
                          </button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <button
              type="button"
              data-testid="web-profile-open-bookings"
              aria-expanded={activePanel === 'bookings'}
              onClick={() => openPanel('bookings')}
              className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#22252D] transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center shrink-0">
                <Building2 className="w-4.5 h-4.5 text-[#0F172A] dark:text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
                  {isVi ? 'Đặt phòng của tôi' : 'My Bookings'}
                </div>
                <div className="text-xs text-slate-500 truncate">{hotelSubtitle}</div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  activePanel === 'bookings' ? 'rotate-90 text-[#0B7A75]' : ''
                }`}
              />
            </button>
            {activePanel === 'bookings' && (
              <div
                data-testid="web-profile-panel-bookings"
                className="px-4 py-4 bg-[#F8FAFC] dark:bg-[#16181D] border-t border-[#E2E8F0]/80 dark:border-[#2A2D35]"
              >
                {bookedHotels.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {isVi ? 'Chưa có đặt phòng khách sạn nào.' : 'No booked hotel stays yet.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {bookedHotels.map((stay) => {
                      const hotelState = stay.postBookingStatus || stay.status || 'CONFIRMED';
                      const isRefundedOrClosed = hotelState === 'REFUNDED' || hotelState === 'CANCELLED';
                      const isPendingReview = hotelState === 'MANUAL_REVIEW' || Boolean(hotelRefundReceipts[stay.id]);
                      return (
                        <div
                          key={stay.id}
                          className="p-4 rounded-2xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-extrabold ${
                                isRefundedOrClosed
                                  ? 'text-emerald-600'
                                  : isPendingReview
                                  ? 'text-amber-600'
                                  : 'text-[#0B7A75]'
                              }`}
                            >
                              {isRefundedOrClosed
                                ? isVi
                                  ? 'ĐÃ HOÀN TIỀN / ĐÃ HỦY'
                                  : 'REFUNDED / CANCELLED'
                                : isPendingReview
                                ? isVi
                                  ? 'ĐANG XÉT DUYỆT HOÀN TIỀN'
                                  : 'REFUND IN REVIEW'
                                : isVi
                                ? 'ĐÃ XÁC NHẬN VOUCHER'
                                : 'CONFIRMED VOUCHER'}
                            </span>
                            <span className="font-mono text-xs font-black">{stay.voucherCode}</span>
                          </div>
                          <div className="text-sm font-extrabold">{stay.hotel.name}</div>
                          <div className="text-xs text-slate-500">
                            {stay.checkIn} → {stay.checkOut} · {isVi ? 'Khách:' : 'Guest:'} {stay.guestName}
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div className="font-mono text-sm font-extrabold text-[#0B7A75]">
                              {formatDisplayMoney(stay.totalAmount, stay.hotel?.currency || 'VND')}
                            </div>
                            {!isRefundedOrClosed && (
                              <button
                                type="button"
                                data-testid={`web-btn-hotel-refund-${stay.id}`}
                                disabled={hotelRefundBusyId === stay.id || isPendingReview}
                                onClick={async () => {
                                  setHotelRefundBusyId(stay.id);
                                  try {
                                    const res = await submitManualPostBookingRequest(stay.id, {
                                      requestType: 'HOTEL_REFUND_REQUEST',
                                      details: `Traveler requested hotel cancellation/refund for ${stay.voucherCode}`,
                                    });
                                    setHotelRefundReceipts((prev) => ({
                                      ...prev,
                                      [stay.id]: res?.ticketNumber || 'QUEUED',
                                    }));
                                  } catch {
                                    // ignore inline error silently
                                  } finally {
                                    setHotelRefundBusyId(null);
                                  }
                                }}
                                className="px-3 py-1.5 rounded-full border border-[#E2E8F0] dark:border-[#2A2D35] text-[11px] font-extrabold text-[#B91C1C] dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50 transition"
                              >
                                {hotelRefundReceipts[stay.id]
                                  ? isVi
                                    ? `Đã gửi (${hotelRefundReceipts[stay.id]})`
                                    : `Requested (${hotelRefundReceipts[stay.id]})`
                                  : hotelRefundBusyId === stay.id
                                  ? isVi
                                    ? 'Đang gửi...'
                                    : 'Submitting...'
                                  : isVi
                                  ? 'Yêu cầu hủy / hoàn tiền'
                                  : 'Request Cancel / Refund'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Row 3: Saved & Favorites (Saved Plans | Liked Plans | Saved Places) */}
          <div>
            <button
              type="button"
              data-testid="web-profile-open-saved"
              aria-expanded={activePanel === 'saved'}
              onClick={() => openPanel('saved')}
              className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#22252D] transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center shrink-0">
                <Bookmark className="w-4.5 h-4.5 text-[#0F172A] dark:text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
                  {isVi ? 'Đã lưu & Yêu thích' : 'Saved & Favorites'}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {isVi
                    ? `${savedBlueprintIds.length} đã lưu · ${likedBlueprintIds.length} đã thích · ${favoritePlaces.length} địa điểm`
                    : `${savedBlueprintIds.length} saved · ${likedBlueprintIds.length} liked · ${favoritePlaces.length} places`}
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  activePanel === 'saved' ? 'rotate-90 text-[#0B7A75]' : ''
                }`}
              />
            </button>

            {activePanel === 'saved' && (
              <div
                data-testid="web-profile-panel-saved"
                className="px-4 py-4 bg-[#F8FAFC] dark:bg-[#16181D] border-t border-[#E2E8F0]/80 dark:border-[#2A2D35] space-y-3"
              >
                <div className="rounded-full bg-[#ECEFF3] dark:bg-[#1C1D21] p-1 border border-[#E3E6E0] dark:border-[#2A2D35] grid grid-cols-3">
                  <button
                    type="button"
                    data-testid="web-saved-tab-plans"
                    onClick={() => setSavedSubTab('plans')}
                    className={`h-8 rounded-full text-[11px] font-extrabold transition ${
                      savedSubTab === 'plans'
                        ? 'bg-[#0E1B2C] text-white dark:bg-white dark:text-[#0E1B2C]'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isVi ? 'Lịch trình đã lưu' : 'Saved Plans'}
                  </button>
                  <button
                    type="button"
                    data-testid="web-saved-tab-liked"
                    onClick={() => setSavedSubTab('liked')}
                    className={`h-8 rounded-full text-[11px] font-extrabold transition ${
                      savedSubTab === 'liked'
                        ? 'bg-[#0E1B2C] text-white dark:bg-white dark:text-[#0E1B2C]'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isVi ? 'Lịch trình đã thích' : 'Liked Plans'}
                  </button>
                  <button
                    type="button"
                    data-testid="web-saved-tab-places"
                    onClick={() => setSavedSubTab('places')}
                    className={`h-8 rounded-full text-[11px] font-extrabold transition ${
                      savedSubTab === 'places'
                        ? 'bg-[#0E1B2C] text-white dark:bg-white dark:text-[#0E1B2C]'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isVi ? 'Địa điểm đã lưu' : 'Saved Places'}
                  </button>
                </div>

                {savedSubTab === 'plans' && (() => {
                  const savedPlans = blueprints.filter(
                    (b) => b.isSavedByMe || savedBlueprintIds.includes(b.id)
                  );
                  if (savedPlans.length === 0) {
                    return (
                      <p className="text-xs text-slate-500">
                        {isVi
                          ? 'Chưa có lịch trình nào được lưu. Hãy lưu chuyến đi từ Khám phá → Lịch trình.'
                          : 'No saved plans yet. Save trips from Explore → Plans.'}
                      </p>
                    );
                  }
                  return (
                    <div className="space-y-2.5">
                      {savedPlans.map((bp) => (
                        <div
                          key={bp.id}
                          className="p-3.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#0E1B2C] dark:text-white truncate">{bp.title}</div>
                            <div className="text-[11px] text-slate-500">
                              {bp.destinationCity} ·{' '}
                              {isVi
                                ? `${bp.totalDays}N · ${bp.stopCount} điểm dừng`
                                : `${bp.totalDays}D · ${bp.stopCount} stops`}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleSaveBlueprint?.(bp.id)}
                              className="p-1.5 rounded-full border border-[#E3E6E0] dark:border-[#2A2D35] text-emerald-600"
                              title={isVi ? 'Bỏ lưu' : 'Remove from saved'}
                            >
                              <Bookmark className="w-3.5 h-3.5 fill-current" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await forkBlueprint?.(bp.id, {
                                  destinationCity: bp.destinationCity,
                                  tripPace: bp.tripPace,
                                });
                                if (res?.itinerary?.id) {
                                  navigate(`/plan/${encodeURIComponent(res.itinerary.id)}`);
                                }
                              }}
                              className="px-3 py-1 rounded-full bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-[11px] font-extrabold"
                            >
                              {isVi ? 'Dùng lịch trình' : 'Use Plan'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}

                {savedSubTab === 'liked' && (() => {
                  const likedPlans = blueprints.filter(
                    (b) => b.isLikedByMe || likedBlueprintIds.includes(b.id)
                  );
                  if (likedPlans.length === 0) {
                    return (
                      <p className="text-xs text-slate-500">
                        {isVi
                          ? 'Chưa có lịch trình yêu thích nào. Hãy nhấn thích các chuyến đi ở Khám phá → Lịch trình.'
                          : 'No liked plans yet. Like trips in Explore → Plans.'}
                      </p>
                    );
                  }
                  return (
                    <div className="space-y-2.5">
                      {likedPlans.map((bp) => (
                        <div
                          key={bp.id}
                          className="p-3.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#0E1B2C] dark:text-white truncate">{bp.title}</div>
                            <div className="text-[11px] text-slate-500">
                              {bp.destinationCity} ·{' '}
                              {isVi
                                ? `${bp.totalDays}N · ${bp.stopCount} điểm dừng`
                                : `${bp.totalDays}D · ${bp.stopCount} stops`}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleLikeBlueprint?.(bp.id)}
                              className="p-1.5 rounded-full border border-[#E3E6E0] dark:border-[#2A2D35] text-rose-500"
                              title={isVi ? 'Bỏ thích' : 'Unlike'}
                            >
                              <Heart className="w-3.5 h-3.5 fill-current" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await forkBlueprint?.(bp.id, {
                                  destinationCity: bp.destinationCity,
                                  tripPace: bp.tripPace,
                                });
                                if (res?.itinerary?.id) {
                                  navigate(`/plan/${encodeURIComponent(res.itinerary.id)}`);
                                }
                              }}
                              className="px-3 py-1 rounded-full bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-[11px] font-extrabold"
                            >
                              {isVi ? 'Dùng lịch trình' : 'Use Plan'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}

                {savedSubTab === 'places' && (
                  favoritePlaces.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isVi
                        ? 'Chưa có địa điểm yêu thích nào. Hãy khám phá tại Khám phá → Địa điểm và nhấn ❤️ để lưu lại.'
                        : 'No favorite places yet. Explore locations under Explore → Locate and tap ❤️ to save them here.'}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {favoritePlaces.map((fp) => (
                        <div
                          key={fp.id || fp.placeKey}
                          onClick={() =>
                            setLocationTarget({
                              id: fp.id,
                              name: fp.name,
                              locationName: fp.name,
                              city: fp.city || '',
                              country: fp.country || '',
                              category: fp.category,
                              address: fp.address,
                              lat: fp.lat,
                              lng: fp.lng,
                              rating: fp.rating,
                              description: fp.description,
                              image: fp.imageUrl || fp.image || null,
                              fallbackPhotoUri: fp.imageUrl || fp.image || null,
                            })
                          }
                          className="p-3.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] flex items-center justify-between gap-3 cursor-pointer hover:border-slate-400 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {(fp.imageUrl || fp.image) ? (
                              <img
                                src={fp.imageUrl || fp.image || ''}
                                alt={fp.name}
                                className="w-11 h-11 rounded-xl object-cover shrink-0 bg-slate-100"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] flex items-center justify-center shrink-0">
                                <MapPin className="w-4 h-4 text-[#0B7A75]" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#0E1B2C] dark:text-white truncate">
                                {fp.name}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {fp.category || (isVi ? 'Tham quan' : 'Sights')}{' '}
                                {fp.city ? `· ${fp.city}` : ''}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavoritePlace?.(fp);
                            }}
                            className="p-1.5 rounded-full border border-rose-200 dark:border-rose-800 text-rose-500 shrink-0"
                            title={isVi ? 'Bỏ yêu thích' : 'Remove favorite'}
                          >
                            <Heart className="w-3.5 h-3.5 fill-current" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Region 2: PAYMENT & FINANCE (Inline Accordion Expansion Directly Beneath Each Row) */}
      <section className="space-y-2">
        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
          {isVi ? 'THANH TOÁN & TÀI CHÍNH' : 'PAYMENT & FINANCE'}
        </h3>
        <div className="rounded-[22px] bg-white dark:bg-[#1C1D21] border border-[#E2E8F0] dark:border-[#2A2D35] divide-y divide-[#F1F5F9] dark:divide-[#262932] overflow-hidden">
          <div>
            <button
              type="button"
              data-testid="web-profile-open-cards"
              aria-expanded={activePanel === 'cards'}
              onClick={() => openPanel('cards')}
              className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#22252D] transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center shrink-0">
                <CreditCard className="w-4.5 h-4.5 text-[#0F172A] dark:text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
                  {isVi ? 'Phương thức thanh toán' : 'Payment Methods'}
                </div>
                <div className="text-xs text-slate-500 truncate">{cardSubtitle}</div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  activePanel === 'cards' ? 'rotate-90 text-[#0B7A75]' : ''
                }`}
              />
            </button>
            {activePanel === 'cards' && (
              <div
                data-testid="web-profile-panel-cards"
                className="px-4 py-4 bg-[#F8FAFC] dark:bg-[#16181D] border-t border-[#E2E8F0]/80 dark:border-[#2A2D35] space-y-3"
              >
                {cards.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-5 h-5 text-[#0B7A75]" />
                      <div>
                        <div className="text-xs font-extrabold">
                          {c.brand} •••• {c.last4}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.holderName}
                          {c.expiry ? ` · ${isVi ? 'Hết hạn' : 'Exp'} ${c.expiry}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!c.isDefault && (
                        <button
                          type="button"
                          onClick={() =>
                            typeof syncSetDefaultCard === 'function'
                              ? syncSetDefaultCard(c.id)
                              : setDefaultCard(c.id)
                          }
                          className="text-[11px] font-bold text-[#0B7A75]"
                        >
                          {isVi ? 'Đặt mặc định' : 'Set Default'}
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={isVi ? 'Xóa thẻ' : 'Remove card'}
                        onClick={() =>
                          typeof syncRemoveCard === 'function'
                            ? syncRemoveCard(c.id)
                            : removeCard(c.id)
                        }
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {cardError && (
                  <div className="text-xs font-bold text-red-600 dark:text-red-400">{cardError}</div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#E3E6E0] dark:border-[#2A2D35]">
                  <input
                    type="text"
                    value={cardNum}
                    onChange={(e) => {
                      setCardNum(e.target.value);
                      setCardError(null);
                    }}
                    placeholder={isVi ? 'Số thẻ (13-19 chữ số)' : 'Card number (13-19 digits)'}
                    className="h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] text-xs"
                  />
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder={isVi ? 'Tên chủ thẻ' : 'Cardholder Name'}
                    className="h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] text-xs"
                  />
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder={isVi ? 'Hết hạn (MM/YY)' : 'Expiry (MM/YY)'}
                    maxLength={5}
                    className="h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder={isVi ? 'CVV (kiểm tra cục bộ)' : 'CVV (local check)'}
                      maxLength={4}
                      className="flex-1 h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] text-xs"
                    />
                    <button
                      type="button"
                      disabled={cardSaving}
                      onClick={async () => {
                        const cleanNum = cardNum.replace(/\D/g, '');
                        if (!cleanNum || !isValidLuhnCard(cleanNum)) {
                          setCardError(
                            isVi
                              ? 'Vui lòng nhập số thẻ hợp lệ (kiểm tra Luhn thất bại).'
                              : 'Please enter a valid card number (Luhn check failed).'
                          );
                          return;
                        }
                        const exp = cardExpiry.trim() || '12/29';
                        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(exp)) {
                          setCardError(
                            isVi
                              ? 'Ngày hết hạn phải theo định dạng MM/YY.'
                              : 'Expiry must be in MM/YY format.'
                          );
                          return;
                        }
                        if (cardCvv && (cardCvv.length < 3 || cardCvv.length > 4)) {
                          setCardError(
                            isVi ? 'CVV phải gồm 3 hoặc 4 chữ số.' : 'CVV must be 3 or 4 digits.'
                          );
                          return;
                        }
                        setCardError(null);
                        setCardSaving(true);
                        try {
                          if (typeof syncAddCard === 'function') {
                            await syncAddCard({
                              number: cardNum,
                              holderName: cardHolder || user?.fullName || 'TRAVELER',
                              expiry: exp,
                            });
                          } else {
                            addCard({
                              number: cardNum,
                              holderName: cardHolder || user?.fullName || 'TRAVELER',
                              expiry: exp,
                            });
                          }
                          setCardNum('');
                          setCardExpiry('');
                          setCardCvv('');
                        } catch (err: unknown) {
                          setCardError(
                            (err as Error)?.message ||
                              (isVi ? 'Không thể lưu thẻ thanh toán.' : 'Unable to save payment card.')
                          );
                        } finally {
                          setCardSaving(false);
                        }
                      }}
                      className="h-10 px-4 rounded-xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-xs font-extrabold inline-flex items-center gap-1 shrink-0"
                    >
                      <Plus className="w-4 h-4" />{' '}
                      {cardSaving ? (isVi ? 'Đang lưu...' : 'Saving...') : isVi ? 'Thêm thẻ' : 'Add Card'}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  {isVi
                    ? 'Kho mã hóa chuẩn PCI-DSS: chỉ lưu thương hiệu thẻ, 4 số cuối và mã token. CVV không bao giờ được truyền đi hoặc lưu trữ.'
                    : 'PCI-DSS Tokenized Vault: only card brand, last 4 digits, and token are stored. CVV is never transmitted or saved.'}
                </p>
              </div>
            )}
          </div>

          <div>
            <button
              type="button"
              data-testid="web-profile-open-currency"
              aria-expanded={activePanel === 'currency'}
              onClick={() => openPanel('currency')}
              className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#22252D] transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center shrink-0">
                <ArrowLeftRight className="w-4.5 h-4.5 text-[#0F172A] dark:text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
                  {isVi ? 'Chuyển đổi tiền tệ' : 'Currency Converter'}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {isVi
                    ? 'Tỷ giá trực tiếp (USD, VND, EUR, JPY)'
                    : 'Live exchange rates (USD, VND, EUR, JPY)'}
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  activePanel === 'currency' ? 'rotate-90 text-[#0B7A75]' : ''
                }`}
              />
            </button>
            {activePanel === 'currency' && (
              <div
                data-testid="web-profile-panel-currency"
                className="px-4 py-4 bg-[#F8FAFC] dark:bg-[#16181D] border-t border-[#E2E8F0]/80 dark:border-[#2A2D35]"
              >
                <div data-testid="web-currency-converter" className="space-y-3">
                  <div className="grid grid-cols-3 gap-2.5">
                    <input
                      type="number"
                      value={convAmount}
                      onChange={(e) => setConvAmount(e.target.value)}
                      className="h-11 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] font-mono text-sm font-bold"
                    />
                    <select
                      value={fromCurr}
                      onChange={(e) => setFromCurr(e.target.value)}
                      className="h-11 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] text-xs font-extrabold"
                    >
                      {Object.keys(rates).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <select
                      value={toCurr}
                      onChange={(e) => setToCurr(e.target.value)}
                      className="h-11 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] text-xs font-extrabold"
                    >
                      {Object.keys(rates).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#121316] border border-[#E3E6E0] dark:border-[#2A2D35] font-mono text-xl font-extrabold text-[#0B7A75]">
                    {Number(convAmount || 0).toLocaleString('en-US')} {fromCurr} ={' '}
                    {convertedValue.toLocaleString('en-US', { maximumFractionDigits: 2 })} {toCurr}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div ref={accountRowRef}>
            <button
              type="button"
              data-testid="web-profile-open-account"
              aria-expanded={activePanel === 'account'}
              onClick={() => openPanel('account')}
              className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#22252D] transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center shrink-0">
                <User className="w-4.5 h-4.5 text-[#0F172A] dark:text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
                  {isVi ? 'Cài đặt tài khoản' : 'Account Settings'}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {isVi
                    ? 'Thông tin cá nhân, bảo mật & mật khẩu'
                    : 'Personal details, security & password'}
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  activePanel === 'account' ? 'rotate-90 text-[#0B7A75]' : ''
                }`}
              />
            </button>
            {activePanel === 'account' && (
              <div
                data-testid="web-profile-panel-account"
                className="px-4 py-4 bg-[#F8FAFC] dark:bg-[#16181D] border-t border-[#E2E8F0]/80 dark:border-[#2A2D35]"
              >
                <form onSubmit={handleSaveAccount} className="space-y-3.5 max-w-lg">
                  {savedNotice && <div className="text-xs font-bold text-emerald-600">{savedNotice}</div>}
                  <div className="flex items-center gap-3 pb-1">
                    {user?.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.fullName}
                        className="w-12 h-12 rounded-full object-cover border-2 border-[#0B7A75]"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-[#0E1B2C] text-white flex items-center justify-center text-sm font-black">
                        {getInitials(user?.fullName || 'N')}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => avatarFileInputRef.current?.click()}
                      disabled={avatarUploading}
                      className="h-9 px-3.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] text-xs font-extrabold inline-flex items-center gap-1.5 hover:border-[#0B7A75]"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#0B7A75]" />
                      <span>
                        {avatarUploading
                          ? isVi
                            ? 'Đang tải lên...'
                            : 'Uploading...'
                          : isVi
                          ? 'Đổi ảnh đại diện'
                          : 'Change Profile Photo'}
                      </span>
                    </button>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {isVi ? 'Họ và tên' : 'Full Name'}
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {isVi ? 'Số điện thoại' : 'Phone Number'}
                    </label>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#121316] text-xs font-semibold"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] text-xs font-extrabold"
                  >
                    {isVi ? 'Lưu thay đổi' : 'Save Changes'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Region 3: SYSTEM & SUPPORT */}
      <section className="space-y-2">
        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
          {isVi ? 'HỆ THỐNG & HỖ TRỢ' : 'SYSTEM & SUPPORT'}
        </h3>
        <div className="rounded-[22px] bg-white dark:bg-[#1C1D21] border border-[#E2E8F0] dark:border-[#2A2D35] divide-y divide-[#F1F5F9] dark:divide-[#262932] overflow-hidden">
          <button
            type="button"
            data-testid="web-profile-open-support"
            onClick={() => setSupportOpen(true)}
            className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#22252D] transition"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center shrink-0">
              <Headphones className="w-4.5 h-4.5 text-[#0F172A] dark:text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
                {isVi
                  ? 'Trợ giúp & Hỗ trợ · Yêu cầu & Hoàn tiền'
                  : 'Help & Support · Ticket Support & Refunds'}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {isVi
                  ? 'Tổng đài 24/7 1900 6868, trợ lý AI & hoàn tiền'
                  : '24/7 hotline 1900 6868, AI assistant & refunds'}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <div>
            <button
              type="button"
              data-testid="web-profile-open-legal"
              aria-expanded={activePanel === 'legal'}
              onClick={() => openPanel('legal')}
              className="w-full px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#22252D] transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4.5 h-4.5 text-[#0F172A] dark:text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
                  {isVi ? 'Pháp lý & Quyền riêng tư' : 'Legal & Privacy'}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {isVi
                    ? 'Điều khoản dịch vụ, GDPR & quyền dữ liệu'
                    : 'Terms of service, GDPR & data rights'}
                </div>
              </div>
              <ChevronRight
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  activePanel === 'legal' ? 'rotate-90 text-[#0B7A75]' : ''
                }`}
              />
            </button>
            {activePanel === 'legal' && (
              <div
                data-testid="web-profile-panel-legal"
                className="px-4 py-4 bg-[#F8FAFC] dark:bg-[#16181D] border-t border-[#E2E8F0]/80 dark:border-[#2A2D35] text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed"
              >
                <p>
                  <strong>
                    {isVi ? 'Kiến trúc ưu tiên quyền riêng tư:' : 'Privacy-First Architecture:'}
                  </strong>{' '}
                  {isVi
                    ? 'Mọi lịch trình, kỷ niệm và tin nhắn nhóm mặc định ở chế độ Riêng tư. Chia sẻ công khai lên Khám phá cần có sự đồng ý rõ ràng của bạn và có thể thu hồi ngay lập tức.'
                    : 'All itineraries, memories, and squad chat messages default to Private. Public Explore sharing requires your explicit consent and can be revoked instantaneously.'}
                </p>
                <p>
                  <strong>
                    {isVi ? 'Bảo vệ Email & Dữ liệu cá nhân (PII):' : 'Email & PII Protection:'}
                  </strong>{' '}
                  {isVi
                    ? 'Thẻ hồ sơ du khách công khai tuyệt đối không hiển thị địa chỉ email, số điện thoại hay thông tin hóa đơn riêng tư.'
                    : 'Public traveler cards strictly exclude email addresses, phone numbers, and private receipt data.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Display Currency & Application Language Preferences */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-[22px] bg-white dark:bg-[#1C1D21] border border-[#E2E8F0] dark:border-[#2A2D35] p-4 space-y-3">
          <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
            {t('settings.currency')}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {AVAILABLE_CURRENCIES.slice(0, 8).map((code) => (
              <button
                key={code}
                type="button"
                data-testid={`web-settings-currency-${code}`}
                onClick={() => setDisplayCurrency(code, { manual: true })}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                  displayCurrency === code
                    ? 'bg-[#0E1B2C] text-white border-[#0E1B2C] dark:bg-white dark:text-[#0E1B2C]'
                    : 'bg-[#F5F6F2] dark:bg-[#121316] border-[#E3E6E0] dark:border-[#2A2D35] text-slate-600 dark:text-slate-300'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[22px] bg-white dark:bg-[#1C1D21] border border-[#E2E8F0] dark:border-[#2A2D35] p-4 space-y-3">
          <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">
            {t('settings.language')}
          </div>
          <div className="grid grid-cols-2 rounded-full bg-[#EAECEF] dark:bg-[#121316] p-1">
            <button
              type="button"
              data-testid="web-settings-lang-en"
              onClick={() => setLanguage('en')}
              className={`py-2 rounded-full text-xs font-extrabold transition ${
                language === 'en'
                  ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827] shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              English
            </button>
            <button
              type="button"
              data-testid="web-settings-lang-vi"
              onClick={() => setLanguage('vi')}
              className={`py-2 rounded-full text-xs font-extrabold transition ${
                language === 'vi'
                  ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827] shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Tiếng Việt
            </button>
          </div>
        </div>
      </div>

      {/* Appearance Switcher Card (1:1 Mobile Light Mode | Dark Mode Segmented Pill) */}
      <div className="rounded-[22px] bg-white dark:bg-[#1C1D21] border border-[#E2E8F0] dark:border-[#2A2D35] p-4 space-y-3">
        <div className="text-sm font-extrabold text-[#0E1B2C] dark:text-white">{t('settings.appearance')}</div>
        <div className="grid grid-cols-2 rounded-full bg-[#EAECEF] dark:bg-[#121316] p-1">
          <button
            type="button"
            onClick={() => theme !== 'light' && toggleTheme()}
            className={`py-2 rounded-full text-xs font-extrabold transition ${
              theme === 'light'
                ? 'bg-[#111827] text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {t('settings.lightMode')}
          </button>
          <button
            type="button"
            onClick={() => theme !== 'dark' && toggleTheme()}
            className={`py-2 rounded-full text-xs font-extrabold transition ${
              theme === 'dark'
                ? 'bg-white text-[#111827] shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {t('settings.darkMode')}
          </button>
        </div>
      </div>

      {/* Full-Width Refined Deep Crimson Log Out Button (Harmonized with Nomadix Palette) */}
      <button
        type="button"
        data-testid="web-profile-logout-btn"
        onClick={() => logout()}
        className="w-full h-12 rounded-2xl bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#991B1B] dark:hover:bg-[#7F1D1D] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition"
      >
        <LogOut className="w-4 h-4" />
        <span>{t('settings.logout')}</span>
      </button>

      <HelpSupportModal
        visible={supportOpen}
        initialTicketId={supportInitialTicketId}
        onClose={() => {
          setSupportOpen(false);
          setSupportInitialTicketId(null);
          if (searchParams.get('modal') === 'support') setSearchParams({}, { replace: true });
        }}
      />

      <TicketPostBookingModal
        ticket={managingTicket}
        onClose={() => setManagingTicket(null)}
      />

      <LocationDetailModal
        visible={Boolean(locationTarget)}
        target={locationTarget}
        onClose={() => setLocationTarget(null)}
      />
    </div>
  );
}
