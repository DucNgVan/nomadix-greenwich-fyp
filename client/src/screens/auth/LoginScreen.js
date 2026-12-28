import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ServerStatusBanner from '../../components/common/ServerStatusBanner';
import { useAuthStore } from '../../stores/auth.store';
import { useConnectivityStore } from '../../stores/connectivity.store';
import { useThemeStore } from '../../stores/theme.store';
import { useGoogleOAuth } from '../../utils/googleAuth.util';
import { translateServerErrorMessage, useT } from '../../stores/language.store';

export default function LoginScreen({ navigation }) {
  const { t, language } = useT();
  const { colors: themeColors } = useThemeStore();
  const styles = React.useMemo(() => getStyles(themeColors), [themeColors]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [googleError, setGoogleError] = useState('');

  const { login, loginWithGoogle, continueAsGuest, isLoading, error: authError } = useAuthStore();
  const serverStatus = useConnectivityStore((s) => s.status);
  const setOfflineFromError = useConnectivityStore((s) => s.setOfflineFromError);
  const { promptGoogleSignIn } = useGoogleOAuth();

  const validate = () => {
    let isValid = true;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email.trim())) {
      setEmailError(language === 'vi' ? 'Email không hợp lệ. Vui lòng nhập email đúng định dạng' : 'Invalid email. Please enter a valid email');
      isValid = false;
    } else {
      setEmailError('');
    }

    if (!password) {
      setPasswordError(language === 'vi' ? 'Vui lòng nhập mật khẩu' : 'Please enter your password');
      isValid = false;
    } else {
      setPasswordError('');
    }

    return isValid;
  };

  const handleSubmit = async () => {
    if (serverStatus === 'offline') {
      return;
    }
    if (!validate()) return;

    try {
      await login(email.trim(), password);
    } catch (err) {
      if (err?.code === 'SERVER_UNREACHABLE') {
        setOfflineFromError(err.message);
      }
      // Auth error handled by store
    }
  };

  const handleQuickDemoLogin = async () => {
    setEmail('abc@gmail.com');
    setPassword('123');
    try {
      await login('abc@gmail.com', '123');
    } catch {
      // Handled by store
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleError('');
    try {
      const oauthResult = await promptGoogleSignIn();
      if (oauthResult?.cancelled) {
        return;
      }
      if (typeof loginWithGoogle === 'function') {
        await loginWithGoogle({
          code: oauthResult.code,
          redirectUri: oauthResult.redirectUri,
          idToken: oauthResult.idToken,
          accessToken: oauthResult.accessToken,
          verifyReal: true,
        });
      }
    } catch (err) {
      const msg = translateServerErrorMessage(err?.message, language);
      setGoogleError(msg || (language === 'vi' ? 'Đăng nhập Google thất bại. Vui lòng thử lại.' : 'Google Sign-In failed. Please try again.'));
    }
  };

  return (
    <View testID="login-hero-bg" style={styles.container}>
      <Image
        source={{ uri: 'https://images.unsplash.com/photo-1528127269322-539801943592?q=80&w=800&auto=format&fit=crop' }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
      />
      <View style={styles.overlay}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Hero Section matching Nomadix Mockup */}
          <View style={styles.heroSection}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoBadgeText}>N</Text>
              <Text style={{ position: 'absolute', opacity: 0, height: 0, width: 0 }}>NOMADIX</Text>
            </View>
            <View style={styles.heroTextContainer}>
              <Text style={styles.heroTitle}>{t('auth.heroLine1')}</Text>
              <Text style={styles.heroTitle}>{t('auth.heroLine2')}</Text>
              <Text style={styles.heroTitle}>{t('auth.heroLine3')}</Text>
              <Text style={styles.heroSubtitle}>
                {t('auth.heroSub')}
              </Text>
            </View>
          </View>

          {/* Form Card Anchored at Bottom */}
          <View testID="login-card" style={[styles.card, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
            <ServerStatusBanner />
            <Input
              label={t('auth.emailLabel')}
              placeholder={t('auth.emailPlaceholder')}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (emailError) setEmailError('');
              }}
              keyboardType="email-address"
              error={emailError}
            />

            <Input
              testID="login-password-input"
              label={t('auth.passwordLabel')}
              placeholder={t('auth.passwordPlaceholder')}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (passwordError) setPasswordError('');
              }}
              secureTextEntry
              error={passwordError}
            />

            <TouchableOpacity
              testID="login-forgot-password-btn"
              onPress={() => navigation?.navigate?.('ForgotPassword')}
              style={{ alignSelf: 'flex-end', marginBottom: 10, marginTop: -4 }}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: themeColors.text }}>
                {t('auth.forgotPassword')}
              </Text>
            </TouchableOpacity>

            {authError ? <Text style={styles.authError}>{translateServerErrorMessage(authError, language)}</Text> : null}
            {googleError ? <Text style={styles.authError}>{translateServerErrorMessage(googleError, language)}</Text> : null}

            <Button
              testID="login-submit-button"
              title={t('auth.loginBtn')}
              onPress={handleSubmit}
              loading={isLoading}
              style={styles.submitBtn}
            />

            {/* Social Login Options */}
            <View style={styles.socialDivider}>
              <View style={[styles.dividerLine, { backgroundColor: '#E2E8F0' }]} />
              <Text style={[styles.dividerText, { color: '#64748B' }]}>{t('auth.orContinue')}</Text>
              <View style={[styles.dividerLine, { backgroundColor: '#E2E8F0' }]} />
            </View>

            <View style={styles.socialRow}>
              <TouchableOpacity
                testID="google-login-btn"
                style={styles.socialBtn}
                onPress={handleGoogleLogin}
                activeOpacity={0.7}
              >
                <Text style={styles.googleIconText}>G</Text>
                <Text style={styles.socialBtnText}>{t('auth.googleContinue')}</Text>
              </TouchableOpacity>
            </View>

            <Button
              title={t('auth.guestContinue')}
              variant="outline"
              onPress={() => continueAsGuest && continueAsGuest()}
              style={styles.guestBtn}
            />

            <View style={styles.footer}>
              <Text style={[styles.footerText, { color: themeColors.textMuted }]}>
                {t('auth.noAccount')}{' '}
              </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                <Text style={[styles.registerLink, { color: themeColors.text }]}>{t('auth.signUp')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const getStyles = (themeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#0F172A',
    },
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.85)', // bg-slate-900/85
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'space-between',
      paddingTop: 54,
      paddingBottom: 0,
    },
    heroSection: {
      paddingHorizontal: 20,
      marginBottom: 20,
    },
    logoBadge: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 4,
    },
    logoBadgeText: {
      fontSize: 24,
      fontWeight: '900',
      color: '#0F172A',
    },
    heroTextContainer: {
      marginBottom: 8,
    },
    heroTitle: {
      fontSize: 34,
      fontWeight: '900',
      color: '#FFFFFF',
      letterSpacing: -0.8,
      lineHeight: 40,
    },
    heroSubtitle: {
      fontSize: 13,
      fontWeight: '500',
      color: '#CBD5E1',
      marginTop: 10,
      lineHeight: 18,
      maxWidth: 290,
    },
    card: {
      backgroundColor: '#FFFFFF',
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
      paddingHorizontal: 22,
      paddingTop: 22,
      paddingBottom: 38,
      borderWidth: 1,
      borderBottomWidth: 0,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.15,
      shadowRadius: 24,
      elevation: 8,
    },
    demoLoginBtn: {
      backgroundColor: '#FEFCE8',
      borderWidth: 1,
      borderColor: '#FEF08A',
      borderRadius: 14,
      paddingVertical: 10,
      paddingHorizontal: 12,
      alignItems: 'center',
      marginBottom: 14,
    },
    demoLoginText: {
      color: '#A16207',
      fontWeight: '800',
      fontSize: 11,
    },
    submitBtn: {
      marginTop: 12,
      borderRadius: 18,
      backgroundColor: '#0F172A',
    },
    socialDivider: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 14,
    },
    dividerLine: {
      flex: 1,
      height: 1,
    },
    dividerText: {
      marginHorizontal: 10,
      fontSize: 11,
      fontWeight: '600',
    },
    socialRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 6,
    },
    socialBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 11,
      borderWidth: 1,
      borderColor: '#E2E8F0',
      borderRadius: 16,
      backgroundColor: '#F8FAFC',
    },
    googleIconText: {
      fontWeight: '900',
      fontSize: 14,
      color: '#EA4335',
      marginRight: 6,
    },
    socialBtnText: {
      fontSize: 13,
      fontWeight: '700',
      color: '#1E293B',
    },
    guestBtn: {
      marginTop: 8,
      borderRadius: 18,
    },
    authError: {
      ...typography.caption,
      color: colors.error,
      textAlign: 'center',
      marginVertical: 6,
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: 16,
    },
    footerText: {
      fontSize: 12,
    },
    registerLink: {
      fontWeight: '800',
      fontSize: 12,
    },
  });
