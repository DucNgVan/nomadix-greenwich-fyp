import { create } from 'zustand';
import apiClient from '../api/client';

export const DISPLAY_CURRENCY_STORAGE_KEY = 'nomadix_display_currency';

export const AVAILABLE_CURRENCIES = [
  'VND',
  'USD',
  'EUR',
  'GBP',
  'JPY',
  'KRW',
  'THB',
  'SGD',
  'AUD',
  'CAD',
  'CHF',
  'MXN',
] as const;

export type SupportedCurrency = (typeof AVAILABLE_CURRENCIES)[number] | string;

const DEFAULT_RATES: Record<string, number> = {
  USD: 1,
  VND: 25450,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 154,
  SGD: 1.34,
  KRW: 1380,
  THB: 34.8,
  AUD: 1.53,
  CAD: 1.38,
  CHF: 0.88,
  MXN: 20.1,
  TWD: 32.3,
  CNY: 7.25,
  MYR: 4.45,
  IDR: 15800,
  PHP: 57.5,
  NZD: 1.67,
  INR: 84.5,
};

function normalizeCurrencyCode(code?: string): string {
  const clean = String(code || 'VND').trim().toUpperCase();
  if (clean === 'Đ' || clean === 'VNĐ') return 'VND';
  return clean || 'VND';
}

function readPersistedDisplayCurrency(): string {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return 'VND';
  try {
    const saved = localStorage.getItem(DISPLAY_CURRENCY_STORAGE_KEY);
    return saved ? normalizeCurrencyCode(saved) : 'VND';
  } catch {
    return 'VND';
  }
}

export function suggestCurrencyForDestination(city = '', country = ''): string {
  const hay = `${city} ${country}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (/vietnam|viet nam|da nang|ha noi|hanoi|ho chi minh|saigon|phu quoc|nha trang|da lat|hue/.test(hay)) return 'VND';
  if (/japan|tokyo|osaka|kyoto|sapporo|fukuoka|okinawa/.test(hay)) return 'JPY';
  if (/united kingdom|\buk\b|london|manchester|edinburgh|britain|england/.test(hay)) return 'GBP';
  if (/korea|seoul|busan|jeju|incheon/.test(hay)) return 'KRW';
  if (/thailand|bangkok|phuket|chiang mai/.test(hay)) return 'THB';
  if (/singapore/.test(hay)) return 'SGD';
  if (/mexico|merida|yucatan|cancun|guadalajara/.test(hay)) return 'MXN';
  if (/switzerland|zurich|geneva/.test(hay)) return 'CHF';
  if (/australia|sydney|melbourne|brisbane|perth/.test(hay)) return 'AUD';
  if (/canada|toronto|vancouver|montreal/.test(hay)) return 'CAD';
  if (/france|paris|germany|berlin|munich|frankfurt|italy|rome|milan|spain|madrid|barcelona|netherlands|amsterdam|portugal|lisbon|austria|vienna|greece|athens|belgium|brussels/.test(hay)) return 'EUR';
  if (/united states|\busa\b|new york|los angeles|san francisco|chicago|seattle|miami|laos|vientiane|luang prabang|cambodia|siem reap/.test(hay)) return 'USD';
  return 'USD';
}

interface CurrencyState {
  rates: Record<string, number>;
  displayCurrency: string;
  hasManualDisplayCurrency: boolean;
  isLoading: boolean;
  fetchRates: () => Promise<void>;
  setDisplayCurrency: (code: string, options?: { manual?: boolean }) => void;
  applySuggestedCurrencyForDestination: (city?: string, country?: string) => string | null;
  convertAmount: (amount: number | string, fromCurrency?: string, toCurrency?: string) => number;
}

export const useCurrencyStore = create<CurrencyState>((set, get) => ({
  rates: { ...DEFAULT_RATES },
  displayCurrency: readPersistedDisplayCurrency(),
  hasManualDisplayCurrency:
    typeof window !== 'undefined' && typeof localStorage !== 'undefined'
      ? Boolean(localStorage.getItem(DISPLAY_CURRENCY_STORAGE_KEY))
      : false,
  isLoading: false,

  fetchRates: async () => {
    set({ isLoading: true });
    try {
      const res = (await apiClient.get('/currency/latest', { params: { base: 'USD' } })) as {
        rates?: Record<string, number>;
      };
      if (res?.rates && typeof res.rates === 'object') {
        set({ rates: { ...DEFAULT_RATES, ...res.rates }, isLoading: false });
        return;
      }
      set({ isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  setDisplayCurrency: (code, options) => {
    const clean = normalizeCurrencyCode(code);
    const manual = options?.manual !== false;
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(DISPLAY_CURRENCY_STORAGE_KEY, clean);
      } catch {
        // ignore storage failures
      }
    }
    set({
      displayCurrency: clean,
      hasManualDisplayCurrency: manual,
    });
  },

  applySuggestedCurrencyForDestination: (city = '', country = '') => {
    const suggested = suggestCurrencyForDestination(city, country);
    if (get().hasManualDisplayCurrency) return null;
    set({ displayCurrency: suggested });
    return suggested;
  },

  convertAmount: (amount, fromCurrency = 'VND', toCurrency) => {
    const numeric = Number(amount || 0);
    if (!Number.isFinite(numeric)) return 0;
    const fromCode = normalizeCurrencyCode(fromCurrency);
    const toCode = normalizeCurrencyCode(toCurrency || get().displayCurrency || 'VND');
    if (fromCode === toCode) return numeric;
    const rates = get().rates;
    const rateFrom = rates[fromCode] ?? DEFAULT_RATES[fromCode];
    const rateTo = rates[toCode] ?? DEFAULT_RATES[toCode];
    if (!rateFrom || !rateTo) return numeric;
    return (numeric / rateFrom) * rateTo;
  },
}));

export function formatMoneyInCurrency(amount: number, currencyCode = 'VND'): string {
  const code = normalizeCurrencyCode(currencyCode);
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return code === 'VND' ? '0 ₫' : `0 ${code}`;
  if (code === 'VND') {
    return `${Math.round(num).toLocaleString('en-US')} ₫`;
  }
  const zeroDec = code === 'JPY' || code === 'KRW' || code === 'IDR';
  if (code === 'USD') {
    const rounded = Math.round(num * 100) / 100;
    return `$${rounded.toLocaleString('en-US', {
      minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (code === 'EUR') {
    const rounded = Math.round(num * 100) / 100;
    return `€${rounded.toLocaleString('en-US', {
      minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (code === 'GBP') {
    const rounded = Math.round(num * 100) / 100;
    return `£${rounded.toLocaleString('en-US', {
      minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  }
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: zeroDec ? 0 : Number.isInteger(num) ? 0 : 2,
      maximumFractionDigits: zeroDec ? 0 : 2,
    }).format(zeroDec ? Math.round(num) : num);
  } catch {
    return `${num.toLocaleString('en-US')} ${code}`;
  }
}

export function formatDisplayMoney(
  amount: number | string | null | undefined,
  sourceCurrency = 'VND',
  targetCurrencyOverride?: string
): string {
  const state = useCurrencyStore.getState();
  const target = normalizeCurrencyCode(targetCurrencyOverride || state.displayCurrency || 'VND');
  const converted = state.convertAmount(amount ?? 0, sourceCurrency, target);
  return formatMoneyInCurrency(converted, target);
}
