'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, MediaItem, Tag } from '../utils/api';
import { getMediaStatus } from '../utils/mediaUtils';
import AddToPlaylistModal from '../components/AddToPlaylistModal';
import YouTubeIcon from '../components/YouTubeIcon';
import { 
  Play, 
  Plus, 
  Sparkles, 
  Film,
  Video
} from 'lucide-react';


const CEFR_LEVELS = ['All', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export default function HomePage() {
  const [videos, setVideos] = useState<MediaItem[]>([]);
  const [trendingTags, setTrendingTags] = useState<Tag[]>([]);
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [isLoading, setIsLoading] = useState(true);

  // Add to playlist modal state
  const [playlistMediaId, setPlaylistMediaId] = useState<number | null>(null);

  // Watch progress map (mediaId -> percentage / seconds)
  const [watchProgressMap, setWatchProgressMap] = useState<Record<number, number>>({});

  useEffect(() => {
    loadTrendingTags();
  }, []);

  useEffect(() => {
    loadVideos();
  }, [selectedTag, selectedLevel]);

  // Load watch progress from localStorage & API
  useEffect(() => {
    const progressMap: Record<number, number> = {};
    if (typeof window !== 'undefined') {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('lanswitch_progress_')) {
            const mid = parseInt(key.replace('lanswitch_progress_', ''), 10);
            const val = parseInt(localStorage.getItem(key) || '0', 10);
            if (mid && val > 0) {
              const matchedVideo = videos.find(v => v.id === mid);
              const durSec = matchedVideo ? ((matchedVideo.durationSeconds || (matchedVideo.durationalMinutes ? matchedVideo.durationalMinutes * 60 : 0)) || 0) : 0;
              const pct = durSec > 0 ? Math.min(100, Math.round((val / durSec) * 100)) : (val > 100 ? 50 : val);
              progressMap[mid] = pct;
            }
          }
        }
      } catch {}
    }

    api.getWatchHistory().then(res => {
      if (res?.items && Array.isArray(res.items)) {
        res.items.forEach((it: any) => {
          if (it.mediaId && it.progressPercentage > 0) {
            progressMap[it.mediaId] = it.progressPercentage;
          }
        });
      }
      setWatchProgressMap({ ...progressMap });
    }).catch(() => {
      setWatchProgressMap({ ...progressMap });
    });
  }, [videos]);

  const loadTrendingTags = async () => {
    try {
      const tags = await api.getTrendingTags();
      setTrendingTags(tags || []);
    } catch (e) {
      console.warn('Failed to load trending tags:', e);
    }
  };

  const loadVideos = async () => {
    try {
      setIsLoading(true);
      const res = await api.getMediaList({
        tag: selectedTag || undefined,
        level: selectedLevel !== 'All' ? selectedLevel : undefined,
        pageSize: 48
      });
      setVideos(res.items || []);
    } catch (e) {
      console.warn('Failed to load videos:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDuration = (minutes?: number) => {
    if (!minutes) return '10:00';
    const m = Math.floor(minutes);
    const s = Math.round((minutes - m) * 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="w-full">
      {/* =========================================================================
          Top Filter Chips (Sticky underneath Header)
          ========================================================================= */}
      <div className="sticky top-14 z-20 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md px-3 sm:px-6 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {/* CEFR Level Pills */}
        {CEFR_LEVELS.map((lvl) => {
          const isSelected = selectedLevel === lvl && !selectedTag;
          return (
            <button
              key={lvl}
              onClick={() => {
                setSelectedLevel(lvl);
                setSelectedTag('');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer shrink-0 ${
                isSelected
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {lvl === 'All' ? 'Barchasi' : `${lvl} Daraja`}
            </button>
          );
        })}

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 shrink-0 mx-1" />

        {/* Trending Tags Chips */}
        {trendingTags.map((t) => {
          const isSelected = selectedTag.toLowerCase() === t.name.toLowerCase();
          return (
            <button
              key={t.id}
              onClick={() => {
                setSelectedTag(isSelected ? '' : t.name);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer shrink-0 ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              #{t.name}
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          Main Feed Video Grid
          ========================================================================= */}
      <div className="p-3 sm:p-5">
        {isLoading ? (
          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 min-[1920px]:grid-cols-5 gap-x-4 gap-y-6">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="space-y-2.5 animate-pulse">
                <div className="w-full aspect-video rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="flex gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded-md w-4/5" />
                    <div className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded-md w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : videos.length === 0 ? (
          <div className="text-center py-20 px-4 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200/80 dark:border-slate-800 max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-950/40 text-red-600 flex items-center justify-center mx-auto mb-4">
              <Film className="w-7 h-7" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">Videolar topilmadi</h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              Ushbu filtr bo'yicha videolar mavjud emas. Yuqoridagi "+ Yuklash" tugmasi orqali YouTube havolasini qo'shing!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 min-[1920px]:grid-cols-5 gap-x-4 gap-y-6">
            {videos.map((v) => {
              const isYoutube = v.sourceType === 'YouTube' || Boolean(v.youtubeId);
              const thumbUrl = v.thumbnailUrl || (v.youtubeId ? `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg` : '/placeholder_video.png');

              return (
                <div 
                  key={v.id} 
                  className="group flex flex-col cursor-pointer transition-transform duration-200"
                >
                  {/* Thumbnail Card */}
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-900 shadow-xs">
                    <Link href={`/video/${v.token || v.id}`} className="block w-full h-full">
                      <img 
                        src={thumbUrl} 
                        alt={v.title}
                        className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition">
                          <Play className="w-4 h-4 ml-0.5 fill-current" />
                        </div>
                      </div>
                    </Link>

                    {/* Duration badge */}
                    <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/85 backdrop-blur-xs text-white text-[10px] font-bold tracking-tight">
                      {formatDuration(v.durationalMinutes)}
                    </div>

                    {/* Source & Level Badges */}
                    <div className="absolute top-2 left-2 flex items-center gap-1">
                      {/* Media Status: Kino, Serial, Darslik, Podcast, Musiqa */}
                      {(() => {
                        const status = getMediaStatus(v);
                        return (
                          <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold shadow-sm ${status.badgeClass}`}>
                            <span>{status.icon}</span>
                            <span>{status.label}</span>
                          </span>
                        );
                      })()}

                      {/* Small subtle source indicator if YouTube */}
                      {isYoutube && (
                        <span className="px-1 py-0.5 rounded bg-black/60 backdrop-blur-xs text-white text-[9px] flex items-center" title="YouTube video">
                          <YouTubeIcon className="w-2.5 h-2.5 fill-red-500" />
                        </span>
                      )}

                      {v.level && (
                        <span className="px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-xs text-amber-300 text-[9px] font-black uppercase">
                          {v.level}
                        </span>
                      )}
                    </div>

                    {/* Add to playlist quick button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setPlaylistMediaId(v.id);
                      }}
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/70 backdrop-blur-xs text-white flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-blue-600 transition shadow-md"
                      title="Pleylistga qo'shish"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>

                    {/* Watch progress bar (YouTube style in brand blue/purple) */}
                    {watchProgressMap[v.id] > 0 && (
                      <div className="absolute bottom-0 inset-x-0 h-1 bg-black/60 overflow-hidden z-10">
                        <div 
                          className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-r-full"
                          style={{ width: `${Math.min(100, Math.max(3, watchProgressMap[v.id]))}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Video Meta Info (compact details under card) */}
                  <div className="flex gap-2.5 mt-2">
                    {/* Avatar */}
                    <div className="shrink-0 mt-0.5">
                      {isYoutube ? (
                        <div className="w-7 h-7 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 flex items-center justify-center border border-red-200 dark:border-red-900/50">
                          <YouTubeIcon className="w-3.5 h-3.5 fill-current" />
                        </div>
                      ) : (
                        <Link 
                          href={v.creatorUserId ? `/profile?id=${v.creatorUserId}` : '#'}
                          className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center overflow-hidden text-[11px]"
                        >
                          {v.creatorAvatar ? (
                            <img src={v.creatorAvatar} alt={v.creatorName || ''} className="w-full h-full object-cover" />
                          ) : (
                            (v.creatorName || 'U').charAt(0).toUpperCase()
                          )}
                        </Link>
                      )}
                    </div>

                    {/* Text Details */}
                    <div className="flex-1 min-w-0">
                      <Link href={`/video/${v.token || v.id}`}>
                        <h4 className="font-semibold text-[13px] text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
                          {v.title}
                        </h4>
                      </Link>

                      <div className="mt-0.5 flex items-center text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                        {isYoutube ? (
                          <span>YouTube Channel</span>
                        ) : (
                          <Link 
                            href={v.creatorUserId ? `/profile?id=${v.creatorUserId}` : '#'}
                            className="hover:text-slate-800 dark:hover:text-slate-200 transition truncate"
                          >
                            {v.creatorName || 'Muallif'}
                          </Link>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-normal mt-0.5">
                        <span>{v.viewsCount || 0} ko'rildi</span>
                        <span>•</span>
                        <span>{v.likesCount || 0} like</span>
                      </div>

                      {/* Tags */}
                      {v.tags && v.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {v.tags.slice(0, 2).map((t, i) => (
                            <span 
                              key={i} 
                              onClick={() => setSelectedTag(t)}
                              className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add To Playlist Modal */}
      <AddToPlaylistModal
        mediaId={playlistMediaId}
        isOpen={Boolean(playlistMediaId)}
        onClose={() => setPlaylistMediaId(null)}
      />
    </div>
  );
}
