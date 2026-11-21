import React, { useState, useEffect } from 'react';
import './MoviesPage.css';
import { useLanguage } from '../context/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatSecondsToMMSS } from '../utils/timeUtils';

const MoviesPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [movies, setMovies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLevels, setSelectedLevels] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [continueWatching, setContinueWatching] = useState<any[]>([]);
  const { setLearningLanguage } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [selectedType, setSelectedType] = useState<'all' | 'film' | 'serial'>('all');
  const [movieLangFilter, setMovieLangFilter] = useState<'all' | 'en' | 'ru'>(() => {
    try {
      const saved = localStorage.getItem('lanswitch_movie_lang_filter');
      if (saved === 'all' || saved === 'en' || saved === 'ru') return saved;
      const appLang = localStorage.getItem('lanswitch_learning_lang');
      if (appLang === 'ru') return 'ru';
    } catch {}
    return 'all';
  });

  const getCategoryIcon = (name: string): string => {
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

  const handleLanguageChange = (lang: 'all' | 'en' | 'ru') => {
    setMovieLangFilter(lang);
    try {
      localStorage.setItem('lanswitch_movie_lang_filter', lang);
    } catch {}
    if (lang === 'en' || lang === 'ru') {
      setLearningLanguage(lang);
    }
  };

  const fetchContinueWatching = async () => {
    if (!user) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/watchhistory/continue-watching/${user.id}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setContinueWatching(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Error fetching continue watching", err);
    }
  };

  const handleRemoveHistory = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/watchhistory/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setContinueWatching(prev => prev.filter(item => item.id !== id));
      }
    } catch (err) {
      console.error("Error removing from history", err);
    }
  };

  const handleResumeWatching = (item: any, fromBeginning: boolean = false) => {
    let url = `/player/${item.mediaId}`;
    const params = new URLSearchParams();
    if (item.episodeId) {
      params.set('episodeId', String(item.episodeId));
    }
    const targetTime = fromBeginning ? 0 : (item.currentTimeSeconds || 0);
    if (targetTime > 0) {
      params.set('time', String(targetTime));
    }
    const query = params.toString();
    if (query) {
      url += `?${query}`;
    }
    navigate(url);
  };

  const fetchMovies = async () => {
    try {
      const res = await fetch('/api/media');
      if (res.ok) setMovies(await res.json());
    } catch (err) {
      console.error("Error fetching movies", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/media/categories');
      if (res.ok) setCategories(await res.json());
    } catch (err) {
      console.error("Error fetching categories", err);
    }
  };

  useEffect(() => {
    fetchMovies();
    fetchCategories();
  }, []);

  useEffect(() => {
    if (user?.id) {
      fetchContinueWatching();
    } else {
      setContinueWatching([]);
    }
  }, [user?.id]);

  let currentMovies = movies.filter(m => {
    // Language filter
    if (movieLangFilter === 'ru' && m.languageId !== 3) return false;
    if (movieLangFilter === 'en' && m.languageId === 3) return false;

    // Type filter
    if (selectedType === 'film' && !m.isFilm) return false;
    if (selectedType === 'serial' && m.isFilm) return false;

    // Level filter
    if (selectedLevels.length > 0 && !selectedLevels.includes(m.level)) return false;

    // Categories filter
    if (selectedCategories.length > 0) {
      if (!m.categoryIds || !selectedCategories.some((cid: number) => m.categoryIds.includes(cid))) {
        return false;
      }
    }

    return true;
  });

  const toggleLevel = (level: string) => {
    setSelectedLevels(prev => prev.includes(level) ? prev.filter(l => l !== level) : [...prev, level]);
  };

  const toggleCategory = (id: number) => {
    setSelectedCategories(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    await fetch('/api/media/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newCategoryName.trim() })
    });
    setNewCategoryName('');
    fetchCategories();
  };

  const handleUpdateCategory = async () => {
    if (!editingCategory || !editingCategory.name.trim()) return;
    await fetch(`/api/media/categories/${editingCategory.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editingCategory.name })
    });
    setEditingCategory(null);
    fetchCategories();
  };

  const handleDeleteCategory = async (id: number) => {
    if (!window.confirm("Bu janrni o'chirishga ishonchingiz komilmi?")) return;
    await fetch(`/api/media/categories/${id}`, { method: 'DELETE' });
    fetchCategories();
    setSelectedCategories(prev => prev.filter(c => c !== id));
  };

  if (loading) {
    return <div className="movies-page flex-center"><h3>Yuklanmoqda...</h3></div>;
  }

  const availableLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  return (
    <div className="movies-page animate-fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="page-title">Kinolar Katalogi</h1>
          <p className="page-subtitle">O'zingizga mos kino va seriallarni subtitrlar bilan tomosha qiling</p>
        </div>

        {/* Kino tili tanlash (Barchasi / Inglizcha / Ruscha) */}
        <div style={{
          display: 'flex',
          background: 'rgba(255, 255, 255, 0.08)',
          padding: '4px',
          borderRadius: '14px',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          gap: '4px'
        }}>
          <button
            onClick={() => handleLanguageChange('all')}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              border: 'none',
              background: movieLangFilter === 'all' ? '#6366f1' : 'transparent',
              color: '#fff',
              fontWeight: 800,
              fontSize: '13px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s'
            }}
          >
            <span>🌐</span> Barcha tillar
          </button>
          <button
            onClick={() => handleLanguageChange('en')}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              border: 'none',
              background: movieLangFilter === 'en' ? '#6366f1' : 'transparent',
              color: '#fff',
              fontWeight: 800,
              fontSize: '13px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s'
            }}
          >
            <span>🇬🇧</span> Inglizcha ({movies.filter(m => m.languageId !== 3).length})
          </button>
          <button
            onClick={() => handleLanguageChange('ru')}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              border: 'none',
              background: movieLangFilter === 'ru' ? '#6366f1' : 'transparent',
              color: '#fff',
              fontWeight: 800,
              fontSize: '13px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s'
            }}
          >
            <span>🇷🇺</span> Ruscha ({movies.filter(m => m.languageId === 3).length})
          </button>
        </div>
      </div>

      {/* ========================================================================== */}
      {/* EXCITING CONTINUE WATCHING (SPOTLIGHT HERO + QUEUE CAROUSEL)               */}
      {/* ========================================================================== */}
      {continueWatching.length > 0 && (() => {
        const spotlight = continueWatching[0];
        const sMedia = spotlight.media || {};
        const sEp = spotlight.episode;
        const sDuration = spotlight.durationSeconds || ((sEp?.durationalMinutes || sMedia.durationalMinutes || 0) * 60);
        const sCurrentSec = spotlight.currentTimeSeconds || 0;
        const sProgress = spotlight.progressPercentage ?? (sDuration > 0 ? Math.min(100, Math.round((sCurrentSec / sDuration) * 100)) : 0);
        const sTitle = sMedia.title || "Kino";
        const sEpLabel = sEp ? `${sEp.episodeNumber}-qism: ${sEp.title || ''}` : null;
        const sRemaining = Math.max(0, Math.round((sDuration - sCurrentSec) / 60));
        const queueList = continueWatching.slice(1);

        return (
          <section className="continue-watching-section animate-slide-up">
            <div className="continue-watching-header">
              <div className="continue-title-group">
                <span className="continue-eyebrow">
                  <span className="pulse-dot"></span> TOMOSHANI DAVOM ETTIRISH
                </span>
                <h2 className="continue-main-title">
                  <span className="continue-icon">🔥</span> Siz to'xtagan joydan davom eting
                </h2>
              </div>
              <div className="continue-counter-pill">
                <span>⚡️ {continueWatching.length} ta kino jarayonda</span>
              </div>
            </div>

            {/* UNIFIED 2-COLUMN DESKTOP GRID (SPOTLIGHT HERO + QUEUE PANEL) */}
            <div className={`continue-unified-grid ${queueList.length > 0 ? 'has-queue' : ''}`}>
              {/* 1. SPOTLIGHT HERO CARD */}
              <div className="continue-spotlight-card">
                <div 
                  className="continue-spotlight-backdrop" 
                  style={{ 
                    backgroundImage: `url(${sEp?.thumbnailUrl || sMedia.thumbnailUrl || "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=800&q=80"})` 
                  }} 
                />
                <div className="continue-spotlight-overlay" />

                <div className="continue-spotlight-content">
                  {/* Poster */}
                  <div className="continue-spotlight-poster" onClick={() => handleResumeWatching(spotlight)}>
                    <img
                      src={sEp?.thumbnailUrl || sMedia.thumbnailUrl || "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=400&q=80"}
                      alt={sTitle}
                    />
                    <div className="continue-spotlight-play-badge">
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="6 4 20 12 6 20 6 4" />
                      </svg>
                    </div>
                    <div className="continue-spotlight-pct">{sProgress}%</div>
                  </div>

                  {/* Details */}
                  <div className="continue-spotlight-info">
                    <div className="continue-spotlight-tags">
                      <span className="continue-hero-status-pill">
                        🔥 Eng oxirgi ko'rilgan
                      </span>
                      <span className={`continue-type-pill ${sMedia.isFilm ? 'type-film' : 'type-serial'}`}>
                        {sMedia.isFilm ? '🎬 KINO' : (sEp ? `📺 ${sEp.episodeNumber}-QISM` : '📺 SERIAL')}
                      </span>
                      <span className="continue-lang-pill">
                        {sMedia.languageId === 3 ? '🇷🇺 Rus tili' : '🇬🇧 Ingliz tili'}
                      </span>
                      {sMedia.level && (
                        <span className="continue-level-pill">
                          ⚡️ {sMedia.level}
                        </span>
                      )}
                    </div>

                    <h3 className="continue-spotlight-title" onClick={() => handleResumeWatching(spotlight)}>
                      {sTitle}
                    </h3>
                    {sEpLabel && (
                      <div className="continue-spotlight-ep">{sEpLabel}</div>
                    )}

                    {/* Progress bar with glowing head */}
                    <div className="continue-spotlight-progress-wrap">
                      <div className="continue-spotlight-progress-track">
                        <div 
                          className="continue-spotlight-progress-bar"
                          style={{ width: `${Math.max(4, sProgress)}%` }}
                        >
                          <span className="continue-spotlight-glow-head"></span>
                        </div>
                      </div>
                      <div className="continue-spotlight-time-row">
                        <span className="continue-spotlight-time">
                          ⏱️ {formatSecondsToMMSS(sCurrentSec)} / {sDuration > 0 ? formatSecondsToMMSS(sDuration) : '--:--'}
                        </span>
                        <span className="continue-spotlight-remaining">
                          {sRemaining > 0 ? `⏳ ${sRemaining} daqiqa qoldi` : 'Oz qoldi'}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="continue-spotlight-actions">
                      <button
                        className="btn-continue-resume"
                        onClick={() => handleResumeWatching(spotlight)}
                      >
                        <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                          <polygon points="6 4 20 12 6 20 6 4" />
                        </svg>
                        <span>Davom ettirish ({formatSecondsToMMSS(sCurrentSec)} dan)</span>
                      </button>

                      <button
                        className="btn-continue-restart"
                        onClick={() => handleResumeWatching(spotlight, true)}
                        title="Boshidan boshlash"
                      >
                        <span>🔄 Boshidan ko'rish</span>
                      </button>

                      <button
                        className="btn-continue-dismiss"
                        onClick={(e) => handleRemoveHistory(e, spotlight.id)}
                        title="Tarixdan o'chirish"
                      >
                        <span>✕ O'chirish</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. QUEUE PANEL (SIDEBAR ON DESKTOP, LIST ON MOBILE) */}
              {queueList.length > 0 && (
                <div className="continue-queue-panel">
                  <div className="continue-queue-header">
                    <span className="continue-queue-heading">
                      <span>📋</span> Navbatdagilar
                    </span>
                    <span className="continue-queue-badge">{queueList.length} ta</span>
                  </div>
                  <div className="continue-queue-list">
                    {queueList.map((item: any, qIdx: number) => {
                      const qMedia = item.media || {};
                      const qEp = item.episode;
                      const qDuration = item.durationSeconds || ((qEp?.durationalMinutes || qMedia.durationalMinutes || 0) * 60);
                      const qCurrentSec = item.currentTimeSeconds || 0;
                      const qProgress = item.progressPercentage ?? (qDuration > 0 ? Math.min(100, Math.round((qCurrentSec / qDuration) * 100)) : 0);
                      const qTitle = qMedia.title || "Kino";
                      const qEpLabel = qEp ? `${qEp.episodeNumber}-qism` : null;
                      const qRemaining = Math.max(0, Math.round((qDuration - qCurrentSec) / 60));

                      return (
                        <div
                          key={item.id}
                          className="continue-queue-item"
                          onClick={() => handleResumeWatching(item)}
                          title={`${qTitle} - davom ettirish`}
                        >
                          <div className="continue-queue-item-thumb">
                            <img
                              src={qEp?.thumbnailUrl || qMedia.thumbnailUrl || "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=400&q=80"}
                              alt={qTitle}
                              loading="lazy"
                            />
                            <div className="continue-queue-item-play-overlay">
                              <svg viewBox="0 0 24 24" fill="currentColor">
                                <polygon points="6 4 20 12 6 20 6 4" />
                              </svg>
                            </div>
                            <div className="continue-queue-item-mini-progress">
                              <div
                                className="continue-queue-item-mini-fill"
                                style={{ width: `${Math.max(4, qProgress)}%` }}
                              />
                            </div>
                          </div>

                          <div className="continue-queue-item-info">
                            <div className="continue-queue-item-title">
                              #{qIdx + 2} {qTitle}
                            </div>
                            <div className="continue-queue-item-meta">
                              {qEpLabel && <span>{qEpLabel} •</span>}
                              <span className="continue-queue-item-remaining">
                                {qRemaining > 0 ? `⏳ ${qRemaining} daq` : 'Oz qoldi'}
                              </span>
                              <span>• {qProgress}%</span>
                              <span style={{ fontSize: '10px', opacity: 0.85 }}>
                                {qMedia.languageId === 3 ? '🇷🇺 RU' : '🇬🇧 EN'}
                              </span>
                            </div>
                          </div>

                          <div className="continue-queue-item-actions">
                            <button
                              className="continue-queue-item-btn-play"
                              onClick={(e) => { e.stopPropagation(); handleResumeWatching(item); }}
                              title="Davom ettirish"
                            >
                              <svg viewBox="0 0 24 24" fill="currentColor" width="13" height="13">
                                <polygon points="6 4 20 12 6 20 6 4" />
                              </svg>
                            </button>
                            <button
                              className="continue-queue-item-btn-remove"
                              onClick={(e) => handleRemoveHistory(e, item.id)}
                              title="Tarixdan o'chirish"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {/* ========================================================================== */}
      {/* CATEGORY & GENRE CHIPS BAR (HORIZONTAL SCROLL)                             */}
      {/* ========================================================================== */}
      <div className="category-chips-bar">
        {/* All Categories Chip */}
        <button
          className={`category-chip ${selectedCategories.length === 0 && selectedType === 'all' ? 'active' : ''}`}
          onClick={() => {
            setSelectedCategories([]);
            setSelectedType('all');
          }}
        >
          <span>🌟 Barchasi</span>
          <span className="category-chip-count">{movies.length}</span>
        </button>

        {/* Type: Film Chip */}
        <button
          className={`category-chip ${selectedType === 'film' ? 'active' : ''}`}
          onClick={() => setSelectedType(prev => prev === 'film' ? 'all' : 'film')}
        >
          <span>🎬 Faqat Kinolar</span>
          <span className="category-chip-count">{movies.filter(m => m.isFilm).length}</span>
        </button>

        {/* Type: Serial Chip */}
        <button
          className={`category-chip ${selectedType === 'serial' ? 'active' : ''}`}
          onClick={() => setSelectedType(prev => prev === 'serial' ? 'all' : 'serial')}
        >
          <span>📺 Seriallar</span>
          <span className="category-chip-count">{movies.filter(m => !m.isFilm).length}</span>
        </button>

        {/* Genres Chips */}
        {categories.map(cat => {
          const isCatActive = selectedCategories.includes(cat.id);
          const icon = getCategoryIcon(cat.name);
          const catCount = movies.filter(m => Array.isArray(m.categoryIds) && m.categoryIds.includes(cat.id)).length;
          return (
            <button
              key={cat.id}
              className={`category-chip ${isCatActive ? 'active' : ''}`}
              onClick={() => toggleCategory(cat.id)}
            >
              <span>{icon} {cat.name}</span>
              {catCount > 0 && <span className="category-chip-count">{catCount}</span>}
            </button>
          );
        })}
      </div>

      <div className="movies-layout">
        {/* Filters Sidebar */}
        <aside className="filters-sidebar glass-panel">
          <h3>Filtrlar</h3>

          <div className="filter-group">
            <h4>Daraja</h4>
            <div className="level-tags">
              {availableLevels.map(lvl => (
                <button
                  key={lvl}
                  className={`level-tag ${selectedLevels.includes(lvl) ? 'active' : ''}`}
                  onClick={() => toggleLevel(lvl)}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h4 style={{ margin: 0 }}>Janrlar</h4>
              {/* <button
                onClick={() => setShowCategoryModal(true)}
                style={{
                  background: 'rgba(99,102,241,0.2)',
                  border: '1px solid rgba(99,102,241,0.5)',
                  color: '#a5b4fc',
                  borderRadius: '8px',
                  padding: '3px 10px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 600
                }}
              >
                + Boshqarish
              </button> */}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {categories.length === 0 && (
                <p style={{ opacity: 0.5, fontSize: '13px' }}>Janrlar yo'q</p>
              )}
              {categories.map(cat => (
                <label key={cat.id} className="checkbox-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(cat.id)}
                    onChange={() => toggleCategory(cat.id)}
                    style={{ accentColor: '#6366f1' }}
                  />
                  {cat.name}
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Movies Grid */}
        <div className="movies-content">
          <div className="movies-tabs">
            <button className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>Barchasi</button>
            <button className={`tab-btn ${activeTab === 'trending' ? 'active' : ''}`} onClick={() => setActiveTab('trending')}>Ommabop</button>
            <button className={`tab-btn ${activeTab === 'new' ? 'active' : ''}`} onClick={() => setActiveTab('new')}>Yangi qo'shilganlar</button>
          </div>

          <div className="movies-grid">
            {currentMovies.map((movie: any) => (
              <div key={movie.id} className="movie-card-vertical" onClick={() => navigate(`/player/${movie.id}`)} style={{ cursor: 'pointer' }}>
                <div className="movie-poster">
                  <img src={movie.thumbnailUrl || "https://ui-avatars.com/api/?name=Movie"} alt={movie.title} />
                  <div className="movie-badges">
                    <span className={`language-badge-small en-badge`} style={{ textShadow: '0 1px 3px rgba(0,0,0,0.8)', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))' }}>
                      {movie.languageId === 2 ? '🇬🇧 EN' : (movie.languageId === 3 ? '🇷🇺 RU' : 'UZ')}
                    </span>
                    <span className="level-badge">{movie.level}</span>
                    <span className="type-badge" style={{
                      backgroundColor: movie.isFilm ? 'var(--accent-primary)' : '#8b5cf6',
                      color: 'white',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      marginLeft: '6px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
                    }}>
                      {movie.isFilm ? 'KINO' : 'SERIAL'}
                    </span>
                  </div>
                  <div className="play-overlay">
                    <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: '40px', height: '40px' }}>
                      <circle cx="12" cy="12" r="10" fill="rgba(0,0,0,0.5)"></circle>
                      <polygon points="10 8 16 12 10 16 10 8" fill="white"></polygon>
                    </svg>
                  </div>
                </div>
                <div className="movie-info">
                  <h4 className="movie-title">{movie.title}</h4>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="movie-genre" style={{ color: 'var(--text-secondary)' }}>
                      {movie.isFilm
                        ? (movie.durationalMinutes ? movie.durationalMinutes + ' daqiqa' : '')
                        : (movie.episodeCount ? movie.episodeCount + ' ta qism' : 'Qismlar')}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      👁 {(movie.viewsCount || 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Category Management Modal */}
      {showCategoryModal && (
        <div className="modal-overlay" onClick={() => setShowCategoryModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: '480px', maxWidth: '90vw' }}>
            <div className="modal-header">
              <h2>Janrlarni boshqarish</h2>
              <button className="icon-btn" onClick={() => setShowCategoryModal(false)}>✕</button>
            </div>
            <div className="modal-body" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Add new */}
              <div style={{ display: 'flex', gap: '10px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Yangi janr nomi..."
                  value={newCategoryName}
                  onChange={e => setNewCategoryName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddCategory()}
                  style={{ flex: 1 }}
                />
                <button className="btn btn-primary" onClick={handleAddCategory} disabled={!newCategoryName.trim()}>
                  Qo'shish
                </button>
              </div>

              {/* List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '360px', overflowY: 'auto' }}>
                {categories.map(cat => (
                  <div key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: 'rgba(255,255,255,0.06)', borderRadius: '10px' }}>
                    {editingCategory?.id === cat.id ? (
                      <>
                        <input
                          type="text"
                          className="form-control"
                          value={editingCategory.name}
                          onChange={e => setEditingCategory({ ...editingCategory, name: e.target.value })}
                          style={{ flex: 1 }}
                          autoFocus
                        />
                        <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '13px' }} onClick={handleUpdateCategory}>Saqlash</button>
                        <button className="btn btn-outline-light" style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => setEditingCategory(null)}>Bekor</button>
                      </>
                    ) : (
                      <>
                        <span style={{ flex: 1, fontWeight: 500 }}>{cat.name}</span>
                        <button
                          onClick={() => setEditingCategory({ ...cat })}
                          style={{ background: 'rgba(99,102,241,0.2)', border: 'none', color: '#a5b4fc', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer', fontSize: '13px' }}
                        >
                          Tahrir
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(cat.id)}
                          style={{ background: 'rgba(239,68,68,0.2)', border: 'none', color: '#f87171', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer', fontSize: '13px' }}
                        >
                          O'chir
                        </button>
                      </>
                    )}
                  </div>
                ))}
                {categories.length === 0 && (
                  <p style={{ textAlign: 'center', opacity: 0.5 }}>Hali janrlar yo'q</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MoviesPage;
