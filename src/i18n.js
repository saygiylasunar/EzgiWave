// src/i18n.js

import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import tr from "./locales/tr.json";

let language = navigator.language.toLowerCase().startsWith("tr") ? "tr" : "en";
try {
  const saved = localStorage.getItem("ezgiwave-language");
  if (saved === "tr" || saved === "en") language = saved;
} catch { /* Preferences can be unavailable in restricted sessions. */ }

i18n.on("languageChanged", (value) => {
  document.documentElement.lang = value;
  try {
    localStorage.setItem("ezgiwave-language", value);
  } catch { /* Language still works without storage. */ }
});

i18n.use(initReactI18next).init({
  lng: language,
  fallbackLng: "en",
  resources: {
    en: { translation: en },
    tr: { translation: tr },
  },
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
