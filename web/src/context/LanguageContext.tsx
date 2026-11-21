import React, { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

export type Language = 'en' | 'ru';
export type NativeLanguage = 'uz';

interface LanguageContextType {
  learningLanguage: Language;
  setLearningLanguage: (lang: Language) => void;
  targetLanguageId: number;
  setLearningLanguageById: (id: number) => void;
  nativeLanguage: NativeLanguage;
  activeLearningLanguages: Language[];
  toggleLearningLanguage: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [learningLanguage, setLearningLanguageState] = useState<Language>(() => {
    try {
      if (typeof window !== 'undefined') {
        const p = new URLSearchParams(window.location.search);
        const qLang = p.get('lang');
        if (qLang === 'ru' || qLang === 'en') {
          localStorage.setItem('lanswitch_learning_lang', qLang);
          return qLang;
        }
        const saved = localStorage.getItem('lanswitch_learning_lang');
        if (saved === 'ru' || saved === 'en') return saved;
      }
    } catch {}
    return 'en';
  });

  const [activeLearningLanguages, setActiveLearningLanguages] = useState<Language[]>(['en', 'ru']);
  const nativeLanguage: NativeLanguage = 'uz'; // Fixed

  const setLearningLanguage = (lang: Language) => {
    setLearningLanguageState(lang);
    try {
      localStorage.setItem('lanswitch_learning_lang', lang);
    } catch {}
  };

  const setLearningLanguageById = (id: number) => {
    setLearningLanguage(id === 3 ? 'ru' : 'en');
  };

  const targetLanguageId = learningLanguage === 'ru' ? 3 : 2;

  const toggleLearningLanguage = (lang: Language) => {
    setActiveLearningLanguages(prev => {
      // Don't allow removing the last language
      if (prev.includes(lang) && prev.length === 1) {
        return prev;
      }
      
      let newActive: Language[];
      if (prev.includes(lang)) {
        newActive = prev.filter(l => l !== lang);
        // If we removed the currently selected language, switch to the first available
        if (learningLanguage === lang && newActive.length > 0) {
          setLearningLanguage(newActive[0]);
        }
      } else {
        newActive = [...prev, lang];
      }
      return newActive;
    });
  };

  return (
    <LanguageContext.Provider value={{ 
      learningLanguage, 
      setLearningLanguage,
      targetLanguageId,
      setLearningLanguageById,
      nativeLanguage,
      activeLearningLanguages,
      toggleLearningLanguage
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
