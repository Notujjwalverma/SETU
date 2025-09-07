import React, { createContext, useContext, useState, useEffect } from "react";
import { translations, TranslationKey } from "@/lib/translations";

type Language = "en" | "hi";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>("hi");
  const [forceRender, setForceRender] = useState(0);

  const t = (key: string): string => {
    if (language === "hi") {
      return key; // Hindi keys are the text themselves
    }
    return translations.en[key as TranslationKey] || key;
  };

  const changeLanguage = (lang: Language) => {
    console.log('Changing language to:', lang);
    setLanguage(lang);
    localStorage.setItem("language", lang);
    // Force re-render of all components using translations
    setForceRender(prev => prev + 1);
  };

  useEffect(() => {
    // Load language preference from localStorage on mount
    const savedLanguage = localStorage.getItem("language") as Language;
    if (savedLanguage && (savedLanguage === "en" || savedLanguage === "hi")) {
      setLanguage(savedLanguage);
    }
  }, []);

  return (
    <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, t }}>
      <div key={forceRender}>
        {children}
      </div>
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
