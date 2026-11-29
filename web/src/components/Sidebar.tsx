'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { 
  Home, 
  Tv, 
  GraduationCap, 
  ListMusic, 
  BookMarked, 
  History, 
  User as UserIcon,
  Sparkles,
  X
} from 'lucide-react';

interface SidebarProps {
  isExpanded: boolean;
  isDrawerOpen?: boolean;
  isVideoPage?: boolean;
  toggleSidebar: () => void;
  closeDrawer?: () => void;
}

export default function Sidebar({ 
  isExpanded, 
  isDrawerOpen = false, 
  isVideoPage = false, 
  toggleSidebar, 
  closeDrawer 
}: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const links = [
    { href: '/', label: 'Asosiy', icon: Home },
    { href: '/playlists?type=Serial', label: 'Seriallar', icon: Tv },
    { href: '/playlists?type=Tutorial', label: 'Darsliklar', icon: GraduationCap },
    { href: '/playlists?type=Playlist', label: 'Pleylistlar', icon: ListMusic },
    { href: '/vocabulary', label: "So'zlarim", icon: BookMarked },
    { href: '/history', label: 'Tarix', icon: History },
  ];

  return (
    <>
      {/* =========================================================================
          1. Desktop Sidebar (Sticky in flex flow) - ONLY shown when NOT on a video page
          ========================================================================= */}
      {!isVideoPage && (
        <aside 
          className={`hidden lg:flex flex-col shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-200 select-none z-30 ${
            isExpanded ? 'w-60 px-3 py-3' : 'w-18 px-1 py-3'
          }`}
        >
        <div className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden no-scrollbar">
          {links.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href));

            if (!isExpanded) {
              // Collapsed YouTube-style mini item
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title={item.label}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-red-600 dark:text-red-500' : ''}`} />
                  <span className="text-[10px] text-center font-medium leading-none truncate w-full px-1">
                    {item.label}
                  </span>
                </Link>
              );
            }

            // Expanded full item
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-4 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-colors ${
                  isActive
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
                title={item.label}
              >
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-red-600 dark:text-red-500' : ''}`} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          <div className="my-2 border-t border-slate-100 dark:border-slate-800" />

          {/* Profile Channel Link */}
          {isExpanded ? (
            <Link
              href="/profile/me"
              className={`flex items-center gap-4 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-colors ${
                pathname?.startsWith('/profile')
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Mening Kanalim"
            >
              <UserIcon className="w-5 h-5 shrink-0" />
              <span className="truncate">Mening Kanalim</span>
            </Link>
          ) : (
            <Link
              href="/profile/me"
              className={`flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-xl transition-colors ${
                pathname?.startsWith('/profile')
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Mening Kanalim"
            >
              <UserIcon className="w-5 h-5 shrink-0" />
              <span className="text-[10px] text-center font-medium leading-none truncate w-full px-1">
                Kanalim
              </span>
            </Link>
          )}
        </div>

        {/* Bottom Banner only when fully expanded */}
        {isExpanded && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <img src="/favicon.svg" alt="Lanswitch" className="w-4 h-4 object-contain" />
                <span>Lanswitch 2.0</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Subtitrlar bilan bepul video tahlil va so'z o'rganish.
              </p>
            </div>
          </div>
        )}
      </aside>
    )}

      {/* =========================================================================
          2. Slide-Over Drawer (On Mobile, OR on Desktop when on Video Watch Page)
          ========================================================================= */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={closeDrawer || toggleSidebar} 
          />

          {/* Drawer Sheet */}
          <aside className="fixed inset-y-0 left-0 w-64 max-w-[80vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col shadow-2xl z-50 animate-in slide-in-from-left duration-200">
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <img src="/favicon.svg" alt="Lanswitch" className="w-6 h-6 object-contain" />
                <span className="font-extrabold text-base text-slate-900 dark:text-white">
                  Lan<span className="text-blue-600 dark:text-blue-400">switch</span>
                </span>
              </div>
              <button 
                onClick={closeDrawer || toggleSidebar}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white"
                title="Menyuni yopish"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto no-scrollbar">
              {links.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeDrawer || toggleSidebar}
                    className={`flex items-center gap-4 px-3.5 py-3 rounded-xl font-medium text-sm transition-colors ${
                      isActive
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-red-600 dark:text-red-500' : ''}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="my-2 border-t border-slate-100 dark:border-slate-800" />

              <Link
                href="/profile/me"
                onClick={closeDrawer || toggleSidebar}
                className={`flex items-center gap-4 px-3.5 py-3 rounded-xl font-medium text-sm transition-colors ${
                  pathname?.startsWith('/profile')
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <UserIcon className="w-5 h-5 shrink-0" />
                <span>Mening Kanalim</span>
              </Link>
            </div>

            {/* Bottom Brand */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <img src="/favicon.svg" alt="Lanswitch" className="w-4 h-4 object-contain" />
                  <span>Lanswitch 2.0</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Subtitrlar bilan bepul video tahlil va so'z o'rganish.
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* =========================================================================
          3. Mobile Bottom Navigation Bar (< 768px) - Only shown when NOT on video page
          ========================================================================= */}
      {!isVideoPage && (
        <nav className="fixed bottom-0 inset-x-0 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex items-center justify-around z-40 md:hidden px-2">
          {links.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 px-2 rounded-lg transition-colors ${
                  isActive
                    ? 'text-red-600 dark:text-red-500 font-bold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[10px] leading-tight">{item.label}</span>
              </Link>
            );
          })}

          <Link
            href="/profile/me"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 px-2 rounded-lg transition-colors ${
              pathname?.startsWith('/profile')
                ? 'text-red-600 dark:text-red-500 font-bold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <UserIcon className="w-5 h-5 shrink-0" />
            <span className="text-[10px] leading-tight">Profil</span>
          </Link>
        </nav>
      )}
    </>
  );
}
