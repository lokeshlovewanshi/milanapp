import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLanguage } from '../localization/LanguageContext';
import { auth } from './theme';

interface LanguageSwitcherProps {
  style?: any;
  showIcon?: boolean;
}

export default function LanguageSwitcher({ style, showIcon = true }: LanguageSwitcherProps) {
  const { language, setLanguage } = useLanguage();

  return (
    <View style={[styles.container, style]}>
      {showIcon && (
        <Ionicons
          name="globe-outline"
          size={16}
          color={auth.maroon}
          style={styles.icon}
        />
      )}
      <View style={styles.pillWrap}>
        <TouchableOpacity
          testID="lang-switch-hi"
          style={[styles.langBtn, language === 'hi' && styles.langBtnActive]}
          onPress={() => setLanguage('hi')}
          activeOpacity={0.8}
          accessibilityLabel="Switch to Hindi"
        >
          <Text style={[styles.langText, language === 'hi' && styles.langTextActive]}>
            हिन्दी
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          testID="lang-switch-en"
          style={[styles.langBtn, language === 'en' && styles.langBtnActive]}
          onPress={() => setLanguage('en')}
          activeOpacity={0.8}
          accessibilityLabel="Switch to English"
        >
          <Text style={[styles.langText, language === 'en' && styles.langTextActive]}>
            EN
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8D5D8',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  icon: {
    marginRight: 6,
  },
  pillWrap: {
    flexDirection: 'row',
    backgroundColor: '#F7EFF1',
    borderRadius: 14,
    padding: 2,
  },
  langBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  langBtnActive: {
    backgroundColor: auth.maroon,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 1,
  },
  langText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666666',
  },
  langTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
