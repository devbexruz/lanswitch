'use client';

import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, X, ShieldCheck } from 'lucide-react';
import settings from '../settings.json';

export default function AuthModal() {
  const { showAuthModal, setShowAuthModal } = useAuth();

  if (!showAuthModal) return null;

  const botUsername = settings.botUsername || 'lanswitchbot';
  const botUrl = `https://t.me/${botUsername}?start=login`;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      onClick={() => setShowAuthModal(false)}
    >
      <div 
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl p-6 space-y-4 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end">
          <button 
            onClick={() => setShowAuthModal(false)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="w-16 h-16 rounded-3xl bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-inner">
          <ShieldCheck className="w-8 h-8" />
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Tizimga Kirish
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Videolarni saqlash, shaxsiy lug'at yuritish va pleylistlar yaratish uchun Telegram orqali kiring.
          </p>
        </div>

        <div className="pt-2 space-y-2">
          <a
            href={botUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-full font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2 transition shadow-md shadow-blue-500/20"
          >
            <Send className="w-4 h-4 fill-current" />
            <span>Telegram Orqali Kirish</span>
          </a>

          <button
            onClick={() => setShowAuthModal(false)}
            className="w-full py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition"
          >
            Yopish
          </button>
        </div>
      </div>
    </div>
  );
}
