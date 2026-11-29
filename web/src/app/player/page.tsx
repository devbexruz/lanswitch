'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import { api, MediaItem, SubtitleItem, MediaChatMessage, PlaylistDto } from '../../utils/api';
import { formatSecondsToMMSS } from '../../utils/timeUtils';
import { useAuth } from '../../context/AuthContext';
import WordPopup from '../../components/WordPopup';
import AddToPlaylistModal from '../../components/AddToPlaylistModal';
import YouTubeIcon from '../../components/YouTubeIcon';
import ErrorScreen from '../../components/ErrorScreen';
import SubscriptionPlansModal from '../../components/SubscriptionPlansModal';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  RotateCw, 
  Volume2, 
  VolumeX, 
  Maximize2, 
  Sparkles, 
  Send, 
  Bot, 
  ArrowLeft, 
  ChevronLeft, 
  ChevronRight, 
  BookOpen, 
  ThumbsUp, 
  Share2, 
  ListPlus, 
  X, 
  Check, 
  MessageSquare,
  Flame,
  Film,
  Subtitles,
  HelpCircle,
  Copy,
  Tv,
  GraduationCap,
  Layers,
  Crown,
  Eye,
  EyeOff
} from 'lucide-react';

const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function PlayerContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Extract identifier (token or id) from pathname (/video/<token>) or searchParams
  const mediaId = useMemo(() => {
    if (pathname) {
      const parts = pathname.split('/').filter(Boolean);
      if ((parts[0] === 'video' || parts[0] === 'player') && parts[1] && parts[1] !== '_') {
        return parts[1];
      }
    }
    return searchParams.get('token') || searchParams.get('id') || searchParams.get('v') || '1';
  }, [pathname, searchParams]);

  const { user, requireAuth } = useAuth();
  const [media, setMedia] = useState<MediaItem | null>(null);
  const [subtitles, setSubtitles] = useState<SubtitleItem[]>([]);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showSubtitlesOnVideo, setShowSubtitlesOnVideo] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubtitlesLoading, setIsSubtitlesLoading] = useState(false);

  // Selected subtitle index for focused analysis
  const [selectedSubtitleIndex, setSelectedSubtitleIndex] = useState<number>(0);
  const [isUserBrowsingSubs, setIsUserBrowsingSubs] = useState(false);
  const browsingTimerRef = useRef<any>(null);

  // Fullscreen and right-side subtitle drawer state (v1.0 style)
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFullscreenDrawerOpen, setIsFullscreenDrawerOpen] = useState(true);
  const [initialStartSec, setInitialStartSec] = useState<number>(0);

  // Likes & Social state
  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isCopiedShare, setIsCopiedShare] = useState(false);

  // Word translation modal
  const [selectedWord, setSelectedWord] = useState<string | null>(null);

  // Free Sentence Translations & Dialogues View
  const [sentenceTranslations, setSentenceTranslations] = useState<Record<number, string>>({});
  const [isTranslatingSub, setIsTranslatingSub] = useState(false);
  const [showDialogueTranslations, setShowDialogueTranslations] = useState(true);

  // Subscription / Premium Plans Modal
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);

  // Add to playlist modal
  const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState(false);

  // AI Tutor Modal state
  const [showAiTutorModal, setShowAiTutorModal] = useState(false);
  const [aiModalTab, setAiModalTab] = useState<'analysis' | 'chat'>('analysis');
  const [isAnalyzingSub, setIsAnalyzingSub] = useState(false);

  // AI Chat state
  const [chatMessages, setChatMessages] = useState<MediaChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Playlist / Serial & Episode State
  const [currentPlaylist, setCurrentPlaylist] = useState<PlaylistDto | null>(null);
  const [isEpisodesOpen, setIsEpisodesOpen] = useState(false);
  const [rightColumnTab, setRightColumnTab] = useState<'subtitles' | 'playlist'>('subtitles');

  // Element refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const transcriptScrollRef = useRef<HTMLDivElement | null>(null);
  const activeTranscriptItemRef = useRef<HTMLDivElement | null>(null);

  // Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFs = Boolean(
        document.fullscreenElement &&
        (document.fullscreenElement === playerContainerRef.current || playerContainerRef.current?.contains(document.fullscreenElement))
      );
      setIsFullscreen(isFs);
      if (isFs) {
        setIsFullscreenDrawerOpen(true);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      playerContainerRef.current.requestFullscreen().catch(() => {});
    }
  };

  // Load Media details, subtitles, and chat history
  useEffect(() => {
    if (mediaId) {
      loadMediaDetails(mediaId);
      loadSubtitles(mediaId);
      loadChatHistory(mediaId);
    }
  }, [mediaId]);

  const loadMediaDetails = async (id: string | number) => {
    try {
      setIsLoading(true);
      const m = await api.getMedia(id);
      setMedia(m);
      setLikesCount(m.likesCount || 0);
      setIsLiked(Boolean(m.isLikedByCurrentUser));
      if (m.durationalMinutes) {
        setDuration(m.durationalMinutes * 60);
      }

      // Check watch history to resume playback
      try {
        const prog = await api.getMediaProgress(m.id);
        if (prog && prog.currentTimeSeconds > 3) {
          const startSec = Math.floor(prog.currentTimeSeconds);
          setInitialStartSec(startSec);
          setCurrentTime(startSec);
        }
      } catch {}

      // If media belongs to a serial, tutorial or playlist, fetch full playlist items
      if (m.playlists && m.playlists.length > 0) {
        try {
          const pl = await api.getPlaylist(m.playlists[0].playlistId);
          setCurrentPlaylist(pl);
        } catch {
          setCurrentPlaylist(null);
        }
      } else {
        setCurrentPlaylist(null);
      }
    } catch (e) {
      console.warn('Failed to load media:', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Playlist items and current episode index calculation
  const playlistItems = useMemo(() => currentPlaylist?.items || [], [currentPlaylist]);
  const currentItemIdx = useMemo(() => {
    if (!playlistItems.length || !media) return -1;
    return playlistItems.findIndex(it => it.mediaId === media.id || (media.token && it.media?.token === media.token));
  }, [playlistItems, media]);

  const prevEpisode = currentItemIdx > 0 ? playlistItems[currentItemIdx - 1] : null;
  const nextEpisode = currentItemIdx >= 0 && currentItemIdx < playlistItems.length - 1 ? playlistItems[currentItemIdx + 1] : null;

  const loadSubtitles = async (id: string | number, retryCount = 0) => {
    try {
      setIsSubtitlesLoading(true);
      const subs = await api.getSubtitles(id);
      if (subs && subs.length > 0) {
        // Strictly sort by startTimeSeconds ascending so dialogues are ordered chronologically
        const sorted = [...subs].sort((a, b) => a.startTimeSeconds - b.startTimeSeconds);
        setSubtitles(sorted);
        setIsSubtitlesLoading(false);
      } else {
        setSubtitles([]);
        // If empty on first request and it is a YouTube video, retry after 5s while Gemini transcribes
        if (retryCount < 2) {
          setTimeout(() => {
            loadSubtitles(id, retryCount + 1);
          }, 5000);
        } else {
          setIsSubtitlesLoading(false);
        }
      }
    } catch (e) {
      console.warn('Failed to load subtitles:', e);
      setIsSubtitlesLoading(false);
    }
  };


  const loadChatHistory = async (id: string | number) => {
    try {
      const history = await api.getMediaChatHistory(id);
      if (history && history.length > 0) {
        setChatMessages(history);
      } else {
        setChatMessages([
          {
            role: 'AI',
            content: "Salom! Men sizning video bo'yicha shaxsiy repetitoringizman. Video davomidagi istalgan subtitr, grammatika yoki ibora bo'yicha savol bering!"
          }
        ]);
      }
    } catch {
      // Ignored if unauthenticated
    }
  };

  // Find active subtitle matching currentTime
  const activeSub = useMemo(() => {
    if (!subtitles || subtitles.length === 0) return null;
    return subtitles.find(
      s => currentTime >= s.startTimeSeconds && currentTime <= Math.max(s.endTimeSeconds, s.startTimeSeconds + 2.5)
    ) || null;
  }, [subtitles, currentTime]);

  const activeSubtitleIndex = useMemo(() => {
    if (!activeSub) return -1;
    return subtitles.findIndex(s => s.id === activeSub.id);
  }, [activeSub, subtitles]);

  // Sync selected subtitle with playback unless user manually browsed
  useEffect(() => {
    if (activeSubtitleIndex !== -1 && !isUserBrowsingSubs) {
      setSelectedSubtitleIndex(activeSubtitleIndex);
    }
  }, [activeSubtitleIndex, isUserBrowsingSubs]);

  // Track scroll position to show floating subtitle card when video is out of view
  const [isScrolledPastVideo, setIsScrolledPastVideo] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (playerContainerRef.current) {
        const rect = playerContainerRef.current.getBoundingClientRect();
        setIsScrolledPastVideo(rect.bottom < 80);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Current focused subtitle for analysis
  const currentSub = subtitles[selectedSubtitleIndex] || (subtitles.length > 0 ? subtitles[0] : null);

  // Extract concise translation & grammar summary from pre-generated aiAnalysis or sentenceTranslations cache
  const summaryData = useMemo(() => {
    if (!currentSub) {
      return { translation: null, grammarNote: null, fullAnalysis: null };
    }

    const cachedTranslation = (currentSub.id && sentenceTranslations[currentSub.id]) || currentSub.translation || null;

    if (!currentSub.gaps || currentSub.gaps.length === 0) {
      return { translation: cachedTranslation, grammarNote: null, fullAnalysis: null };
    }

    const firstGap = currentSub.gaps[0];
    const raw = firstGap.aiAnalysis || '';
    if (!raw.trim()) {
      return { translation: cachedTranslation, grammarNote: null, fullAnalysis: null };
    }

    // Extract translation
    let translation = cachedTranslation;
    if (!translation) {
      const transMatch = raw.match(/Tarjima:\s*["“]?([^"”\n]+)["”]?/i) 
        || raw.match(/["“]([^"”]+)["”]\s+degan\s+ma'noni/i)
        || raw.match(/["“]([^"”]+)["”]/);
      translation = transMatch ? transMatch[1].trim() : (currentSub.translation || null);
    }

    // Extract grammar note
    const grammarMatch = raw.match(/Grammatik\s+tahlil:\s*([\s\S]+?)(?=\n\n|$)/i);
    let grammarNote = grammarMatch ? grammarMatch[1].trim() : null;

    if (!grammarNote) {
      const paragraphs = raw.split(/\n\s*\n/).filter(p => p.trim().length > 0);
      grammarNote = paragraphs.find(p => !p.startsWith('Tarjima:') && !p.startsWith('Ma\'nosi:')) || paragraphs[0] || null;
    }

    return {
      translation,
      grammarNote,
      fullAnalysis: raw
    };
  }, [currentSub, sentenceTranslations]);

  // Free auto-translate for focused subtitle
  useEffect(() => {
    if (!currentSub || !currentSub.text) return;
    if (currentSub.translation || sentenceTranslations[currentSub.id]) return;

    let isMounted = true;
    const fetchFreeTranslation = async () => {
      try {
        setIsTranslatingSub(true);
        const res = await api.translateSentence(currentSub.text);
        if (isMounted && res?.translation) {
          setSentenceTranslations(prev => ({
            ...prev,
            [currentSub.id]: res.translation
          }));
        }
      } catch (err) {
        console.warn('Free sentence translation failed:', err);
      } finally {
        if (isMounted) setIsTranslatingSub(false);
      }
    };

    fetchFreeTranslation();
    return () => { isMounted = false; };
  }, [currentSub?.id, currentSub?.text]);

  // Sentence Words with individual translations
  const sentenceWords = useMemo(() => {
    if (!currentSub) return [];
    if (currentSub.words && currentSub.words.length > 0) {
      return currentSub.words.map((w, idx) => ({
        id: w.id || idx,
        text: w.text,
        translation: w.translation
      }));
    }
    // Fallback: tokenize words from text
    return currentSub.text
      .split(' ')
      .map(w => w.replace(/[.,/#!$%^&*;:{}=\-_`~()?"'’]/g, '').trim())
      .filter(w => w.length > 0)
      .map((w, idx) => ({ id: idx, text: w, translation: undefined }));
  }, [currentSub]);

  // YouTube Iframe PostMessage & YT.Player Time Listener
  useEffect(() => {
    if (!media?.youtubeId) return;

    // Dynamically inject YouTube Iframe API if not loaded
    if (typeof window !== 'undefined' && !(window as any).YT) {
      const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
      }
    }

    let isSubscribed = true;

    const setupYtPlayer = () => {
      if (!isSubscribed) return;
      if ((window as any).YT && (window as any).YT.Player) {
        try {
          if (!ytPlayerRef.current) {
            ytPlayerRef.current = new (window as any).YT.Player('youtube-player-iframe', {
              playerVars: {
                cc_load_policy: 0,
                iv_load_policy: 3,
                rel: 0,
                playsinline: 1,
                autoplay: 1
              },
              events: {
                onReady: (event: any) => {
                  try {
                    // Automatically turn off YouTube native captions so only our interactive subtitles display
                    event.target.unloadModule('captions');
                    event.target.setOption('captions', 'track', {});
                    event.target.setOption('cc', 'track', {});
                    if (initialStartSec > 0) {
                      event.target.seekTo(initialStartSec, true);
                    }
                    event.target.playVideo();
                  } catch (e) {}
                },
                onStateChange: (event: any) => {
                  if (!isSubscribed) return;
                  try {
                    event.target.unloadModule('captions');
                  } catch (e) {}
                  // 1 = PLAYING, 2 = PAUSED, 0 = ENDED
                  setIsPlaying(event.data === 1);
                  if (event.data === 1 && ytPlayerRef.current?.getDuration) {
                    const d = ytPlayerRef.current.getDuration();
                    if (d > 0) setDuration(d);
                  }
                }
              }
            });
          }
        } catch (e) {
          // YT.Player might already be initialized or waiting for DOM
        }
      }
    };

    if ((window as any).YT && (window as any).YT.Player) {
      setupYtPlayer();
    } else {
      const prevHandler = (window as any).onYouTubeIframeAPIReady;
      (window as any).onYouTubeIframeAPIReady = () => {
        if (typeof prevHandler === 'function') prevHandler();
        setupYtPlayer();
      };
    }

    // High frequency interval (every 250ms) to read playback time and enforce custom subtitles
    const interval = setInterval(() => {
      if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
        try {
          const t = ytPlayerRef.current.getCurrentTime();
          if (typeof t === 'number' && !isNaN(t) && t >= 0) {
            setCurrentTime(t);
          }
          const d = ytPlayerRef.current.getDuration?.();
          if (typeof d === 'number' && d > 0) {
            setDuration(d);
          }
          // Enforce turning off YouTube native captions
          ytPlayerRef.current.unloadModule?.('captions');
        } catch {}
      } else if (iframeRef.current && iframeRef.current.contentWindow) {
        // Fallback postMessage handshake
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'listening', id: iframeRef.current.id }),
          '*'
        );
      }
    }, 250);


    const handleMessage = (e: MessageEvent) => {
      try {
        const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (data && data.info) {
          if (typeof data.info.currentTime === 'number') {
            setCurrentTime(data.info.currentTime);
          }
          if (typeof data.info.duration === 'number' && data.info.duration > 0) {
            setDuration(data.info.duration);
          }
          if (typeof data.info.playerState === 'number') {
            setIsPlaying(data.info.playerState === 1);
          }
        }
      } catch {}
    };

    window.addEventListener('message', handleMessage);
    return () => {
      isSubscribed = false;
      clearInterval(interval);
      window.removeEventListener('message', handleMessage);
      try {
        if (ytPlayerRef.current?.destroy) {
          ytPlayerRef.current.destroy();
        }
      } catch {}
      ytPlayerRef.current = null;
    };
  }, [media?.youtubeId, initialStartSec]);

  // Periodic Watch History save (saves to localStorage & backend every 6s)
  useEffect(() => {
    const targetMediaId = media?.id || (mediaId && !isNaN(Number(mediaId)) ? Number(mediaId) : null);
    if (!targetMediaId || currentTime <= 2) return;
    const timer = setTimeout(() => {
      api.saveWatchHistory({
        mediaId: targetMediaId,
        lastPositionSeconds: Math.floor(currentTime)
      }).catch(() => {});
    }, 6000);

    return () => clearTimeout(timer);
  }, [currentTime, media?.id, mediaId]);

  // Video seeking helper (Works for YouTube and HTML5 Video)
  const seekTo = (seconds: number) => {
    const target = Math.max(0, Math.min(seconds, duration || 999999));
    setCurrentTime(target);

    if (media?.youtubeId) {
      if (ytPlayerRef.current && typeof ytPlayerRef.current.seekTo === 'function') {
        ytPlayerRef.current.seekTo(target, true);
      } else if (iframeRef.current && iframeRef.current.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'seekTo', args: [target, true] }),
          '*'
        );
      }
    } else if (videoRef.current) {
      videoRef.current.currentTime = target;
    }
  };

  // Play / Pause toggle
  const togglePlay = () => {
    if (media?.youtubeId) {
      if (ytPlayerRef.current) {
        if (isPlaying) {
          ytPlayerRef.current.pauseVideo?.();
          setIsPlaying(false);
        } else {
          ytPlayerRef.current.playVideo?.();
          setIsPlaying(true);
        }
      } else if (iframeRef.current && iframeRef.current.contentWindow) {
        const cmd = isPlaying ? 'pauseVideo' : 'playVideo';
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: cmd, args: [] }),
          '*'
        );
        setIsPlaying(!isPlaying);
      }
    } else if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  // Change playback speed
  const changeSpeed = (speed: number) => {
    setPlaybackSpeed(speed);
    if (media?.youtubeId) {
      if (ytPlayerRef.current && typeof ytPlayerRef.current.setPlaybackRate === 'function') {
        ytPlayerRef.current.setPlaybackRate(speed);
      } else if (iframeRef.current && iframeRef.current.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [speed] }),
          '*'
        );
      }
    } else if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  };


  // Subtitle select by user
  const handleSelectSubtitle = (index: number) => {
    if (index < 0 || index >= subtitles.length) return;
    setSelectedSubtitleIndex(index);
    setIsUserBrowsingSubs(true);

    if (browsingTimerRef.current) clearTimeout(browsingTimerRef.current);
    browsingTimerRef.current = setTimeout(() => {
      setIsUserBrowsingSubs(false);
    }, 15000);
  };

  // Replay specific subtitle snippet
  const handleReplaySubtitle = (sub: SubtitleItem) => {
    seekTo(sub.startTimeSeconds);
    if (!isPlaying) togglePlay();
  };

  // Trigger on-demand AI analysis if gaps don't exist yet
  const handleTriggerAiAnalysis = async (subId: number) => {
    if (isAnalyzingSub) return;
    try {
      setIsAnalyzingSub(true);
      const res = await api.analyzeSubtitle(subId);
      if (res && res.gaps) {
        setSubtitles(prev => prev.map(s => s.id === subId ? {
          ...s,
          gaps: res.gaps,
          words: res.words || s.words
        } : s));
      }
    } catch (e) {
      console.error('Failed to analyze subtitle:', e);
    } finally {
      setIsAnalyzingSub(false);
    }
  };

  // Open AI Tutor modal
  const handleOpenAiTutor = (subIndex?: number) => {
    if (typeof subIndex === 'number') {
      setSelectedSubtitleIndex(subIndex);
    }
    // Pause video
    if (isPlaying) togglePlay();

    const targetSub = typeof subIndex === 'number' ? subtitles[subIndex] : currentSub;
    if (targetSub && (!targetSub.gaps || targetSub.gaps.length === 0)) {
      handleTriggerAiAnalysis(targetSub.id);
    }

    setShowAiTutorModal(true);
    setAiModalTab('analysis');
  };

  // Send message in AI Tutor chat
  const handleSendChatMessage = async (msgOverride?: string) => {
    const text = (msgOverride || chatInput).trim();
    if (!text || isAiThinking || !media) return;

    if (!user) {
      requireAuth(() => {});
      return;
    }

    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'User', content: text }]);
    setIsAiThinking(true);

    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);

    try {
      const res = await api.sendMediaChat({
        mediaId: media.id,
        subtitleId: currentSub?.id,
        message: text
      });

      const reply = res.response || "Javob topilmadi.";
      setChatMessages(prev => [...prev, { role: 'AI', content: reply }]);
    } catch (err: any) {
      setChatMessages(prev => [...prev, {
        role: 'AI',
        content: err.message || "Kechirasiz, sun'iy intellekt bilan bog'lanishda xatolik yuz berdi."
      }]);
    } finally {
      setIsAiThinking(false);
      setTimeout(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  };

  // Handle Like/Dislike reaction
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

  // Share link
  const handleShare = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      const shareUrl = media?.token ? `${window.location.origin}/video/${media.token}` : window.location.href;
      navigator.clipboard.writeText(shareUrl);
      setIsCopiedShare(true);
      setTimeout(() => setIsCopiedShare(false), 2000);
    }
  };

  if (!isLoading && !media) {
    return (
      <ErrorScreen
        statusCode={404}
        title="Video topilmadi"
        message="Kechirasiz, siz murojaat qilgan video mavjud emas, o'chirilgan yoki video tokeni noto'g'ri kiritilgan."
        actionText="Barcha videolarni ko'rish"
        actionHref="/"
      />
    );
  }

  return (
    <div className="w-full max-w-[1720px] mx-auto p-2 sm:p-4 lg:p-6 space-y-4">
      
      {/* =========================================================================
          Main Grid: Video + Controls (Left) and Subtitle Analysis (Right)
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        
        {/* Left Column (Video Player + Media Info) */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Series / Playlist Ribbon Bar */}
          {currentPlaylist && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white rounded-2xl border border-white/10 shadow-lg">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                  currentPlaylist.type === 'Serial' ? 'bg-purple-600 text-white' :
                  currentPlaylist.type === 'Tutorial' ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white'
                }`}>
                  {currentPlaylist.type}
                </span>

                <Link
                  href={`/playlists/detail?id=${currentPlaylist.id}`}
                  className="font-bold text-xs sm:text-sm text-white hover:text-blue-300 transition truncate max-w-xs sm:max-w-md"
                >
                  {currentPlaylist.title}
                </Link>

                {currentItemIdx >= 0 && (
                  <span className="text-[11px] font-semibold text-slate-300 shrink-0">
                    • {currentItemIdx + 1}-qism ({playlistItems.length} tadan)
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {prevEpisode && (
                  <Link
                    href={`/video/${prevEpisode.media?.token || prevEpisode.mediaId}`}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition"
                    title={`Oldingi qism: ${prevEpisode.media?.title || ''}`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Oldingi qism</span>
                  </Link>
                )}

                {nextEpisode && (
                  <Link
                    href={`/video/${nextEpisode.media?.token || nextEpisode.mediaId}`}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition shadow-md"
                    title={`Keyingi qism: ${nextEpisode.media?.title || ''}`}
                  >
                    <span>Keyingi qism</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                )}

                <button
                  onClick={() => setIsEpisodesOpen(!isEpisodesOpen)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-bold text-xs transition border ${
                    isEpisodesOpen
                      ? 'bg-white text-slate-900 border-white shadow-xs'
                      : 'bg-white/5 hover:bg-white/15 text-slate-200 border-white/20'
                  }`}
                  title="Barcha qismlar ro'yxatini ko'rish"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Qismlar ({playlistItems.length})</span>
                </button>
              </div>
            </div>
          )}

          {/* Expandable Episodes Drawer / Grid */}
          {currentPlaylist && isEpisodesOpen && playlistItems.length > 0 && (
            <div className="p-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Tv className="w-4 h-4 text-blue-600" />
                  <span>{currentPlaylist.title} - Barcha qismlar ({playlistItems.length})</span>
                </h3>
                <button
                  onClick={() => setIsEpisodesOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[380px] overflow-y-auto pr-1">
                {playlistItems.map((item, idx) => {
                  const m = item.media;
                  if (!m) return null;
                  const isCurrent = item.mediaId === media?.id || (media?.token && m.token === media?.token);
                  const thumb = m.thumbnailUrl || (m.youtubeId ? `https://i.ytimg.com/vi/${m.youtubeId}/hqdefault.jpg` : '/placeholder_video.png');

                  return (
                    <Link
                      key={item.id}
                      href={`/video/${m.token || m.id}`}
                      className={`group relative rounded-2xl overflow-hidden border p-2 flex flex-col transition ${
                        isCurrent
                          ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 ring-2 ring-blue-600/30 shadow-md'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 hover:border-blue-400'
                      }`}
                    >
                      <div className="relative aspect-video rounded-xl overflow-hidden bg-black shrink-0">
                        <img src={thumb} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                        <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-xs text-[10px] font-black text-white">
                          #{idx + 1}
                        </div>
                        {isCurrent && (
                          <div className="absolute inset-0 bg-blue-600/60 backdrop-blur-xs flex items-center justify-center text-white text-xs font-bold gap-1">
                            <Play className="w-4 h-4 fill-white animate-pulse" />
                            <span>Ijro</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-2 min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600 transition">
                          {m.title}
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                          <span>{item.orderIndex}-qism</span>
                          <span>{formatSecondsToMMSS(m.durationSeconds || 0)}</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Video Container with Overlaid Subtitles */}
          <div 
            ref={playerContainerRef}
            className={`relative w-full ${isFullscreen ? 'h-full' : 'aspect-video rounded-3xl'} overflow-hidden bg-black shadow-2xl border border-slate-200/40 dark:border-slate-800 flex flex-col justify-center items-center`}
          >
            {media?.sourceType === 'YouTube' && media?.youtubeId ? (
              <iframe
                ref={iframeRef}
                id="youtube-player-iframe"
                src={`https://www.youtube-nocookie.com/embed/${media.youtubeId}?enablejsapi=1&origin=${typeof window !== 'undefined' ? window.location.origin : ''}&rel=0&playsinline=1&autoplay=1&mute=0&cc_load_policy=0&iv_load_policy=3&controls=1&hl=en${initialStartSec > 0 ? `&start=${initialStartSec}` : ''}`}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : media?.videoUrl ? (
              <video
                ref={videoRef}
                src={media.videoUrl}
                className="w-full h-full object-contain"
                autoPlay
                playsInline
                onLoadedMetadata={(e) => {
                  setDuration(e.currentTarget.duration);
                  if (initialStartSec > 0) {
                    e.currentTarget.currentTime = initialStartSec;
                  }
                  e.currentTarget.play().catch(() => {});
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              />
            ) : (
              <div className="text-center text-slate-400 p-8 space-y-2">
                <Film className="w-12 h-12 mx-auto text-slate-600" />
                <p className="text-sm">Video manbasi topilmadi</p>
              </div>
            )}

            {/* Fullscreen Floating Controls (Top Right) */}
            {isFullscreen && (
              <div className="absolute top-4 right-4 z-40 flex items-center gap-2 pointer-events-auto">
                <button
                  onClick={() => setIsFullscreenDrawerOpen(!isFullscreenDrawerOpen)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition backdrop-blur-md border ${
                    isFullscreenDrawerOpen
                      ? 'bg-blue-600 text-white border-blue-500 shadow-lg'
                      : 'bg-black/70 hover:bg-black/90 text-white border-white/20'
                  }`}
                  title="Subtitrlar panelini ochish/yopish"
                >
                  <Subtitles className="w-3.5 h-3.5" />
                  <span>{isFullscreenDrawerOpen ? "Subtitrni yopish" : "Subtitr & Tahlil"}</span>
                </button>

                <button
                  onClick={toggleFullscreen}
                  className="p-2 rounded-full bg-black/70 hover:bg-black/90 text-white border border-white/20 transition shadow-lg"
                  title="To'liq ekrandan chiqish"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Floating Interactive Subtitle Overlay on Video (Compact Bottom Bar) */}
            {showSubtitlesOnVideo && activeSub && (!isFullscreen || !isFullscreenDrawerOpen) && (
              <div className="absolute bottom-4 sm:bottom-6 inset-x-3 sm:inset-x-8 max-w-xl sm:max-w-2xl mx-auto z-30 pointer-events-none flex justify-center animate-fadeIn">
                <div className="pointer-events-auto bg-black/85 backdrop-blur-md rounded-xl px-4 py-2 border border-white/10 shadow-2xl flex items-center justify-between gap-3 max-w-full">
                  <div className="flex-1 text-center text-xs sm:text-sm md:text-base font-semibold text-white leading-relaxed line-clamp-2">
                    {activeSub.text.split(' ').map((word, i) => (
                      <span
                        key={i}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedWord(word);
                        }}
                        className="cursor-pointer hover:text-amber-300 hover:underline transition-colors px-0.5 inline-block"
                        title="Tarjimasi va talaffuzi uchun bosing"
                      >
                        {word}{' '}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isFullscreen) {
                        setIsFullscreenDrawerOpen(true);
                      } else {
                        handleOpenAiTutor(activeSubtitleIndex);
                      }
                    }}
                    className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-[11px] font-bold shadow-md transition"
                    title="AI bilan gap tahlili"
                  >
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span className="hidden sm:inline">AI Tahlil</span>
                  </button>
                </div>
              </div>
            )}

            {/* Sliding Subtitle Drawer on Right in Fullscreen (v1.0 style) */}
            {isFullscreen && isFullscreenDrawerOpen && (
              <div className="absolute top-0 right-0 bottom-0 w-80 sm:w-96 bg-slate-950/95 backdrop-blur-2xl border-l border-white/10 z-40 flex flex-col p-4 text-white shadow-2xl pointer-events-auto animate-fadeIn">
                {/* Drawer Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <Subtitles className="w-4 h-4 text-blue-400" />
                    <span className="font-bold text-sm">Subtitr & Tahlil</span>
                    <span className="text-[10px] bg-blue-600/40 text-blue-300 px-2 py-0.5 rounded-full font-mono">
                      {currentSub ? `${selectedSubtitleIndex + 1}/${subtitles.length}` : '0/0'}
                    </span>
                  </div>
                  <button
                    onClick={() => setIsFullscreenDrawerOpen(false)}
                    className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition"
                    title="Yopish"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Drawer Body */}
                <div className="flex-1 overflow-y-auto space-y-3 no-scrollbar pr-0.5">
                  {/* Current Subtitle Box */}
                  <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      <span>Joriy Gap (so'zni bosing)</span>
                      {currentSub && (
                        <span className="font-mono text-blue-400">{formatSecondsToMMSS(currentSub.startTimeSeconds)}</span>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm font-semibold leading-relaxed">
                      {currentSub ? (
                        currentSub.text.split(' ').map((w, idx) => (
                          <span
                            key={idx}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedWord(w);
                            }}
                            className="cursor-pointer hover:text-amber-300 hover:underline transition-colors px-0.5 inline-block"
                            title="Tarjima uchun bosing"
                          >
                            {w}{' '}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-400 italic">Subtitr mavjud emas</span>
                      )}
                    </p>

                    {/* Uzbek Translation */}
                    {(summaryData.translation || isTranslatingSub) && (
                      <div className="pt-2 border-t border-white/10 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400">
                          <span>🇺🇿 O'zbekcha Tarjima</span>
                          <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-black">BEPUL</span>
                        </div>
                        {isTranslatingSub ? (
                          <span className="text-xs text-slate-400 italic animate-pulse">Tarjima qilinmoqda...</span>
                        ) : (
                          <p className="text-xs text-emerald-200 font-medium">«{summaryData.translation}»</p>
                        )}
                      </div>
                    )}

                    {/* Grammar note if available */}
                    {summaryData.grammarNote && (
                      <div className="pt-2 border-t border-white/10 text-[11px] text-slate-300">
                        <span className="text-amber-400 font-bold block mb-0.5">Grammatika:</span>
                        <p className="line-clamp-4">{summaryData.grammarNote}</p>
                      </div>
                    )}
                  </div>

                  {/* All Dialogues List */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
                      <span>Barcha dialoglar ({subtitles.length}):</span>
                      <span className="text-[10px] text-emerald-400">✓ Bepul</span>
                    </div>

                    <div className="space-y-1 max-h-[340px] overflow-y-auto no-scrollbar">
                      {subtitles.map((sub, idx) => {
                        const isActive = activeSubtitleIndex === idx;
                        const isSelected = selectedSubtitleIndex === idx;

                        return (
                          <div
                            key={sub.id}
                            onClick={() => {
                              handleSelectSubtitle(idx);
                              seekTo(sub.startTimeSeconds);
                            }}
                            className={`p-2 rounded-xl text-xs transition cursor-pointer flex items-start gap-2 ${
                              isActive
                                ? 'bg-blue-600/30 border-l-2 border-blue-400 text-white font-semibold'
                                : isSelected
                                ? 'bg-white/10 text-white'
                                : 'bg-white/5 hover:bg-white/10 text-slate-300'
                            }`}
                          >
                            <span className="font-mono text-[10px] text-blue-400 shrink-0 mt-0.5">
                              {formatSecondsToMMSS(sub.startTimeSeconds)}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="line-clamp-2">{sub.text}</p>
                              {(sub.translation || sentenceTranslations[sub.id]) && (
                                <p className="text-[10px] text-emerald-400 truncate mt-0.5">
                                  {sub.translation || sentenceTranslations[sub.id]}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Word Translation Popup mounted inside fullscreen element */}
            <WordPopup word={selectedWord} onClose={() => setSelectedWord(null)} />
          </div>

          {/* Player Quick Controls Toolbar (Seek 10s, Speed, Subtitle Toggle, Fullscreen) */}
          <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            {/* Play/Pause & Seek Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={togglePlay}
                className="w-9 h-9 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition shadow-xs"
                title={isPlaying ? "To'xtatish" : "Ijro etish"}
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
              </button>

              <button
                onClick={() => seekTo(currentTime - 10)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition"
                title="10 soniya orqaga"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>-10s</span>
              </button>

              <button
                onClick={() => seekTo(currentTime + 10)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition"
                title="10 soniya oldinga"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>+10s</span>
              </button>

              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 font-mono ml-2">
                {formatSecondsToMMSS(currentTime)} / {formatSecondsToMMSS(duration)}
              </span>
            </div>

            {/* Right: Subtitle switch & Speed pills & Fullscreen */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSubtitlesOnVideo(!showSubtitlesOnVideo)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition ${
                  showSubtitlesOnVideo
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                }`}
                title="Videodagi subtitrni yoqish / o'chirish"
              >
                <Subtitles className="w-3.5 h-3.5" />
                <span>Subtitr</span>
              </button>

              {/* Speed Pills */}
              <div className="flex items-center p-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">
                {PLAYBACK_SPEEDS.map((sp) => (
                  <button
                    key={sp}
                    onClick={() => changeSpeed(sp)}
                    className={`px-2 py-1 rounded-full transition ${
                      playbackSpeed === sp
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>

              {/* Fullscreen Button */}
              <button
                onClick={toggleFullscreen}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition"
                title="To'liq ekran (Fullscreen)"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">To'liq ekran</span>
              </button>
            </div>
          </div>

          {/* Video Metadata & Action Bar (Views, Likes, Share, Playlist) */}
          <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight">
                  {media?.title}
                </h2>
                <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 font-medium">
                  <span>{(media?.viewsCount || 0).toLocaleString()} ko'rildi</span>
                  <span>•</span>
                  <span>{subtitles.length} ta gap tahlili</span>
                </div>
              </div>

              {/* Reaction Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleLike}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full font-bold text-xs sm:text-sm transition ${
                    isLiked
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                  title="Videoga like bosish"
                >
                  <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                  <span>{likesCount}</span>
                </button>

                <button
                  onClick={handleShare}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm transition"
                  title="Havolani ulashish"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{isCopiedShare ? 'Nusxalandi! ✓' : 'Ulashish'}</span>
                </button>

                <button
                  onClick={() => setIsPlaylistModalOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm transition"
                  title="Pleylistga qo'shish"
                >
                  <ListPlus className="w-4 h-4" />
                  <span className="hidden sm:inline">Pleylist</span>
                </button>
              </div>
            </div>

            {/* Description */}
            {media?.description && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <p className="whitespace-pre-line">{media.description}</p>
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Subtitles / Episodes Queue */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-4 lg:self-start lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto no-scrollbar">
          
          {/* YouTube-Style Filter / Tab Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setRightColumnTab('subtitles')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
                rightColumnTab === 'subtitles'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Subtitles className="w-3.5 h-3.5" />
              <span>Subtitr & Tahlil</span>
            </button>

            {currentPlaylist && (
              <button
                onClick={() => setRightColumnTab('playlist')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
                  rightColumnTab === 'playlist'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Tv className="w-3.5 h-3.5" />
                <span>Qismlar ({playlistItems.length})</span>
              </button>
            )}

            <button
              onClick={() => handleOpenAiTutor()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:opacity-90 transition whitespace-nowrap shadow-xs ml-auto"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>AI Chat</span>
            </button>
          </div>

          {/* Playlist Episodes Queue (Shown when playlist tab selected) */}
          {rightColumnTab === 'playlist' && currentPlaylist && (
            <div className="space-y-2 animate-fadeIn">
              <div className="p-3.5 bg-gradient-to-r from-slate-900 to-blue-950 text-white rounded-2xl flex items-center justify-between shadow-md">
                <div>
                  <h3 className="font-extrabold text-sm">{currentPlaylist.title}</h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">{currentPlaylist.type} • {playlistItems.length} ta qism</p>
                </div>
                <Link
                  href={`/playlists/detail?id=${currentPlaylist.id}`}
                  className="text-xs text-blue-400 hover:text-blue-300 font-bold hover:underline"
                >
                  To'plam ➔
                </Link>
              </div>

              <div className="space-y-2 max-h-[calc(100vh-14rem)] overflow-y-auto no-scrollbar pr-0.5">
                {playlistItems.map((item, idx) => {
                  const m = item.media;
                  if (!m) return null;
                  const isCurrent = item.mediaId === media?.id || (media?.token && m.token === media?.token);
                  const thumb = m.thumbnailUrl || (m.youtubeId ? `https://i.ytimg.com/vi/${m.youtubeId}/hqdefault.jpg` : '/placeholder_video.png');

                  return (
                    <Link
                      key={item.id}
                      href={`/video/${m.token || m.id}`}
                      className={`group flex items-center gap-3 p-2.5 rounded-2xl border transition ${
                        isCurrent
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-600/30 shadow-md'
                          : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400'
                      }`}
                    >
                      <div className="relative w-28 sm:w-32 aspect-video rounded-xl overflow-hidden bg-black shrink-0">
                        <img src={thumb} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                        <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-sm bg-black/80 text-[10px] font-mono font-bold text-white">
                          {formatSecondsToMMSS(m.durationSeconds || 0)}
                        </div>
                        {isCurrent && (
                          <div className="absolute inset-0 bg-blue-600/60 backdrop-blur-xs flex items-center justify-center text-white text-xs font-bold gap-1">
                            <Play className="w-3.5 h-3.5 fill-white animate-pulse" />
                            <span>Ijro</span>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className={`text-xs font-bold leading-snug line-clamp-2 ${isCurrent ? 'text-blue-600 dark:text-blue-400' : 'text-slate-900 dark:text-white group-hover:text-blue-600'}`}>
                          {item.orderIndex}-qism. {m.title}
                        </h4>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
                          {m.level && <span className="text-amber-500 font-bold">{m.level}</span>}
                          <span>•</span>
                          <span>{m.viewsCount || 0} ko'rildi</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Subtitles Tab Content */}
          {rightColumnTab === 'subtitles' && (
            <>
              {/* Main Focus Card ("Jonli Tahlil - Subtitrlar") */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
                
                {/* Header: Counter, Replay, Prev/Next */}
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 text-xs font-black">
                  {currentSub ? `${selectedSubtitleIndex + 1} / ${subtitles.length}` : 'Subtitr'}
                </span>
                {currentSub && (
                  <span className="text-[11px] font-mono text-slate-400">
                    {formatSecondsToMMSS(currentSub.startTimeSeconds)}
                  </span>
                )}
              </div>

              {/* Prev / Play Segment / Next */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleSelectSubtitle(selectedSubtitleIndex - 1)}
                  disabled={selectedSubtitleIndex <= 0}
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 transition"
                  title="Oldingi gap"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {currentSub && (
                  <button
                    onClick={() => handleReplaySubtitle(currentSub)}
                    className="flex items-center gap-1 px-3 py-1 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs"
                    title="Ushbu gapni qayta tinglash"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Tinglash</span>
                  </button>
                )}

                <button
                  onClick={() => handleSelectSubtitle(selectedSubtitleIndex + 1)}
                  disabled={selectedSubtitleIndex >= subtitles.length - 1}
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 transition"
                  title="Keyingi gap"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Clickable English Sentence */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 block mb-1">
                Inglizcha Matn (So'zni bosing):
              </span>
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                {currentSub ? (
                  currentSub.text.split(' ').map((w, idx) => (
                    <span
                      key={idx}
                      onClick={() => setSelectedWord(w)}
                      className="cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors px-0.5 inline-block"
                      title="Tarjimasi va talaffuzini ko'rish"
                    >
                      {w}{' '}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-400 italic">Subtitr yuklanmoqda...</span>
                )}
              </p>
            </div>

            {/* Qisqacha Mazmun: O'zbekcha Tarjima (100% BEPUL) & Grammatika */}
            {(summaryData.translation || summaryData.grammarNote || isTranslatingSub) && (
              <div className="space-y-2 p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-300">
                    <span className="text-base leading-none">🇺🇿</span>
                    <span>O'zbekcha Tarjima</span>
                    <span className="text-[10px] bg-emerald-500 text-white font-black px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                      BEPUL
                    </span>
                  </div>
                  {isTranslatingSub && (
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium animate-pulse">
                      Tarjima qilinmoqda...
                    </span>
                  )}
                </div>
                {summaryData.translation && (
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">
                    «{summaryData.translation}»
                  </p>
                )}
                {summaryData.grammarNote && (
                  <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1.5 border-t border-emerald-200/50 dark:border-emerald-900/40">
                    <span className="text-base leading-none">🎯</span>
                    <div className="leading-relaxed">
                      <ReactMarkdown>{summaryData.grammarNote}</ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Gapdagi So'zlar (Sentence Words Grid) */}
            {sentenceWords.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span>🔤</span> Gapdagi so'zlar:
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    ✓ Bepul tarjima
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto no-scrollbar">
                  {sentenceWords.map((sw, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedWord(sw.text)}
                      className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/40 hover:text-blue-600 dark:hover:text-blue-400 transition"
                      title="Tarjimasi va talaffuzini eshitish"
                    >
                      <span>{sw.text}</span>
                      {sw.translation && (
                        <span className="text-[10px] text-blue-600 dark:text-blue-400 font-normal">
                          ({sw.translation})
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Launch AI Tutor Button (PREMIUM) */}
            <div className="space-y-1.5 pt-1">
              <button
                onClick={() => handleOpenAiTutor()}
                className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:opacity-95 text-white transition shadow-md group relative overflow-hidden"
              >
                <div className="flex items-center gap-2 font-bold text-xs sm:text-sm">
                  <Sparkles className="w-4 h-4 text-amber-300 animate-spin group-hover:rotate-180 transition-transform duration-500" />
                  <span>AI Ustoz Bilan Tahlil</span>
                  <span className="text-[10px] bg-amber-400 text-slate-900 font-black px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs flex items-center gap-1">
                    <Crown className="w-3 h-3" />
                    <span>PREMIUM</span>
                  </span>
                </div>
                <span className="text-xs bg-white/20 backdrop-blur-xs px-2.5 py-1 rounded-full font-bold">
                  Interaktiv Chat ➔
                </span>
              </button>
              <div className="flex items-center justify-between px-2 text-[11px] text-slate-500">
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <span>✓</span> So'z & gap tarjimalari — 100% bepul
                </span>
                <button
                  type="button"
                  onClick={() => setIsSubscriptionModalOpen(true)}
                  className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold hover:underline cursor-pointer"
                >
                  <Crown className="w-3 h-3 text-amber-500" />
                  <span>Premium Tariflar</span>
                </button>
              </div>
            </div>
          </div>

          {/* Full Interactive Dialogue Transcript List */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 mb-3">
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Subtitles className="w-4 h-4 text-blue-600" />
                  <span>Barcha Dialoglar ({subtitles.length})</span>
                </h3>
                <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                  🎁 BEPUL
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowDialogueTranslations(!showDialogueTranslations)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold transition ${
                    showDialogueTranslations
                      ? 'bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Barcha dialoglar tarjimasini ko'rsatish/yashirish"
                >
                  {showDialogueTranslations ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span className="text-[11px]">{showDialogueTranslations ? "Tarjima ochiq" : "Tarjima"}</span>
                </button>
                {isSubtitlesLoading && (
                  <div className="flex items-center gap-1.5 text-xs text-blue-600 font-medium">
                    <span className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    <span className="text-[11px]">Subtitr yuklanmoqda...</span>
                  </div>
                )}
              </div>
            </div>

            <div 
              ref={transcriptScrollRef}
              className="space-y-1.5 max-h-[360px] overflow-y-auto no-scrollbar pr-1"
            >
              {isSubtitlesLoading && subtitles.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                    AI orqali subtitrlar tahlil qilinmoqda...
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Iltimos bir necha soniya kuting
                  </p>
                </div>
              ) : subtitles.length === 0 ? (
                <div className="py-8 text-center px-3">
                  <p className="text-xs text-slate-500 mb-3">Ushbu video uchun hozircha subtitrlar mavjud emas.</p>
                  {media?.sourceType === 'YouTube' && media?.id && (
                    <button
                      onClick={async () => {
                        setIsSubtitlesLoading(true);
                        try {
                          await fetch(`/api/subtitle/transcribe-youtube/${media.id}`, { method: 'POST' });
                          await loadSubtitles(mediaId);
                        } catch {
                          await loadSubtitles(mediaId);
                        } finally {
                          setIsSubtitlesLoading(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition"
                    >
                      ⚡ Subtitrlarni AI bilan yaratish
                    </button>
                  )}
                </div>
              ) : (
                subtitles.map((sub, idx) => {
                  const isActive = activeSubtitleIndex === idx;
                  const isSelected = selectedSubtitleIndex === idx;

                  return (
                    <div
                      key={sub.id}
                      ref={isActive ? activeTranscriptItemRef : null}
                      onClick={() => {
                        handleSelectSubtitle(idx);
                        seekTo(sub.startTimeSeconds);
                      }}
                      className={`p-2.5 rounded-2xl transition cursor-pointer flex items-start gap-2.5 ${
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-900/30 border-l-4 border-blue-600 dark:border-blue-400 font-semibold'
                          : isSelected
                          ? 'bg-slate-100 dark:bg-slate-800'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-1.5 py-0.5 rounded-md shrink-0 mt-0.5">
                        {formatSecondsToMMSS(sub.startTimeSeconds)}
                      </span>
                      <div className="flex-1 space-y-0.5">
                        <p className="text-xs text-slate-800 dark:text-slate-200 leading-snug">
                          {sub.text}
                        </p>
                        {showDialogueTranslations && (sub.translation || sentenceTranslations[sub.id]) && (
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium leading-snug">
                            {sub.translation || sentenceTranslations[sub.id]}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}

        </div>

      </div>

      {/* Floating Subtitle Pill / Card on Right Side when Video is Scrolled Away */}
      {isScrolledPastVideo && activeSub && (
        <div className="fixed bottom-6 right-4 sm:right-6 max-w-sm sm:max-w-md z-40 bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl border border-white/10 space-y-2 animate-fadeIn transition">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-[10px] font-mono font-bold text-blue-400 bg-blue-900/40 px-2 py-0.5 rounded-md">
                {formatSecondsToMMSS(activeSub.startTimeSeconds)}
              </span>
            </div>
            <button
              onClick={() => handleOpenAiTutor(activeSubtitleIndex)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-[11px] font-bold shadow-xs transition"
              title="AI Tahlilini ochish"
            >
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>AI Tahlil</span>
            </button>
          </div>
          <p className="text-xs font-semibold leading-relaxed line-clamp-2">
            {activeSub.text}
          </p>
        </div>
      )}

      {/* =========================================================================
          AI Ustoz Bilan Tahlil - Full Modal / Drawer
          ========================================================================= */}
      {showAiTutorModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-fadeIn"
          onClick={() => setShowAiTutorModal(false)}
        >
          <div 
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                  🤖
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                    AI Ustoz Bilan Tahlil
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    {currentSub ? `Vaqt: ${formatSecondsToMMSS(currentSub.startTimeSeconds)}` : 'Jonli muloqot'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setShowAiTutorModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Premium Announcement Banner */}
            <div className="bg-gradient-to-r from-amber-500/15 via-purple-500/10 to-blue-500/15 border-b border-amber-500/20 px-5 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px] shadow-xs flex items-center gap-1 shrink-0">
                  <Crown className="w-3 h-3" /> PREMIUM
                </span>
                <span className="text-xs text-slate-700 dark:text-slate-300">
                  Lug'at va oddiy tarjimalar <strong className="text-emerald-600 dark:text-emerald-400 font-bold">100% bepul</strong>. AI chuqur tahlil va repetitorlik esa Premium funksiya!
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsSubscriptionModalOpen(true)}
                className="shrink-0 px-3 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs shadow-xs transition"
              >
                Tariflar ➔
              </button>
            </div>

            {/* Target Sentence Banner with Replay */}
            {currentSub && (
              <div className="px-5 py-3 bg-blue-50 dark:bg-blue-950/30 border-b border-blue-100 dark:border-blue-900/40 flex items-center justify-between gap-3">
                <div className="flex-1">
                  <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 block">
                    Tahlil qilinayotgan gap:
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    “{currentSub.text}”
                  </p>
                </div>
                <button
                  onClick={() => handleReplaySubtitle(currentSub)}
                  className="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition shadow-xs"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Tinglash</span>
                </button>
              </div>
            )}

            {/* Modal Tabs */}
            <div className="flex border-b border-slate-100 dark:border-slate-800 px-5 pt-2">
              <button
                onClick={() => setAiModalTab('analysis')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
                  aiModalTab === 'analysis'
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Grammatik Tahlil</span>
              </button>

              <button
                onClick={() => setAiModalTab('chat')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
                  aiModalTab === 'chat'
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                <span>AI Ustoz Chat</span>
                {chatMessages.length > 1 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 text-[10px]">
                    {chatMessages.length}
                  </span>
                )}
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 no-scrollbar">
              {aiModalTab === 'analysis' ? (
                <div className="space-y-4">
                  {isAnalyzingSub ? (
                    <div className="text-center py-12 space-y-3">
                      <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                      <p className="text-xs text-slate-400 font-medium">Gemini AI gapni grammatik tahlil qilmoqda...</p>
                    </div>
                  ) : summaryData.fullAnalysis ? (
                    <div className="prose dark:prose-invert prose-sm max-w-none leading-relaxed">
                      <ReactMarkdown>{summaryData.fullAnalysis}</ReactMarkdown>
                    </div>
                  ) : (
                    <div className="text-center py-8 space-y-3">
                      <p className="text-xs text-slate-500">Ushbu gap uchun AI tahlili hali yuklanmagan.</p>
                      {currentSub && (
                        <button
                          onClick={() => handleTriggerAiAnalysis(currentSub.id)}
                          className="px-4 py-2 rounded-full bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition shadow-sm"
                        >
                          Tahlil qilishni boshlash
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                /* AI Chat Tab */
                <div className="flex flex-col h-full min-h-[320px] justify-between">
                  {/* Messages Feed */}
                  <div className="space-y-3 overflow-y-auto max-h-[380px] pr-2 no-scrollbar">
                    {chatMessages.map((msg, i) => (
                      <div
                        key={i}
                        className={`flex gap-2.5 ${msg.role === 'User' ? 'justify-end' : 'justify-start'}`}
                      >
                        {msg.role === 'AI' && (
                          <div className="w-7 h-7 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 text-xs font-bold">
                            🤖
                          </div>
                        )}
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                            msg.role === 'User'
                              ? 'bg-blue-600 text-white rounded-tr-xs'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-tl-xs'
                          }`}
                        >
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      </div>
                    ))}
                    {isAiThinking && (
                      <div className="flex gap-2.5 items-center text-xs text-slate-400">
                        <div className="w-7 h-7 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 text-xs font-bold animate-pulse">
                          🤖
                        </div>
                        <span className="italic">AI Ustoz yozmoqda...</span>
                      </div>
                    )}
                    <div ref={chatBottomRef} />
                  </div>

                  {/* Predefined prompt pills */}
                  <div className="flex gap-1.5 overflow-x-auto py-2 no-scrollbar">
                    <button
                      onClick={() => handleSendChatMessage("Bu gapda qaysi zamon ishlatilgan va formulasi qanday?")}
                      className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap transition shrink-0"
                    >
                      💡 Zamon tahlili
                    </button>
                    <button
                      onClick={() => handleSendChatMessage("Gapdagi iboralar va so'z birikmalarini tushuntirib ber")}
                      className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap transition shrink-0"
                    >
                      📚 Iboralar
                    </button>
                    <button
                      onClick={() => handleSendChatMessage("Bu gapga o'xshash yana 3 ta misol tuzib ber")}
                      className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap transition shrink-0"
                    >
                      ✍️ 3 ta misol
                    </button>
                  </div>

                  {/* Chat Input */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendChatMessage();
                    }}
                    className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
                  >
                    <input
                      type="text"
                      placeholder="AI Ustozga savol bering..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm px-4 py-2.5 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || isAiThinking}
                      className="w-9 h-9 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition disabled:opacity-40"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              )}
            </div>

          </div>
        </div>
      )}


      {/* Add To Playlist Modal */}
      {media && (
        <AddToPlaylistModal
          mediaId={media.id}
          isOpen={isPlaylistModalOpen}
          onClose={() => setIsPlaylistModalOpen(false)}
        />
      )}

      {/* Premium Subscription Plans Modal */}
      <SubscriptionPlansModal
        isOpen={isSubscriptionModalOpen}
        onClose={() => setIsSubscriptionModalOpen(false)}
      />

    </div>
  );
}

export default function PlayerPage() {
  return (
    <Suspense fallback={
      <div className="py-20 text-center">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    }>
      <PlayerContent />
    </Suspense>
  );
}
