import { create } from 'zustand';

export const LANGUAGE_STORAGE_KEY = 'nomadix_language';

export const TRANSLATIONS = {
  en: {
    'nav.flights': 'Flights',
    'nav.hotels': 'Hotels',
    'nav.explore': 'Explore',
    'nav.plan': 'Plan',
    'nav.profile': 'Profile',
    'explore.eyebrow': 'DISCOVER WORLDWIDE',
    'explore.title': 'Explore',
    'explore.tab.plans': 'Plans',
    'explore.tab.locate': 'Locate',
    'explore.searchPlaceholder': 'Search community blueprints or cities...',
    'explore.locatePlaceholder': 'Search attractions, cafes, landmarks...',
    'flights.eyebrow': 'WORLDWIDE AIRPORTS',
    'flights.title': 'Flights',
    'flights.searchCta': 'Search Flights',
    'hotels.eyebrow': 'CURATED GLOBAL STAYS',
    'hotels.title': 'Hotels',
    'hotels.searchCta': 'Search Hotels',
    'plan.eyebrow': 'ITINERARY & SQUAD',
    'plan.title': 'Travel Plan',
    'plan.newTrip': 'Plan New Trip',
    'plan.readiness.eyebrow': 'TRAVEL READINESS',
    'plan.readiness.question': 'Booked your flight & stay yet?',
    'plan.readiness.bookFlight': 'Quick Book Flight',
    'plan.readiness.bookHotel': 'Quick Book Hotel',
    'plan.tabs.itinerary': 'Itinerary',
    'plan.tabs.expenses': 'Expenses',
    'plan.tabs.chat': 'Chat',
    'plan.tabs.manage': 'Manage',
    'plan.overviewTitle': 'Trip Overview',
    'plan.viewList': 'List',
    'plan.viewMap': 'Map',
    'plan.dayLabel': 'Day',
    'plan.addStop': 'Add Stop',
    'plan.optimizeDay': 'Optimize Day',
    'plan.optimalRoute': 'Optimal Route',
    'plan.concierge': 'AI Concierge & Tips',
    'plan.criticVerified': 'Critic Verified',
    'plan.stops': 'stops',
    'plan.scheduledStops': 'scheduled stops',
    'plan.days': 'Days',
    'plan.totalKm': 'km total',
    'plan.private': 'Private',
    'plan.public': 'Public',
    'plan.privacyShare': 'Privacy & Share',
    'plan.viewOnly': 'View Only',
    'plan.dayByDay': 'Day-by-Day Schedule',
    'plan.interactiveMap': 'Interactive Route Map',
    'plan.completed': 'Completed',
    'plan.checkedOff': 'scheduled stops checked off',
    'plan.depart': 'Depart',
    'plan.diningStop': 'Dining',
    'plan.directions': 'Directions',
    'plan.swap': 'Swap',
    'plan.undo': 'Undo',
    'plan.routeUpdated': 'Route updated & re-optimized.',
    'plan.addPhoto': 'Add Photo',
    'plan.details': 'Details',
    'plan.statusReady': 'Ready',
    'plan.statusLive': 'LIVE',
    'plan.statusDraft': 'Draft',
    'explore.allPaces': 'All Paces',
    'explore.paceRelaxed': 'Relaxed (2-3/day)',
    'explore.paceBalanced': 'Balanced (3-4/day)',
    'explore.pacePacked': 'Packed (5-6/day)',
    'explore.allCities': 'All Cities',
    'explore.noPublicTrips': 'No Public Trips Found',
    'explore.noPublicTripsDesc': 'Every trip starts Private by default. Open any trip in Plan, tap Privacy, and opt in to share your itinerary.',
    'explore.openMyTrips': 'Open My Trips',
    'explore.loadingTrips': 'Loading Explore trips...',
    'explore.searchCityPlanPlaceholder': 'Search city, plan, or exact email...',
    'meal.breakfast': 'Breakfast',
    'meal.lunch': 'Lunch',
    'meal.dinner': 'Dinner',
    'quickbook.eyebrow': 'IN-PLAN QUICK BOOK',
    'quickbook.confirmFlight': 'Confirm Flight & Attach to Plan',
    'quickbook.confirmHotel': 'Confirm Stay & Attach to Plan',
    'profile.eyebrow': 'ACCOUNT & PREFERENCES',
    'profile.title': 'Profile',
    'settings.appearance': 'APPEARANCE & THEME',
    'settings.lightMode': 'Light Mode',
    'settings.darkMode': 'Dark Mode',
    'settings.currency': 'DISPLAY CURRENCY',
    'settings.language': 'APPLICATION LANGUAGE',
    'settings.logout': 'Log Out',
  },
  vi: {
    'nav.flights': 'Chuyến bay',
    'nav.hotels': 'Khách sạn',
    'nav.explore': 'Khám phá',
    'nav.plan': 'Lịch trình',
    'nav.profile': 'Hồ sơ',
    'explore.eyebrow': 'KHÁM PHÁ TOÀN CẦU',
    'explore.title': 'Khám phá',
    'explore.tab.plans': 'Lịch trình mẫu',
    'explore.tab.locate': 'Địa điểm',
    'explore.searchPlaceholder': 'Tìm lịch trình cộng đồng hoặc thành phố...',
    'explore.locatePlaceholder': 'Tìm điểm tham quan, quán ăn, thắng cảnh...',
    'flights.eyebrow': 'MẠNG LƯỚI SÂN BAY TOÀN CẦU',
    'flights.title': 'Chuyến bay',
    'flights.searchCta': 'Tìm chuyến bay',
    'hotels.eyebrow': 'LƯU TRÚ CHỌN LỌC TOÀN CẦU',
    'hotels.title': 'Khách sạn',
    'hotels.searchCta': 'Tìm khách sạn',
    'plan.eyebrow': 'LỊCH TRÌNH & NHÓM',
    'plan.title': 'Kế hoạch chuyến đi',
    'plan.newTrip': 'Lên kế hoạch mới',
    'plan.readiness.eyebrow': 'CHUẨN BỊ CHUYẾN ĐI',
    'plan.readiness.question': 'Bạn đã đặt vé máy bay & khách sạn chưa?',
    'plan.readiness.bookFlight': 'Đặt vé nhanh',
    'plan.readiness.bookHotel': 'Đặt khách sạn nhanh',
    'plan.tabs.itinerary': 'Lịch trình',
    'plan.tabs.expenses': 'Chi phí',
    'plan.tabs.chat': 'Trò chuyện',
    'plan.tabs.manage': 'Quản lý',
    'plan.overviewTitle': 'Chi tiết chuyến đi',
    'plan.viewList': 'Danh sách',
    'plan.viewMap': 'Bản đồ',
    'plan.dayLabel': 'Ngày',
    'plan.addStop': 'Thêm điểm',
    'plan.optimizeDay': 'Tối ưu ngày',
    'plan.optimalRoute': 'Hành trình tối ưu',
    'plan.concierge': 'Cố vấn AI & Mẹo',
    'plan.criticVerified': 'AI đã kiểm chứng',
    'plan.stops': 'điểm dừng',
    'plan.scheduledStops': 'điểm dừng dự kiến',
    'plan.days': 'ngày',
    'plan.totalKm': 'km tổng',
    'plan.private': 'Riêng tư',
    'plan.public': 'Công khai',
    'plan.privacyShare': 'Quyền riêng tư',
    'plan.viewOnly': 'Chỉ xem',
    'plan.dayByDay': 'Lịch trình theo ngày',
    'plan.interactiveMap': 'Bản đồ lộ trình',
    'plan.completed': 'Hoàn thành',
    'plan.checkedOff': 'điểm dừng đã hoàn thành',
    'plan.depart': 'Xuất phát',
    'plan.diningStop': 'Ăn uống',
    'plan.directions': 'Chỉ đường',
    'plan.swap': 'Đổi',
    'plan.undo': 'Hoàn tác',
    'plan.routeUpdated': 'Đã cập nhật & tối ưu lộ trình.',
    'plan.addPhoto': 'Thêm ảnh',
    'plan.details': 'Chi tiết',
    'plan.statusReady': 'Sẵn sàng',
    'plan.statusLive': 'ĐANG ĐI',
    'plan.statusDraft': 'Bản nháp',
    'explore.allPaces': 'Tất cả nhịp độ',
    'explore.paceRelaxed': 'Thong thả (2-3/ngày)',
    'explore.paceBalanced': 'Cân bằng (3-4/ngày)',
    'explore.pacePacked': 'Dày đặc (5-6/ngày)',
    'explore.allCities': 'Tất cả thành phố',
    'explore.noPublicTrips': 'Chưa có lịch trình công khai',
    'explore.noPublicTripsDesc': 'Mỗi chuyến đi mặc định là Riêng tư. Mở chuyến đi trong mục Lịch trình, chọn Quyền riêng tư và bật chia sẻ.',
    'explore.openMyTrips': 'Mở chuyến đi của tôi',
    'explore.loadingTrips': 'Đang tải hành trình...',
    'explore.searchCityPlanPlaceholder': 'Tìm thành phố, lịch trình hoặc email chính xác...',
    'meal.breakfast': 'Bữa sáng',
    'meal.lunch': 'Bữa trưa',
    'meal.dinner': 'Bữa tối',
    'quickbook.eyebrow': 'ĐẶT NHANH TRONG KẾ HOẠCH',
    'quickbook.confirmFlight': 'Xác nhận vé & gắn vào lịch trình',
    'quickbook.confirmHotel': 'Xác nhận lưu trú & gắn vào lịch trình',
    'profile.eyebrow': 'TÀI KHOẢN & TÙY CHỌN',
    'profile.title': 'Hồ sơ',
    'settings.appearance': 'GIAO DIỆN & CHỦ ĐỀ',
    'settings.lightMode': 'Chế độ sáng',
    'settings.darkMode': 'Chế độ tối',
    'settings.currency': 'ĐƠN VỊ TIỀN TỆ HIỂN THỊ',
    'settings.language': 'NGÔN NGỮ ỨNG DỤNG',
    'settings.logout': 'Đăng xuất',
  },
};

function getSafeStorage() {
  try {
    if (typeof globalThis?.localStorage !== 'undefined') return globalThis.localStorage;
  } catch (_) {}
  return null;
}

function readInitialLanguage() {
  const ls = getSafeStorage();
  if (ls) {
    try {
      const saved = ls.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'vi' || saved === 'en') return saved;
    } catch (_) {}
  }
  return 'en';
}

export const useLanguageStore = create((set) => ({
  language: readInitialLanguage(),
  setLanguage: (lang) => {
    const clean = lang === 'vi' ? 'vi' : 'en';
    const ls = getSafeStorage();
    if (ls) {
      try {
        ls.setItem(LANGUAGE_STORAGE_KEY, clean);
      } catch (_) {}
    }
    set({ language: clean });
  },
}));

export function translate(key, lang) {
  const active = lang || useLanguageStore.getState().language || 'en';
  return TRANSLATIONS[active]?.[key] || TRANSLATIONS.en[key] || key;
}

export function useT() {
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const t = (key) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;
  return { t, language, setLanguage };
}
