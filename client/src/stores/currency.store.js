import { create } from 'zustand';
import client from '../api/client';

export const DISPLAY_CURRENCY_STORAGE_KEY = 'nomadix_display_currency';

export const DEFAULT_CURRENCY_RATES = {
  USD: 1.0,
  EUR: 0.8661, // 1 EUR = 1.1546 USD
  VND: 25400.0,
  JPY: 154.2,
  GBP: 0.78,
  SGD: 1.34,
  AUD: 1.52,
  CAD: 1.38,
  CHF: 0.88,
  THB: 34.5,
  KRW: 1380.0,
  MXN: 20.1,
  TWD: 32.3,
  CNY: 7.25,
  MYR: 4.45,
  IDR: 15800.0,
  PHP: 57.5,
  NZD: 1.67,
  INR: 84.5,
};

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
];

function getSafeStorage() {
  try {
    if (typeof globalThis?.localStorage !== 'undefined') return globalThis.localStorage;
  } catch (_) {}
  return null;
}

function readInitialDisplayCurrency() {
  const ls = getSafeStorage();
  if (ls) {
    try {
      const saved = ls.getItem(DISPLAY_CURRENCY_STORAGE_KEY);
      if (saved) return String(saved).trim().toUpperCase();
    } catch (_) {}
  }
  return 'VND';
}

export function suggestCurrencyForDestination(city = '', country = '') {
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

function buildRebasedDefaults(targetBase) {
  const baseDefault = DEFAULT_CURRENCY_RATES[targetBase];
  if (!baseDefault) return { ...DEFAULT_CURRENCY_RATES };
  const scaled = {};
  for (const [k, v] of Object.entries(DEFAULT_CURRENCY_RATES)) {
    scaled[k] = Number((v / baseDefault).toFixed(6));
  }
  scaled[targetBase] = 1.0;
  return scaled;
}

export const useCurrencyStore = create((set, get) => ({
  base: 'USD',
  rates: { ...DEFAULT_CURRENCY_RATES },
  displayCurrency: readInitialDisplayCurrency(),
  hasManualDisplayCurrency: Boolean(getSafeStorage()?.getItem?.(DISPLAY_CURRENCY_STORAGE_KEY)),
  availableCurrencies: AVAILABLE_CURRENCIES,
  lastUpdated: new Date().toISOString().split('T')[0],
  isLoading: false,
  error: null,
  isLive: true,

  setDisplayCurrency: (code, { manual = true } = {}) => {
    const clean = String(code || 'VND').trim().toUpperCase();
    const ls = getSafeStorage();
    if (ls) {
      try {
        ls.setItem(DISPLAY_CURRENCY_STORAGE_KEY, clean);
      } catch (_) {}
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

  fetchRates: async (base = 'USD', clientOverride = null) => {
    set({ isLoading: true, error: null });
    const cleanBase = (base || 'USD').trim().toUpperCase();

    try {
      let data = null;

      if (typeof clientOverride === 'function') {
        const customRes = await clientOverride(cleanBase);
        data = customRes?.data || customRes;
      } else {
        try {
          const res = await client.get(`/currency/latest?base=${cleanBase}`);
          data = res?.data || res;
        } catch (apiErr) {
          if (typeof fetch === 'function') {
            const extRes = await fetch(`https://currencyrateapi.com/api/latest?base=${cleanBase}`);
            if (extRes.ok) {
              const extData = await extRes.json();
              if (extData && extData.rates) {
                const normalized = {};
                for (const [k, v] of Object.entries(extData.rates)) {
                  normalized[k.toUpperCase()] = parseFloat(v);
                }
                normalized[cleanBase] = 1.0;
                if (!normalized.VND) normalized.VND = 25750.0;
                data = {
                  base: cleanBase,
                  rates: normalized,
                  date: extData.date,
                };
              }
            }
          }
        }
      }

      if (data && data.rates) {
        const activeBase = String(data.base || cleanBase).trim().toUpperCase();
        const rebasedDefaults = buildRebasedDefaults(activeBase);
        set({
          base: activeBase,
          rates: { ...rebasedDefaults, ...data.rates, [activeBase]: data.rates[activeBase] ?? 1.0 },
          lastUpdated: data.date || new Date().toISOString().split('T')[0],
          isLoading: false,
          isLive: true,
        });
      } else {
        set({ isLoading: false });
      }
    } catch (err) {
      set({
        isLoading: false,
        error: err.message || 'Failed to fetch currency rates',
      });
    }
  },

  getRate: (from, to) => {
    const { base, rates } = get();
    const cleanFrom = (from || 'EUR').trim().toUpperCase();
    const cleanTo = (to || 'USD').trim().toUpperCase();

    if (cleanFrom === cleanTo) return 1.0;

    const rebased = buildRebasedDefaults(String(base || 'USD').toUpperCase());
    const rateFrom = rates[cleanFrom] ?? rebased[cleanFrom];
    const rateTo = rates[cleanTo] ?? rebased[cleanTo];

    if (!rateFrom || !rateTo) {
      const defFrom = DEFAULT_CURRENCY_RATES[cleanFrom];
      const defTo = DEFAULT_CURRENCY_RATES[cleanTo];
      if (defFrom && defTo) return defTo / defFrom;
      return 1.0;
    }

    return rateTo / rateFrom;
  },

  convert: (amount, from, to) => {
    const numericAmount = parseFloat(amount) || 0;
    if (numericAmount === 0) return '0.00';

    const exchangeRate = get().getRate(from, to);
    const converted = numericAmount * exchangeRate;

    const cleanTo = (to || '').trim().toUpperCase();
    if (cleanTo === 'VND' || cleanTo === 'JPY' || cleanTo === 'KRW') {
      return Math.round(converted).toString();
    }
    return converted.toFixed(2);
  },
}));

export function formatMoneyInCurrency(amount, currencyCode = 'VND') {
  const code = String(currencyCode || 'VND').trim().toUpperCase();
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return code === 'VND' ? '0 ₫' : `0 ${code}`;
  if (code === 'VND') {
    return `${Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')} ₫`;
  }
  const rounded = code === 'JPY' || code === 'KRW' ? Math.round(num) : Math.round(num * 100) / 100;
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (code === 'USD') return `$${formatted}`;
  if (code === 'EUR') return `€${formatted}`;
  if (code === 'GBP') return `£${formatted}`;
  if (code === 'JPY') return `¥${formatted}`;
  if (code === 'KRW') return `₩${formatted}`;
  return `${formatted} ${code}`;
}

export function formatDisplayMoney(amount, sourceCurrency = 'VND', targetCurrencyOverride = null) {
  const state = useCurrencyStore.getState();
  const cleanSource = String(sourceCurrency || 'VND').trim().toUpperCase();
  const target = String(targetCurrencyOverride || state.displayCurrency || 'VND').trim().toUpperCase();
  const rate = state.getRate(cleanSource, target);
  return formatMoneyInCurrency(Number(amount || 0) * rate, target);
}
