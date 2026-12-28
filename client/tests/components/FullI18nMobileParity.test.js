import fs from 'fs';
import path from 'path';
import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import { TRANSLATIONS, useLanguageStore } from '../../src/stores/language.store';
import { useAuthStore } from '../../src/stores/auth.store';
import { useThemeStore } from '../../src/stores/theme.store';
import { usePlacesStore } from '../../src/stores/places.store';
import { useItineraryStore } from '../../src/stores/itinerary.store';
import ProfileScreen from '../../src/screens/account/ProfileScreen';
import AccordionTripWizardModal from '../../src/components/plan/AccordionTripWizardModal';
import LocationDetailModal from '../../src/components/explore/LocationDetailModal';
import StopMemoryModal from '../../src/components/plan/StopMemoryModal';
import TripSquadChatCard from '../../src/components/plan/TripSquadChatCard';
import LoginScreen from '../../src/screens/auth/LoginScreen';
import RegisterScreen from '../../src/screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../../src/screens/auth/ForgotPasswordScreen';
import OtpVerificationModal from '../../src/components/auth/OtpVerificationModal';

describe('TD-184 Mobile RED: Complete VI/EN i18n Across Profile, Wizard, Modals, Auth & Web Parity', () => {
  beforeEach(() => {
    useLanguageStore.getState().setLanguage('en');
    useThemeStore.setState({ mode: 'light' });
    useAuthStore.setState({
      user: { id: 'u-mob-184', fullName: 'Duc Nguyen', email: 'duc@nomadix.app', role: 'USER' },
      isAuthenticated: true,
      isGuest: false,
      accessToken: 'tok-mob-184',
    });
    useItineraryStore.setState({ trips: [] });
  });

  test('RED-TD184-I18N-MOBILE-01: Mobile TRANSLATIONS match Web language.store.ts key-for-key identically', () => {
    const webLangPath = path.resolve(__dirname, '../../../web/src/stores/language.store.ts');
    const webSource = fs.readFileSync(webLangPath, 'utf8');
    const webKeyMatches = [...webSource.matchAll(/^\s*'([a-zA-Z0-9._-]+)':/gm)].map((m) => m[1]);
    const webUniqueKeys = Array.from(new Set(webKeyMatches)).sort();

    const mobEnKeys = Object.keys(TRANSLATIONS.en).sort();
    const mobViKeys = Object.keys(TRANSLATIONS.vi).sort();
    expect(mobEnKeys).toEqual(mobViKeys);
    expect(mobEnKeys).toEqual(webUniqueKeys);
  });

  test('RED-TD184-I18N-MOBILE-02: Switching to Vietnamese translates ProfileScreen, Wizard, Location/Stop Modals, Chat, Login/Register/ForgotPassword & OTP Modal cleanly while preserving inputs/enums', () => {
    act(() => {
      useLanguageStore.getState().setLanguage('vi');
      usePlacesStore.setState({
        favoritePlaces: [],
        resolveLocationCard: jest.fn().mockResolvedValue({
          place: { id: 'p-1', name: 'Phở Gia Truyền Bát Đàn', city: 'Hà Nội' },
          photos: [],
          userContributedPhotos: [],
          locatePhotos: [],
        }),
      });
    });

    const profileView = render(<ProfileScreen />);
    expect(profileView.getByText('Hồ sơ')).toBeTruthy();
    expect(profileView.getByText('DỊCH VỤ & ĐẶT CHỖ')).toBeTruthy();
    expect(profileView.getByText('Đăng xuất')).toBeTruthy();

    const wizardView = render(<AccordionTripWizardModal visible={true} onClose={jest.fn()} onComplete={jest.fn()} />);
    expect(wizardView.getByText('Tạo lịch trình')).toBeTruthy();
    expect(wizardView.getByText('Bạn muốn đi đâu?')).toBeTruthy();
    const searchInput = wizardView.getByTestId('destination-search-input');
    fireEvent.changeText(searchInput, 'Hà Nội');
    act(() => {
      useLanguageStore.getState().setLanguage('en');
    });
    expect(wizardView.getByText('Where?')).toBeTruthy();
    expect(wizardView.getByTestId('destination-search-input').props.value).toBe('Hà Nội');
    act(() => {
      useLanguageStore.getState().setLanguage('vi');
    });
    expect(wizardView.getByTestId('destination-search-input').props.value).toBe('Hà Nội');
    const locModal = render(
      <LocationDetailModal
        visible={true}
        target={{ name: 'Phở Gia Truyền Bát Đàn', city: 'Hà Nội' }}
        onClose={jest.fn()}
      />
    );
    expect(locModal.getByText('Yêu thích')).toBeTruthy();

    const stopModal = render(
      <StopMemoryModal
        visible={true}
        trip={{ id: 't-184', destinationCity: 'Hà Nội', country: 'Vietnam', collaborators: [] }}
        dayNumber={1}
        stop={{ id: 'st-1', name: 'Phở Gia Truyền Bát Đàn', category: 'Restaurant' }}
        onClose={jest.fn()}
      />
    );
    expect(stopModal.getByText(/Thêm ảnh/i)).toBeTruthy();

    const chatCard = render(
      <TripSquadChatCard
        trip={{ id: 't-184', destinationCity: 'Hà Nội', collaborators: [] }}
        initialMessages={[
          {
            id: 'm1',
            senderId: 'u2',
            senderName: 'Linh',
            type: 'TEXT',
            content: 'Meet at Bát Đàn 07:30',
            createdAt: new Date().toISOString(),
          },
        ]}
      />
    );
    expect(chatCard.getByText('Meet at Bát Đàn 07:30')).toBeTruthy();
    expect(chatCard.getByPlaceholderText(/Nhắn tin cho nhóm/i)).toBeTruthy();

    const loginView = render(<LoginScreen navigation={{ navigate: jest.fn() }} />);
    expect(loginView.getByText('Đăng nhập')).toBeTruthy();
    expect(loginView.getByText(/Tiếp tục với Google/i)).toBeTruthy();

    const registerView = render(<RegisterScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} />);
    expect(registerView.getByText('Đăng ký')).toBeTruthy();

    const forgotView = render(<ForgotPasswordScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} />);
    expect(forgotView.getByText('Quên mật khẩu')).toBeTruthy();

    const otpView = render(
      <OtpVerificationModal
        visible={true}
        identifier="duc@nomadix.app"
        onClose={jest.fn()}
        onVerify={jest.fn()}
        onResend={jest.fn()}
      />
    );
    expect(otpView.getByText(/Gửi lại mã/i)).toBeTruthy();
  });
});
