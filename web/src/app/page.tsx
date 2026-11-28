'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, MediaItem, Tag } from '../utils/api';
import AddToPlaylistModal from '../components/AddToPlaylistModal';
import YouTubeIcon from '../components/YouTubeIcon';
import { 
  Play, 
  Eye, 
  ThumbsUp, 
  Clock, 
  Plus, 
  Sparkles, 
  Filter, 
  CheckCircle2 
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

  useEffect(() => {
    loadTrendingTags();
  }, []);

  useEffect(() => {
    loadVideos();
  }, [selectedTag, selectedLevel]);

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
        pageSize: 36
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
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Top Filter Chips Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none no-scrollbar">
        {/* CEFR Level Chips */}
        {CEFR_LEVELS.map((lvl) => {
          const isSelected = selectedLevel === lvl && !selectedTag;
          return (
            <button
              key={lvl}
              onClick={() => {
                setSelectedLevel(lvl);
                setSelectedTag('');
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition shadow-xs ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-blue-500/20'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {lvl === 'All' ? 'Barchasi' : lvl}
            </button>
          );
        })}

        <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 shrink-0 mx-1" />

        {/* Trending Tags Chips */}
        {trendingTags.map((t) => {
          const isSelected = selectedTag.toLowerCase() === t.name.toLowerCase();
          return (
            <button
              key={t.id}
              onClick={() => {
                setSelectedTag(isSelected ? '' : t.name);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition flex items-center gap-1 ${
                isSelected
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <span>#{t.name}</span>
            </button>
          );
        })}
      </div>

      {/* Videos Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="space-y-3 animate-pulse">
              <div className="w-full aspect-video rounded-3xl bg-slate-200 dark:bg-slate-800" />
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-4/5" />
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-md w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="text-center py-16 space-y-3 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center mx-auto">
            <Play className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Videolar topilmadi</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Ushbu daraja yoki tag bo'yicha hozircha videolar yo'q. Birinchi bo'lib YouTube linkini yoki video faylni yuklang!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {videos.map((v) => {
            const isYoutube = v.sourceType === 'YouTube' || Boolean(v.youtubeId);
            const thumbUrl = v.thumbnailUrl || (v.youtubeId ? `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg` : '/placeholder_video.png');

            return (
              <div 
                key={v.id} 
                className="group flex flex-col bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 hover:shadow-xl hover:border-blue-500/40 transition-all duration-300"
              >
                {/* Thumbnail container */}
                <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
                  <Link href={`/player?id=${v.id}`} className="block w-full h-full">
                    <img 
                      src={thumbUrl} 
                      alt={v.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition">
                        <Play className="w-5 h-5 ml-0.5 fill-current" />
                      </div>
                    </div>
                  </Link>

                  {/* Duration badge */}
                  <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-xs text-white text-[11px] font-bold tracking-tight">
                    {formatDuration(v.durationalMinutes)}
                  </div>

                  {/* Source Badge (YouTube vs Upload) */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    {isYoutube ? (
                      <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600 text-white text-[11px] font-extrabold shadow-md">
                        <YouTubeIcon className="w-3.5 h-3.5 fill-current" />
                        YouTube
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-600 text-white text-[11px] font-bold shadow-md">
                        <Sparkles className="w-3.5 h-3.5" />
                        Upload
                      </span>
                    )}

                    {v.level && (
                      <span className="px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-amber-300 text-[10px] font-black uppercase tracking-wider">
                        {v.level}
                      </span>
                    )}
                  </div>

                  {/* Add to playlist quick button */}
                  <button
                    onClick={() => setPlaylistMediaId(v.id)}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/60 backdrop-blur-xs text-white flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-blue-600 transition shadow-md"
                    title="Pleylistga qo'shish"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Info details */}
                <div className="p-4 flex gap-3 flex-1">
                  {/* Avatar */}
                  {isYoutube ? (
                    <div className="w-9 h-9 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 flex items-center justify-center shrink-0 border border-red-200 dark:border-red-900">
                      <YouTubeIcon className="w-5 h-5 fill-current" />
                    </div>
                  ) : (
                    <Link 
                      href={v.creatorUserId ? `/profile?id=${v.creatorUserId}` : '#'}
                      className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 font-bold flex items-center justify-center shrink-0 overflow-hidden text-xs"
                    >
                      {v.creatorAvatar ? (
                        <img src={v.creatorAvatar} alt={v.creatorName || ''} className="w-full h-full object-cover" />
                      ) : (
                        (v.creatorName || 'U').charAt(0).toUpperCase()
                      )}
                    </Link>
                  )}

                  {/* Text meta */}
                  <div className="flex-1 min-w-0">
                    <Link href={`/player?id=${v.id}`}>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
                        {v.title}
                      </h4>
                    </Link>

                    <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500">
                      {isYoutube ? (
                        <span className="font-medium text-slate-600 dark:text-slate-400">YouTube Channel</span>
                      ) : (
                        <Link 
                          href={v.creatorUserId ? `/profile?id=${v.creatorUserId}` : '#'}
                          className="font-medium text-slate-600 dark:text-slate-400 hover:text-blue-600 transition"
                        >
                          {v.creatorName || 'Muallif'}
                        </Link>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 font-medium">
                      <span>{v.viewsCount || 0} ko'rildi</span>
                      <span>•</span>
                      <span>{v.likesCount || 0} like</span>
                    </div>

                    {/* Tag preview */}
                    {v.tags && v.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {v.tags.slice(0, 3).map((t, i) => (
                          <span key={i} className="text-[10px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-1.5 py-0.5 rounded-md font-semibold">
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

      {/* Add To Playlist Modal */}
      <AddToPlaylistModal
        mediaId={playlistMediaId}
        isOpen={Boolean(playlistMediaId)}
        onClose={() => setPlaylistMediaId(null)}
      />

    </div>
  );
}
