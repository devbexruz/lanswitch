'use client';

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, X, ShieldCheck, KeyRound, Sparkles, Loader2, ArrowRight } from 'lucide-react';
import { api } from '../utils/api';
import settings from '../settings.json';

export default function AuthModal() {
  const { showAuthModal, setShowAuthModal, login } = useAuth();
  const [tokenInput, setTokenInput] = useState('');
  const [isTokenLoading, setIsTokenLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showTokenField, setShowTokenField] = useState(false);

  if (!showAuthModal) return null;

  const botUsername = settings.botUsername || 'lanswitchbot';
  const botUrl = `https://t.me/${botUsername}?start=login`;

  const handleTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = tokenInput.trim();
    if (!token) return;

    try {
      setIsTokenLoading(true);
      setErrorMessage(null);
      const res = await api.magicLogin(token);
      if (res.accessToken && res.user) {
        login(res.accessToken, res.user);
        setShowAuthModal(false);
      } else {
        setErrorMessage("Token yaroqsiz yoki muddati tugagan.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Kirishda xatolik yuz berdi");
    } finally {
      setIsTokenLoading(false);
    }
  };

  const handleQuickDemoLogin = async () => {
    try {
      setIsTokenLoading(true);
      setErrorMessage(null);
      const res = await api.demoLogin(3, 'Student');
      if (res.accessToken && res.user) {
        login(res.accessToken, res.user);
        setShowAuthModal(false);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Demo kirishda xatolik yuz berdi");
    } finally {
      setIsTokenLoading(false);
    }
  };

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

        <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-inner">
          <ShieldCheck className="w-7 h-7" />
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Tizimga Kirish
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Videolarni saqlash, shaxsiy lug'at yuritish va pleylistlar yaratish uchun hisobingizga kiring.
          </p>
        </div>

        {errorMessage && (
          <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 font-medium">
            {errorMessage}
          </div>
        )}

        <div className="pt-1 space-y-2.5">
          {/* Main Telegram Button */}
          <a
            href={botUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-full font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2 transition shadow-md shadow-blue-500/20 group"
          >
            <Send className="w-4 h-4 fill-current group-hover:translate-x-0.5 transition-transform" />
            <span>Telegram Bot Orqali Kirish</span>
          </a>

          {/* Token input toggle */}
          {!showTokenField ? (
            <button
              type="button"
              onClick={() => setShowTokenField(true)}
              className="text-xs text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 font-medium transition flex items-center justify-center gap-1 mx-auto"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Token orqali kirish</span>
            </button>
          ) : (
            <form onSubmit={handleTokenSubmit} className="space-y-2 pt-1 animate-fadeIn">
              <input
                type="text"
                placeholder="Telegram botdan olingan token..."
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={!tokenInput.trim() || isTokenLoading}
                className="w-full py-2 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                {isTokenLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
                <span>Token bilan tasdiqlash</span>
              </button>
            </form>
          )}

          {/* Quick Demo Login Option */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleQuickDemoLogin}
              disabled={isTokenLoading}
              className="w-full py-2 rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold transition flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Tezkor Sinov Kirishi (Demo)</span>
            </button>
          </div>

          <button
            onClick={() => setShowAuthModal(false)}
            className="w-full py-1 text-xs font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
          >
            Yopish
          </button>
        </div>
      </div>
    </div>
  );
}
