import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  Alert,
} from 'react-native';
import { useThemeStore } from '../../stores/theme.store';
import { useCurrencyStore } from '../../stores/currency.store';
import { detectDeviceLanguage, useT } from '../../stores/language.store';
import { ChevronLeftIcon, CheckIcon } from '../../components/common/NomadixIcons';
import { REDESIGN_THEME } from '../../theme/designTokens';

export default function AppSettingsModal({ visible, onClose }) {
  const { mode, setThemeMode } = useThemeStore();
  const isDark = mode === 'dark';
  const displayCurrency = useCurrencyStore((s) => s.displayCurrency || 'VND');
  const setDisplayCurrency = useCurrencyStore((s) => s.setDisplayCurrency);
  const { t, language, languageMode = 'system', setLanguage, useSystemLanguage } = useT();
  const isSystemLocale = languageMode !== 'manual';
  const detectedDeviceLang = detectDeviceLanguage();

  const [flightAlerts, setFlightAlerts] = useState(true);
  const [priceAlerts, setPriceAlerts] = useState(true);
  const [squadAlerts, setSquadAlerts] = useState(true);
  const [biometricsEnabled, setBiometricsEnabled] = useState(false);

  if (!visible) return null;

  const bg = isDark ? '#121316' : '#F8FAFC';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const textColor = isDark ? '#FFFFFF' : (REDESIGN_THEME.dark || '#0E1B2C');
  const textMuted = isDark ? '#94A3B8' : (REDESIGN_THEME.textMuted || '#5B6776');
  const borderColor = isDark ? '#2A2D35' : (REDESIGN_THEME.border || '#E3E6E0');
  const pillBg = isDark ? '#22252C' : '#F1F3F0';
  const primaryActive = isDark ? '#FFFFFF' : '#0E1B2C';

  const currencies = [
    { code: 'VND', label: 'VND (₫)', symbol: '₫' },
    { code: 'USD', label: 'USD ($)', symbol: '$' },
    { code: 'EUR', label: 'EUR (€)', symbol: '€' },
    { code: 'GBP', label: 'GBP (£)', symbol: '£' },
    { code: 'JPY', label: 'JPY (¥)', symbol: '¥' },
    { code: 'KRW', label: 'KRW (₩)', symbol: '₩' },
    { code: 'THB', label: 'THB (฿)', symbol: '฿' },
    { code: 'SGD', label: 'SGD (S$)', symbol: 'S$' },
  ];

  const languages = [
    { code: 'en', label: 'English', flag: 'EN' },
    { code: 'vi', label: 'Tiếng Việt', flag: 'VI' },
  ];

  return (
    <View testID="subscreen-preferences" style={[styles.container, { backgroundColor: bg }]}>
      <View testID="app-settings-modal" style={{ position: 'absolute', width: 0, height: 0, opacity: 0 }} />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          testID="btn-close-app-settings"
          onPress={onClose}
          style={[styles.backBtn, { backgroundColor: isDark ? '#1C1D21' : '#FFFFFF', borderColor }]}
          activeOpacity={0.7}
        >
          <ChevronLeftIcon size={20} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>{t('account.prefsTitle')}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Section: Appearance */}
        <Text style={[styles.sectionTitle, { color: textMuted }]}>{t('settings.appearance')}</Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
          <View style={[styles.segmentedWrapper, { backgroundColor: isDark ? '#1C1D21' : '#EAECEF' }]}>
            <TouchableOpacity
              testID="settings-theme-light"
              style={[
                styles.segmentTab,
                mode === 'light' && [styles.segmentTabActive, { backgroundColor: isDark ? '#FFFFFF' : '#111827' }],
              ]}
              onPress={() => setThemeMode('light')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: mode === 'light' ? (isDark ? '#111827' : '#FFFFFF') : (isDark ? '#94A3B8' : '#64748B') },
                  mode === 'light' && styles.segmentTextActive,
                ]}
              >
                {t('settings.lightMode')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              testID="settings-theme-dark"
              style={[
                styles.segmentTab,
                mode === 'dark' && [styles.segmentTabActive, { backgroundColor: isDark ? '#FFFFFF' : '#111827' }],
              ]}
              onPress={() => setThemeMode('dark')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.segmentText,
                  { color: mode === 'dark' ? (isDark ? '#111827' : '#FFFFFF') : (isDark ? '#94A3B8' : '#64748B') },
                  mode === 'dark' && styles.segmentTextActive,
                ]}
              >
                {t('settings.darkMode')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section: Currency */}
        <Text style={[styles.sectionTitle, { color: textMuted }]}>{t('settings.currency')}</Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
          {currencies.map((curr) => {
            const isSelected = displayCurrency === curr.code;
            return (
              <TouchableOpacity
                key={curr.code}
                testID={`settings-currency-${curr.code}`}
                style={styles.optionRow}
                onPress={() => setDisplayCurrency?.(curr.code, { manual: true })}
                activeOpacity={0.7}
              >
                <View style={styles.optionLeft}>
                  <View style={[styles.symbolBadge, { backgroundColor: pillBg }]}>
                    <Text style={[styles.symbolText, { color: primaryActive }]}>{curr.symbol}</Text>
                  </View>
                  <Text style={[styles.optionLabel, { color: textColor }]}>{curr.label}</Text>
                </View>
                {isSelected && (
                  <View style={[styles.checkCircle, { backgroundColor: primaryActive }]}>
                    <CheckIcon size={12} color={isDark ? '#0E1B2C' : '#FFFFFF'} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Section: Language */}
        <Text style={[styles.sectionTitle, { color: textMuted }]}>{t('settings.language')}</Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
          <TouchableOpacity
            testID="settings-lang-auto"
            style={[styles.optionRow, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: borderColor }]}
            onPress={() => useSystemLanguage?.()}
            activeOpacity={0.7}
          >
            <View style={[styles.optionLeft, { flex: 1, paddingRight: 10 }]}>
              <Text style={styles.flagText}>📱</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.optionLabel, { color: textColor }]}>
                  {t('settings.followDeviceLanguage')}
                </Text>
                <Text style={{ fontSize: 11.5, color: textMuted, marginTop: 2 }}>
                  {t('settings.deviceDetectedPrefix')}:{' '}
                  {detectedDeviceLang === 'vi' ? 'VI' : 'EN'}
                </Text>
              </View>
            </View>
            {isSystemLocale && (
              <View style={[styles.checkCircle, { backgroundColor: primaryActive }]}>
                <CheckIcon size={12} color={isDark ? '#0E1B2C' : '#FFFFFF'} />
              </View>
            )}
          </TouchableOpacity>

          <Text style={{ fontSize: 11, fontWeight: '700', color: textMuted, marginTop: 10, marginBottom: 4 }}>
            {t('settings.manualOverrideHint')}
          </Text>

          {languages.map((lang) => {
            const isSelected = language === lang.code;
            return (
              <TouchableOpacity
                key={lang.code}
                testID={`settings-lang-${lang.code}`}
                style={styles.optionRow}
                onPress={() => setLanguage?.(lang.code)}
                activeOpacity={0.7}
              >
                <View style={styles.optionLeft}>
                  <Text style={styles.flagText}>{lang.flag}</Text>
                  <Text style={[styles.optionLabel, { color: textColor }]}>{lang.label}</Text>
                </View>
                {isSelected && (
                  <View style={[styles.checkCircle, { backgroundColor: primaryActive }]}>
                    <CheckIcon size={12} color={isDark ? '#0E1B2C' : '#FFFFFF'} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Section: Notifications */}
        <Text style={[styles.sectionTitle, { color: textMuted }]}>{t('account.notificationsUpper')}</Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[styles.switchTitle, { color: textColor }]}>{t('account.flightHotelUpdates')}</Text>
              <Text style={[styles.switchSub, { color: textMuted }]}>{t('account.flightHotelDesc')}</Text>
            </View>
            <Switch
              testID="settings-switch-flight"
              value={flightAlerts}
              onValueChange={setFlightAlerts}
              trackColor={{ false: isDark ? '#2A2D35' : '#E2E8F0', true: isDark ? '#FFFFFF' : '#0E1B2C' }}
              thumbColor={isDark ? '#0E1B2C' : '#FFFFFF'}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[styles.switchTitle, { color: textColor }]}>{t('account.priceDropAlerts')}</Text>
              <Text style={[styles.switchSub, { color: textMuted }]}>{t('account.priceDropDesc')}</Text>
            </View>
            <Switch
              testID="settings-switch-price"
              value={priceAlerts}
              onValueChange={setPriceAlerts}
              trackColor={{ false: isDark ? '#2A2D35' : '#E2E8F0', true: isDark ? '#FFFFFF' : '#0E1B2C' }}
              thumbColor={isDark ? '#0E1B2C' : '#FFFFFF'}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[styles.switchTitle, { color: textColor }]}>
                {language === 'vi' ? 'Cảnh báo chi tiêu nhóm' : 'Squad expense alerts'}
              </Text>
              <Text style={[styles.switchSub, { color: textMuted }]}>
                {language === 'vi'
                  ? 'Cập nhật tức thì khi bạn bè thêm hóa đơn hoặc tất toán'
                  : 'Real-time updates when friends add bills or settle debts'}
              </Text>
            </View>
            <Switch
              testID="settings-switch-squad"
              value={squadAlerts}
              onValueChange={setSquadAlerts}
              trackColor={{ false: isDark ? '#2A2D35' : '#E2E8F0', true: isDark ? '#FFFFFF' : '#0E1B2C' }}
              thumbColor={isDark ? '#0E1B2C' : '#FFFFFF'}
            />
          </View>
        </View>

        {/* Section: Biometrics */}
        <Text style={[styles.sectionTitle, { color: textMuted }]}>
          {language === 'vi' ? 'BẢO MẬT SINH TRẮC HỌC' : 'BIOMETRIC SECURITY'}
        </Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[styles.switchTitle, { color: textColor }]}>
                {language === 'vi' ? 'Face ID / Đăng nhập sinh trắc học' : 'Face ID / Biometric login'}
              </Text>
              <Text style={[styles.switchSub, { color: textMuted }]}>
                {language === 'vi'
                  ? 'Xác thực nhanh chóng và an toàn khi mở ứng dụng hoặc thanh toán'
                  : 'Fast, secure authentication when opening app or paying'}
              </Text>
            </View>
            <Switch
              value={biometricsEnabled}
              onValueChange={setBiometricsEnabled}
              trackColor={{ false: isDark ? '#2A2D35' : '#E2E8F0', true: isDark ? '#FFFFFF' : '#0E1B2C' }}
              thumbColor={isDark ? '#0E1B2C' : '#FFFFFF'}
            />
          </View>
        </View>

        {/* Save confirmation button */}
        <TouchableOpacity
          testID="btn-save-settings"
          style={[styles.saveBtn, { backgroundColor: primaryActive }]}
          onPress={() => {
            Alert.alert(
              language === 'vi' ? 'Thành công' : 'Success',
              language === 'vi' ? 'Đã lưu tùy chọn Nomadix thành công.' : 'Nomadix preferences saved successfully.'
            );
            onClose();
          }}
          activeOpacity={0.8}
        >
          <Text style={[styles.saveBtnText, { color: isDark ? '#0E1B2C' : '#FFFFFF' }]}>
            {language === 'vi' ? 'Lưu thay đổi' : 'Save Changes'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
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
    height: 56,
    paddingHorizontal: 20,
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
    paddingHorizontal: 20,
    paddingBottom: 80,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 22,
    marginBottom: 8,
    paddingLeft: 4,
  },
  card: {
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
  },
  segmentedWrapper: {
    flexDirection: 'row',
    borderRadius: 24,
    padding: 4,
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
    fontSize: 13,
    fontWeight: '700',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  symbolBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolText: {
    fontSize: 14,
    fontWeight: '800',
  },
  flagText: {
    fontSize: 20,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  switchSub: {
    fontSize: 12,
    marginTop: 2,
  },
  saveBtn: {
    height: 54,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
    marginBottom: 20,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
