import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { translations, SupportedLanguage } from './translations';

const LANGUAGE_STORAGE_KEY = 'app_language';

interface LanguageContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  toggleLanguage: () => Promise<void>;
  t: (path: string, fallback?: string) => string;
  isHindi: boolean;
  isEnglish: boolean;
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'hi',
  setLanguage: async () => {},
  toggleLanguage: async () => {},
  t: (path: string, fallback?: string) => fallback || path,
  isHindi: true,
  isEnglish: false,
});

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Default to Hindi since app users primarily prefer Hindi
  const [language, setLanguageState] = useState<SupportedLanguage>('hi');

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (saved === 'en' || saved === 'hi') {
          setLanguageState(saved);
        }
      } catch (err) {
        console.warn('Failed to load saved language:', err);
      }
    })();
  }, []);

  const setLanguage = useCallback(async (newLang: SupportedLanguage) => {
    setLanguageState(newLang);
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, newLang);
    } catch (err) {
      console.warn('Failed to save language:', err);
    }
  }, []);

  const toggleLanguage = useCallback(async () => {
    const nextLang: SupportedLanguage = language === 'hi' ? 'en' : 'hi';
    await setLanguage(nextLang);
  }, [language, setLanguage]);

  const t = useCallback(
    (path: string, fallback?: string): string => {
      const keys = path.split('.');
      let current: any = translations[language];

      for (const key of keys) {
        if (current && typeof current === 'object' && key in current) {
          current = current[key];
        } else {
          // If translation is missing in the current language, try falling back to English
          let enFallback: any = translations.en;
          for (const k of keys) {
            if (enFallback && typeof enFallback === 'object' && k in enFallback) {
              enFallback = enFallback[k];
            } else {
              enFallback = null;
              break;
            }
          }
          if (typeof enFallback === 'string') return enFallback;
          return fallback || path;
        }
      }

      return typeof current === 'string' ? current : fallback || path;
    },
    [language]
  );

  const value: LanguageContextType = {
    language,
    setLanguage,
    toggleLanguage,
    t,
    isHindi: language === 'hi',
    isEnglish: language === 'en',
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
