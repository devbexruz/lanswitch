'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { api, SearchResultItem, YouTubeSearchItem } from '../../utils/api';
import { getMediaStatus } from '../../utils/mediaUtils';
import YouTubeIcon from '../../components/YouTubeIcon';

import { 
  Sparkles, 
  Play, 
  Zap, 
  CheckCircle2, 
  Loader2, 
  ArrowRight,
  Video
} from 'lucide-react';

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const initialTab = (searchParams.get('type') === 'youtube' || searchParams.get('tab') === 'youtube' || searchParams.get('source') === 'youtube') ? 'youtube' : 'system';
  const [activeTab, setActiveTab] = useState<'system' | 'youtube'>(initialTab);
  const [level, setLevel] = useState<string>('');
  const [tag, setTag] = useState<string>('');
  const [useVector, setUseVector] = useState(true);
  
  // Platform system results
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // YouTube results
  const [ytResults, setYtResults] = useState<YouTubeSearchItem[]>([]);
  const [isYtLoading, setIsYtLoading] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      if (activeTab === 'system') {
        performSearch(initialQuery, level, tag, useVector);
      } else {
        performYouTubeSearch(initialQuery);
      }
    }
  }, [initialQuery]);

  const performSearch = async (q: string, lvl?: string, tg?: string, vec = true) => {
    if (!q.trim() && !tg && !lvl) return;

    try {
      setIsLoading(true);
      const res = await api.search({
        q: q.trim() || undefined,
        level: lvl || undefined,
        tag: tg || undefined,
        useVector: vec,
        pageSize: 30
      });
      setResults(res.results || []);
    } catch (e) {
      console.warn('Search error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const performYouTubeSearch = async (q: string) => {
    if (!q.trim()) return;
    try {
      setIsYtLoading(true);
      const items = await api.searchYouTube(q.trim(), 28);
      setYtResults(items || []);
    } catch (e) {
      console.warn('YouTube search error:', e);
    } finally {
      setIsYtLoading(false);
    }
  };

  const handleTabSwitch = (tab: 'system' | 'youtube') => {
    setActiveTab(tab);
    if (tab === 'youtube' && ytResults.length === 0 && query.trim()) {
      performYouTubeSearch(query);
    } else if (tab === 'system' && results.length === 0 && query.trim()) {
      performSearch(query, level, tag, useVector);
    }
  };

  const handleImportAndWatch = async (item: YouTubeSearchItem) => {
    if (item.existingToken) {
      router.push(`/video/${item.existingToken}`);
      return;
    }

    try {
      setImportingId(item.id);
      const imported = await api.importFromYouTube(item.id, item.title);
      if (imported?.token) {
        router.push(`/video/${imported.token}`);
      } else {
        // Fallback to media id or reload
        alert('Video tahlil uchun tayyorlandi!');
      }
    } catch (err: any) {
      console.error('Import error:', err);
      alert(err.message || 'Videoni yuklashda xatolik yuz berdi.');
    } finally {
      setImportingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      
      {/* Compact Controls Header (Tabs & Filters with small vertical height) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-2.5 sm:px-4 sm:py-2.5 shadow-sm">
        
        {/* Left: Tab Switcher (Kichik vertikal balandlikdagi zamonaviy tablar) */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => handleTabSwitch('system')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition ${
              activeTab === 'system'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Tizimda qidirish</span>
            {results.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                {results.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleTabSwitch('youtube')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition ${
              activeTab === 'youtube'
                ? 'bg-white dark:bg-slate-700 text-red-600 dark:text-red-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <YouTubeIcon className="w-3.5 h-3.5 fill-current text-red-600" />
            <span>YouTube&apos;dan qidirish</span>
            {ytResults.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300">
                {ytResults.length}
              </span>
            )}
          </button>
        </div>

        {/* Right: Filters (Level & Vector Toggle for system search) */}
        {activeTab === 'system' ? (
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">Daraja:</span>
            {['', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setLevel(lvl);
                  performSearch(query, lvl, tag, useVector);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition shrink-0 ${
                  level === lvl
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {lvl || 'Barchasi'}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                const next = !useVector;
                setUseVector(next);
                performSearch(query, level, tag, next);
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition shrink-0 border ${
                useVector
                  ? 'border-purple-500/50 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Semantik Vektor Qidiruv"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Semantik</span>
            </button>
          </div>
        ) : (
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <span>Har qanday videoni tanlab subtitrlar va AI tahlil bilan tomosha qilishingiz mumkin</span>
          </div>
        )}

      </div>

      {/* Results Header Info */}
      <div className="flex items-center justify-between px-1">
        <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          {query ? (
            <>
              <span>&ldquo;{query}&rdquo; bo&apos;yicha natijalar</span>
              <span className="text-xs font-normal text-slate-400">
                ({activeTab === 'system' ? `${results.length} ta tizimdagi video` : `${ytResults.length} ta YouTube video`})
              </span>
            </>
          ) : (
            <span>Qidiruv natijalari</span>
          )}
        </h2>
      </div>

      {/* Tab 1: System Results */}
      {activeTab === 'system' && (
        <>
          {isLoading ? (
            <div className="space-y-4 animate-pulse">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-14 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-3">
              <Video className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="font-bold text-slate-900 dark:text-white">Tizimda mos video topilmadi</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                YouTube&apos;dan qidirish tugmasini bosib to&apos;g&apos;ridan-to&apos;g&apos;ri YouTube bazasidan qidiring va bir zumda tahlil qiling.
              </p>
              <button
                type="button"
                onClick={() => handleTabSwitch('youtube')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition shadow-sm"
              >
                <YouTubeIcon className="w-4 h-4 fill-current" />
                <span>YouTube&apos;dan qidirish</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {results.map((r) => {
                const m = r.media;
                const thumb = m.thumbnailUrl || (m.youtubeId ? `https://i.ytimg.com/vi/${m.youtubeId}/hqdefault.jpg` : '/placeholder_video.png');

                return (
                  <div
                    key={m.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 sm:p-4 hover:border-blue-500/40 hover:shadow-lg transition flex flex-col sm:flex-row gap-4"
                  >
                    {/* Thumbnail */}
                    <Link
                      href={`/video/${m.token || m.id}`}
                      className="relative w-full sm:w-56 aspect-video rounded-xl overflow-hidden bg-slate-950 shrink-0 group"
                    >
                      <img src={thumb} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                        <Play className="w-6 h-6 fill-current" />
                      </div>
                      {/* Media Status: Kino, Serial, Darslik, etc. */}
                      {(() => {
                        const status = getMediaStatus(m);
                        return (
                          <div className="absolute top-2 left-2 flex items-center gap-1">
                            <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-md ${status.badgeClass}`}>
                              <span>{status.icon}</span>
                              <span>{status.label}</span>
                            </span>
                            {m.sourceType === 'YouTube' && (
                              <span className="px-1.5 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-white text-[10px] flex items-center" title="YouTube video">
                                <YouTubeIcon className="w-2.5 h-2.5 fill-red-500" />
                              </span>
                            )}
                          </div>
                        );
                      })()}
                      {m.level && (
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/70 text-amber-300 text-[10px] font-bold">
                          {m.level}
                        </span>
                      )}
                    </Link>

                    {/* Details */}
                    <div className="flex-1 flex flex-col justify-between space-y-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300">
                            {r.matchType} moslik ({Math.round(r.score * 100)}%)
                          </span>
                        </div>

                        <Link href={`/video/${m.token || m.id}`}>
                          <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white hover:text-blue-600 transition line-clamp-2">
                            {m.title}
                          </h3>
                        </Link>

                        {m.description && (
                          <p className="text-xs text-slate-500 line-clamp-1 mt-1">
                            {m.description}
                          </p>
                        )}

                        <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                          <span>{m.creatorName || (m as any).youTubeChannelName || 'Lanswitch'}</span>
                          <span>•</span>
                          <span>{m.viewsCount || 0} ko&apos;rildi</span>
                          <span>•</span>
                          <span>{m.likesCount || 0} like</span>
                        </div>
                      </div>


                      {/* Subtitle Scene Matches */}
                      {r.sceneMatches && r.sceneMatches.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                            <Zap className="w-3 h-3 text-amber-500" />
                            Videodagi mos kelgan joylar:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {r.sceneMatches.slice(0, 3).map((scene) => (
                              <Link
                                key={scene.subtitleId}
                                href={`/video/${m.token || m.id}?t=${scene.timestampSeconds}`}
                                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 transition text-[11px] border border-slate-200 dark:border-slate-700"
                                title="Shu joyga o'tish"
                              >
                                <span className="font-mono font-bold text-blue-600">
                                  {scene.formattedTime}
                                </span>
                                <span className="text-slate-600 dark:text-slate-300 truncate max-w-[180px]">
                                  &ldquo;{scene.text}&rdquo;
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Tab 2: YouTube Search Results */}
      {activeTab === 'youtube' && (
        <>
          {isYtLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 animate-pulse">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="bg-slate-200 dark:bg-slate-800 h-64 rounded-2xl" />
              ))}
            </div>
          ) : ytResults.length === 0 ? (
            <div className="text-center py-14 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-3">
              <YouTubeIcon className="w-12 h-12 fill-current text-red-600 mx-auto opacity-70" />
              <h3 className="font-bold text-slate-900 dark:text-white">YouTube&apos;dan video topilmadi</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Tepadagi qidiruv maydoniga inglizcha mavzu yoki kalit so&apos;zni kiritib ko&apos;ring.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {ytResults.map((yt) => {
                const isImporting = importingId === yt.id;
                const isExisting = Boolean(yt.existingToken);

                return (
                  <div
                    key={yt.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden hover:border-red-500/40 hover:shadow-lg transition flex flex-col"
                  >
                    {/* Thumbnail */}
                    <div 
                      className="relative aspect-video bg-slate-950 overflow-hidden cursor-pointer group"
                      onClick={() => handleImportAndWatch(yt)}
                    >
                      <img 
                        src={yt.thumbnailUrl} 
                        alt={yt.title} 
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        loading="lazy" 
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                        <Play className="w-8 h-8 fill-current" />
                      </div>

                      {/* YouTube badge */}
                      <span className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold shadow-md">
                        <YouTubeIcon className="w-3 h-3 fill-current" /> YouTube
                      </span>

                      {/* Duration badge */}
                      {yt.durationFormatted && (
                        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white font-mono text-[10px] font-bold">
                          {yt.durationFormatted}
                        </span>
                      )}

                      {/* Existing status badge */}
                      {isExisting && (
                        <span className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-md">
                          <CheckCircle2 className="w-3 h-3" /> Tizimda bor
                        </span>
                      )}
                    </div>

                    {/* Meta & Actions */}
                    <div className="p-3 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h4 
                          onClick={() => handleImportAndWatch(yt)}
                          className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white hover:text-red-600 transition line-clamp-2 cursor-pointer"
                          title={yt.title}
                        >
                          {yt.title}
                        </h4>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
                          <span className="truncate max-w-[140px] font-medium text-slate-600 dark:text-slate-300">{yt.channel}</span>
                          {yt.viewsText && <span>{yt.viewsText}</span>}
                        </div>
                      </div>

                      {/* Action button */}
                      <div>
                        {isExisting ? (
                          <Link
                            href={`/video/${yt.existingToken}`}
                            className="w-full py-2 px-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white transition text-xs font-bold flex items-center justify-center gap-1.5 border border-blue-200 dark:border-blue-800"
                          >
                            <span>Tomosha qilish</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled={isImporting}
                            onClick={() => handleImportAndWatch(yt)}
                            className="w-full py-2 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white transition text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-sm"
                          >
                            {isImporting ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Tahlil qilinmoqda...</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3 h-3 fill-current" />
                                <span>Tahlil bilan ko&apos;rish</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

    </div>
  );
}

export default function SearchPage() {
  return (
    <React.Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">Qidiruv yuklanmoqda...</div>}>
      <SearchContent />
    </React.Suspense>
  );
}
