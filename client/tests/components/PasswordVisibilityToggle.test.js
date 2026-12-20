import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import Input from '../../src/components/common/Input';
import LoginScreen from '../../src/screens/auth/LoginScreen';
import RegisterScreen from '../../src/screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../../src/screens/auth/ForgotPasswordScreen';
import AccountSettingsModal from '../../src/screens/account/AccountSettingsModal';
import { useAuthStore } from '../../src/stores/auth.store';
import { useConnectivityStore } from '../../src/stores/connectivity.store';

describe('TDD RED Phase: Mobile Password Visibility Toggle (Eye / Eye-Off)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useConnectivityStore.setState({ status: 'online' });
    useAuthStore.setState({
      user: {
        id: 'usr-eye-01',
        fullName: 'Nguyen Van Duc',
        email: 'duc@nomadix.app',
        phone: '+84912345678',
      },
      isAuthenticated: false,
      isLoading: false,
      error: null,
      login: jest.fn(),
      register: jest.fn(),
      loginWithGoogleCode: jest.fn(),
      requestPasswordReset: jest.fn().mockResolvedValue({ devOtp: '123456' }),
      verifyResetOtp: jest.fn().mockResolvedValue({ resetToken: 'rst-tok-123' }),
      resetPassword: jest.fn().mockResolvedValue(true),
      updateProfile: jest.fn(),
      changePassword: jest.fn(),
    });
  });

  test('RED-PWD-EYE-01: Input renders eye toggle for secureTextEntry, switches secureTextEntry state cleanly, and omits toggle on normal text inputs', () => {
    const { getByTestId, queryByTestId } = render(
      <>
        <Input testID="regular-email-input" label="Email" value="" onChangeText={jest.fn()} />
        <Input
          testID="secret-pwd-input"
          label="Password"
          value="Secret123!"
          onChangeText={jest.fn()}
          secureTextEntry
        />
      </>
    );

    expect(queryByTestId('regular-email-input-toggle-visibility')).toBeNull();

    const input = getByTestId('secret-pwd-input');
    const toggle = getByTestId('secret-pwd-input-toggle-visibility');

    expect(input.props.secureTextEntry).toBe(true);
    expect(toggle.props.accessibilityLabel).toBe('Show password');
    expect(getByTestId('lucide-icon-eye')).toBeTruthy();
    expect(queryByTestId('lucide-icon-eye-off')).toBeNull();

    fireEvent.press(toggle);
    expect(getByTestId('secret-pwd-input').props.secureTextEntry).toBe(false);
    expect(getByTestId('secret-pwd-input-toggle-visibility').props.accessibilityLabel).toBe(
      'Hide password'
    );
    expect(getByTestId('lucide-icon-eye-off')).toBeTruthy();
    expect(queryByTestId('lucide-icon-eye')).toBeNull();

    fireEvent.press(getByTestId('secret-pwd-input-toggle-visibility'));
    expect(getByTestId('secret-pwd-input').props.secureTextEntry).toBe(true);
    expect(getByTestId('lucide-icon-eye')).toBeTruthy();
  });

  test('RED-PWD-EYE-02: LoginScreen renders password eye toggle button and toggles visibility', () => {
    const { getByTestId } = render(<LoginScreen navigation={{ navigate: jest.fn() }} />);

    const pwdInput = getByTestId('login-password-input');
    const toggleBtn = getByTestId('login-password-input-toggle-visibility');

    expect(pwdInput.props.secureTextEntry).toBe(true);
    fireEvent.press(toggleBtn);
    expect(getByTestId('login-password-input').props.secureTextEntry).toBe(false);
  });

  test('RED-PWD-EYE-03: RegisterScreen and ForgotPasswordScreen Step 3 expose independent eye toggles for Password and Confirm Password', async () => {
    const regView = render(<RegisterScreen navigation={{ navigate: jest.fn() }} />);

    expect(regView.getByTestId('register-password-input').props.secureTextEntry).toBe(true);
    expect(regView.getByTestId('confirm-password-input').props.secureTextEntry).toBe(true);

    fireEvent.press(regView.getByTestId('register-password-input-toggle-visibility'));
    expect(regView.getByTestId('register-password-input').props.secureTextEntry).toBe(false);
    expect(regView.getByTestId('confirm-password-input').props.secureTextEntry).toBe(true);

    fireEvent.press(regView.getByTestId('confirm-password-input-toggle-visibility'));
    expect(regView.getByTestId('confirm-password-input').props.secureTextEntry).toBe(false);

    const fpView = render(<ForgotPasswordScreen navigation={{ navigate: jest.fn() }} />);
    fireEvent.changeText(fpView.getByTestId('phone-number-text-input'), '0912345678');
    fireEvent.press(fpView.getByTestId('fp-request-otp-btn'));

    await waitFor(() => expect(fpView.getByTestId('fp-otp-input')).toBeTruthy());
    fireEvent.changeText(fpView.getByTestId('fp-otp-input'), '123456');
    fireEvent.press(fpView.getByTestId('fp-verify-otp-btn'));

    await waitFor(() => expect(fpView.getByTestId('fp-new-password-input')).toBeTruthy());
    expect(fpView.getByTestId('fp-new-password-input').props.secureTextEntry).toBe(true);
    expect(fpView.getByTestId('fp-confirm-password-input').props.secureTextEntry).toBe(true);

    fireEvent.press(fpView.getByTestId('fp-new-password-input-toggle-visibility'));
    expect(fpView.getByTestId('fp-new-password-input').props.secureTextEntry).toBe(false);
    expect(fpView.getByTestId('fp-confirm-password-input').props.secureTextEntry).toBe(true);
  });

  test('RED-PWD-EYE-04: AccountSettingsModal renders independent eye toggles for Current, New, and Confirm Password fields', () => {
    const { getByTestId } = render(<AccountSettingsModal visible={true} onClose={jest.fn()} />);

    const curInput = getByTestId('account-current-password-input');
    const newInput = getByTestId('account-new-password-input');
    const confirmInput = getByTestId('account-confirm-password-input');

    expect(curInput.props.secureTextEntry).toBe(true);
    expect(newInput.props.secureTextEntry).toBe(true);
    expect(confirmInput.props.secureTextEntry).toBe(true);

    fireEvent.press(getByTestId('account-current-password-input-toggle-visibility'));
    fireEvent.press(getByTestId('account-new-password-input-toggle-visibility'));
    fireEvent.press(getByTestId('account-confirm-password-input-toggle-visibility'));

    expect(getByTestId('account-current-password-input').props.secureTextEntry).toBe(false);
    expect(getByTestId('account-new-password-input').props.secureTextEntry).toBe(false);
    expect(getByTestId('account-confirm-password-input').props.secureTextEntry).toBe(false);
  });
});
