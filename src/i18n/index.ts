import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';

import { translations } from './translations';
import type { LanguageCode } from '@/types';

const supportedLanguages: LanguageCode[] = ['en', 'hi', 'ur', 'mr', 'bn', 'ta', 'te', 'gu', 'pa'];
const deviceLanguage = Localization.getLocales()[0]?.languageCode as LanguageCode | undefined;

const resources = Object.fromEntries(
  Object.entries(translations).map(([language, dictionary]) => [language, { translation: dictionary }]),
);

// eslint-disable-next-line import/no-named-as-default-member
void i18n.use(initReactI18next).init({
  resources: resources as never,
  lng: deviceLanguage && supportedLanguages.includes(deviceLanguage) ? deviceLanguage : 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
} as never);

export function changeAppLanguage(language: LanguageCode) {
  // eslint-disable-next-line import/no-named-as-default-member
  void i18n.changeLanguage(language);
}

export default i18n;
