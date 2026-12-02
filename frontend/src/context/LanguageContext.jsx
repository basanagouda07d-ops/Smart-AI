import React, { createContext, useContext, useState, useEffect } from 'react';
import { SUPPORTED_LANGUAGES, UI_TRANSLATIONS, getLocalizedDisease, t as translateHelper } from '../data/translations';

const LanguageContext = createContext();

const STORAGE_KEY = 'agriai_regional_lang';

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
        return saved;
      }
    } catch (e) {
      console.warn('Could not read saved language from localStorage:', e);
    }
    return 'en';
  });

  const setLanguage = (langCode) => {
    if (!SUPPORTED_LANGUAGES.some((l) => l.code === langCode)) {
      console.warn(`Unsupported language code: ${langCode}, falling back to 'en'`);
      langCode = 'en';
    }
    setLanguageState(langCode);
    try {
      localStorage.setItem(STORAGE_KEY, langCode);
    } catch (e) {
      console.warn('Could not persist language to localStorage:', e);
    }
  };

  const currentLanguageInfo = SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  const t = (key, fallback) => translateHelper(key, language, fallback);

  const localizeDisease = (disease) => getLocalizedDisease(disease, language);

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        currentLanguageInfo,
        languages: SUPPORTED_LANGUAGES,
        t,
        localizeDisease
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
