"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type UiLang = "en" | "hi";

interface LanguageContextValue {
  lang: UiLang;
  setLang: (lang: UiLang) => void;
  t: (en: string, hi: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  t: (en) => en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<UiLang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("iaf_ui_lang");
      if (saved === "hi" || saved === "en") {
        setLangState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLang = (next: UiLang) => {
    setLangState(next);
    try {
      localStorage.setItem("iaf_ui_lang", next);
    } catch {
      // ignore
    }
  };

  const t = (en: string, hi: string) => (lang === "hi" ? hi || en : en);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
