import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useThemeStore } from '../../stores/theme.store';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import LucideIcon from './LucideIcon';

export default function Input({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  error,
  keyboardType = 'default',
  autoCapitalize = 'none',
  onFocus,
  onBlur,
  style,
  testID,
}) {
  const { colors: themeColors } = useThemeStore();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const toggleTestId = testID
    ? `${testID}-toggle-visibility`
    : 'input-toggle-visibility';

  const inputElement = (
    <TextInput
      testID={testID}
      value={value}
      onChangeText={onChangeText}
      onFocus={onFocus}
      onBlur={onBlur}
      placeholder={placeholder}
      placeholderTextColor={themeColors.textMuted}
      secureTextEntry={secureTextEntry && !isPasswordVisible}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      style={[
        styles.input,
        secureTextEntry && styles.inputWithToggle,
        {
          backgroundColor: themeColors.card,
          borderColor: error ? themeColors.error : themeColors.border,
          color: themeColors.text,
        },
        error && styles.inputError,
      ]}
    />
  );

  return (
    <View style={[styles.container, style]}>
      {label ? (
        <Text style={[styles.label, { color: themeColors.textMuted }]} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
      {secureTextEntry ? (
        <View style={styles.inputWrapper}>
          {inputElement}
          <TouchableOpacity
            testID={toggleTestId}
            accessibilityRole="button"
            accessibilityLabel={isPasswordVisible ? 'Hide password' : 'Show password'}
            onPress={() => setIsPasswordVisible((prev) => !prev)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.eyeToggleBtn}
          >
            <LucideIcon
              name={isPasswordVisible ? 'eye-off' : 'eye'}
              size={18}
              color={themeColors.textMuted || colors.textMuted}
            />
          </TouchableOpacity>
        </View>
      ) : (
        inputElement
      )}
      {error ? <Text style={[styles.errorText, { color: themeColors.error }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 6,
    width: '100%',
  },
  label: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: 6,
    minHeight: 18,
  },
  inputWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    height: 50,
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    color: colors.text,
    fontSize: 15,
  },
  inputWithToggle: {
    paddingRight: 46,
  },
  eyeToggleBtn: {
    position: 'absolute',
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputError: {
    borderColor: colors.error,
  },
  errorText: {
    ...typography.caption,
    color: colors.error,
    marginTop: 4,
  },
});
