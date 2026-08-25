import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { defaultNS, resources, localeLoaders } from "./locales/resources";

// Lazy backend: only English is bundled with the app; any other language's
// dictionary is dynamically imported the first time it becomes active.
const LazyLocaleBackend = {
  type: "backend",
  init() {},
  read(language, _namespace, callback) {
    const lang = language.toLowerCase();
    const loader =
      localeLoaders[lang] || localeLoaders[lang.split("-")[0]] || null;
    if (!loader) return callback(null, {});
    loader()
      .then((mod) => callback(null, mod.default))
      .catch((err) => callback(err, null));
  },
};

i18next
  // https://github.com/i18next/i18next-browser-languageDetector/blob/9efebe6ca0271c3797bc09b84babf1ba2d9b4dbb/src/index.js#L11
  .use(initReactI18next) // Initialize i18n for React
  .use(LanguageDetector)
  .use(LazyLocaleBackend)
  .init({
    fallbackLng: "en",
    debug: import.meta.env.DEV,
    defaultNS,
    resources,
    partialBundledLanguages: true,
    lowerCaseLng: true,
    interpolation: {
      escapeValue: false,
    },
  });

export default i18next;
