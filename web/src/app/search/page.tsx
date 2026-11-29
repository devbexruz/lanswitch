'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, SearchResultItem } from '../../utils/api';
import YouTubeIcon from '../../components/YouTubeIcon';
import { 
  Search as SearchIcon, 
  Sparkles, 
  Play, 
  Clock, 
  Filter, 
  ChevronRight,
  Zap
} from 'lucide-react';

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [level, setLevel] = useState<string>('');
  const [tag, setTag] = useState<string>('');
  const [useVector, setUseVector] = useState(true);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      performSearch(initialQuery, level, tag, useVector);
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

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(query, level, tag, useVector);
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Search Header Form */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
          <div className="flex-1 flex items-center px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus-within:ring-2 focus-within:ring-blue-500 transition">
            <SearchIcon className="w-5 h-5 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              placeholder="Qidiruv so'zi, mavzu yoki subtitr iborasi..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-3 rounded-2xl font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white transition flex items-center gap-2 shrink-0 disabled:opacity-50"
          >
            <SearchIcon className="w-4 h-4" />
            <span>Qidirish</span>
          </button>
        </form>

        {/* Filter bar: Vector Toggle & Level */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">Daraja:</span>
            {['', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
              <button
                key={lvl}
                onClick={() => {
                  setLevel(lvl);
                  performSearch(query, lvl, tag, useVector);
                }}
                className={`px-3 py-1 rounded-full font-bold transition ${
                  level === lvl
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                {lvl || 'Barchasi'}
              </button>
            ))}
          </div>

          {/* Semantic Vector Search Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = !useVector;
              setUseVector(next);
              performSearch(query, level, tag, next);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-bold transition border ${
              useVector
                ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Semantik & Vektor Qidiruv {useVector ? '(Yoqilgan)' : '(O\'chirilgan)'}</span>
          </button>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          {query ? `"${query}" bo'yicha natijalar` : 'Qidiruv natijalari'}
          <span className="text-xs font-normal text-slate-400 ml-2">({results.length} ta video topildi)</span>
        </h2>
      </div>

      {/* Results List */}
      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-3">
          <SearchIcon className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="font-bold text-slate-900 dark:text-white">Hech narsa topilmadi</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Boshqa so'z, CEFR darajasi yoki tag orqali qayta qidirib ko'ring.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((r) => {
            const m = r.media;
            const thumb = m.thumbnailUrl || (m.youtubeId ? `https://i.ytimg.com/vi/${m.youtubeId}/hqdefault.jpg` : '/placeholder_video.png');

            return (
              <div
                key={m.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 hover:border-blue-500/40 hover:shadow-xl transition flex flex-col md:flex-row gap-5"
              >
                {/* Thumbnail */}
                <Link
                  href={`/video/${m.token || m.id}`}
                  className="relative w-full md:w-64 aspect-video rounded-2xl overflow-hidden bg-slate-950 shrink-0 group"
                >
                  <img src={thumb} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                    <Play className="w-6 h-6 fill-current" />
                  </div>
                  {m.sourceType === 'YouTube' ? (
                    <span className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold shadow-md">
                      <YouTubeIcon className="w-3 h-3 fill-current" /> YouTube
                    </span>
                  ) : (
                    <span className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold shadow-md">
                      Upload
                    </span>
                  )}
                  {m.level && (
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/70 text-amber-300 text-[10px] font-bold">
                      {m.level}
                    </span>
                  )}
                </Link>

                {/* Details */}
                <div className="flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300">
                        {r.matchType} moslik ({Math.round(r.score * 100)}%)
                      </span>
                    </div>

                    <Link href={`/video/${m.token || m.id}`}>
                      <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white hover:text-blue-600 transition line-clamp-2">
                        {m.title}
                      </h3>
                    </Link>

                    {m.description && (
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                        {m.description}
                      </p>
                    )}

                    <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                      <span>{m.creatorName || (m.sourceType === 'YouTube' ? 'YouTube' : 'Muallif')}</span>
                      <span>•</span>
                      <span>{m.viewsCount || 0} ko'rildi</span>
                      <span>•</span>
                      <span>{m.likesCount || 0} like</span>
                    </div>
                  </div>

                  {/* Subtitle Scene Matches (Direct timestamp scene jump!) */}
                  {r.sceneMatches && r.sceneMatches.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                      <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 text-amber-500" />
                        Videodagi mos kelgan joylar (Subtitr lavhalari):
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {r.sceneMatches.slice(0, 3).map((scene) => (
                          <Link
                            key={scene.subtitleId}
                            href={`/video/${m.token || m.id}?t=${scene.timestampSeconds}`}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 transition text-xs border border-slate-200 dark:border-slate-700"
                            title="Shu joyga o'tish"
                          >
                            <span className="font-mono font-bold text-blue-600 text-[11px]">
                              {scene.formattedTime}
                            </span>
                            <span className="text-slate-600 dark:text-slate-300 truncate max-w-[200px]">
                              "{scene.text}"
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
