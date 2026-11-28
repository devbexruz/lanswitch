'use client';

import React, { useState, useEffect, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, MediaItem, SubtitleItem, MediaChatMessage } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import WordPopup from '../../components/WordPopup';
import AddToPlaylistModal from '../../components/AddToPlaylistModal';
import YouTubeIcon from '../../components/YouTubeIcon';
import { 
  Play, 
  Pause, 
  ThumbsUp, 
  Share2, 
  ListPlus, 
  Sparkles, 
  Send, 
  Bot, 
  User as UserIcon, 
  Check, 
  Volume2,
  ChevronRight,
  Flame,
  MessageSquare
} from 'lucide-react';

function PlayerContent() {
  const searchParams = useSearchParams();
  const mediaId = searchParams.get('id') || searchParams.get('v') || '1';

  const { user, requireAuth } = useAuth();
  const [media, setMedia] = useState<MediaItem | null>(null);
  const [subtitles, setSubtitles] = useState<SubtitleItem[]>([]);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  // Likes & Follow
  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [subscribersCount, setSubscribersCount] = useState(0);

  // Tabs: 'subtitles' or 'ai_tutor'
  const [activeTab, setActiveTab] = useState<'subtitles' | 'ai_tutor'>('subtitles');

  // Word Popup
  const [selectedWord, setSelectedWord] = useState<string | null>(null);

  // Playlist modal
  const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState(false);

  // AI Chat
  const [chatMessages, setChatMessages] = useState<MediaChatMessage[]>([
    {
      role: 'AI',
      content: 'Salom! Men sizning video bo\'yicha shaxsiy repetitoringizman. Video davomida istalgan subtitr, grammatika yoki ibora bo\'yicha savol bering!'
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isAiThinking, setIsAiThinking] = useState(false);

  // Video element ref
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const activeSubRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mediaId) {
      loadMediaDetails(mediaId);
      loadSubtitles(mediaId);
    }
  }, [mediaId]);

  // Periodic watch history update
  useEffect(() => {
    if (!mediaId || currentTime <= 0) return;
    const timer = setTimeout(() => {
      api.saveWatchHistory({
        mediaId: Number(mediaId),
        lastPositionSeconds: Math.floor(currentTime)
      }).catch(() => {});
    }, 5000);

    return () => clearTimeout(timer);
  }, [currentTime, mediaId]);

  // YouTube Iframe message listener for time tracking
  useEffect(() => {
    if (!media?.youtubeId) return;

    const interval = setInterval(() => {
      if (iframeRef.current && iframeRef.current.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'listening', id: iframeRef.current.id }),
          '*'
        );
      }
    }, 1000);

    const handleMessage = (e: MessageEvent) => {
      try {
        const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (data && data.info && typeof data.info.currentTime === 'number') {
          setCurrentTime(data.info.currentTime);
        }
      } catch {}
    };

    window.addEventListener('message', handleMessage);
    return () => {
      clearInterval(interval);
      window.removeEventListener('message', handleMessage);
    };
  }, [media?.youtubeId]);

  // Auto scroll active subtitle into view
  useEffect(() => {
    if (activeSubRef.current) {
      activeSubRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }, [currentTime]);

  const loadMediaDetails = async (id: string | number) => {
    try {
      setIsLoading(true);
      const m = await api.getMedia(id);
      setMedia(m);
      setLikesCount(m.likesCount || 0);
      setIsLiked(Boolean(m.isLikedByCurrentUser));

      // Load creator profile if upload
      if (m.creatorUserId) {
        api.getUserProfile(m.creatorUserId).then(p => {
          setSubscribersCount(p.subscribersCount || 0);
        }).catch(() => {});
      }
    } catch (e) {
      console.warn('Failed to load media:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const loadSubtitles = async (id: string | number) => {
    try {
      const subs = await api.getSubtitles(id);
      setSubtitles(subs || []);
    } catch (e) {
      console.warn('Failed to load subtitles:', e);
    }
  };

  const handleLike = async () => {
    if (!user) {
      requireAuth(() => {});
      return;
    }
    if (!media) return;

    try {
      const res = await api.likeMedia(media.id);
      setIsLiked(res.isLiked);
      setLikesCount(res.likesCount);
    } catch (e) {
      console.error(e);
    }
  };

  const handleFollow = async () => {
    if (!user) {
      requireAuth(() => {});
      return;
    }
    if (!media?.creatorUserId) return;

    try {
      const res = await api.followUser(media.creatorUserId);
      setIsFollowing(res.isFollowing);
      setSubscribersCount(res.subscribersCount);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSeek = (seconds: number) => {
    setCurrentTime(seconds);
    if (videoRef.current) {
      videoRef.current.currentTime = seconds;
      videoRef.current.play();
    } else if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'seekTo', args: [seconds, true] }),
        '*'
      );
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isAiThinking || !media) return;

    const userMsg = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'User', content: userMsg }]);
    setIsAiThinking(true);

    try {
      const res = await api.sendMediaChat({
        mediaId: media.id,
        message: userMsg,
        currentTimeSeconds: Math.floor(currentTime)
      });
      setChatMessages(prev => [...prev, { role: 'AI', content: res.answer }]);
    } catch (err: any) {
      setChatMessages(prev => [
        ...prev,
        { role: 'AI', content: 'Kechirasiz, javob olishda xatolik yuz berdi: ' + (err.message || 'Tarmoq xatosi') }
      ]);
    } finally {
      setIsAiThinking(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const isYoutube = media?.sourceType === 'YouTube' || Boolean(media?.youtubeId);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Top Breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link href="/" className="hover:text-blue-600 transition">Asosiy</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-800 dark:text-slate-200 truncate max-w-md">
          {media?.title || 'Video Player'}
        </span>
      </div>

      {/* Main Grid: Player on Left (7 cols), Subtitles / AI on Right (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Video Area */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          
          {/* Video Container */}
          <div className="relative aspect-video w-full rounded-3xl overflow-hidden bg-black shadow-2xl border border-slate-200 dark:border-slate-800">
            {isYoutube && media?.youtubeId ? (
              <iframe
                ref={iframeRef}
                id="youtube-player-frame"
                className="w-full h-full border-0"
                src={`https://www.youtube.com/embed/${media.youtubeId}?enablejsapi=1&autoplay=1&modestbranding=1&rel=0`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : media?.videoUrl ? (
              <video
                ref={videoRef}
                src={media.videoUrl}
                controls
                autoPlay
                className="w-full h-full object-contain"
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-500 text-sm">
                Video manbasi topilmadi
              </div>
            )}
          </div>

          {/* Video Metadata Header */}
          <div className="space-y-3">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
              {media?.title}
            </h1>

            {/* Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              
              {/* Creator / Channel info */}
              <div className="flex items-center gap-3">
                {isYoutube ? (
                  <div className="w-11 h-11 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0 shadow-md">
                    <YouTubeIcon className="w-6 h-6 fill-current" />
                  </div>
                ) : (
                  <Link 
                    href={media?.creatorUserId ? `/profile?id=${media.creatorUserId}` : '#'}
                    className="w-11 h-11 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center shrink-0 overflow-hidden text-sm"
                  >
                    {media?.creatorAvatar ? (
                      <img src={media.creatorAvatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      (media?.creatorName || 'U').charAt(0).toUpperCase()
                    )}
                  </Link>
                )}

                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    {isYoutube ? 'YouTube Channel' : (media?.creatorName || 'Muallif')}
                    {isYoutube && (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-sm bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400">
                        OFFICIAL
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {isYoutube ? 'Erkin tahlil videosi' : `${subscribersCount} obunachilar`}
                  </p>
                </div>

                {!isYoutube && media?.creatorUserId && media.creatorUserId !== user?.id && (
                  <button
                    onClick={handleFollow}
                    className={`ml-2 px-4 py-1.5 rounded-full font-bold text-xs transition shadow-xs ${
                      isFollowing
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    }`}
                  >
                    {isFollowing ? 'Obunadasiz' : 'Obuna bo\'lish'}
                  </button>
                )}
              </div>

              {/* Action Buttons: Like, Share, Add to Playlist */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleLike}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full font-bold text-xs transition border ${
                    isLiked
                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                  <span>{likesCount}</span>
                </button>

                <button
                  onClick={() => setIsPlaylistModalOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full font-bold text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition"
                  title="Pleylistga qo'shish"
                >
                  <ListPlus className="w-4 h-4" />
                  <span className="hidden sm:inline">Pleylistga</span>
                </button>

                <button
                  onClick={() => {
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(window.location.href);
                      alert('Havola nusxalandi!');
                    }
                  }}
                  className="p-2 rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition"
                  title="Ulashish"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>

            </div>

            {/* Description box */}
            {media?.description && (
              <div className="p-4 rounded-2xl bg-slate-100/70 dark:bg-slate-800/50 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {media.description}
              </div>
            )}

            {/* Tag Pills */}
            {media?.tags && media.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {media.tags.map((t, i) => (
                  <Link
                    key={i}
                    href={`/search?q=${encodeURIComponent(t)}`}
                    className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 transition"
                  >
                    #{t}
                  </Link>
                ))}
              </div>
            )}

          </div>

        </div>

        {/* Right Sidebar: Subtitles Transcript & Gemini AI Tutor */}
        <div className="lg:col-span-5 xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xl flex flex-col h-[650px]">
          
          {/* Header tabs */}
          <div className="flex border-b border-slate-100 dark:border-slate-800 p-2 gap-2 bg-slate-50 dark:bg-slate-800/40">
            <button
              onClick={() => setActiveTab('subtitles')}
              className={`flex-1 py-2 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                activeTab === 'subtitles'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Subtitrlar ({subtitles.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('ai_tutor')}
              className={`flex-1 py-2 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                activeTab === 'ai_tutor'
                  ? 'bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>AI Repetitor</span>
            </button>
          </div>

          {/* Subtitles Tab */}
          {activeTab === 'subtitles' && (
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 divide-y divide-slate-100 dark:divide-slate-800/60">
              {subtitles.length === 0 ? (
                <div className="text-center py-20 space-y-2 text-slate-400">
                  <p className="text-sm font-semibold">Subtitrlar hali yuklanmadi</p>
                  <p className="text-xs">Ushbu video uchun subtitrlar tahlil qilinmoqda...</p>
                </div>
              ) : (
                subtitles.map((s) => {
                  const isActive = s.startTimeSeconds <= currentTime && currentTime <= s.endTimeSeconds;
                  const words = s.text.split(' ');

                  return (
                    <div
                      key={s.id}
                      ref={isActive ? activeSubRef : null}
                      className={`pt-2.5 p-3 rounded-2xl transition cursor-pointer ${
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-950/40 border-l-4 border-blue-600 pl-3'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-1">
                        <button
                          onClick={() => handleSeek(s.startTimeSeconds)}
                          className="hover:text-blue-600 flex items-center gap-1"
                        >
                          <Play className="w-2.5 h-2.5 fill-current" />
                          <span>{formatTime(s.startTimeSeconds)}</span>
                        </button>
                        {isActive && (
                          <span className="text-blue-600 text-[10px] uppercase tracking-wider font-extrabold">
                            Hozirgi gap
                          </span>
                        )}
                      </div>

                      {/* Clickable words */}
                      <p className={`text-sm leading-relaxed ${isActive ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                        {words.map((w, wIdx) => (
                          <span
                            key={wIdx}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedWord(w);
                            }}
                            className="inline-block hover:text-blue-600 hover:bg-blue-100/60 dark:hover:bg-blue-900/50 rounded-sm px-0.5 transition cursor-pointer"
                            title="Tarjimasini ko'rish"
                          >
                            {w}{' '}
                          </span>
                        ))}
                      </p>

                      {/* Translation preview if available */}
                      {s.translation && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 italic">
                          {s.translation}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Gemini AI Tutor Tab */}
          {activeTab === 'ai_tutor' && (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex gap-2.5 ${msg.role === 'User' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'AI' && (
                      <div className="w-7 h-7 rounded-xl bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0 text-xs">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}
                    <div
                      className={`p-3 rounded-2xl text-xs sm:text-sm max-w-[85%] leading-relaxed ${
                        msg.role === 'User'
                          ? 'bg-blue-600 text-white rounded-br-none'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-none'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}

                {isAiThinking && (
                  <div className="flex gap-2.5 items-center text-xs text-purple-600 dark:text-purple-400 animate-pulse">
                    <Bot className="w-4 h-4" />
                    <span>AI tahlil qilmoqda...</span>
                  </div>
                )}
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendChat} className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Videodagi grammatika yoki so'z haqida so'rang..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 px-3.5 py-2 text-xs sm:text-sm rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button
                  type="submit"
                  disabled={isAiThinking || !chatInput.trim()}
                  className="w-8 h-8 rounded-full bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center transition disabled:opacity-50 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

        </div>

      </div>

      {/* Word Popup Modal */}
      <WordPopup
        word={selectedWord}
        onClose={() => setSelectedWord(null)}
      />

      {/* Add To Playlist Modal */}
      <AddToPlaylistModal
        mediaId={media?.id || null}
        isOpen={isPlaylistModalOpen}
        onClose={() => setIsPlaylistModalOpen(false)}
      />

    </div>
  );
}

export default function PlayerPage() {
  return (
    <React.Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">Video yuklanmoqda...</div>}>
      <PlayerContent />
    </React.Suspense>
  );
}
