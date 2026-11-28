'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import NotificationsModal from './NotificationsModal';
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
  BookOpen
} from 'lucide-react';
import './Header.css';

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
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="dashboard-header flex items-center justify-between px-4 py-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40">
      
      {/* Left: Menu & Brand */}
      <div className="flex items-center gap-3">
        <button 
          onClick={toggleSidebar}
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Menyuni ochish/yopish"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link href="/" className="flex items-center gap-2 font-black text-xl tracking-tight text-blue-600 dark:text-blue-400">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-md shadow-blue-500/20">
            ▶
          </div>
          <span className="font-display">Lan<span className="text-slate-900 dark:text-white">switch</span></span>
        </Link>
      </div>

      {/* Middle: YouTube-style Search Bar */}
      <form onSubmit={handleSearchSubmit} className="flex-1 max-w-xl mx-4">
        <div className="flex items-center w-full rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-2 focus-within:ring-2 focus-within:ring-blue-500 transition shadow-inner">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            placeholder="Video, mavzu yoki taglar bo'yicha qidirish..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 ml-2"
            >
              ✕
            </button>
          )}
        </div>
      </form>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        
        {/* Language switch */}
        <div className="hidden sm:flex items-center p-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
          <button
            onClick={() => setLearningLanguage('en')}
            className={`px-3 py-1 rounded-full transition ${
              learningLanguage === 'en'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            EN
          </button>
          <button
            onClick={() => setLearningLanguage('ru')}
            className={`px-3 py-1 rounded-full transition ${
              learningLanguage === 'ru'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            RU
          </button>
        </div>

        {/* Upload Button */}
        <button
          onClick={openUploadModal}
          className="flex items-center gap-2 px-3.5 py-2 rounded-full font-bold text-xs sm:text-sm bg-blue-600 hover:bg-blue-700 text-white transition shadow-sm"
          title="Video yoki YouTube link qo'shish"
        >
          <Upload className="w-4 h-4" />
          <span className="hidden sm:inline">+ Yuklash</span>
        </button>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Mavzuni o'zgartirish"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* Notifications */}
        <button
          onClick={() => setIsNotifOpen(true)}
          className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition relative"
          title="Bildirishnomalar"
        >
          <Bell className="w-5 h-5" />
        </button>

        {/* User Profile / Login */}
        {isAuthenticated && user ? (
          <div className="relative">
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-2 p-1 pl-2 pr-3 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
            >
              <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 font-bold flex items-center justify-center text-xs overflow-hidden">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  user.name.charAt(0).toUpperCase()
                )}
              </div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 hidden md:inline max-w-[100px] truncate">
                {user.name}
              </span>
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl py-2 z-50 animate-fadeIn">
                <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700">
                  <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{user.name}</p>
                  <p className="text-xs text-slate-400 truncate">@{user.username || 'user'}</p>
                  {user.isPremium && (
                    <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                      <Sparkles className="w-3 h-3" /> Creator Premium
                    </span>
                  )}
                </div>

                <Link
                  href="/profile/me"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                >
                  <UserIcon className="w-4 h-4 text-blue-600" />
                  Mening Kanalim
                </Link>

                <Link
                  href="/vocabulary"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                >
                  <BookOpen className="w-4 h-4 text-emerald-600" />
                  Saqlangan So'zlar
                </Link>

                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition text-left"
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
            className="flex items-center gap-1.5 px-4 py-2 rounded-full font-bold text-xs bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition"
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
