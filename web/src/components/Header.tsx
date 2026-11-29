'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import NotificationsModal from './NotificationsModal';
import YouTubeIcon from './YouTubeIcon';
import { 
  Search, 
  Upload, 
  Sun, 
  Moon, 
  Bell, 
  User as UserIcon, 
  Menu, 
  LogIn, 
  LogOut, 
  Sparkles,
  BookOpen,
  X
} from 'lucide-react';

interface HeaderProps {
  isSidebarExpanded: boolean;
  toggleSidebar: () => void;
  openUploadModal: () => void;
}

export default function Header({ isSidebarExpanded, toggleSidebar, openUploadModal }: HeaderProps) {
  const router = useRouter();
  const { learningLanguage, setLearningLanguage } = useLanguage();
  const { user, isAuthenticated, logout, setShowAuthModal } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setIsMobileSearchOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 h-14 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-5 flex items-center justify-between">
      
      {/* Left: Hamburger & Brand */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button 
          onClick={toggleSidebar}
          className="p-2 rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Menyuni ochish / yopish"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link href="/" className="flex items-center gap-2.5">
          <img 
            src="/favicon.svg" 
            alt="Lanswitch" 
            className="w-8 h-8 rounded-xl object-contain drop-shadow-sm" 
          />
          <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 dark:text-white">
            Lan<span className="text-blue-600 dark:text-blue-400">switch</span>
          </span>
          <span className="hidden md:inline text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-slate-100 dark:bg-slate-800 text-slate-500">
            UZ
          </span>
        </Link>
      </div>

      {/* Middle: YouTube-style Search Bar (Desktop) */}
      <form onSubmit={handleSearchSubmit} className="hidden sm:flex flex-1 max-w-xl mx-4 sm:mx-8">
        <div className="flex items-center w-full rounded-full border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3.5 py-1.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            placeholder="Video, mavzu yoki teglar bo'yicha qidirish..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </form>

      {/* Mobile Search Overlay */}
      {isMobileSearchOpen && (
        <div className="absolute inset-x-0 top-0 h-14 bg-white dark:bg-slate-900 z-50 px-3 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 sm:hidden">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center">
            <input
              type="text"
              autoFocus
              placeholder="Qidirish..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-100 dark:bg-slate-800 text-sm px-4 py-2 rounded-full text-slate-900 dark:text-white focus:outline-none"
            />
          </form>
          <button
            onClick={() => setIsMobileSearchOpen(false)}
            className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Mobile Search Toggle */}
        <button
          onClick={() => setIsMobileSearchOpen(true)}
          className="sm:hidden p-2 rounded-full text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Qidirish"
        >
          <Search className="w-5 h-5" />
        </button>

        {/* Language switch */}
        <div className="flex items-center p-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
          <button
            onClick={() => setLearningLanguage('en')}
            className={`px-2.5 py-1 rounded-full transition ${
              learningLanguage === 'en'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            EN
          </button>
          <button
            onClick={() => setLearningLanguage('ru')}
            className={`px-2.5 py-1 rounded-full transition ${
              learningLanguage === 'ru'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            RU
          </button>
        </div>

        {/* Upload Button */}
        <button
          onClick={openUploadModal}
          className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full font-bold text-xs sm:text-sm bg-blue-600 hover:bg-blue-700 text-white transition shadow-sm"
          title="Video yoki YouTube link yuklash"
        >
          <Upload className="w-4 h-4" />
          <span className="hidden md:inline">+ Yuklash</span>
        </button>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-full text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Mavzuni almashtirish"
        >
          {theme === 'dark' ? <Sun className="w-4.5 h-4.5 text-amber-400" /> : <Moon className="w-4.5 h-4.5" />}
        </button>

        {/* Notifications */}
        <button
          onClick={() => setIsNotifOpen(true)}
          className="p-2 rounded-full text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Bildirishnomalar"
        >
          <Bell className="w-4.5 h-4.5" />
        </button>

        {/* User Profile / Login */}
        {isAuthenticated && user ? (
          <div className="relative">
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-2 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
            >
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs overflow-hidden shadow-xs">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name || user.fullName || 'User'} className="w-full h-full object-cover" />
                ) : (
                  (user.name || user.fullName || 'U').charAt(0).toUpperCase()
                )}
              </div>
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xl py-2 z-50">
                <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700">
                  <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{user.name || user.fullName || 'Foydalanuvchi'}</p>
                  <p className="text-xs text-slate-400 truncate">@{user.username || 'user'}</p>
                  {user.isPremium && (
                    <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                      <Sparkles className="w-3 h-3" /> Creator Premium
                    </span>
                  )}
                </div>

                <Link
                  href="/profile/me"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                >
                  <UserIcon className="w-4 h-4 text-blue-600" />
                  Mening Kanalim
                </Link>

                <Link
                  href="/vocabulary"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                >
                  <BookOpen className="w-4 h-4 text-emerald-600" />
                  Saqlangan So'zlar
                </Link>

                <div className="border-t border-slate-100 dark:border-slate-700 my-1" />

                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-left"
                >
                  <LogOut className="w-4 h-4" />
                  Chiqish
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => setShowAuthModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-bold text-xs bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition shadow-sm"
          >
            <LogIn className="w-4 h-4" />
            <span>Kirish</span>
          </button>
        )}
      </div>

      <NotificationsModal isOpen={isNotifOpen} onClose={() => setIsNotifOpen(false)} />
    </header>
  );
}
