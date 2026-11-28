'use client';

import React, { useState, useEffect } from 'react';
import { api, SavedWordItem } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { 
  BookMarked, 
  Volume2, 
  Trash2, 
  Search, 
  Sparkles, 
  CheckCircle2,
  Calendar
} from 'lucide-react';

export default function VocabularyPage() {
  const { user, requireAuth } = useAuth();
  const [words, setWords] = useState<SavedWordItem[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadWords();
    } else {
      setIsLoading(false);
    }
  }, [user]);

  const loadWords = async () => {
    try {
      setIsLoading(true);
      const res = await api.getSavedWords();
      setWords(res || []);
    } catch (e) {
      console.warn('Failed to load words:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Ushbu so\'zni lug\'atdan o\'chirishni xohlaysizmi?')) return;
    try {
      await api.deleteSavedWord(id);
      setWords(words.filter(w => w.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  const handleSpeak = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      window.speechSynthesis.speak(utter);
    }
  };

  const filteredWords = words.filter(w => 
    w.word.toLowerCase().includes(search.toLowerCase()) ||
    w.translation.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BookMarked className="w-6 h-6 text-emerald-600" />
            <span>Mening Shaxsiy Lug'atim</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Videolarni ko'rish jarayonida saqlab olingan barcha so'z va iboralar
          </p>
        </div>

        {/* Search */}
        <div className="flex items-center px-4 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 w-full sm:w-72 shadow-xs">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            placeholder="So'zlarni izlash..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none"
          />
        </div>
      </div>

      {/* Content */}
      {!user ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-4">
          <BookMarked className="w-12 h-12 text-slate-400 mx-auto" />
          <h3 className="font-bold text-slate-900 dark:text-white">Lug'atni ko'rish uchun tizimga kiring</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Subtitrlardagi istalgan so'z ustiga bosib uni o'z lug'atingizga saqlab olishingiz mumkin.
          </p>
          <button
            onClick={() => requireAuth(() => {})}
            className="px-6 py-2.5 rounded-full font-bold text-xs bg-blue-600 text-white"
          >
            Tizimga Kirish
          </button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          ))}
        </div>
      ) : filteredWords.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-2">
          <Sparkles className="w-8 h-8 text-amber-500 mx-auto" />
          <h3 className="font-bold text-slate-900 dark:text-white">Lug'at bo'sh</h3>
          <p className="text-xs text-slate-500">
            Hali hech qanday so'z saqlanmagan. Videolarni ko'rish chog'ida yangi so'zlarni saqlang!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredWords.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 hover:border-blue-500/40 hover:shadow-lg transition space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-slate-900 dark:text-white capitalize">
                    {item.word}
                  </h3>
                  {item.level && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300">
                      {item.level}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleSpeak(item.word)}
                    className="p-1.5 rounded-full text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition"
                    title="Talaffuz"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-800 transition"
                    title="O'chirish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                <span className="text-slate-400 block mb-0.5">Tarjimasi:</span>
                <span className="font-bold text-slate-900 dark:text-white text-sm">{item.translation}</span>
              </div>

              {item.exampleSentence && (
                <p className="text-xs text-slate-500 italic bg-amber-50/50 dark:bg-slate-800/30 p-2.5 rounded-xl border border-amber-100/50 dark:border-slate-800">
                  "{item.exampleSentence}"
                </p>
              )}
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
