import React, { createContext, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Compass,
  Plane,
  Hotel,
  Map,
  User,
  Bell,
  Sun,
  Moon,
  LogOut,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import { useThemeStore } from '../../stores/theme.store';
import { useAuthStore } from '../../stores/auth.store';
import { useNotificationStore, NotificationItem } from '../../stores/notification.store';
import { usePlacesStore } from '../../stores/places.store';
import { useT, TranslationKey } from '../../stores/language.store';
import { getInitials, getLevelFrameSpec } from '../../utils/format';
import ServerStatusBanner from '../common/ServerStatusBanner';
import NotificationToastBanner from '../common/NotificationToastBanner';
import NotificationModal from '../common/NotificationModal';

const NAV_ITEMS: Array<{ to: string; key: TranslationKey; Icon: typeof Plane; isCenterBrand?: boolean }> = [
  { to: '/flights', key: 'nav.flights', Icon: Plane },
  { to: '/hotels', key: 'nav.hotels', Icon: Hotel },
  { to: '/explore', key: 'nav.explore', Icon: Compass, isCenterBrand: true },
  { to: '/plan', key: 'nav.plan', Icon: Map },
  { to: '/profile', key: 'nav.profile', Icon: User },
];

export const InsideAppShellContext = createContext(false);

interface Props {
  children: React.ReactNode;
  onSelectNotification?: (notif: NotificationItem) => void;
}

export default function AppShell({ children, onSelectNotification }: Props) {
  const { mode, toggleTheme } = useThemeStore();
  const { t, language } = useT();
  const isVi = language === 'vi';
  const { user, isGuest, logout } = useAuthStore();
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const isPlanningAi = usePlacesStore((s) => Boolean(s.isPlanningAi));
  const setCurrentAppRoute = usePlacesStore((s) => s.setCurrentAppRoute);
  const completedPlanNotice = usePlacesStore((s) => s.completedPlanNotice);
  const planGenerationError = usePlacesStore((s) => s.planGenerationError);
  const clearCompletedPlanNotice = usePlacesStore((s) => s.clearCompletedPlanNotice);
  const clearPlanGenerationError = usePlacesStore((s) => s.clearPlanGenerationError);
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setCurrentAppRoute?.(location.pathname);
  }, [location.pathname, setCurrentAppRoute]);

  const isDark = mode === 'dark';
  const frame = getLevelFrameSpec(user?.level || 1, null, language);

  return (
    <div className="min-h-screen flex bg-[#F5F6F2] dark:bg-[#121316] text-[#0E1B2C] dark:text-white">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:z-30 w-64 shrink-0 border-r border-[#E3E6E0] dark:border-[#2A2D35] bg-white dark:bg-[#1C1D21] sticky top-0 h-screen">
        <div className="px-6 py-5 flex items-center gap-3 border-b border-[#EEF0EB] dark:border-[#2A2D35]">
          <div className="w-10 h-10 rounded-2xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] flex items-center justify-center font-black text-lg shadow-sm">
            N
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight">NOMADIX</div>
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isVi ? 'Lập kế hoạch du lịch riêng tư' : 'Privacy-First Travel Planner'}
            </div>
          </div>
        </div>

        <nav
          className="flex-1 px-3 py-4 space-y-1.5"
          aria-label={isVi ? 'Điều hướng chính' : 'Main navigation'}
        >
          {NAV_ITEMS.map(({ to, key, Icon }) => {
            const active = location.pathname.startsWith(to);
            return (
              <NavLink
                key={to}
                to={to}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition ${
                  active
                    ? 'bg-[#0E1B2C] text-white dark:bg-white dark:text-[#0E1B2C] shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#24262C]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{t(key)}</span>
                {to === '/plan' && isPlanningAi && (
                  <span
                    data-testid="web-plan-generating-dot"
                    aria-label={isVi ? 'Đang tạo lịch trình' : 'Generating plan'}
                    className="ml-auto w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom User Card */}
        <div className="p-4 border-t border-[#EEF0EB] dark:border-[#2A2D35]">
          <div className="flex items-center gap-3 px-2">
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  style={{ borderColor: frame.color }}
                  className="w-9 h-9 rounded-full object-cover border-2"
                />
              ) : (
                <div
                  style={{ borderColor: frame.color }}
                  className="w-9 h-9 rounded-full bg-[#0E1B2C] text-white border-2 flex items-center justify-center text-xs font-extrabold shrink-0"
                >
                  {getInitials(user?.fullName || 'G')}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate">
                  {user?.fullName || (isVi ? 'Khách' : 'Guest')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {isGuest
                    ? isVi
                      ? 'Chế độ Khách'
                      : 'Guest Mode'
                    : `${isVi ? 'Cấp' : 'Lv.'} ${user?.level || 1} · ${frame.label}`}
                </p>
              </div>
            </button>
            <button
              type="button"
              data-testid="web-sidebar-logout-btn"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              aria-label={isVi ? 'Đăng xuất' : 'Log out'}
              className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <ServerStatusBanner />

        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 lg:px-8 border-b border-[#E3E6E0] dark:border-[#2A2D35] bg-white/85 dark:bg-[#1C1D21]/85 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="w-8 h-8 rounded-xl bg-[#0E1B2C] dark:bg-white text-white dark:text-[#0E1B2C] flex items-center justify-center font-black text-sm">
              N
            </div>
            <span className="font-extrabold text-sm tracking-tight">NOMADIX</span>
          </div>

          <div className="hidden lg:block" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="web-theme-toggle-btn"
              aria-label={isVi ? 'Chuyển chế độ tối/sáng' : 'Toggle dark mode'}
              onClick={toggleTheme}
              className="w-10 h-10 rounded-full border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] flex items-center justify-center hover:opacity-85 transition"
            >
              {isDark ? <Sun className="w-4.5 h-4.5 text-amber-400" /> : <Moon className="w-4.5 h-4.5 text-[#0E1B2C]" />}
            </button>

            <button
              type="button"
              data-testid="web-bell-btn"
              aria-label={isVi ? 'Mở thông báo' : 'Open notifications'}
              onClick={() => setNotifOpen(true)}
              className="relative w-10 h-10 rounded-full border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] flex items-center justify-center hover:opacity-85 transition"
            >
              <Bell className="w-4.5 h-4.5 text-[#0E1B2C] dark:text-white" />
              {unreadCount > 0 && (
                <span
                  data-testid="web-bell-unread-badge"
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center"
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 lg:px-8 py-6 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          <InsideAppShellContext.Provider value={true}>
            {completedPlanNotice && (
              <div
                data-testid="web-plan-ready-toast"
                className="mb-4 rounded-2xl bg-[#E6F4F3] dark:bg-emerald-950/60 border border-[#99F6E4] dark:border-emerald-700 px-4 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-[#0B7A75] dark:text-emerald-300 shrink-0" />
                  <span className="font-bold text-[#0E1B2C] dark:text-white truncate">
                    {isVi ? 'Lịch trình AI đã sẵn sàng:' : 'AI itinerary ready:'}{' '}
                    <strong>{completedPlanNotice.title}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="web-plan-ready-view-btn"
                    onClick={() => {
                      const targetId = completedPlanNotice.id;
                      clearCompletedPlanNotice();
                      navigate(`/plan/${encodeURIComponent(targetId)}`);
                    }}
                    className="px-3 py-1 rounded-lg bg-[#0B7A75] text-white font-extrabold hover:bg-[#096460]"
                  >
                    {isVi ? 'Xem lịch trình' : 'View Plan'}
                  </button>
                  <button
                    type="button"
                    aria-label={isVi ? 'Đóng thông báo' : 'Dismiss notification'}
                    onClick={clearCompletedPlanNotice}
                    className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
            {planGenerationError && (
              <div
                data-testid="web-plan-error-banner"
                className="mb-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 flex items-center justify-between gap-3 text-xs font-bold text-rose-700 dark:text-rose-200"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{planGenerationError}</span>
                </div>
                <button
                  type="button"
                  aria-label={isVi ? 'Đóng lỗi tạo lịch trình' : 'Dismiss plan error'}
                  onClick={clearPlanGenerationError}
                  className="p-1 hover:opacity-75 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {children}
          </InsideAppShellContext.Provider>
        </main>
      </div>

      {/* Mobile Web 5-Tab Symmetrical Floating Bottom Dock */}
      <nav
        aria-label={isVi ? 'Điều hướng di động' : 'Mobile navigation'}
        className="lg:hidden fixed bottom-3 left-3 right-3 z-40 rounded-[26px] border border-[#E3E6E0] dark:border-[#2A2D35] bg-white/95 dark:bg-[#1C1D21]/95 backdrop-blur-md shadow-nav px-2 py-2 flex items-center justify-around"
      >
        {NAV_ITEMS.map(({ to, key, Icon, isCenterBrand }) => {
          const active = location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className={`flex flex-col items-center justify-center flex-1 py-1 gap-1 text-[11px] font-bold ${
                active
                  ? 'text-[#0E1B2C] dark:text-white'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {isCenterBrand ? (
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm ${
                    active
                      ? 'bg-[#0E1B2C] text-white dark:bg-white dark:text-[#0E1B2C]'
                      : 'bg-slate-200 dark:bg-[#2A2D35] text-[#0E1B2C] dark:text-white'
                  }`}
                >
                  N
                </span>
              ) : (
                <span className="relative inline-flex">
                  <Icon className="w-5 h-5" />
                  {to === '/plan' && isPlanningAi && (
                    <span
                      data-testid="web-plan-generating-dot-mobile"
                      className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-500 animate-pulse"
                    />
                  )}
                </span>
              )}
              <span>{t(key)}</span>
            </NavLink>
          );
        })}
      </nav>

      <NotificationToastBanner
        onOpenNotifications={() => setNotifOpen(true)}
        onSelectNotification={onSelectNotification}
      />
      <NotificationModal
        visible={notifOpen}
        onClose={() => setNotifOpen(false)}
        onSelectNotification={onSelectNotification}
      />
    </div>
  );
}
