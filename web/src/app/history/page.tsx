'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, MediaItem } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import YouTubeIcon from '../../components/YouTubeIcon';
import { 
  History as HistoryIcon, 
  Play, 
  Clock, 
  Sparkles 
} from 'lucide-react';

export default function HistoryPage() {
  const { user, requireAuth } = useAuth();
  const [historyItems, setHistoryItems] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadHistory();
    } else {
      setIsLoading(false);
    }
  }, [user]);

  const loadHistory = async () => {
    try {
      setIsLoading(true);
      const res = await api.getWatchHistory();
      setHistoryItems(res.items || []);
    } catch (e) {
      console.warn('Failed to load history:', e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <HistoryIcon className="w-6 h-6 text-blue-600" />
          <span>Ko'rishlar Tarixi</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Oxirgi ko'rilgan videolar va to'xtagan joydan davom ettirish
        </p>
      </div>

      {!user ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-4">
          <HistoryIcon className="w-12 h-12 text-slate-400 mx-auto" />
          <h3 className="font-bold text-slate-900 dark:text-white">Tarixni ko'rish uchun kiring</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Qaysi videoni qayergacha ko'rganingiz avtomatik saqlanib boradi.
          </p>
          <button
            onClick={() => requireAuth(() => {})}
            className="px-6 py-2.5 rounded-full font-bold text-xs bg-blue-600 text-white"
          >
            Tizimga Kirish
          </button>
        </div>
      ) : isLoading ? (
        <div className="space-y-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          ))}
        </div>
      ) : historyItems.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-2">
          <Sparkles className="w-8 h-8 text-amber-500 mx-auto" />
          <h3 className="font-bold text-slate-900 dark:text-white">Tarix bo'sh</h3>
          <p className="text-xs text-slate-500">
            Hali hech qanday video tomosha qilinmagan.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {historyItems.map((v) => {
            const thumb = v.thumbnailUrl || (v.youtubeId ? `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg` : '/placeholder_video.png');

            return (
              <div
                key={v.id}
                className="group flex items-center gap-4 p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-blue-500/40 hover:shadow-md transition"
              >
                <Link href={`/video/${v.token || v.id}`} className="relative w-36 sm:w-44 aspect-video rounded-xl overflow-hidden shrink-0 bg-slate-950">
                  <img src={thumb} alt={v.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                    <Play className="w-6 h-6 fill-current" />
                  </div>
                </Link>

                <div className="flex-1 min-w-0">
                  <Link href={`/video/${v.token || v.id}`}>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate group-hover:text-blue-600 transition">
                      {v.title}
                    </h3>
                  </Link>

                  <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                    {v.sourceType === 'YouTube' ? (
                      <span className="flex items-center gap-1 text-red-600 font-bold">
                        <YouTubeIcon className="w-3.5 h-3.5" /> YouTube
                      </span>
                    ) : (
                      <span>{v.creatorName || 'Muallif'}</span>
                    )}
                    <span>•</span>
                    <span>{v.viewsCount || 0} ko'rildi</span>
                    {v.level && (
                      <>
                        <span>•</span>
                        <span className="text-amber-500 font-bold">{v.level}</span>
                      </>
                    )}
                  </div>
                </div>

                <Link
                  href={`/video/${v.token || v.id}`}
                  className="px-4 py-2 rounded-full font-bold text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white transition shrink-0 hidden sm:inline-block"
                >
                  Davom ettirish
                </Link>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
