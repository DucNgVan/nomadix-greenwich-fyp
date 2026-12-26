import { create } from 'zustand';

export type SupportedLanguage = 'en' | 'vi';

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
    'plan.readiness.question': 'Have you booked your flight or stay yet?',
    'plan.readiness.bookFlight': 'Quick Book Flight',
    'plan.readiness.bookHotel': 'Quick Book Hotel',
    'plan.tabs.itinerary': 'Itinerary',
    'plan.tabs.expenses': 'Expenses',
    'plan.tabs.chat': 'Chat',
    'plan.tabs.manage': 'Manage',
    'meal.breakfast': 'Breakfast',
    'meal.lunch': 'Lunch',
    'meal.dinner': 'Dinner',
    'quickbook.eyebrow': 'IN-PLAN QUICK BOOK · STAY IN YOUR ITINERARY',
    'quickbook.confirmFlight': 'Confirm Flight & Link to Plan',
    'quickbook.confirmHotel': 'Confirm Stay & Attach to Plan',
    'profile.eyebrow': 'ACCOUNT & PREFERENCES',
    'profile.title': 'Profile',
    'settings.appearance': 'Appearance',
    'settings.lightMode': 'Light Mode',
    'settings.darkMode': 'Dark Mode',
    'settings.currency': 'Display Currency',
    'settings.language': 'Application Language',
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
    'plan.readiness.question': 'Bạn đã đặt vé máy bay hay khách sạn chưa?',
    'plan.readiness.bookFlight': 'Đặt vé nhanh',
    'plan.readiness.bookHotel': 'Đặt khách sạn nhanh',
    'plan.tabs.itinerary': 'Lịch trình',
    'plan.tabs.expenses': 'Chi phí',
    'plan.tabs.chat': 'Trò chuyện',
    'plan.tabs.manage': 'Quản lý',
    'meal.breakfast': 'Bữa sáng',
    'meal.lunch': 'Bữa trưa',
    'meal.dinner': 'Bữa tối',
    'quickbook.eyebrow': 'ĐẶT NHANH TRONG KẾ HOẠCH',
    'quickbook.confirmFlight': 'Xác nhận vé & gắn vào lịch trình',
    'quickbook.confirmHotel': 'Xác nhận lưu trú & gắn vào lịch trình',
    'profile.eyebrow': 'TÀI KHOẢN & TÙY CHỌN',
    'profile.title': 'Hồ sơ',
    'settings.appearance': 'Giao diện',
    'settings.lightMode': 'Chế độ sáng',
    'settings.darkMode': 'Chế độ tối',
    'settings.currency': 'Đơn vị tiền tệ hiển thị',
    'settings.language': 'Ngôn ngữ ứng dụng',
    'settings.logout': 'Đăng xuất',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

export const LANGUAGE_STORAGE_KEY = 'nomadix_language';

function readPersistedLanguage(): SupportedLanguage {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return 'en';
  try {
    const raw = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return raw === 'vi' ? 'vi' : 'en';
  } catch {
    return 'en';
  }
}

interface LanguageState {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
}

export const useLanguageStore = create<LanguageState>((set) => ({
  language: readPersistedLanguage(),
  setLanguage: (lang: SupportedLanguage) => {
    const clean: SupportedLanguage = lang === 'vi' ? 'vi' : 'en';
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, clean);
      } catch {
        // ignore storage write failures
      }
    }
    set({ language: clean });
  },
}));

export function translate(key: TranslationKey, lang?: SupportedLanguage): string {
  const active = lang || useLanguageStore.getState().language;
  return TRANSLATIONS[active]?.[key] || TRANSLATIONS.en[key] || key;
}

export function useT() {
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const t = (key: TranslationKey) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;
  return { t, language, setLanguage };
}
