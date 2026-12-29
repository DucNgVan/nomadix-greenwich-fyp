import React from 'react';
import { AppState, NativeModules } from 'react-native';
import { render, fireEvent, act } from '@testing-library/react-native';
import App from '../../App';
import AppSettingsModal from '../../src/screens/account/AppSettingsModal';
import apiClient from '../../src/api/client';
import {
  detectDeviceLanguage,
  useLanguageStore,
} from '../../src/stores/language.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useThemeStore } from '../../src/stores/theme.store';

describe('TD-187 RED: Mobile OS Device Locale Auto-Detection + Manual Switcher & Web Switcher Independence', () => {
  const origSettingsManager = NativeModules.SettingsManager;
  const origI18nManager = NativeModules.I18nManager;
  let apiGetSpy;

  const setMockSettingsLocale = (settingsObj) => {
    NativeModules.SettingsManager = {
      ...(origSettingsManager || {}),
      getConstants: origSettingsManager?.getConstants || (() => ({ settings: settingsObj })),
      settings: settingsObj,
    };
  };

  const setMockI18nLocale = (localeIdentifier) => {
    NativeModules.I18nManager = {
      ...(origI18nManager || {}),
      getConstants: origI18nManager?.getConstants || (() => ({ isRTL: false, localeIdentifier })),
      localeIdentifier,
    };
  };

  beforeEach(() => {
    apiGetSpy = jest.spyOn(apiClient, 'get').mockResolvedValue({ data: {} });
    useThemeStore.setState({ mode: 'light' });
    useAuthStore.setState({
      user: { id: 'u-locale-1', fullName: 'Duc Nguyen', email: 'duc@nomadix.app', role: 'USER' },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-locale-1',
    });
    setMockSettingsLocale({ AppleLocale: 'en_US', AppleLanguages: ['en-US'] });
    setMockI18nLocale('en_US');
    useLanguageStore.getState().useSystemLanguage?.();
  });

  afterEach(() => {
    apiGetSpy?.mockRestore();
    NativeModules.SettingsManager = origSettingsManager;
    NativeModules.I18nManager = origI18nManager;
    useLanguageStore.getState().useSystemLanguage?.();
    useLanguageStore.getState().setLanguage('en');
  });

  test('RED-TD187-LOCALE-01: detectDeviceLanguage detects Vietnamese and English reliably across iOS SettingsManager and Android I18nManager', () => {
    expect(typeof detectDeviceLanguage).toBe('function');

    setMockSettingsLocale({ AppleLocale: 'vi_VN', AppleLanguages: ['vi-VN', 'en-US'] });
    expect(detectDeviceLanguage()).toBe('vi');

    setMockSettingsLocale({ AppleLanguages: ['vi'] });
    expect(detectDeviceLanguage()).toBe('vi');

    NativeModules.SettingsManager = undefined;
    setMockI18nLocale('vi_VN');
    expect(detectDeviceLanguage()).toBe('vi');

    setMockI18nLocale('en_GB');
    expect(detectDeviceLanguage()).toBe('en');

    setMockI18nLocale('ja_JP');
    expect(detectDeviceLanguage()).toBe('en');
  });

  test('RED-TD187-LOCALE-02: Store follows device locale in system mode, respects manual toggle when switched, and re-syncs when returning to system mode', () => {
    const state0 = useLanguageStore.getState();
    expect(typeof state0.syncWithDeviceLocale).toBe('function');
    expect(typeof state0.useSystemLanguage).toBe('function');

    setMockSettingsLocale({ AppleLocale: 'vi_VN', AppleLanguages: ['vi-VN'] });
    act(() => {
      useLanguageStore.getState().useSystemLanguage();
    });
    expect(useLanguageStore.getState().languageMode).toBe('system');
    expect(useLanguageStore.getState().language).toBe('vi');

    // Manual override via switcher on mobile must switch cleanly to English
    act(() => {
      useLanguageStore.getState().setLanguage('en');
    });
    expect(useLanguageStore.getState().languageMode).toBe('manual');
    expect(useLanguageStore.getState().language).toBe('en');

    // While in manual mode, OS background sync does NOT overwrite user's explicit toggle
    act(() => {
      useLanguageStore.getState().syncWithDeviceLocale();
    });
    expect(useLanguageStore.getState().language).toBe('en');

    // Re-enabling Follow Device Language restores automatic OS Vietnamese
    act(() => {
      useLanguageStore.getState().useSystemLanguage();
    });
    expect(useLanguageStore.getState().languageMode).toBe('system');
    expect(useLanguageStore.getState().language).toBe('vi');
  });

  test('RED-TD187-LOCALE-03: AppState foreground resume automatically syncs Mobile UI with updated OS device locale and AppSettingsModal exposes both System Auto and EN/VI buttons', () => {
    let appStateCallback = null;
    const addListenerSpy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((eventName, cb) => {
        if (eventName === 'change') {
          appStateCallback = cb;
        }
        return { remove: jest.fn() };
      });

    setMockSettingsLocale({ AppleLocale: 'en_US', AppleLanguages: ['en-US'] });
    act(() => {
      useLanguageStore.getState().useSystemLanguage();
    });

    const appView = render(<App initialHasCompletedOnboarding={true} />);
    expect(appView.getByTestId('tab-label-flights').props.children).toBe('Flights');

    // Simulate user changing device OS language to Vietnamese in iOS/Android settings and returning to app
    setMockSettingsLocale({ AppleLocale: 'vi_VN', AppleLanguages: ['vi-VN'] });
    act(() => {
      expect(typeof appStateCallback).toBe('function');
      appStateCallback('active');
    });

    expect(useLanguageStore.getState().language).toBe('vi');
    expect(appView.getByTestId('tab-label-flights').props.children).toBe('Chuyến bay');
    expect(appView.getByTestId('tab-label-plan').props.children).toBe('Lịch trình');

    // AppSettingsModal retains manual switcher buttons AND offers Follow Device Language toggle
    const settingsView = render(<AppSettingsModal visible={true} onClose={jest.fn()} />);
    expect(settingsView.getByTestId('settings-lang-auto')).toBeTruthy();
    expect(settingsView.getByTestId('settings-lang-en')).toBeTruthy();
    expect(settingsView.getByTestId('settings-lang-vi')).toBeTruthy();

    fireEvent.press(settingsView.getByTestId('settings-lang-en'));
    expect(useLanguageStore.getState().language).toBe('en');
    expect(useLanguageStore.getState().languageMode).toBe('manual');

    fireEvent.press(settingsView.getByTestId('settings-lang-auto'));
    expect(useLanguageStore.getState().languageMode).toBe('system');
    expect(useLanguageStore.getState().language).toBe('vi');

    addListenerSpy.mockRestore();
  });
});
