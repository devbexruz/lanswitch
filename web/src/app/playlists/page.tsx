'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, PlaylistDto } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { 
  Tv, 
  GraduationCap, 
  ListMusic, 
  Plus, 
  Play, 
  Sparkles, 
  Film,
  User as UserIcon,
  X,
  Layers
} from 'lucide-react';

function PlaylistsContent() {
  const searchParams = useSearchParams();
  const queryType = searchParams.get('type') as 'Serial' | 'Tutorial' | 'Playlist' | null;

  const { user, requireAuth } = useAuth();
  const [selectedType, setSelectedType] = useState<'All' | 'Serial' | 'Tutorial' | 'Playlist'>(queryType || 'All');
  const [playlists, setPlaylists] = useState<PlaylistDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [createType, setCreateType] = useState<'Serial' | 'Tutorial' | 'Playlist'>('Playlist');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (queryType) {
      setSelectedType(queryType);
    }
  }, [queryType]);

  useEffect(() => {
    loadPlaylists();
  }, [selectedType]);

  const loadPlaylists = async () => {
    try {
      setIsLoading(true);
      const res = await api.getPlaylists({
        type: selectedType !== 'All' ? selectedType : undefined,
        pageSize: 40
      });
      setPlaylists(res.items || []);
    } catch (e) {
      console.warn('Failed to load playlists:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      setIsSubmitting(true);
      const created = await api.createPlaylist({
        title: title.trim(),
        description: description.trim(),
        type: createType,
        thumbnailUrl: thumbnailUrl.trim() || undefined,
        isPublic: true
      });
      setPlaylists([created, ...playlists]);
      setTitle('');
      setDescription('');
      setThumbnailUrl('');
      setIsCreateOpen(false);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'Serial': return Tv;
      case 'Tutorial': return GraduationCap;
      default: return ListMusic;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Serial': return 'bg-amber-500 text-white';
      case 'Tutorial': return 'bg-emerald-600 text-white';
      default: return 'bg-blue-600 text-white';
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-6 h-6 text-blue-600" />
            <span>Pleylistlar, Seriallar & Kurslar</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Mavzulashtirilgan video to'plamlari va tizimli darsliklar
          </p>
        </div>

        <button
          onClick={() => {
            if (!user) {
              requireAuth(() => setIsCreateOpen(true));
            } else {
              setIsCreateOpen(true);
            }
          }}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-xs sm:text-sm bg-blue-600 hover:bg-blue-700 text-white transition shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Yangi To'plam Yaratish</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {(['All', 'Serial', 'Tutorial', 'Playlist'] as const).map((t) => {
          const isSelected = selectedType === t;
          return (
            <button
              key={t}
              onClick={() => setSelectedType(t)}
              className={`px-4 py-2 rounded-full font-bold text-xs sm:text-sm transition ${
                isSelected
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {t === 'All' && 'Barchasi'}
              {t === 'Serial' && 'Kinolar & Seriallar'}
              {t === 'Tutorial' && 'Darsliklar & Kurslar'}
              {t === 'Playlist' && 'Foydalanuvchi Pleylistlari'}
            </button>
          );
        })}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="aspect-video bg-slate-200 dark:bg-slate-800 rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : playlists.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center mx-auto">
            <ListMusic className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 dark:text-white">To'plamlar topilmadi</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Hozircha bu turdagi pleylistlar mavjud emas. Yangi to'plam yarating va sevimli videolaringizni biriktiring!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {playlists.map((p) => {
            const Icon = getTypeIcon(p.type);
            const thumb = p.thumbnailUrl || '/placeholder_playlist.png';

            return (
              <Link
                key={p.id}
                href={`/playlists/detail?id=${p.id}`}
                className="group flex flex-col bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 hover:shadow-xl hover:border-blue-500/40 transition-all duration-300"
              >
                {/* Thumbnail banner */}
                <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
                  <img
                    src={thumb}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />

                  {/* Type badge */}
                  <div className="absolute top-2.5 left-2.5">
                    <span className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold shadow-md ${getTypeColor(p.type)}`}>
                      <Icon className="w-3.5 h-3.5" />
                      {p.type}
                    </span>
                  </div>

                  {/* Item count badge overlay on right */}
                  <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-black/80 via-black/40 to-transparent flex flex-col items-center justify-center text-white">
                    <ListMusic className="w-5 h-5 mb-1" />
                    <span className="text-sm font-black">{p.itemCount || 0}</span>
                    <span className="text-[10px] text-slate-300 uppercase tracking-wider font-semibold">video</span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white line-clamp-1 group-hover:text-blue-600 transition">
                      {p.title}
                    </h3>
                    {p.description && (
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                        {p.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400">
                    <div className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 flex items-center justify-center font-bold text-[10px] shrink-0">
                      {p.creatorAvatar ? (
                        <img src={p.creatorAvatar} alt="" className="w-full h-full rounded-full object-cover" />
                      ) : (
                        (p.creatorName || 'U').charAt(0).toUpperCase()
                      )}
                    </div>
                    <span className="truncate">{p.creatorName || 'Muallif'}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Create Playlist Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl p-6 space-y-4">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                <span>Yangi To'plam Yaratish</span>
              </h2>
              <button onClick={() => setIsCreateOpen(false)} className="p-1 rounded-full text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  To'plam Turi
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {user?.role === 'Admin' && (
                    <button
                      type="button"
                      onClick={() => setCreateType('Serial')}
                      className={`p-2.5 rounded-2xl border text-center font-bold text-xs transition ${
                        createType === 'Serial'
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600'
                      }`}
                    >
                      <Tv className="w-4 h-4 mx-auto mb-1 text-amber-500" />
                      Serial (Admin)
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setCreateType('Tutorial')}
                    className={`p-2.5 rounded-2xl border text-center font-bold text-xs transition ${
                      createType === 'Tutorial'
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 mx-auto mb-1 text-emerald-600" />
                    Darslik / Kurs
                  </button>

                  <button
                    type="button"
                    onClick={() => setCreateType('Playlist')}
                    className={`p-2.5 rounded-2xl border text-center font-bold text-xs transition ${
                      createType === 'Playlist'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600'
                    }`}
                  >
                    <ListMusic className="w-4 h-4 mx-auto mb-1 text-blue-600" />
                    Pleylist
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Nomi
                </label>
                <input
                  type="text"
                  placeholder="Misol: IELTS Speaking Practice Course"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Tavsif (ixtiyoriy)
                </label>
                <textarea
                  rows={2}
                  placeholder="Kurs haqida qisqacha ma'lumot..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Muqova Rasmi URL (ixtiyoriy)
                </label>
                <input
                  type="text"
                  placeholder="https://..."
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-full transition disabled:opacity-50"
                >
                  {isSubmitting ? 'Yaratilmoqda...' : 'Yaratish'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}

export default function PlaylistsPage() {
  return (
    <React.Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">To'plamlar yuklanmoqda...</div>}>
      <PlaylistsContent />
    </React.Suspense>
  );
}
