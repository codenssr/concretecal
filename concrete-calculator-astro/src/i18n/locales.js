// All target locales. A locale goes live as soon as src/i18n/ui/<code>.json exists.
export const DEFAULT_LOCALE = 'en';

export const LOCALES = [
  { code: 'en', native: 'English', og: 'en_US', tag: 'en-US', dir: 'ltr' },
  { code: 'hi', native: 'हिन्दी', og: 'hi_IN', tag: 'hi-IN', dir: 'ltr' },
  { code: 'es', native: 'Español', og: 'es_ES', tag: 'es-ES', dir: 'ltr' },
  { code: 'ru', native: 'Русский', og: 'ru_RU', tag: 'ru-RU', dir: 'ltr' },
  { code: 'fr', native: 'Français', og: 'fr_FR', tag: 'fr-FR', dir: 'ltr' },
  { code: 'de', native: 'Deutsch', og: 'de_DE', tag: 'de-DE', dir: 'ltr' },
  { code: 'it', native: 'Italiano', og: 'it_IT', tag: 'it-IT', dir: 'ltr' },
  { code: 'pt', native: 'Português', og: 'pt_BR', tag: 'pt-BR', dir: 'ltr' },
  { code: 'bn', native: 'বাংলা', og: 'bn_BD', tag: 'bn-BD', dir: 'ltr' },
  { code: 'ja', native: '日本語', og: 'ja_JP', tag: 'ja-JP', dir: 'ltr' },
  { code: 'ko', native: '한국어', og: 'ko_KR', tag: 'ko-KR', dir: 'ltr' },
  { code: 'ms', native: 'Bahasa Melayu', og: 'ms_MY', tag: 'ms-MY', dir: 'ltr' },
  { code: 'pl', native: 'Polski', og: 'pl_PL', tag: 'pl-PL', dir: 'ltr' },
  { code: 'id', native: 'Bahasa Indonesia', og: 'id_ID', tag: 'id-ID', dir: 'ltr' },
  { code: 'ar', native: 'العربية', og: 'ar_AR', tag: 'ar', dir: 'rtl' },
  { code: 'bg', native: 'Български', og: 'bg_BG', tag: 'bg-BG', dir: 'ltr' },
  { code: 'tr', native: 'Türkçe', og: 'tr_TR', tag: 'tr-TR', dir: 'ltr' },
  { code: 'sv', native: 'Svenska', og: 'sv_SE', tag: 'sv-SE', dir: 'ltr' },
];

export const localeMeta = (code) => LOCALES.find((l) => l.code === code) || LOCALES[0];

// Default locale has no prefix. Other locales use /<code>/.
export const localePath = (code, path = '/') => (code === DEFAULT_LOCALE ? path : `/${code}${path}`);
