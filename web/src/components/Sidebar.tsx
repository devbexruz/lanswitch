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
  Sparkles
} from 'lucide-react';
import './Sidebar.css';

interface SidebarProps {
  isExpanded: boolean;
  toggleSidebar: () => void;
}

export default function Sidebar({ isExpanded, toggleSidebar }: SidebarProps) {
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
      {isExpanded && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-30 lg:hidden"
          onClick={toggleSidebar} 
        />
      )}
      
      <aside 
        className={`fixed top-14 left-0 bottom-0 z-30 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-300 flex flex-col ${
          isExpanded ? 'w-64' : 'w-20'
        }`}
      >
        <div className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {links.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-4 px-3 py-3 rounded-2xl font-semibold text-xs sm:text-sm transition ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                } ${!isExpanded ? 'justify-center' : ''}`}
                title={item.label}
              >
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : ''}`} />
                {isExpanded && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 my-2" />

          {/* Profile link */}
          <Link
            href="/profile/me"
            className={`flex items-center gap-4 px-3 py-3 rounded-2xl font-semibold text-xs sm:text-sm transition ${
              pathname?.startsWith('/profile')
                ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
            } ${!isExpanded ? 'justify-center' : ''}`}
            title="Mening Kanalim"
          >
            <UserIcon className="w-5 h-5 shrink-0" />
            {isExpanded && <span className="truncate">Mening Kanalim</span>}
          </Link>
        </div>

        {/* Bottom Creator badge if expanded */}
        {isExpanded && (
          <div className="p-4 border-t border-slate-100 dark:border-slate-800">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-800/60 p-3 rounded-2xl border border-blue-100 dark:border-slate-700">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-700 dark:text-blue-400">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Lanswitch YouTube 2.0</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                Subtitrlar bilan bepul video tahlil va so'z o'rganish.
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
