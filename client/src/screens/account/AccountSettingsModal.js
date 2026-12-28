import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useAuthStore } from '../../stores/auth.store';
import { useThemeStore } from '../../stores/theme.store';
import { ChevronLeftIcon, CheckIcon } from '../../components/common/NomadixIcons';
import { REDESIGN_THEME } from '../../theme/designTokens';
import PhoneNumberInput from '../../components/common/PhoneNumberInput';
import LucideIcon from '../../components/common/LucideIcon';
import { pickImageFromDevice } from '../../utils/imagePicker.util';
import { useT } from '../../stores/language.store';

export default function AccountSettingsModal({ visible, onClose }) {
  const { t, language } = useT();
  const { user, updateProfile, changePassword } = useAuthStore();
  const { colors: themeColors, mode } = useThemeStore();
  const isDark = mode === 'dark';

  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [visiblePasswords, setVisiblePasswords] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  const togglePasswordVisibility = (fieldKey) => {
    setVisiblePasswords((prev) => ({ ...prev, [fieldKey]: !prev[fieldKey] }));
  };
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [avatarUpdating, setAvatarUpdating] = useState(false);

  const handleChangeAvatar = async () => {
    if (avatarUpdating) return;
    setAvatarUpdating(true);
    try {
      const picked = await pickImageFromDevice({
        source: 'gallery',
        aspect: [1, 1],
        quality: 0.45,
      });
      if (picked?.error) {
        Alert.alert(language === 'vi' ? 'Quyền truy cập ảnh' : 'Photo Access', picked.error);
        return;
      }
      if (picked?.canceled) return;
      const dataUri =
        picked?.dataUri ||
        (picked?.base64 ? `data:image/jpeg;base64,${picked.base64}` : null);
      if (!dataUri) {
        Alert.alert(
          language === 'vi' ? 'Lỗi ảnh' : 'Photo Error',
          language === 'vi' ? 'Không thể đọc ảnh đã chọn. Vui lòng thử ảnh khác.' : 'Could not read the selected photo. Please try another image.'
        );
        return;
      }
      if (typeof updateProfile === 'function') {
        await updateProfile({ avatarFileData: dataUri });
      }
    } catch (err) {
      Alert.alert(
        language === 'vi' ? 'Tải ảnh thất bại' : 'Upload Failed',
        err?.message || (language === 'vi' ? 'Hiện chưa thể cập nhật ảnh đại diện.' : 'Unable to update your profile photo right now.')
      );
    } finally {
      setAvatarUpdating(false);
    }
  };

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || user.full_name || '');
      setDateOfBirth(user.dateOfBirth || user.date_of_birth || '');
      setPhone(user.phone || user.phoneNumber || user.phone_number || '');
      setEmail(user.email || '');
    }
  }, [user, visible]);

  if (!visible) return null;

  const handleSave = async () => {
    if (newPassword && newPassword !== confirmPassword) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        language === 'vi' ? 'Mật khẩu mới không khớp' : 'New passwords do not match'
      );
      return;
    }

    if (updateProfile) {
      await updateProfile({
        fullName,
        dateOfBirth,
        phone,
        phoneNumber: phone,
        email,
      });
    }

    if (newPassword && changePassword) {
      await changePassword(currentPassword, newPassword);
    }

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      if (onClose) onClose();
    }, 600);
  };

  const bg = isDark ? '#121316' : '#F8FAFC';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const textColor = isDark ? '#FFFFFF' : (REDESIGN_THEME.dark || '#0E1B2C');
  const textMuted = isDark ? '#94A3B8' : (REDESIGN_THEME.textMuted || '#5B6776');
  const borderColor = isDark ? '#2A2D35' : (REDESIGN_THEME.border || '#E3E6E0');
  const inputBg = isDark ? '#121316' : '#FAFAFA';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      testID="subscreen-account"
      style={[styles.container, { backgroundColor: bg }]}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          testID="btn-close-account-settings"
          onPress={onClose}
          style={[styles.backBtn, { backgroundColor: isDark ? '#1C1D21' : '#FFFFFF', borderColor }]}
          activeOpacity={0.7}
        >
          <ChevronLeftIcon size={20} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>{t('account.settingsTitle')}</Text>
        <View style={{ width: 44 }} />
      </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View testID="account-settings-avatar-row" style={[styles.avatarHeaderCard, { backgroundColor: cardBg, borderColor }]}>
            {user?.avatarUrl ? (
              <Image testID="account-settings-avatar-img" source={{ uri: user.avatarUrl }} style={styles.avatarImgPreview} resizeMode="cover" />
            ) : (
              <View style={[styles.avatarImgPreview, { backgroundColor: '#0E1B2C', alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900' }}>
                  {(fullName || user?.fullName || 'N').trim().charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={[styles.avatarNameText, { color: textColor }]}>
                {fullName || user?.fullName || (language === 'vi' ? 'Du khách Nomadix' : 'Nomadix Traveler')}
              </Text>
              {user?.authProvider === 'google' ? (
                <Text style={[styles.avatarBadgeText, { color: '#0B7A75' }]}>
                  {language === 'vi' ? '✓ Đã xác thực Google' : '✓ Google Account Verified'}
                </Text>
              ) : null}
              <TouchableOpacity
                testID="account-change-avatar-btn"
                accessibilityRole="button"
                accessibilityLabel={language === 'vi' ? 'Đổi ảnh đại diện' : 'Change profile photo'}
                onPress={handleChangeAvatar}
                disabled={avatarUpdating}
                style={{
                  marginTop: 6,
                  alignSelf: 'flex-start',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 10,
                  backgroundColor: isDark ? '#121316' : '#F1F5F9',
                  borderWidth: 1,
                  borderColor,
                }}
              >
                <LucideIcon name="camera" size={12} color="#0B7A75" />
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: textColor }}>
                  {avatarUpdating ? (language === 'vi' ? 'Đang cập nhật...' : 'Updating...') : (language === 'vi' ? 'Đổi ảnh' : 'Change Photo')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Section: Profile Information */}
          <Text style={[styles.sectionTitle, { color: textMuted }]}>{t('account.profileInfoUpper')}</Text>
          <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: textMuted }]}>{language === 'vi' ? 'Họ và tên' : 'Full Name'}</Text>
              <TextInput
                style={[styles.input, { backgroundColor: inputBg, color: textColor, borderColor }]}
                value={fullName}
                onChangeText={setFullName}
                placeholder={t('account.enterFullName')}
                placeholderTextColor={textMuted}
              />
            </View>

            <View style={[styles.inputGroup, { marginTop: 14 }]}>
              <Text style={[styles.label, { color: textMuted }]}>{language === 'vi' ? 'Ngày sinh' : 'Date of Birth'}</Text>
              <TextInput
                style={[styles.input, { backgroundColor: inputBg, color: textColor, borderColor }]}
                value={dateOfBirth}
                onChangeText={setDateOfBirth}
                placeholder="DD/MM/YYYY"
                placeholderTextColor={textMuted}
              />
            </View>
          </View>

          {/* Section: Contact Details */}
          <Text style={[styles.sectionTitle, { color: textMuted }]}>{t('account.contactDetailsUpper')}</Text>
          <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
            <View style={styles.inputGroup}>
              <PhoneNumberInput
                label={language === 'vi' ? 'Số điện thoại' : 'Phone Number'}
                value={phone}
                onChangeText={setPhone}
                placeholder={language === 'vi' ? 'Nhập số điện thoại' : 'Enter phone number'}
              />
            </View>

            <View style={[styles.inputGroup, { marginTop: 14 }]}>
              <Text style={[styles.label, { color: textMuted }]}>{language === 'vi' ? 'Địa chỉ Email' : 'Email Address'}</Text>
              <TextInput
                style={[styles.input, { backgroundColor: inputBg, color: textColor, borderColor }]}
                value={email}
                onChangeText={setEmail}
                placeholder={language === 'vi' ? 'Nhập email của bạn' : 'Enter your email'}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor={textMuted}
              />
            </View>
          </View>

          {/* Section: Security */}
          <Text style={[styles.sectionTitle, { color: textMuted }]}>{language === 'vi' ? 'BẢO MẬT' : 'SECURITY'}</Text>
          <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
            {[
              {
                key: 'current',
                testID: 'account-current-password-input',
                label: language === 'vi' ? 'Mật khẩu hiện tại' : 'Current Password',
                placeholder: language === 'vi' ? 'Mật khẩu hiện tại' : 'Current password',
                value: currentPassword,
                onChangeText: setCurrentPassword,
              },
              {
                key: 'next',
                testID: 'account-new-password-input',
                label: language === 'vi' ? 'Mật khẩu mới' : 'New Password',
                placeholder: language === 'vi' ? 'Mật khẩu mới (tối thiểu 8 ký tự)' : 'New password (min 8 characters)',
                value: newPassword,
                onChangeText: setNewPassword,
              },
              {
                key: 'confirm',
                testID: 'account-confirm-password-input',
                label: language === 'vi' ? 'Xác nhận mật khẩu mới' : 'Confirm New Password',
                placeholder: language === 'vi' ? 'Nhập lại mật khẩu mới' : 'Confirm new password',
                value: confirmPassword,
                onChangeText: setConfirmPassword,
              },
            ].map((field, idx) => {
              const isShown = Boolean(visiblePasswords[field.key]);
              return (
                <View key={field.key} style={[styles.inputGroup, idx > 0 && { marginTop: 14 }]}>
                  <Text style={[styles.label, { color: textMuted }]}>{field.label}</Text>
                  <View style={styles.passwordWrapper}>
                    <TextInput
                      testID={field.testID}
                      style={[
                        styles.input,
                        styles.passwordInput,
                        { backgroundColor: inputBg, color: textColor, borderColor },
                      ]}
                      value={field.value}
                      onChangeText={field.onChangeText}
                      placeholder={field.placeholder}
                      secureTextEntry={!isShown}
                      placeholderTextColor={textMuted}
                    />
                    <TouchableOpacity
                      testID={`${field.testID}-toggle-visibility`}
                      accessibilityRole="button"
                      accessibilityLabel={isShown ? (language === 'vi' ? 'Ẩn mật khẩu' : 'Hide password') : (language === 'vi' ? 'Hiện mật khẩu' : 'Show password')}
                      onPress={() => togglePasswordVisibility(field.key)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.eyeToggleBtn}
                    >
                      <LucideIcon
                        name={isShown ? 'eye-off' : 'eye'}
                        size={18}
                        color={textMuted}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Save Button */}
          <TouchableOpacity
            testID="btn-save-account-settings"
            style={[
              styles.saveBtn,
              { backgroundColor: savedSuccess ? '#059669' : (REDESIGN_THEME.teal || '#0B7A75') },
            ]}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            {savedSuccess ? (
              <View style={styles.btnRow}>
                <CheckIcon size={20} color="#FFFFFF" />
                <Text style={styles.saveBtnText}>{language === 'vi' ? 'Đã lưu thay đổi' : 'Changes Saved'}</Text>
              </View>
            ) : (
              <Text style={styles.saveBtnText}>{language === 'vi' ? 'Lưu thay đổi' : 'Save Changes'}</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
    </KeyboardAvoidingView>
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
    paddingBottom: 40,
  },
  avatarHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 12,
    marginBottom: 4,
  },
  avatarImgPreview: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  avatarNameText: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  avatarBadgeText: {
    fontSize: 12,
    fontWeight: '700',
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
    padding: 16,
    borderWidth: 1,
  },
  inputGroup: {
    width: '100%',
  },
  passwordWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
    fontWeight: '500',
  },
  passwordInput: {
    paddingRight: 44,
  },
  eyeToggleBtn: {
    position: 'absolute',
    right: 6,
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    height: 54,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
