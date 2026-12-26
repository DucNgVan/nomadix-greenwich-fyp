import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Shield,
  Clock,
  ArrowLeftRight,
  RotateCcw,
  CheckCircle2,
  Circle,
  Camera,
  Eye,
  MapPin,
  Sparkles,
  Umbrella,
  ShieldAlert,
  Plus,
  Zap,
  Navigation,
  Plane,
  Building2,
} from 'lucide-react';
import { StopItem, useItineraryStore } from '../../stores/itinerary.store';
import { useMemoryStore } from '../../stores/memory.store';
import { useAuthStore } from '../../stores/auth.store';
import { useBookingStore } from '../../stores/booking.store';
import {
  buildLinkedBookingsPayload,
  computeTripEndDate,
  matchBookingsForTrip,
  resolveCityIataCode,
} from '../../utils/tripBookings';
import { joinTripRoom, leaveTripRoom, subscribeSocketEvent } from '../../realtime/socket';
import MapboxRouteMap from '../../components/map/MapboxRouteMap';
import SwapStopModal from '../../components/plan/SwapStopModal';
import StopDetailModal from '../../components/plan/StopDetailModal';
import TripPrivacyConsentModal from '../../components/plan/TripPrivacyConsentModal';
import AddStopModal from '../../components/plan/AddStopModal';
import InPlanQuickBookModal from '../../components/plan/InPlanQuickBookModal';
import ExpensesTab from '../../components/plan/ExpensesTab';
import SquadChatTab from '../../components/plan/SquadChatTab';
import ManageTab from '../../components/plan/ManageTab';
import { getCoverImageForCity } from '../../data/curatedPlaces';
import { formatDisplayMoney, useCurrencyStore } from '../../stores/currency.store';
import { useT } from '../../stores/language.store';

type SubTab = 'itinerary' | 'expenses' | 'chat' | 'manage';

export default function PlanDetailPage() {
  const displayCurrency = useCurrencyStore((s) => s.displayCurrency);
  void displayCurrency;
  const { t } = useT();
  const { tripId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const authUser = useAuthStore((s) => s.user);
  const {
    selectedTrip,
    trips,
    lastUndoSnapshot,
    selectTrip,
    toggleStopCompleted,
    editDayStop,
    undoLastStopEdit,
    linkBookingToTrip,
  } = useItineraryStore();
  const {
    bookedTickets = [],
    bookedHotels = [],
    startBookingFromPlan,
    fetchBookings,
    clearPlanBookingFlow,
  } = useBookingStore();
  const { memoriesByTrip, fetchTripMemories } = useMemoryStore();

  useEffect(() => {
    clearPlanBookingFlow?.();
    if (bookedTickets.length === 0 && bookedHotels.length === 0) {
      fetchBookings?.();
    }
  }, [clearPlanBookingFlow, fetchBookings]);

  const trip = useMemo(() => {
    if (selectedTrip && (!tripId || selectedTrip.id === tripId)) return selectedTrip;
    return trips.find((t) => t.id === tripId) || selectedTrip;
  }, [selectedTrip, trips, tripId]);

  const initialTab = (searchParams.get('tab') as SubTab) || 'itinerary';
  const [activeTab, setActiveTab] = useState<SubTab>(
    ['itinerary', 'expenses', 'chat', 'manage'].includes(initialTab) ? initialTab : 'itinerary'
  );
  const [selectedDayNumber, setSelectedDayNumber] = useState(1);
  const [itineraryViewMode, setItineraryViewMode] = useState<'split' | 'map'>('split');
  const [userGpsLocation, setUserGpsLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'active' | 'denied' | 'unavailable'>('idle');
  const [swapTarget, setSwapTarget] = useState<{ stop: StopItem; dayNumber: number } | null>(null);
  const [detailTarget, setDetailTarget] = useState<{ stop: StopItem; dayNumber: number } | null>(
    null
  );
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [addStopOpen, setAddStopOpen] = useState(false);
  const [quickBookKind, setQuickBookKind] = useState<'FLIGHT' | 'HOTEL' | null>(null);

  useEffect(() => {
    const paramTab = searchParams.get('tab') as SubTab | null;
    if (paramTab && ['itinerary', 'expenses', 'chat', 'manage'].includes(paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!tripId) return undefined;
    selectTrip(tripId);
    fetchTripMemories(tripId);
    joinTripRoom(tripId);
    const unsub = subscribeSocketEvent('trip:updated', (evt) => {
      const payload = evt as { tripId?: string };
      if (payload?.tripId === tripId) {
        selectTrip(tripId);
        fetchTripMemories(tripId);
      }
    });
    return () => {
      leaveTripRoom(tripId);
      unsub();
    };
  }, [tripId, selectTrip, fetchTripMemories]);

  const requestGpsLocation = React.useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('unavailable');
      return;
    }
    setGpsStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (Number.isFinite(pos.coords.latitude) && Number.isFinite(pos.coords.longitude)) {
          setUserGpsLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setGpsStatus('active');
        }
      },
      (err) => {
        setGpsStatus(err?.code === 1 ? 'denied' : 'unavailable');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 }
    );
  }, []);

  // Live GPS tracking (initial fix + watchPosition) for synchronized GPS -> Next Stop routing
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return undefined;
    requestGpsLocation();
    let watchId: number | null = null;
    if (typeof navigator.geolocation.watchPosition === 'function') {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          if (Number.isFinite(pos.coords.latitude) && Number.isFinite(pos.coords.longitude)) {
            setUserGpsLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            setGpsStatus('active');
          }
        },
        () => {},
        { enableHighAccuracy: false, maximumAge: 20000, timeout: 10000 }
      );
    }
    return () => {
      if (watchId !== null && typeof navigator.geolocation.clearWatch === 'function') {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [requestGpsLocation]);

  if (!trip) {
    return (
      <div className="nx-card p-8 text-center space-y-3">
        <h2 className="text-lg font-extrabold">Itinerary not found</h2>
        <button
          type="button"
          onClick={() => navigate('/plan')}
          className="px-4 h-10 rounded-xl bg-[#0E1B2C] text-white text-xs font-extrabold"
        >
          Back to Plans
        </button>
      </div>
    );
  }

  const authEmail = String(authUser?.email || '').toLowerCase();
  const myCollab = (trip.collaborators || []).find(
    (c) =>
      (authUser?.id && String(c.userId) === String(authUser.id)) ||
      (authEmail && c.email && String(c.email).toLowerCase() === authEmail)
  );
  const myRole = String(myCollab?.role || '').toUpperCase();
  const isOwnerSelf =
    Boolean(authUser?.id && trip.ownerId && String(trip.ownerId) === String(authUser.id)) ||
    myRole === 'OWNER';
  const isViewerReadOnly = myRole === 'VIEWER' && !isOwnerSelf;
  const tripMemories = memoriesByTrip[trip.id] || [];
  const activeDay =
    trip.days.find((d) => d.dayNumber === selectedDayNumber) || trip.days[0];

  const switchTab = (next: SubTab) => {
    setActiveTab(next);
    setSearchParams(next === 'itinerary' ? {} : { tab: next }, { replace: true });
  };

  return (
    <div className="space-y-5">
      {/* Minimalist Plan Details Header (STRICTLY NO RED DELETE BUTTON!) */}
      <div className="nx-card p-4 lg:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/plan')}
            className="w-9 h-9 rounded-full bg-[#F5F6F2] dark:bg-[#121316] border border-[#E3E6E0] dark:border-[#2A2D35] flex items-center justify-center shrink-0 hover:border-[#0B7A75]"
            aria-label="Back to Plan Hub"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg lg:text-xl font-extrabold truncate">{trip.title}</h1>
              {isViewerReadOnly && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 text-[10px] font-extrabold inline-flex items-center gap-1">
                  <Eye className="w-3 h-3" /> View Only
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#0B7A75]" /> {trip.destinationCity} ·{' '}
              {trip.days.length} Days · {trip.tripPace || 'BALANCED'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isViewerReadOnly && (
            <button
              type="button"
              data-testid="web-plan-privacy-btn"
              onClick={() => setPrivacyOpen(true)}
              className="h-9 px-3.5 rounded-xl border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-xs font-extrabold inline-flex items-center gap-1.5 hover:border-[#0B7A75]"
            >
              <Shield className="w-4 h-4 text-[#0B7A75]" />
              <span>Privacy &amp; Share</span>
            </button>
          )}
        </div>
      </div>

      {/* Hero Cover Progress Banner */}
      {(() => {
        const allItems = trip.days.flatMap((d) => d.items || []);
        const doneCount = allItems.filter((i) => i.completed).length;
        const pct = allItems.length > 0 ? Math.round((doneCount / allItems.length) * 100) : 0;
        const totalKm = trip.days.reduce((sum, d) => sum + Number(d.distanceKm || 0), 0);
        return (
          <div
            data-testid="web-plan-hero-card"
            className="relative rounded-2xl overflow-hidden border border-[#E3E6E0] dark:border-[#2A2D35] h-28 sm:h-32"
          >
            <img
              src={getCoverImageForCity(trip.destinationCity)}
              alt={trip.destinationCity}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0E1B2C]/90 via-[#0E1B2C]/65 to-transparent p-4 flex flex-col justify-between text-white">
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-xs">
                  {trip.destinationCity} · {allItems.length} stops · {totalKm.toFixed(1)} km total
                </span>
                <span className="font-mono text-[#34D399]">{pct}% Completed</span>
              </div>
              <div className="space-y-1 max-w-md">
                <div className="text-[11px] font-semibold text-white/85">
                  {doneCount} of {allItems.length} scheduled stops checked off
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full bg-[#34D399] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Trip Bookings Checklist (Flight & Stay Verification + Direct Prefilled Booking) */}
      {(() => {
        const matchedLive = matchBookingsForTrip({
          city: trip.destinationCity,
          startDate: trip.startDate,
          daysCount: trip.days.length,
          bookedTickets,
          bookedHotels,
        });
        const linkedArrival = trip.linkedBookings?.arrivalFlight;
        const linkedHotel = trip.linkedBookings?.hotelBooking;
        const tripStart = trip.startDate || new Date().toISOString().slice(0, 10);
        const tripEnd = trip.endDate || computeTripEndDate(tripStart, trip.days.length);
        const hasUnlinkedLiveMatch =
          (!linkedArrival && Boolean(matchedLive.arrivalFlight)) ||
          (!linkedHotel && Boolean(matchedLive.hotelBooking));

        return (
          <div
            data-testid="web-plan-booking-checklist"
            className="nx-card p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {linkedArrival ? (
                <button
                  type="button"
                  onClick={() => navigate('/profile?modal=tickets')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900 text-[#0B7A75] font-extrabold"
                >
                  <Plane className="w-3.5 h-3.5" />
                  <span>
                    {linkedArrival.flightNumber || 'Flight'} · PNR {linkedArrival.pnr}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="web-checklist-book-flight-btn"
                  onClick={() => setQuickBookKind('FLIGHT')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0E1B2C] text-white font-extrabold hover:bg-[#192D46]"
                >
                  <Plane className="w-3.5 h-3.5" />
                  <span>{t('plan.readiness.bookFlight')} ({trip.destinationCity})</span>
                </button>
              )}

              {linkedHotel ? (
                <button
                  type="button"
                  onClick={() => navigate('/profile?modal=bookings')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900 text-[#0B7A75] font-extrabold"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>
                    {linkedHotel.hotelName} · {linkedHotel.voucherCode}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="web-checklist-book-hotel-btn"
                  onClick={() => setQuickBookKind('HOTEL')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#0B7A75] text-[#0B7A75] font-extrabold hover:bg-emerald-50/50 dark:hover:bg-emerald-950/25"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{t('plan.readiness.bookHotel')} ({trip.destinationCity})</span>
                </button>
              )}
            </div>

            {hasUnlinkedLiveMatch && !isViewerReadOnly && (
              <button
                type="button"
                data-testid="web-checklist-link-matched-btn"
                onClick={async () => {
                  const payload = buildLinkedBookingsPayload({
                    arrivalFlight: matchedLive.arrivalFlight,
                    returnFlight: matchedLive.returnFlight,
                    hotelBooking: matchedLive.hotelBooking,
                  });
                  if (payload) {
                    await linkBookingToTrip(trip.id, payload);
                  }
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#0B7A75] text-white text-xs font-extrabold whitespace-nowrap self-start sm:self-auto"
              >
                Link Detected Bookings
              </button>
            )}
          </div>
        );
      })()}

      {/* 4 Inner Workspace Tabs */}
      <div className="inline-flex rounded-2xl bg-white dark:bg-[#1C1D21] p-1 border border-[#E3E6E0] dark:border-[#2A2D35] overflow-x-auto max-w-full">
        {(
          [
            { id: 'itinerary', label: t('plan.tabs.itinerary') },
            { id: 'expenses', label: t('plan.tabs.expenses') },
            { id: 'chat', label: t('plan.tabs.chat') },
            { id: 'manage', label: t('plan.tabs.manage') },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            data-testid={`web-plan-subtab-${t.id}`}
            onClick={() => switchTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition whitespace-nowrap ${
              activeTab === t.id
                ? 'bg-[#0E1B2C] text-white dark:bg-white dark:text-[#0E1B2C]'
                : 'text-slate-500 hover:text-[#0E1B2C] dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ITINERARY (Split View or Pure Map-Only View) */}
      {activeTab === 'itinerary' && (
        <div className="space-y-4">
          {/* Top Bar: Day 1 / Day 2 Pills (NO All Days) + List/Map Mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {trip.days.map((d) => (
                <button
                  key={d.dayNumber}
                  type="button"
                  onClick={() => setSelectedDayNumber(d.dayNumber)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap border transition ${
                    (activeDay?.dayNumber || 1) === d.dayNumber
                      ? 'bg-[#0E1B2C] text-white border-[#0E1B2C] dark:bg-white dark:text-[#0E1B2C]'
                      : 'bg-white dark:bg-[#1C1D21] border-[#E3E6E0] dark:border-[#2A2D35] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Day {d.dayNumber}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-full bg-white dark:bg-[#1C1D21] p-1 border border-[#E3E6E0] dark:border-[#2A2D35]">
              <button
                type="button"
                data-testid="web-itinerary-view-list"
                onClick={() => setItineraryViewMode('split')}
                className={`px-3.5 py-1 rounded-full text-xs font-extrabold transition ${
                  itineraryViewMode === 'split'
                    ? 'bg-[#0E1B2C] text-white dark:bg-white dark:text-[#0E1B2C]'
                    : 'text-slate-500'
                }`}
              >
                List
              </button>
              <button
                type="button"
                data-testid="web-itinerary-view-map"
                onClick={() => setItineraryViewMode('map')}
                className={`px-3.5 py-1 rounded-full text-xs font-extrabold transition ${
                  itineraryViewMode === 'map'
                    ? 'bg-[#0E1B2C] text-white dark:bg-white dark:text-[#0E1B2C]'
                    : 'text-slate-500'
                }`}
              >
                Map
              </button>
            </div>
          </div>

          {itineraryViewMode === 'map' ? (
            <MapboxRouteMap
              days={trip.days}
              selectedDayNumber={activeDay?.dayNumber || 1}
              destinationCity={trip.destinationCity}
              userLocation={userGpsLocation}
              gpsStatus={gpsStatus}
              onRequestGps={requestGpsLocation}
              fullHeight={true}
              onSelectStop={(stop, dayNumber) => setDetailTarget({ stop, dayNumber })}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: Undo + Concierge Brief + Timeline Cards */}
              <div className="lg:col-span-5 space-y-4">
                {(() => {
                  const meta = trip.aiAgentMeta as {
                    source?: string;
                    iterations?: number;
                    budgetPlan?: { allocation?: Record<string, number> };
                    survivalKit?: {
                      transportGuide?: string;
                      connectivityAndPayment?: string;
                      scamAndSafetyAlerts?: string[];
                    };
                  } | null;
                  if (!meta || (!meta.survivalKit && !meta.budgetPlan?.allocation)) return null;
                  return (
                    <div
                      data-testid="web-concierge-brief-card"
                      className="rounded-2xl bg-[#F5F6F2] dark:bg-[#1C1D21] border border-[#E3E6E0] dark:border-[#2A2D35] p-4 space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-extrabold text-[#0B7A75]">
                          <Sparkles className="w-3.5 h-3.5" />
                          AI Concierge &amp; Survival Kit
                        </span>
                        {meta.iterations && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold">
                            Critic Verified ({meta.iterations}x)
                          </span>
                        )}
                      </div>
                      {meta.survivalKit?.transportGuide && (
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                          <strong className="text-[#0E1B2C] dark:text-white">Transit:</strong>{' '}
                          {meta.survivalKit.transportGuide}
                        </p>
                      )}
                      {meta.survivalKit?.connectivityAndPayment && (
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                          <strong className="text-[#0E1B2C] dark:text-white">Cash &amp; SIM:</strong>{' '}
                          {meta.survivalKit.connectivityAndPayment}
                        </p>
                      )}
                      {Array.isArray(meta.survivalKit?.scamAndSafetyAlerts) &&
                        meta.survivalKit.scamAndSafetyAlerts.length > 0 && (
                          <div className="flex items-start gap-1.5 text-[11px] text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 rounded-xl px-2.5 py-2">
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{meta.survivalKit.scamAndSafetyAlerts[0]}</span>
                          </div>
                        )}
                      {meta.budgetPlan?.allocation && Object.keys(meta.budgetPlan.allocation).length > 0 && (
                        <div
                          data-testid="web-concierge-budget-breakdown"
                          className="pt-2 border-t border-[#E3E6E0] dark:border-[#2A2D35] space-y-1.5"
                        >
                          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500">
                            Budget Allocation
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {Object.entries(meta.budgetPlan.allocation)
                              .filter(([, v]) => Number(v) > 0)
                              .map(([key, val]) => {
                                const labelMap: Record<string, string> = {
                                  diningAndCoffee: 'Dining & Coffee',
                                  sightseeingAndTickets: 'Sights & Tickets',
                                  localTransit: 'Local Transit',
                                  accommodationReserve: 'Stay Reserve',
                                  contingencyBuffer: 'Buffer',
                                };
                                return (
                                  <div
                                    key={key}
                                    className="flex items-center justify-between px-2 py-1 rounded-lg bg-white dark:bg-[#121316] border border-[#E3E6E0] dark:border-[#2A2D35] text-[11px]"
                                  >
                                    <span className="text-slate-500 truncate mr-1">
                                      {labelMap[key] || key}
                                    </span>
                                    <span className="font-mono font-extrabold text-[#0E1B2C] dark:text-white shrink-0">
                                      {formatDisplayMoney(Number(val), 'VND')}
                                    </span>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
                {activeDay?.weatherAdvisory && (
                  <div
                    data-testid="web-day-weather-advisory"
                    className="rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800 px-3.5 py-2.5 text-[11px] font-semibold text-sky-900 dark:text-sky-200 flex items-center gap-2"
                  >
                    <Umbrella className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-300" />
                    <span>{activeDay.weatherAdvisory}</span>
                  </div>
                )}
                {/* Undo Direct Edit Bar */}
                {lastUndoSnapshot && !isViewerReadOnly && (
                  <div className="rounded-xl bg-[#0E1B2C] text-white px-4 py-2.5 flex items-center justify-between text-xs font-bold">
                    <span>Route updated &amp; re-optimized.</span>
                    <button
                      type="button"
                      data-testid="web-stop-undo-btn"
                      onClick={() => undoLastStopEdit()}
                      className="px-2.5 py-1 rounded-lg bg-[#0B7A75] text-white font-extrabold inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Undo
                    </button>
                  </div>
                )}

                {/* Day Route Distance Banner + Optimize Day + Add Stop */}
                <div
                  data-testid="web-plan-distance-banner"
                  className="nx-card px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="font-extrabold text-[#0E1B2C] dark:text-white flex items-center gap-1.5">
                      <span>{(activeDay?.items || []).length} scheduled stops</span>
                      <span className="text-[#0B7A75] font-mono">
                        · {Number(activeDay?.distanceKm || 0).toFixed(1)} km
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-[#0B7A75] text-[10px] font-extrabold">
                        Optimal Route
                      </span>
                    </div>
                    {activeDay?.startPoint?.name && (
                      <div className="text-[11px] font-semibold text-slate-500">
                        Depart · {activeDay.startPoint.name}
                      </div>
                    )}
                  </div>
                  {!isViewerReadOnly && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="web-optimize-day-btn"
                        onClick={() =>
                          editDayStop(trip.id, activeDay?.dayNumber || 1, { action: 'OPTIMIZE_DAY' })
                        }
                        className="h-8 px-2.5 rounded-lg border border-[#E3E6E0] dark:border-[#2A2D35] bg-[#F5F6F2] dark:bg-[#121316] text-[11px] font-extrabold inline-flex items-center gap-1 hover:border-[#0B7A75]"
                      >
                        <Zap className="w-3 h-3 text-[#0B7A75]" /> Optimize Day
                      </button>
                      <button
                        type="button"
                        data-testid="web-add-stop-btn"
                        onClick={() => setAddStopOpen(true)}
                        className="h-8 px-2.5 rounded-lg bg-[#0B7A75] hover:bg-[#096460] text-white text-[11px] font-extrabold inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Add Stop
                      </button>
                    </div>
                  )}
                </div>

                {/* Stops List */}
                <div className="space-y-3">
                  {(activeDay?.items || []).map((stop, idx) => {
                    const stopPhotos = tripMemories.filter(
                      (m) => m.stopId === stop.id || m.locationName === stop.name
                    );

                    return (
                      <div
                        key={stop.id}
                        className={`nx-card p-4 space-y-3 transition ${
                          stop.completed
                            ? 'opacity-70 border-slate-200 dark:border-slate-800'
                            : 'hover:border-[#0B7A75]/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            data-testid={`web-stop-card-${stop.id}`}
                            onClick={() =>
                              setDetailTarget({ stop, dayNumber: activeDay?.dayNumber || 1 })
                            }
                            className="flex items-start gap-3 text-left flex-1 min-w-0"
                          >
                            <div
                              className={`w-7 h-7 rounded-full font-mono text-xs font-black flex items-center justify-center shrink-0 mt-0.5 ${
                                stop.completed
                                  ? 'bg-slate-400 text-white'
                                  : 'bg-[#0E1B2C] text-white'
                              }`}
                            >
                              {idx + 1}
                            </div>
                            <div className="min-w-0">
                              <div
                                className={`text-sm font-extrabold leading-snug ${
                                  stop.completed ? 'line-through text-slate-400' : ''
                                }`}
                              >
                                {stop.name}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500 mt-0.5">
                                {(stop.activityType === 'FLIGHT_ARRIVAL' ||
                                  stop.activityType === 'FLIGHT_DEPARTURE') && (
                                  <span className="px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200 text-[10px] font-extrabold inline-flex items-center gap-1">
                                    <Plane className="w-2.5 h-2.5" />
                                    {stop.activityType === 'FLIGHT_ARRIVAL' ? 'Flight Arrival' : 'Flight Departure'}
                                  </span>
                                )}
                                {(['BREAKFAST', 'LUNCH', 'DINNER'].includes(
                                  String(stop.timeSlot || '').toUpperCase()
                                ) ||
                                  stop.isHotelMeal) && (
                                  <span
                                    data-testid={`web-stop-meal-badge-${stop.id}`}
                                    className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 text-[10px] font-extrabold"
                                  >
                                    {String(stop.timeSlot || '').toUpperCase() === 'BREAKFAST' ||
                                    stop.isHotelMeal
                                      ? stop.isHotelMeal
                                        ? 'Breakfast · Hotel'
                                        : 'Breakfast'
                                      : String(stop.timeSlot || '').toUpperCase() === 'LUNCH'
                                      ? 'Lunch'
                                      : 'Dinner'}
                                  </span>
                                )}
                                <span>{stop.category || 'Attraction'}</span>
                                {stop.startTime && (
                                  <span className="inline-flex items-center gap-1 font-mono">
                                    <Clock className="w-3 h-3 text-[#0B7A75]" /> {stop.startTime}
                                    {stop.endTime ? `–${stop.endTime}` : ''}
                                  </span>
                                )}
                                {stop.bestTimeToVisit && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-[#0B7A75] dark:text-emerald-300 text-[10px] font-bold">
                                    Best: {stop.bestTimeToVisit}
                                  </span>
                                )}
                                {stop.openingHours && (
                                  <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                                    Open {stop.openingHours}
                                  </span>
                                )}
                              </div>
                              {stop.insiderTip && (
                                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                                  {stop.insiderTip}
                                </p>
                              )}
                              {stop.rainyFallback?.name && (
                                <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                                  <Umbrella className="w-3 h-3" />
                                  <span>Rain backup: {stop.rainyFallback.name}</span>
                                </div>
                              )}
                            </div>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <a
                              data-testid={`web-stop-directions-btn-${stop.id}`}
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                Number.isFinite(Number(stop.lat ?? stop.coordinates?.lat)) &&
                                  Number.isFinite(Number(stop.lng ?? stop.coordinates?.lng))
                                  ? `${stop.lat ?? stop.coordinates?.lat},${stop.lng ?? stop.coordinates?.lng}`
                                  : `${stop.name} ${trip.destinationCity}`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-1.5 rounded-lg bg-[#F5F6F2] dark:bg-[#121316] border border-[#E3E6E0] dark:border-[#2A2D35] text-[11px] font-extrabold inline-flex items-center gap-1 text-[#0B7A75] hover:border-[#0B7A75]"
                            >
                              <Navigation className="w-3 h-3" />
                            </a>
                            {!isViewerReadOnly && (
                              <>
                                <button
                                  type="button"
                                  data-testid={`web-swap-stop-btn-${stop.id}`}
                                  onClick={() =>
                                    setSwapTarget({ stop, dayNumber: activeDay?.dayNumber || 1 })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-[#F5F6F2] dark:bg-[#121316] border border-[#E3E6E0] dark:border-[#2A2D35] text-[11px] font-extrabold inline-flex items-center gap-1 hover:border-[#0B7A75]"
                                >
                                  <ArrowLeftRight className="w-3 h-3 text-[#0B7A75]" /> Swap
                                </button>
                                <button
                                  type="button"
                                  aria-label="Toggle stop completed"
                                  onClick={() =>
                                    toggleStopCompleted(trip.id, activeDay?.dayNumber || 1, stop.id)
                                  }
                                  className="p-1.5 text-slate-400 hover:text-emerald-600"
                                >
                                  {stop.completed ? (
                                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                  ) : (
                                    <Circle className="w-5 h-5" />
                                  )}
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Inline Check-In Photo Strip */}
                        {stopPhotos.length > 0 && (
                          <div className="flex items-center gap-2 pt-1">
                            {stopPhotos.slice(0, 4).map((p) => (
                              <img
                                key={p.id}
                                src={p.photoUri}
                                alt=""
                                className="w-11 h-11 rounded-lg object-cover border border-[#E3E6E0] dark:border-[#2A2D35]"
                              />
                            ))}
                            <span className="text-[11px] font-bold text-[#0B7A75] inline-flex items-center gap-1">
                              <Camera className="w-3 h-3" /> {stopPhotos.length}
                            </span>
                          </div>
                        )}

                        {stop.transitToNext && Number(stop.transitToNext.distanceKm) > 0 && (
                          <div className="pt-2 border-t border-dashed border-[#E3E6E0] dark:border-[#2A2D35] flex items-center justify-between text-[11px] font-bold text-slate-500">
                            <span>
                              Next leg · {Number(stop.transitToNext.distanceKm).toFixed(1)} km (
                              {stop.transitToNext.mode === 'WALKING' ? 'Walk' : 'Drive'})
                            </span>
                            <span className="font-mono text-[#0B7A75]">
                              ~{stop.transitToNext.durationMinutes || 10} min
                              {stop.transitToNext.estimatedFareVnd
                                ? ` · ~${Math.round(Number(stop.transitToNext.estimatedFareVnd) / 1000)}k ₫`
                                : ''}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Sticky Mapbox GL v3 Route Map */}
              <div className="lg:col-span-7 lg:sticky lg:top-6">
                <MapboxRouteMap
                  days={trip.days}
                  selectedDayNumber={activeDay?.dayNumber || 1}
                  destinationCity={trip.destinationCity}
                  userLocation={userGpsLocation}
                  gpsStatus={gpsStatus}
                  onRequestGps={requestGpsLocation}
                  onSelectStop={(stop, dayNumber) => setDetailTarget({ stop, dayNumber })}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'expenses' && (
        <ExpensesTab trip={trip} isViewerReadOnly={isViewerReadOnly} />
      )}
      {activeTab === 'chat' && <SquadChatTab trip={trip} />}
      {activeTab === 'manage' && (
        <ManageTab
          trip={trip}
          isViewerReadOnly={isViewerReadOnly}
          onTripDeletedOrLeft={() => navigate('/plan')}
        />
      )}

      {/* Modals */}
      <SwapStopModal
        visible={Boolean(swapTarget)}
        tripId={trip.id}
        dayNumber={swapTarget?.dayNumber || 1}
        stop={swapTarget?.stop || null}
        allDays={trip.days}
        onClose={() => setSwapTarget(null)}
      />

      <StopDetailModal
        visible={Boolean(detailTarget)}
        tripId={trip.id}
        dayNumber={detailTarget?.dayNumber || 1}
        stop={detailTarget?.stop || null}
        memories={tripMemories}
        isViewerReadOnly={isViewerReadOnly}
        onToggleComplete={
          detailTarget
            ? () => toggleStopCompleted(trip.id, detailTarget.dayNumber, detailTarget.stop.id)
            : undefined
        }
        onClose={() => setDetailTarget(null)}
      />

      <TripPrivacyConsentModal
        visible={privacyOpen}
        trip={trip}
        memories={tripMemories}
        onClose={() => setPrivacyOpen(false)}
      />

      <AddStopModal
        visible={addStopOpen}
        tripId={trip.id}
        dayNumber={activeDay?.dayNumber || 1}
        city={trip.destinationCity}
        defaultCoords={
          activeDay?.items?.[0] && Number.isFinite(Number(activeDay.items[0].lat))
            ? { lat: Number(activeDay.items[0].lat), lng: Number(activeDay.items[0].lng) }
            : null
        }
        onClose={() => setAddStopOpen(false)}
      />

      <InPlanQuickBookModal
        visible={Boolean(quickBookKind)}
        initialKind={quickBookKind || 'HOTEL'}
        destinationCity={trip.destinationCity}
        originIata="SGN"
        startDate={trip.startDate || new Date().toISOString().slice(0, 10)}
        endDate={
          trip.endDate ||
          computeTripEndDate(trip.startDate || new Date().toISOString().slice(0, 10), trip.days.length)
        }
        tripId={trip.id}
        onClose={() => setQuickBookKind(null)}
        onBookedFlight={async (ticket) => {
          const payload = buildLinkedBookingsPayload({
            arrivalFlight: ticket,
          });
          if (payload) {
            await linkBookingToTrip(trip.id, {
              ...(trip.linkedBookings || {}),
              ...payload,
            });
          }
          setQuickBookKind(null);
        }}
        onBookedHotel={async (hotelDraft) => {
          const payload = buildLinkedBookingsPayload({
            hotelBooking: hotelDraft,
          });
          if (payload) {
            await linkBookingToTrip(trip.id, {
              ...(trip.linkedBookings || {}),
              ...payload,
            });
          }
          setQuickBookKind(null);
        }}
      />
    </div>
  );
}
