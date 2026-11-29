'use client';

import React, { useState, useEffect } from 'react';
import { api, WordTranslationResult } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Volume2, Bookmark, Check, X, Sparkles, AlertCircle } from 'lucide-react';

interface WordPopupProps {
  word: string | null;
  onClose: () => void;
}

export default function WordPopup({ word, onClose }: WordPopupProps) {
  const { user, requireAuth } = useAuth();
  const [result, setResult] = useState<WordTranslationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (word) {
      fetchTranslation(word);
    }
  }, [word]);

  const cleanWord = (w: string) => {
    return w.replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, '').trim();
  };

  const fetchTranslation = async (rawWord: string) => {
    const target = cleanWord(rawWord);
    if (!target) return;

    try {
      setIsLoading(true);
      setError(null);
      setIsSaved(false);
      const res = await api.translateWord(target);
      setResult(res);
      setIsSaved(Boolean(res.isSaved));
    } catch (err: any) {
      setError(err.message || 'Tarjima topilmadi');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveWord = async () => {
    if (!user) {
      requireAuth(() => {});
      return;
    }
    if (!result) return;

    try {
      await api.saveWord({
        word: result.word,
        translation: result.translation,
        exampleSentence: result.examples?.[0]
      });
      setIsSaved(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSpeak = () => {
    if (!result?.word) return;
    if (result.audioUrl) {
      new Audio(result.audioUrl).play();
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(result.word);
      utter.lang = 'en-US';
      window.speechSynthesis.speak(utter);
    }
  };

  if (!word) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl p-5 space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-500" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Interaktiv Lug'at</span>
            <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-extrabold px-2 py-0.5 rounded-full">
              🎁 BEPUL
            </span>
          </div>
          <button 
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="py-8 text-center space-y-2">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400">Tarjima tahlil qilinmoqda...</p>
          </div>
        ) : error ? (
          <div className="py-6 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
            <p className="text-xs text-red-600">{error}</p>
          </div>
        ) : result ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white capitalize">
                  {result.word}
                </h3>
                {result.partOfSpeech && (
                  <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 italic">
                    {result.partOfSpeech}
                  </span>
                )}
              </div>

              <button
                onClick={handleSpeak}
                className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center hover:bg-blue-100 dark:hover:bg-blue-900 transition"
                title="Talaffuzni eshitish"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            {/* Translation */}
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-400 font-medium">O'zbekcha ma'nosi:</p>
              <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                {result.translation}
              </p>
            </div>

            {/* Examples if any */}
            {result.examples && result.examples.length > 0 && (
              <div className="text-xs text-slate-500 italic bg-amber-50/60 dark:bg-slate-800/40 p-2.5 rounded-xl border border-amber-100/60 dark:border-slate-700">
                "{result.examples[0]}"
              </div>
            )}

            {/* Actions */}
            <div className="pt-2">
              <button
                onClick={handleSaveWord}
                disabled={isSaved}
                className={`w-full py-2.5 rounded-full font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm ${
                  isSaved
                    ? 'bg-green-500 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {isSaved ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Lug'atga saqlangan</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" />
                    <span>Lug'atga saqlash</span>
                  </>
                )}
              </button>
              <p className="text-[11px] text-center text-slate-400 dark:text-slate-500 pt-2 flex items-center justify-center gap-1 font-medium">
                <span>🎁</span> Barcha so'zlar tarjimasi va shaxsiy lug'at — 100% bepul
              </p>
            </div>
          </div>
        ) : null}

      </div>
    </div>
  );
}
