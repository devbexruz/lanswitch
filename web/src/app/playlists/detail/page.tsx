'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams, useParams } from 'next/navigation';
import { api, PlaylistDto } from '../../../utils/api';
import { useAuth } from '../../../context/AuthContext';
import YouTubeIcon from '../../../components/YouTubeIcon';
import { 
  Play, 
  Trash2, 
  ListMusic, 
  Clock, 
  User as UserIcon, 
  ChevronRight,
  Layers,
  Sparkles
} from 'lucide-react';

function PlaylistDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const playlistId = (params?.id as string) || searchParams.get('id') || '1';


  const { user } = useAuth();
  const [playlist, setPlaylist] = useState<PlaylistDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (playlistId) {
      loadPlaylist();
    }
  }, [playlistId]);

  const loadPlaylist = async () => {
    try {
      setIsLoading(true);
      const res = await api.getPlaylist(playlistId);
      setPlaylist(res);
    } catch (e) {
      console.warn('Failed to load playlist:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveItem = async (mediaId: number) => {
    if (!playlist) return;
    if (!confirm('Ushbu videoni to\'plamdan o\'chirishni tasdiqlaysizmi?')) return;

    try {
      await api.removePlaylistItem(playlist.id, mediaId);
      setPlaylist({
        ...playlist,
        itemCount: Math.max(0, playlist.itemCount - 1),
        items: playlist.items?.filter(it => it.mediaId !== mediaId)
      });
    } catch (e) {
      console.error(e);
    }
  };

  const isOwner = user && playlist && (user.id === playlist.creatorUserId || user.role === 'Admin');

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link href="/playlists" className="hover:text-blue-600 transition">Pleylistlar</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-800 dark:text-slate-200 truncate max-w-md">
          {playlist?.title || 'To\'plam'}
        </span>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
          <div className="lg:col-span-4 aspect-video bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          <div className="lg:col-span-8 space-y-3">
            <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl w-3/4" />
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-xl w-1/2" />
          </div>
        </div>
      ) : !playlist ? (
        <div className="text-center py-16">
          <p className="text-sm font-bold text-slate-500">Pleylist topilmadi</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Playlist Card Banner */}
          <div className="lg:col-span-4 bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-3xl p-6 shadow-2xl space-y-5 lg:sticky lg:top-20">
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden shadow-lg bg-black/40">
              <img
                src={playlist.thumbnailUrl || (playlist.items?.[0]?.media?.thumbnailUrl) || '/placeholder_playlist.png'}
                alt={playlist.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-2.5 left-2.5 px-3 py-1 rounded-full bg-blue-600 text-white text-[11px] font-bold shadow-md">
                {playlist.type}
              </div>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-black leading-snug">{playlist.title}</h1>
              {playlist.description && (
                <p className="text-xs text-slate-300 leading-relaxed">{playlist.description}</p>
              )}
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-blue-500/30 flex items-center justify-center font-bold text-[10px]">
                  {playlist.creatorName?.charAt(0).toUpperCase() || 'U'}
                </div>
                <span>{playlist.creatorName || 'Muallif'}</span>
              </div>
              <span className="font-bold">{playlist.items?.length || playlist.itemCount || 0} ta video</span>
            </div>

            {playlist.items && playlist.items.length > 0 && (
              <Link
                href={`/video/${playlist.items[0].media?.token || playlist.items[0].mediaId}`}
                className="w-full py-3 rounded-full font-bold text-sm bg-white hover:bg-slate-100 text-slate-950 flex items-center justify-center gap-2 transition shadow-md"
              >
                <Play className="w-4 h-4 fill-current text-blue-600" />
                <span>Barchasini Ko'rish</span>
              </Link>
            )}
          </div>

          {/* Right Column: Track / Video List */}
          <div className="lg:col-span-8 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ListMusic className="w-5 h-5 text-blue-600" />
              <span>Videolar Ro'yxati</span>
            </h2>

            {(!playlist.items || playlist.items.length === 0) ? (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
                Ushbu to'plamda hozircha videolar yo'q. Videolarni ko'rish paytida "+ Pleylistga" tugmasi orqali qo'shing.
              </div>
            ) : (
              <div className="space-y-2">
                {playlist.items.map((item, index) => {
                  const m = item.media;
                  if (!m) return null;
                  const thumb = m.thumbnailUrl || (m.youtubeId ? `https://i.ytimg.com/vi/${m.youtubeId}/hqdefault.jpg` : '/placeholder_video.png');

                  return (
                    <div
                      key={item.id}
                      className="group flex items-center gap-4 p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-blue-500/40 hover:shadow-md transition"
                    >
                      {/* Index */}
                      <span className="w-6 text-center text-xs font-bold text-slate-400 group-hover:text-blue-600">
                        {index + 1}
                      </span>

                      {/* Thumbnail */}
                      <Link href={`/video/${m.token || m.id}`} className="relative w-28 sm:w-36 aspect-video rounded-xl overflow-hidden shrink-0 bg-slate-950">
                        <img src={thumb} alt={m.title} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                          <Play className="w-5 h-5 fill-current" />
                        </div>
                      </Link>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <Link href={`/video/${m.token || m.id}`}>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate group-hover:text-blue-600 transition">
                            {m.title}
                          </h4>
                        </Link>
                        <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                          {m.sourceType === 'YouTube' ? (
                            <span className="flex items-center gap-1 text-red-600 font-bold">
                              <YouTubeIcon className="w-3.5 h-3.5" /> YouTube
                            </span>
                          ) : (
                            <span>{m.creatorName || 'Muallif'}</span>
                          )}
                          <span>•</span>
                          <span>{m.viewsCount || 0} ko'rildi</span>
                          {m.level && (
                            <>
                              <span>•</span>
                              <span className="text-amber-500 font-bold">{m.level}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Remove item button if owner */}
                      {isOwner && (
                        <button
                          onClick={() => handleRemoveItem(m.id)}
                          className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition opacity-0 group-hover:opacity-100"
                          title="To'plamdan o'chirish"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}

export default function PlaylistDetailPage() {
  return (
    <React.Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">To'plam yuklanmoqda...</div>}>
      <PlaylistDetailContent />
    </React.Suspense>
  );
}
