import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Search, X, Sparkles, Film, Tv, Clock, Eye, RotateCcw } from 'lucide-react';
import '../pages/MoviesPage.css';

export interface MoviesSectionProps {
  movies: any[];
  continueWatching: any[];
  movieCategories: any[];
  isLoadingMovies: boolean;
  movieLangFilter: 'all' | 'en' | 'ru';
  setMovieLangFilter: (filter: 'all' | 'en' | 'ru') => void;
  selectedMovieType: 'all' | 'film' | 'serial';
  setSelectedMovieType: (type: 'all' | 'film' | 'serial') => void;
  selectedMovieCategory: number | 'all';
  setSelectedMovieCategory: React.Dispatch<React.SetStateAction<number | 'all'>>;
  selectedMovieLevel: string;
  setSelectedMovieLevel: (level: string) => void;
  movieSearch: string;
  setMovieSearch: (search: string) => void;
  handleResumeWatching: (item: any, fromBeginning?: boolean) => void;
  handleRemoveHistory: (e: React.MouseEvent, id: number) => void;
  getCategoryIcon?: (name: string) => string;
  isTeacher?: boolean;
}

export default function MoviesSection({
  movies,
  continueWatching,
  movieCategories,
  isLoadingMovies,
  movieLangFilter,
  setMovieLangFilter,
  selectedMovieType,
  setSelectedMovieType,
  selectedMovieCategory,
  setSelectedMovieCategory,
  selectedMovieLevel,
  setSelectedMovieLevel,
  movieSearch,
  setMovieSearch,
  handleResumeWatching,
  handleRemoveHistory,
  getCategoryIcon,
  isTeacher = false
}: MoviesSectionProps) {
  const navigate = useNavigate();

  const defaultCategoryIcon = (name: string): string => {
    const n = name.toLowerCase();
    if (n.includes('roman')) return '💕';
    if (n.includes('komed')) return '😂';
    if (n.includes('janga') || n.includes('action')) return '💥';
    if (n.includes('fanta') || n.includes('sci-fi')) return '🚀';
    if (n.includes('dahsh') || n.includes('horror')) return '👻';
    if (n.includes('trill')) return '⚡️';
    if (n.includes('detek') || n.includes('myster')) return '🔍';
    if (n.includes('drama')) return '🎭';
    if (n.includes('mult') || n.includes('anim')) return '🎨';
    return '🎬';
  };

  const resolveCategoryIcon = getCategoryIcon || defaultCategoryIcon;

  // Category ID to name map
  const categoryMap = useMemo(() => {
    const map = new Map<number, string>();
    movieCategories.forEach((c: any) => map.set(c.id, c.name));
    return map;
  }, [movieCategories]);

  const enCount = useMemo(() => movies.filter(m => m.languageId !== 3).length, [movies]);
  const ruCount = useMemo(() => movies.filter(m => m.languageId === 3).length, [movies]);
  const filmCount = useMemo(() => movies.filter(m => m.isFilm).length, [movies]);
  const serialCount = useMemo(() => movies.filter(m => !m.isFilm).length, [movies]);

  const filteredMovies = useMemo(() => {
    return movies.filter(m => {
      const matchesSearch = movieSearch.trim() === '' || m.title?.toLowerCase().includes(movieSearch.toLowerCase());
      const matchesLevel = selectedMovieLevel === 'All' || m.level === selectedMovieLevel;
      const matchesLang = movieLangFilter === 'all'
        ? true
        : movieLangFilter === 'ru'
          ? m.languageId === 3
          : m.languageId !== 3;
      const matchesType = selectedMovieType === 'all'
        ? true
        : selectedMovieType === 'film'
          ? m.isFilm
          : !m.isFilm;
      const matchesCategory = selectedMovieCategory === 'all'
        ? true
        : (
            (Array.isArray(m.categoryIds) && m.categoryIds.some((cId: any) => String(cId) === String(selectedMovieCategory))) ||
            (m.categoryId && String(m.categoryId) === String(selectedMovieCategory))
          );

      return matchesSearch && matchesLevel && matchesLang && matchesType && matchesCategory;
    });
  }, [movies, movieSearch, selectedMovieLevel, movieLangFilter, selectedMovieType, selectedMovieCategory]);

  // Fallback and loaded categories
  const [internalCategories, setInternalCategories] = useState<any[]>([]);

  useEffect(() => {
    if (!movieCategories || movieCategories.length === 0) {
      fetch('/api/media/categories')
        .then(r => r.ok ? r.json() : [])
        .then(data => {
          if (Array.isArray(data) && data.length > 0) {
            setInternalCategories(data);
          }
        })
        .catch(() => {});
    }
  }, [movieCategories]);

  const activeCategories = useMemo(() => {
    if (Array.isArray(movieCategories) && movieCategories.length > 0) {
      return movieCategories;
    }
    if (internalCategories.length > 0) {
      return internalCategories;
    }
    return [
      { id: 1, name: "Asosiy Kategoriya" },
      { id: 2, name: "Romantika" },
      { id: 3, name: "Komediya" },
      { id: 4, name: "Jangari" },
      { id: 5, name: "Fantastika" },
      { id: 6, name: "Dahshat" },
      { id: 7, name: "Triller" },
      { id: 8, name: "Detektiv" }
    ];
  }, [movieCategories, internalCategories]);

  const getCategoryCount = (catId: number | string) => {
    return movies.filter((m: any) => {
      if (Array.isArray(m.categoryIds) && m.categoryIds.some((cId: any) => String(cId) === String(catId))) return true;
      if (m.categoryId && String(m.categoryId) === String(catId)) return true;
      return false;
    }).length;
  };

  const selectedCategoryObj = useMemo(() => {
    if (selectedMovieCategory === 'all') return null;
    return activeCategories.find((c: any) => String(c.id) === String(selectedMovieCategory)) || null;
  }, [selectedMovieCategory, activeCategories]);

  const hasActiveFilters = movieSearch.trim() !== '' ||
    selectedMovieLevel !== 'All' ||
    selectedMovieCategory !== 'all' ||
    selectedMovieType !== 'all' ||
    movieLangFilter !== 'all';

  const resetAllFilters = () => {
    setMovieSearch('');
    setSelectedMovieLevel('All');
    setSelectedMovieCategory('all');
    setSelectedMovieType('all');
    setMovieLangFilter('all');
  };

  const getLevelColorClass = (level?: string) => {
    const l = (level || '').toUpperCase();
    if (l.startsWith('A')) return 'level-badge-green';
    if (l.startsWith('B')) return 'level-badge-indigo';
    if (l.startsWith('C')) return 'level-badge-amber';
    return 'level-badge-slate';
  };

  // Top featured movie for spotlight (when not continuing or as highlight)
  const featuredHero = useMemo(() => {
    if (filteredMovies.length === 0) return null;
    return filteredMovies[0];
  }, [filteredMovies]);

  return (
    <div className={`cine-experience-hub ${isTeacher ? 'teacher-mode' : 'student-mode'}`}>
      
      {/* ======================================================== */}
      {/* 1. TOP COMMAND BAR: SEARCH & LANGUAGE TOGGLE             */}
      {/* ======================================================== */}
      <header className="cine-top-header">
        <div className="cine-search-box-wrap">
          <Search size={18} className="cine-search-icon" />
          <input
            type="text"
            placeholder="Kino, serial yoki aktyor qidirish..."
            value={movieSearch}
            onChange={e => setMovieSearch(e.target.value)}
            className="cine-search-input"
          />
          {movieSearch && (
            <button
              type="button"
              onClick={() => setMovieSearch('')}
              className="cine-search-clear"
              title="Tozalash"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Language Segmented Switcher */}
        <div className="cine-lang-switcher">
          <button
            type="button"
            className={`cine-lang-btn ${movieLangFilter === 'all' ? 'active' : ''}`}
            onClick={() => {
              setMovieLangFilter('all');
              try { localStorage.setItem('lanswitch_movie_lang_filter', 'all'); } catch {}
            }}
          >
            <span className="lang-flag">🌐</span>
            <span className="lang-label">Barchasi</span>
            <span className="lang-num">({movies.length})</span>
          </button>
          <button
            type="button"
            className={`cine-lang-btn ${movieLangFilter === 'en' ? 'active' : ''}`}
            onClick={() => {
              setMovieLangFilter('en');
              try { localStorage.setItem('lanswitch_movie_lang_filter', 'en'); } catch {}
            }}
          >
            <span className="lang-flag">🇬🇧</span>
            <span className="lang-label">Inglizcha</span>
            <span className="lang-num">({enCount})</span>
          </button>
          <button
            type="button"
            className={`cine-lang-btn ${movieLangFilter === 'ru' ? 'active' : ''}`}
            onClick={() => {
              setMovieLangFilter('ru');
              try { localStorage.setItem('lanswitch_movie_lang_filter', 'ru'); } catch {}
            }}
          >
            <span className="lang-flag">🇷🇺</span>
            <span className="lang-label">Ruscha</span>
            <span className="lang-num">({ruCount})</span>
          </button>
        </div>
      </header>

      {/* ======================================================== */}
      {/* 2. CONTINUE WATCHING: SEAMLESS QUICK-RESUME SHELF        */}
      {/* ======================================================== */}
      {continueWatching.length > 0 && (
        <section className="cine-resume-shelf animate-fade-in">
          <div className="cine-shelf-header">
            <div className="cine-shelf-title-wrap">
              <span className="cine-live-indicator">
                <span className="live-dot" />
              </span>
              <div className="cine-shelf-text-col">
                <div className="cine-shelf-eyebrow-row">
                  <span className="cine-shelf-badge-live">Jarayonda</span>
                  <h3 className="cine-shelf-title">Tomoshani davom ettirish</h3>
                  <span className="cine-shelf-count">{continueWatching.length} ta</span>
                </div>
                <p className="cine-shelf-subtext">To'xtagan joyingizdan aqlli subtitrlar bilan davom eting</p>
              </div>
            </div>
            {continueWatching.length > 3 && (
              <span className="cine-shelf-hint">← O'ngga suring →</span>
            )}
          </div>

          <div className="cine-resume-rail">
            {continueWatching.map((item: any) => {
              const rMedia = item.media || {};
              const rEp = item.episode;
              const rDuration = item.durationSeconds || ((rEp?.durationalMinutes || rMedia.durationalMinutes || 0) * 60);
              const rCurrentSec = item.currentTimeSeconds || 0;
              const rProgress = item.progressPercentage ?? (rDuration > 0 ? Math.min(100, Math.round((rCurrentSec / rDuration) * 100)) : 0);
              const rTitle = rMedia.title || "Kino";
              const rEpLabel = rEp ? `${rEp.episodeNumber}-qism` : null;
              const rRemainingMin = Math.max(0, Math.round((rDuration - rCurrentSec) / 60));
              const rThumb = rEp?.thumbnailUrl || rMedia.thumbnailUrl || "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=400&q=80";

              return (
                <div
                  key={item.id}
                  className="cine-resume-card"
                  onClick={() => handleResumeWatching(item)}
                >
                  <div className="cine-resume-thumb-wrap">
                    <img src={rThumb} alt={rTitle} loading="lazy" />
                    <div className="cine-resume-scrim" />
                    <div className="cine-resume-center-play">
                      <Play size={16} fill="#ffffff" color="#ffffff" />
                    </div>
                    <span className="cine-resume-pct-badge">{rProgress}%</span>
                    <button
                      className="cine-resume-delete-btn"
                      onClick={(e) => handleRemoveHistory(e, item.id)}
                      title="Tarixdan o'chirish"
                    >
                      <X size={12} />
                    </button>
                    {/* Glowing progress line */}
                    <div className="cine-resume-progress-track">
                      <div className="cine-resume-progress-bar" style={{ width: `${Math.max(4, rProgress)}%` }}>
                        <span className="cine-resume-glow-spark" />
                      </div>
                    </div>
                  </div>

                  <div className="cine-resume-info">
                    <div className="cine-resume-title-row">
                      <h4 className="cine-resume-title" title={rTitle}>{rTitle}</h4>
                      <span className={`cine-lang-tag ${rMedia.languageId === 3 ? 'ru' : 'en'}`}>
                        {rMedia.languageId === 3 ? 'RU' : 'EN'}
                      </span>
                    </div>
                    <div className="cine-resume-meta-row">
                      {rEpLabel && <span className="cine-ep-chip">{rEpLabel}</span>}
                      <span className="cine-sub-chip">💬 Subtitr</span>
                      <span className="cine-remaining-time">
                        <Clock size={11} /> {rRemainingMin > 0 ? `${rRemainingMin} daq qoldi` : 'Oz qoldi'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* 3. QUICK CONTROLS: TYPE FORMAT & CEFR LEVEL              */}
      {/* ======================================================== */}
      <section className="cine-filter-controls-row">
        {/* Type pills */}
        <div className="cine-type-pill-group">
          <button
            type="button"
            className={`cine-type-pill ${selectedMovieType === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedMovieType('all')}
          >
            <Sparkles size={14} />
            <span>Barchasi</span>
          </button>
          <button
            type="button"
            className={`cine-type-pill ${selectedMovieType === 'film' ? 'active' : ''}`}
            onClick={() => setSelectedMovieType('film')}
          >
            <Film size={14} />
            <span>Kinolar</span>
            <span className="type-pill-count">{filmCount}</span>
          </button>
          <button
            type="button"
            className={`cine-type-pill ${selectedMovieType === 'serial' ? 'active' : ''}`}
            onClick={() => setSelectedMovieType('serial')}
          >
            <Tv size={14} />
            <span>Seriallar</span>
            <span className="type-pill-count">{serialCount}</span>
          </button>
        </div>

        {/* Level pills */}
        <div className="cine-level-segment">
          <span className="cine-level-title">Daraja:</span>
          {['All', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(lvl => (
            <button
              key={lvl}
              type="button"
              className={`cine-level-chip ${selectedMovieLevel === lvl ? 'active' : ''} ${lvl !== 'All' ? getLevelColorClass(lvl) : ''}`}
              onClick={() => setSelectedMovieLevel(lvl)}
            >
              {lvl === 'All' ? 'Barchasi' : lvl}
            </button>
          ))}
        </div>

        {/* Clear filters button */}
        {hasActiveFilters && (
          <button
            type="button"
            className="cine-reset-filter-btn animate-fade-in"
            onClick={resetAllFilters}
            title="Barcha filtrlarni tozalash"
          >
            <RotateCcw size={13} />
            <span>Tozalash</span>
          </button>
        )}
      </section>

      {/* ======================================================== */}
      {/* 4. DEDICATED CATEGORIES / JANRLAR HUB (PROMINENT & EASY)  */}
      {/* ======================================================== */}
      <section className="cine-categories-section">
        <div className="cine-cat-header">
          <div className="cine-cat-header-left">
            <span className="cine-cat-icon">🏷️</span>
            <span className="cine-cat-heading">Janrlar va Kategoriyalar</span>
            <span className="cine-cat-counter">{activeCategories.length} ta</span>
          </div>

          {selectedCategoryObj && (
            <button
              type="button"
              className="cine-cat-selected-badge animate-fade-in"
              onClick={() => setSelectedMovieCategory('all')}
              title="Janr filtrini bekor qilish"
            >
              <span>{resolveCategoryIcon(selectedCategoryObj.name)} {selectedCategoryObj.name}</span>
              <X size={13} />
            </button>
          )}
        </div>

        <div className="cine-categories-shelf-rail">
          {/* All Genres chip */}
          <button
            type="button"
            className={`cine-cat-chip all-chip ${selectedMovieCategory === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedMovieCategory('all')}
          >
            <span className="cat-chip-icon">✨</span>
            <span className="cat-chip-text">Barcha janrlar</span>
            <span className="cat-chip-num">{movies.length}</span>
          </button>

          {/* Each Category chip */}
          {activeCategories.map((cat: any) => {
            const count = getCategoryCount(cat.id);
            const isSelected = String(selectedMovieCategory) === String(cat.id);
            const icon = resolveCategoryIcon(cat.name);

            return (
              <button
                key={cat.id}
                type="button"
                className={`cine-cat-chip ${isSelected ? 'active' : ''}`}
                onClick={() => setSelectedMovieCategory(prev => String(prev) === String(cat.id) ? 'all' : cat.id)}
              >
                <span className="cat-chip-icon">{icon}</span>
                <span className="cat-chip-text">{cat.name}</span>
                <span className="cat-chip-num">{count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 4. CINEMATIC SPOTLIGHT HERO (SHOWN ON DESKTOP IF HERO)    */}
      {/* ======================================================== */}
      {continueWatching.length === 0 && featuredHero && !movieSearch && (
        <section className="cine-featured-hero animate-fade-in">
          <div
            className="cine-featured-backdrop"
            style={{
              backgroundImage: `url(${featuredHero.thumbnailUrl || "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=1200&q=80"})`
            }}
          />
          <div className="cine-featured-gradient" />
          <div className="cine-featured-content">
            <div className="cine-featured-badges">
              <span className="cine-spotlight-spark">✨ TAVSIYA ETILGAN</span>
              <span className={`cine-lang-tag ${featuredHero.languageId === 3 ? 'ru' : 'en'}`}>
                {featuredHero.languageId === 3 ? '🇷🇺 Rus tili' : '🇬🇧 Ingliz tili'}
              </span>
              {featuredHero.level && (
                <span className={`cine-level-chip ${getLevelColorClass(featuredHero.level)}`}>
                  {featuredHero.level}
                </span>
              )}
              <span className="cine-type-tag">
                {featuredHero.isFilm ? '🎬 Film' : `📺 Serial (${featuredHero.episodeCount || 1} qism)`}
              </span>
            </div>

            <h2 className="cine-featured-title">{featuredHero.title}</h2>
            {featuredHero.description && (
              <p className="cine-featured-desc">{featuredHero.description}</p>
            )}

            <div className="cine-featured-actions">
              <button
                type="button"
                className="btn-cine-hero-watch"
                onClick={() => navigate(`/player/${featuredHero.id}`)}
              >
                <Play size={16} fill="#ffffff" color="#ffffff" />
                <span>Hoziroq tomosha qilish</span>
              </button>
              {isTeacher && (
                <span className="cine-teacher-hint">
                  💡 Ushbu kino dars mashg'ulotlari va yangi so'zlarni boyitish uchun juda mos keladi.
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* 5. MOVIE CATALOG SECTION HEADER                           */}
      {/* ======================================================== */}
      <div className="cine-catalog-header">
        <div className="cine-catalog-title-wrap">
          <h2 className="cine-catalog-title">
            {selectedMovieType === 'film' ? 'Kinofilmlar' : selectedMovieType === 'serial' ? 'Seriallar' : 'Katalog'}
          </h2>
          <span className="cine-catalog-total">
            {filteredMovies.length} ta video mavjud
          </span>
        </div>

        {isTeacher && (
          <div className="cine-teacher-badge">
            <span>👨‍🏫 O'qituvchi boshqaruvi</span>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 6. MAIN POSTER GRID (2:3 CINEMATIC POSTERS)               */}
      {/* ======================================================== */}
      {isLoadingMovies ? (
        <div className="cine-loading-container">
          <div className="cine-loading-spinner" />
          <p>Kinolar yuklanmoqda...</p>
        </div>
      ) : filteredMovies.length === 0 ? (
        <div className="cine-empty-container">
          <div className="cine-empty-icon">🍿</div>
          <h3 className="cine-empty-title">Kinolar topilmadi</h3>
          <p className="cine-empty-desc">
            Qidiruv so'zini yoki filtrlarni o'zgartirib ko'ring.
          </p>
          <button type="button" className="cine-empty-reset-btn" onClick={resetAllFilters}>
            Filtrlarni bekor qilish
          </button>
        </div>
      ) : (
        <div className="cine-poster-grid">
          {filteredMovies.map(movie => {
            const levelClass = getLevelColorClass(movie.level);
            const genreNames = Array.isArray(movie.categoryIds)
              ? movie.categoryIds.map((id: number) => categoryMap.get(id)).filter(Boolean).slice(0, 2).join(' • ')
              : '';

            return (
              <article
                key={movie.id}
                className="cine-poster-card"
                onClick={() => navigate(`/player/${movie.id}`)}
              >
                {/* 2:3 Poster Frame */}
                <div className="cine-poster-frame">
                  <img
                    src={movie.thumbnailUrl || "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=400&q=80"}
                    alt={movie.title}
                    loading="lazy"
                    className="cine-poster-img"
                  />

                  {/* Gradient vignettes */}
                  <div className="cine-poster-vignette-top" />
                  <div className="cine-poster-vignette-bottom" />

                  {/* Top Badges */}
                  <div className="cine-card-floating-badges">
                    <span className={`cine-lang-pill ${movie.languageId === 3 ? 'ru' : 'en'}`}>
                      {movie.languageId === 3 ? '🇷🇺 RU' : '🇬🇧 EN'}
                    </span>
                    {movie.level && (
                      <span className={`cine-level-badge ${levelClass}`}>
                        {movie.level}
                      </span>
                    )}
                  </div>

                  {/* Center Play Button on hover / tap */}
                  <div className="cine-card-hover-play">
                    <div className="cine-play-ring">
                      <Play size={20} fill="#ffffff" color="#ffffff" />
                    </div>
                  </div>

                  {/* Bottom Type / Duration badge */}
                  <div className="cine-card-bottom-pill">
                    <span className="cine-format-tag">
                      {movie.isFilm ? (
                        <>🎬 Film</>
                      ) : (
                        <>📺 {movie.episodeCount ? `${movie.episodeCount} qism` : 'Serial'}</>
                      )}
                    </span>
                    {movie.viewsCount > 0 && (
                      <span className="cine-views-tag">
                        <Eye size={11} /> {movie.viewsCount}
                      </span>
                    )}
                  </div>
                </div>

                {/* Poster Caption Info */}
                <div className="cine-poster-caption">
                  <h3 className="cine-card-title" title={movie.title}>
                    {movie.title}
                  </h3>
                  {genreNames && (
                    <p className="cine-card-genres">{genreNames}</p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
