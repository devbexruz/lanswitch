import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import VideoPlayer from '../features/player/components/VideoPlayer';
import CommentsSection from '../features/player/components/CommentsSection';
import { parseTimeSpanToSeconds, formatSecondsToMMSS } from '../utils/timeUtils';
import { useAuth } from '../context/AuthContext';
import { showTelegramBackButton, hideTelegramBackButton, initTelegramSafeAreas } from '../utils/telegram';
import ReactMarkdown from 'react-markdown';
import './PlayerPage.css';
import SubscriptionPlansModal from '../components/SubscriptionPlansModal';

interface Episode {
  id: number;
  episodeNumber: number;
  title: string;
  videoUrl: string;
  durationalMinutes: number;
  thumbnailUrl?: string;
}

interface Media {
  id: number;
  title: string;
  description: string;
  videoUrl: string | null;
  isFilm: boolean;
  level?: string;
  durationalMinutes?: number;
  thumbnailUrl?: string;
  viewsCount?: number;
  likesCount?: number;
  dislikesCount?: number;
  userHasLiked?: boolean;
  userHasDisliked?: boolean;
  episodes?: Episode[];
}

interface Gap {
  id: number;
  text: string;
  index: number;
  aiAnalysis?: string;
}

interface SubtitleWordItem {
  id?: number;
  text: string;
  translation?: string;
}

interface Subtitle {
  id: number;
  text: string;
  startTimeSeconds: number;
  endTimeSeconds: number;
  index: number;
  gaps?: Gap[];
  words?: SubtitleWordItem[];
}

interface ChatMessage {
  id?: number;
  role: 'User' | 'AI';
  content: string;
  createdAt?: string;
}

const PlayerPage: React.FC = () => {
  const { mediaId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, canClaimBonus, bonusAmount, minAmount, claimBonus } = useAuth();

  const [media, setMedia] = useState<Media | null>(null);
  const [subtitles, setSubtitles] = useState<Subtitle[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(true);

  const [currentEpisodeId, setCurrentEpisodeId] = useState<number | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [resumeTime, setResumeTime] = useState<number | undefined>(undefined);

  // Video reactions state (Like, Dislike, Share)
  const [mediaLikesCount, setMediaLikesCount] = useState<number>(0);
  const [mediaDislikesCount, setMediaDislikesCount] = useState<number>(0);
  const [userHasLikedMedia, setUserHasLikedMedia] = useState<boolean>(false);
  const [userHasDislikedMedia, setUserHasDislikedMedia] = useState<boolean>(false);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  const [selectedSubtitleIndex, setSelectedSubtitleIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFullscreenDrawerOpen, setIsFullscreenDrawerOpen] = useState(false);
  const [showAiTutorModal, setShowAiTutorModal] = useState(false);
  const [aiModalActiveTab, setAiModalActiveTab] = useState<'analysis' | 'chat'>('analysis');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [copiedMsgIndex, setCopiedMsgIndex] = useState<number | null>(null);
  const [isChatInputFocused, setIsChatInputFocused] = useState(false);
  const [isChatSending, setIsChatSending] = useState(false);
  const [isAnalyzingSub, setIsAnalyzingSub] = useState(false);
  const [streamingAiText, setStreamingAiText] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  const typewriterIntervalRef = useRef<any>(null);
  const latestAiMsgRef = useRef<HTMLDivElement | null>(null);
  const latestUserMsgRef = useRef<HTMLDivElement | null>(null);
  const modalChatFeedRef = useRef<HTMLDivElement | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Index of the most recent user message
  const lastUserMsgIndex = useMemo(() => {
    for (let i = chatMessages.length - 1; i >= 0; i--) {
      if (chatMessages[i].role === 'User') return i;
    }
    return -1;
  }, [chatMessages]);

  // Mobile detection (screen width <= 768px or mobile landscape <= 900px with height <= 500px, or mobile userAgent)
  const [isMobile, setIsMobile] = useState<boolean>(() => 
    typeof window !== 'undefined' 
      ? window.innerWidth <= 768 || 
        (window.innerWidth <= 900 && window.innerHeight <= 500) ||
        (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent))
      : false
  );

  // Subscription verification state (Students need Student Premium for movies)
  const [hasSubscription, setHasSubscription] = useState<boolean | null>(null);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);

  const checkSubscription = async () => {
    if (user?.isAdmin) {
      setHasSubscription(true);
      return;
    }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/subscription/my', {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setHasSubscription(Boolean(data.hasActiveSubscription && data.subscription?.isActive));
      } else {
        setHasSubscription(false);
      }
    } catch {
      setHasSubscription(false);
    }
  };

  useEffect(() => {
    checkSubscription();
  }, [user]);

  useEffect(() => {
    initTelegramSafeAreas();
    const handleResize = () => {
      setIsMobile(
        window.innerWidth <= 768 || 
        (window.innerWidth <= 900 && window.innerHeight <= 500) ||
        (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent))
      );
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Translation Tooltip state
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    text: string;
    meaning: string | null;
  }>({ visible: false, x: 0, y: 0, text: '', meaning: null });

  // Mobile Sticky Header & Video Metrics
  const headerRef = useRef<HTMLElement>(null);
  const backBtnRef = useRef<HTMLButtonElement>(null);
  const [backBtnWidth, setBackBtnWidth] = useState<number>(76);

  const lastHeartbeatTimeRef = useRef<number>(0);
  const hasCompletedRef = useRef<boolean>(false);
  const timeoutRef = useRef<any>(null);
  const isUserBrowsingSubsRef = useRef<boolean>(false);
  const browsingTimeoutRef = useRef<any>(null);
  const hasIncrementedViewRef = useRef<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const mediaRes = await fetch(`/api/media/${mediaId}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        if (mediaRes.ok) {
          const found = await mediaRes.json();
          setMedia(found);
          if (found.likesCount !== undefined) setMediaLikesCount(found.likesCount);
          if (found.dislikesCount !== undefined) setMediaDislikesCount(found.dislikesCount);
          if (found.userHasLiked !== undefined) setUserHasLikedMedia(found.userHasLiked);
          if (found.userHasDisliked !== undefined) setUserHasDislikedMedia(found.userHasDisliked);

          // Track view count (once per media load)
          if (hasIncrementedViewRef.current !== Number(mediaId)) {
            hasIncrementedViewRef.current = Number(mediaId);
            fetch(`/api/media/${mediaId}/view`, { method: 'POST' })
              .then(res => res.json())
              .then(data => {
                if (data?.viewsCount !== undefined) {
                  setMedia(prev => prev ? { ...prev, viewsCount: data.viewsCount } : prev);
                }
              })
              .catch(err => console.error("Error updating view count", err));
          }

          let targetEpisodeId: number | null = null;
          const params = new URLSearchParams(location.search);
          const timeParam = params.get('time');
          let initialSeekTime: number | undefined = timeParam && !isNaN(Number(timeParam)) ? Number(timeParam) : undefined;

          if (!found.isFilm) {
            const epParam = params.get('episodeId');
            if (epParam) {
              targetEpisodeId = Number(epParam);
            } else if (found.episodes && found.episodes.length > 0) {
              targetEpisodeId = found.episodes[0].id;

              if (user) {
                try {
                  const histRes = await fetch(`/api/watchhistory/continue-watching/${user.id}`);
                  if (histRes.ok) {
                    const hist = await histRes.json();
                    const mediaHist = hist.find((h: any) => h.mediaId === found.id);
                    if (mediaHist) {
                      if (mediaHist.episodeId) {
                        targetEpisodeId = mediaHist.episodeId;
                      }
                      if (initialSeekTime === undefined && mediaHist.currentTimeSeconds > 0) {
                        initialSeekTime = mediaHist.currentTimeSeconds;
                      }
                    }
                  }
                } catch (e) {
                  console.warn("Could not fetch watch history:", e);
                }
              }
            }
            setCurrentEpisodeId(targetEpisodeId);

            if (targetEpisodeId) {
              const ep = found.episodes?.find((e: Episode) => e.id === targetEpisodeId);
              if (ep) setVideoUrl(ep.videoUrl);
            }
          } else {
            setVideoUrl(found.videoUrl || '');
            if (initialSeekTime === undefined && user) {
              try {
                const histRes = await fetch(`/api/watchhistory/continue-watching/${user.id}`);
                if (histRes.ok) {
                  const hist = await histRes.json();
                  const mediaHist = hist.find((h: any) => h.mediaId === found.id);
                  if (mediaHist && mediaHist.currentTimeSeconds > 0) {
                    initialSeekTime = mediaHist.currentTimeSeconds;
                  }
                }
              } catch (e) {
                console.warn("Could not fetch film watch history:", e);
              }
            }
          }

          if (initialSeekTime !== undefined && initialSeekTime > 0) {
            setResumeTime(initialSeekTime);
          }

          // Fetch Subtitles with Gaps and Words
          const subUrl = targetEpisodeId
            ? `/api/subtitle?episodeId=${targetEpisodeId}`
            : `/api/subtitle?mediaId=${mediaId}`;

          const subRes = await fetch(subUrl);
          if (subRes.ok) {
            const subData = await subRes.json();
            const formattedSubs = subData.map((s: any) => ({
              id: s.id,
              text: s.text,
              index: s.index,
              startTimeSeconds: parseTimeSpanToSeconds(s.startTime),
              endTimeSeconds: parseTimeSpanToSeconds(s.endTime),
              gaps: s.gaps || [],
              words: (s.words || []).map((w: any) => ({
                id: w.id,
                text: w.text || '',
                translation: w.translation || null
              }))
            }));
            setSubtitles(formattedSubs);
          }

          // Fetch past chat messages
          const chatUrl = targetEpisodeId 
            ? `/api/EpisodeChat/episode/${targetEpisodeId}` 
            : `/api/MediaChat/media/${mediaId}`;
          try {
            const chatRes = await fetch(chatUrl);
            if (chatRes.ok) {
              const msgs = await chatRes.json();
              if (Array.isArray(msgs)) {
                setChatMessages(msgs.map((m: any) => ({
                  id: m.id,
                  role: m.role === 'AI' || m.role === 'Model' ? 'AI' : 'User',
                  content: m.content || '',
                  createdAt: m.createdAt
                })));
              }
            }
          } catch (chatErr) {
            console.warn('Chat history could not be loaded:', chatErr);
          }
        }
      } catch (err) {
        console.error('Error fetching media:', err);
      } finally {
        setLoading(false);
      }
    };

    if (mediaId) {
      fetchData();
    }
  }, [mediaId, location.search, user]);

  const sendHeartbeat = async (time: number, isCompleted: boolean) => {
    try {
      await fetch('/api/watchhistory/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id || 1,
          mediaId: Number(mediaId),
          episodeId: currentEpisodeId,
          currentTimeSeconds: Math.floor(time),
          isCompleted
        })
      });
    } catch (e) {
      console.error('Failed to send heartbeat', e);
    }
  };

  // Track active subtitle based on currentTime
  const activeSubtitles = useMemo(() => {
    return subtitles.filter(
      (sub) => currentTime >= sub.startTimeSeconds && currentTime <= Math.max(sub.endTimeSeconds, sub.startTimeSeconds + 2.5)
    );
  }, [subtitles, currentTime]);

  const activeSubtitleIndex = useMemo(() => {
    return activeSubtitles.length > 0
      ? subtitles.findIndex(s => s.id === activeSubtitles[0].id)
      : -1;
  }, [activeSubtitles, subtitles]);

  // Sync selected subtitle with current video playback unless user is actively browsing
  useEffect(() => {
    if (activeSubtitleIndex !== -1 && !isUserBrowsingSubsRef.current) {
      setSelectedSubtitleIndex(activeSubtitleIndex);
    }
  }, [activeSubtitleIndex]);

  const handleTimeUpdate = (time: number) => {
    setCurrentTime(time);

    // Heartbeat every 20 seconds
    if (Math.abs(time - lastHeartbeatTimeRef.current) >= 20) {
      lastHeartbeatTimeRef.current = time;
      sendHeartbeat(time, false);
    }

    // Auto-complete if within 20 seconds of the end
    if (duration > 0 && time >= duration - 20 && !hasCompletedRef.current) {
      hasCompletedRef.current = true;
      sendHeartbeat(time, true);
    }
  };

  const currentTimeRef = useRef<number>(0);
  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    return () => {
      if (currentTimeRef.current > 5 && mediaId) {
        sendHeartbeat(currentTimeRef.current, false);
      }
    };
  }, [mediaId, currentEpisodeId]);

  const handleMediaReaction = async (type: 'like' | 'dislike') => {
    if (!media) return;
    if (!user) {
      alert("Like yoki Dislike bosish uchun tizimga kiring.");
      return;
    }

    // Optimistic UI updates
    if (type === 'like') {
      if (userHasLikedMedia) {
        setUserHasLikedMedia(false);
        setMediaLikesCount(prev => Math.max(0, prev - 1));
      } else {
        setUserHasLikedMedia(true);
        setMediaLikesCount(prev => prev + 1);
        if (userHasDislikedMedia) {
          setUserHasDislikedMedia(false);
          setMediaDislikesCount(prev => Math.max(0, prev - 1));
        }
      }
    } else {
      if (userHasDislikedMedia) {
        setUserHasDislikedMedia(false);
        setMediaDislikesCount(prev => Math.max(0, prev - 1));
      } else {
        setUserHasDislikedMedia(true);
        setMediaDislikesCount(prev => prev + 1);
        if (userHasLikedMedia) {
          setUserHasLikedMedia(false);
          setMediaLikesCount(prev => Math.max(0, prev - 1));
        }
      }
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/media/${media.id}/${type}`, {
        method: 'POST',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setMediaLikesCount(data.likesCount);
        setMediaDislikesCount(data.dislikesCount);
        setUserHasLikedMedia(data.userHasLiked);
        setUserHasDislikedMedia(data.userHasDisliked);
      }
    } catch (err) {
      console.error("Error updating media reaction:", err);
    }
  };

  const handleShareMedia = () => {
    try {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href);
      }
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2200);
    } catch (e) {
      console.warn("Could not copy link:", e);
    }
  };

  const handleWordClick = async (e: React.MouseEvent, word: string) => {
    e.stopPropagation();
    e.preventDefault();

    const cleanWord = word.replace(/[.,/#!$%^&*;:{}=\-_`~()?"'’]/g, "").trim();
    if (!cleanWord) return;

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    const targetEl = e.currentTarget as HTMLElement;
    const rect = targetEl ? targetEl.getBoundingClientRect() : null;

    let posX = e.clientX || window.innerWidth / 2;
    let posY = (e.clientY ? e.clientY - 45 : 100);

    if (rect) {
      posX = Math.min(Math.max(16, rect.left + rect.width / 2), window.innerWidth - 140);
      posY = Math.max(16, rect.top - 46);
    }

    setContextMenu({ visible: true, x: posX, y: posY, text: cleanWord, meaning: null });

    try {
      const res = await fetch(`/api/word/translate?text=${encodeURIComponent(cleanWord)}`);
      if (res.ok) {
        const data = await res.json();
        setContextMenu(prev => ({ ...prev, meaning: data.translation }));
      } else {
        setContextMenu(prev => ({ ...prev, meaning: "Tarjima topilmadi" }));
      }
    } catch {
      setContextMenu(prev => ({ ...prev, meaning: "Tarjima topilmadi" }));
    } finally {
      timeoutRef.current = setTimeout(() => {
        setContextMenu(prev => ({ ...prev, visible: false }));
      }, 4000);
    }
  };

  const closeContextMenu = () => {
    if (contextMenu.visible) {
      setContextMenu(prev => ({ ...prev, visible: false }));
    }
  };

  const handleSelectSubtitle = (index: number) => {
    if (index < 0 || index >= subtitles.length) return;
    setSelectedSubtitleIndex(index);
    isUserBrowsingSubsRef.current = true;

    if (browsingTimeoutRef.current) clearTimeout(browsingTimeoutRef.current);
    browsingTimeoutRef.current = setTimeout(() => {
      isUserBrowsingSubsRef.current = false;
    }, 12000);
  };

  const handlePlaySubtitleSegment = (sub: Subtitle) => {
    window.dispatchEvent(new CustomEvent('play-segment', {
      detail: {
        startTime: sub.startTimeSeconds,
        endTime: sub.endTimeSeconds + 0.4
      }
    }));
  };


  const handleSubtitleOverlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const currentSub = subtitles[selectedSubtitleIndex] || (subtitles.length > 0 ? subtitles[0] : null);

  // Trigger on-demand AI analysis if gaps are not yet created
  const handleAnalyzeSubById = async (subId: number) => {
    if (isAnalyzingSub) return;
    try {
      setIsAnalyzingSub(true);
      const res = await fetch(`/api/subtitle/${subId}/analyze`, { method: 'POST' });
      if (res.ok) {
        const updated = await res.json();
        const gaps = updated?.gaps || updated?.Gaps;
        const rawWords = updated?.words || updated?.Words;
        if (gaps && gaps.length > 0) {
          const formattedWords = rawWords 
            ? rawWords.map((w: any) => ({
                id: w.id ?? w.Id,
                text: w.text ?? w.Text ?? '',
                translation: w.translation ?? w.Translation ?? null
              }))
            : undefined;

          setSubtitles(prev => prev.map(s => s.id === subId ? {
            ...s,
            gaps: gaps,
            words: formattedWords || s.words
          } : s));
        }
      }
    } catch (err) {
      console.error('Analysis error:', err);
    } finally {
      setIsAnalyzingSub(false);
    }
  };

  const handleAnalyzeCurrentSub = () => {
    if (currentSub) {
      handleAnalyzeSubById(currentSub.id);
    }
  };

  // Automatically trigger AI analysis when modal is opened if gaps don't exist yet
  useEffect(() => {
    if (showAiTutorModal && currentSub) {
      const hasGaps = currentSub.gaps && currentSub.gaps.length > 0;
      if (!hasGaps && !isAnalyzingSub) {
        handleAnalyzeSubById(currentSub.id);
      }
    }
  }, [showAiTutorModal, currentSub?.id]);

  // Dynamic mount node for AI Tutor modal (in Fullscreen mode on desktop, it mounts directly inside the fullscreen container)
  const [modalMountNode, setModalMountNode] = useState<Element | null>(null);
  const [isClosingAiModal, setIsClosingAiModal] = useState(false);
  const wasFullscreenBeforeAiModalRef = useRef(false);

  const getAiModalMountNode = useCallback(() => {
    if (typeof document === 'undefined') return null;
    const fsEl = 
      document.fullscreenElement || 
      (document as any).webkitFullscreenElement || 
      document.querySelector('.custom-video-container.fullscreen');
    
    return fsEl || document.body;
  }, []);

  // Open AI Tutor Modal & automatically pause video seamlessly
  // On mobile: smoothly exits fullscreen to normal screen as requested by user
  const handleOpenAiTutorModal = (targetSubtitleIndex?: number | React.MouseEvent) => {
    if (typeof targetSubtitleIndex === 'number' && targetSubtitleIndex >= 0 && targetSubtitleIndex < subtitles.length) {
      setSelectedSubtitleIndex(targetSubtitleIndex);
    }
    window.dispatchEvent(new CustomEvent('pause-video'));
    const video = document.querySelector('video');
    if (video) video.pause();

    const isMobileDevice = 
      isMobile || 
      (typeof window !== 'undefined' && (
        window.innerWidth <= 900 || 
        window.innerHeight <= 500 ||
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
        Boolean((window as any).Telegram?.WebApp?.initData)
      ));

    // Mobile-only transition: if currently in fullscreen, transition to normal screen
    if (isMobileDevice && isFullscreen) {
      wasFullscreenBeforeAiModalRef.current = true;
      window.dispatchEvent(new CustomEvent('exit-fullscreen'));
      setIsFullscreen(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if ((document as any).webkitFullscreenElement) {
        (document as any).webkitExitFullscreen().catch(() => {});
      }
      const tg = (window as any).Telegram?.WebApp;
      if (tg && typeof tg.exitFullscreen === 'function') {
        try { tg.exitFullscreen(); } catch (e) {}
      }
      setModalMountNode(document.body);
    } else {
      wasFullscreenBeforeAiModalRef.current = false;
      const targetNode = getAiModalMountNode();
      setModalMountNode(targetNode);
    }

    setAiModalActiveTab('analysis');
    setShowAiTutorModal(true);
    setIsClosingAiModal(false);
  };

  const handleCloseAiTutorModal = () => {
    if (isClosingAiModal) return;

    if (typewriterIntervalRef.current) {
      clearInterval(typewriterIntervalRef.current);
      typewriterIntervalRef.current = null;
    }
    setIsStreaming(false);
    setStreamingAiText(null);

    setIsClosingAiModal(true);
    setIsChatInputFocused(false);

    const shouldRestoreFullscreen = wasFullscreenBeforeAiModalRef.current;
    wasFullscreenBeforeAiModalRef.current = false;

    setTimeout(() => {
      setShowAiTutorModal(false);
      setIsClosingAiModal(false);

      // On mobile: if video was previously in fullscreen, restore fullscreen upon closing AI panel
      if (shouldRestoreFullscreen) {
        window.dispatchEvent(new CustomEvent('enter-fullscreen'));
        setIsFullscreen(true);
      }
    }, 180);
  };

  // Telegram Native BackButton handling (prioritizing modal -> drawer -> fullscreen -> navigate back)
  useEffect(() => {
    const handleTelegramBack = () => {
      if (showAiTutorModal) {
        handleCloseAiTutorModal();
        return;
      }
      if (isFullscreenDrawerOpen) {
        setIsFullscreenDrawerOpen(false);
        return;
      }
      if (isFullscreen) {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else if ((document as any).webkitFullscreenElement) {
          (document as any).webkitExitFullscreen().catch(() => {});
        }
        const tg = (window as any).Telegram?.WebApp;
        if (tg && typeof tg.exitFullscreen === 'function') {
          try { tg.exitFullscreen(); } catch (e) {}
        }
        window.dispatchEvent(new CustomEvent('exit-fullscreen'));
        setIsFullscreen(false);
        return;
      }

      if (window.history.length > 1) {
        navigate(-1);
      } else {
        navigate('/student');
      }
    };

    showTelegramBackButton(handleTelegramBack);

    return () => {
      hideTelegramBackButton();
    };
  }, [showAiTutorModal, isFullscreenDrawerOpen, isFullscreen, navigate]);

  // Close modal or fullscreen drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showAiTutorModal) {
          handleCloseAiTutorModal();
        } else if (isFullscreenDrawerOpen) {
          setIsFullscreenDrawerOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAiTutorModal, isFullscreenDrawerOpen]);

  // Cleanup typewriter interval on unmount
  useEffect(() => {
    return () => {
      if (typewriterIntervalRef.current) {
        clearInterval(typewriterIntervalRef.current);
      }
    };
  }, []);

  // Helper to reliably scroll AI chat feed to the very bottom
  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    if (modalChatFeedRef.current) {
      modalChatFeedRef.current.scrollTo({
        top: modalChatFeedRef.current.scrollHeight,
        behavior
      });
    }
    chatBottomRef.current?.scrollIntoView({ behavior, block: 'end' });
  }, []);

  // Auto-scroll chat to the very end when AI chat is opened or chat tab becomes active
  useEffect(() => {
    if (!showAiTutorModal) return;

    const isChatVisible = !isMobile || aiModalActiveTab === 'chat';
    if (!isChatVisible) return;

    // Instant scroll on render so content is at the bottom before/during paint
    scrollToBottom('auto');

    // Follow-up scrolls to handle dynamic height calculations, font loading, or tab transition
    const t1 = setTimeout(() => scrollToBottom('auto'), 50);
    const t2 = setTimeout(() => scrollToBottom('smooth'), 150);
    const t3 = setTimeout(() => scrollToBottom('smooth'), 320);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [showAiTutorModal, aiModalActiveTab, isMobile, scrollToBottom]);

  // When chat history is loaded into chatMessages, scroll to bottom if chat is currently open
  useEffect(() => {
    if (showAiTutorModal && (!isMobile || aiModalActiveTab === 'chat') && chatMessages.length > 0) {
      const t = setTimeout(() => scrollToBottom('auto'), 60);
      return () => clearTimeout(t);
    }
  }, [chatMessages.length, showAiTutorModal, aiModalActiveTab, isMobile, scrollToBottom]);

  const handleCopyMessage = (text: string, idx: number) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedMsgIndex(idx);
      setTimeout(() => setCopiedMsgIndex(null), 2000);
    }
  };

  // Send message to AI Tutor with Typewriter streaming and smooth scroll to user sent message
  const handleSendChatMessage = async (msgToSend?: string) => {
    const text = (msgToSend || chatInput).trim();
    if (!text || isChatSending || isStreaming || !media) return;

    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'User', content: text }]);
    setIsChatSending(true);

    // CRITICAL REQUIREMENT: Smooth scroll user's sent message so it aligns with the VERY TOP of the scroll container
    setTimeout(() => {
      latestUserMsgRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);

    try {
      const endpoint = currentEpisodeId ? '/api/EpisodeChat' : '/api/MediaChat';
      const body = currentEpisodeId 
        ? { episodeId: currentEpisodeId, subtitleId: currentSub?.id, message: text }
        : { mediaId: media.id, subtitleId: currentSub?.id, message: text };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      let reply = '';
      if (res.ok) {
        const data = await res.json();
        reply = data.response || "Javob topilmadi.";
      } else {
        const err = await res.json().catch(() => null);
        reply = err?.message || "Kechirasiz, javob olishda xatolik yuz berdi.";
      }

      // Start typewriter streaming animation
      setIsChatSending(false);
      setIsStreaming(true);
      setStreamingAiText('');

      // CRITICAL: Do NOT scroll to the reply! The user's sent message remains anchored at the top of the container!

      let charIndex = 0;
      const totalChars = reply.length;
      const step = Math.max(2, Math.ceil(totalChars / 55));

      if (typewriterIntervalRef.current) clearInterval(typewriterIntervalRef.current);

      typewriterIntervalRef.current = setInterval(() => {
        charIndex += step;
        if (charIndex >= totalChars) {
          clearInterval(typewriterIntervalRef.current);
          typewriterIntervalRef.current = null;
          setStreamingAiText(null);
          setIsStreaming(false);
          setChatMessages(prev => [...prev, { role: 'AI', content: reply }]);
        } else {
          setStreamingAiText(reply.slice(0, charIndex));
        }
      }, 20);

    } catch (e) {
      console.error('Chat error:', e);
      setIsChatSending(false);
      setChatMessages(prev => [...prev, { role: 'AI', content: "Server bilan bog'lanishda xatolik yuz berdi." }]);
    }
  };

  // Extract concise summary from pre-generated aiAnalysis
  const summaryData = useMemo(() => {
    if (!currentSub || !currentSub.gaps || currentSub.gaps.length === 0) {
      return { translation: null, grammarNote: null, fullAnalysis: null };
    }

    const firstGap = currentSub.gaps[0];
    const raw = firstGap.aiAnalysis || '';
    if (!raw.trim()) return { translation: null, grammarNote: null, fullAnalysis: null };

    // 1. Try to extract quoted translation: "..." degan ma'noni beradi / bildiradi
    const quoteMatch = raw.match(/["“]([^"”]+)["”]\s+degan\s+ma'noni/i) 
      || raw.match(/["“]([^"”]+)["”]/);
    const translation = quoteMatch ? quoteMatch[1] : null;

    // 2. First paragraph as short grammar / summary note
    const paragraphs = raw.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    let grammarNote = paragraphs[0] || null;

    // Remove the quoted translation part from the grammar note if redundant
    if (grammarNote && translation && grammarNote.includes(translation)) {
      const parts = grammarNote.split(/degan\s+ma'noni\s+(?:beradi|bildiradi)\.?/i);
      if (parts.length > 1 && parts[1].trim()) {
        grammarNote = parts[1].trim();
      }
    }

    return {
      translation,
      grammarNote,
      fullAnalysis: raw
    };
  }, [currentSub]);

  // Words forming this sentence
  const sentenceWords = useMemo(() => {
    if (!currentSub) return [];
    if (currentSub.words && currentSub.words.length > 0) {
      return currentSub.words;
    }
    // Fallback: split by space
    return currentSub.text.split(' ')
      .map(w => w.replace(/[.,/#!$%^&*;:{}=\-_`~()?"'’]/g, "").trim())
      .filter(w => w.length > 0)
      .map((w, idx) => ({ id: idx, text: w, translation: undefined }));
  }, [currentSub]);



  // Current Episode Details
  const currentEpisode = useMemo(() => {
    if (!media || media.isFilm || !media.episodes) return null;
    return media.episodes.find(e => e.id === currentEpisodeId) || media.episodes[0] || null;
  }, [media, currentEpisodeId]);

  const currentIndex = media?.episodes?.findIndex(ep => ep.id === currentEpisodeId) ?? -1;
  const prevEpisode = media?.episodes?.[currentIndex - 1];
  const nextEpisode = media?.episodes?.[currentIndex + 1];

  const handleSwitchEpisode = (episodeId: number) => {
    setCurrentEpisodeId(episodeId);
    navigate(`/player/${media?.id}?episodeId=${episodeId}`, { replace: true });
  };

  useEffect(() => {
    const updateHeaderMetrics = () => {
      if (headerRef.current) {
        const h = headerRef.current.offsetHeight;
        if (h > 0) {
          document.documentElement.style.setProperty('--player-header-height', `${h}px`);
        }
      }
      if (backBtnRef.current) {
        const w = backBtnRef.current.offsetWidth;
        if (w > 0) {
          setBackBtnWidth(w);
        }
      }
    };

    updateHeaderMetrics();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && headerRef.current) {
      ro = new ResizeObserver(() => {
        updateHeaderMetrics();
      });
      ro.observe(headerRef.current);
    }

    window.addEventListener('resize', updateHeaderMetrics);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateHeaderMetrics);
    };
  }, [media, currentEpisode, isFullscreen]);

  /**
   * Subtitle Analysis Panel Body
   * Features:
   * 1. Current Subtitle text (clickable words)
   * 2. Qisqacha mazmun (Tarjima & Qisqa grammatika)
   * 3. Gapdagi so'zlar (Sentence words with translations)
   * 4. «Chuqurroq AI tahlili» toggle:
   *    - Oldindan tayyorlangan to'liq AI tahlili (Markdown)
   *    - AI Ustoz bilan muloqot (Interactive Chat)
   * 5. Interactive Transcript (Dialoglar ro'yxati)
   */
  const renderAnalysisBody = (isDrawer = false) => {
    return (
      <div className={`analysis-body-content ${isDrawer ? 'drawer-mode' : ''}`}>
        {/* Main Subtitle Focus Card */}
        <div className="current-sub-box">
          <div className="sub-box-header">
            <div className="sub-header-left-group">
              <span className="sub-box-badge">
                {currentSub ? `${selectedSubtitleIndex + 1} / ${subtitles.length}` : 'Subtitr'}
              </span>
              <button
                className="sub-header-ai-quick-btn"
                onClick={() => handleOpenAiTutorModal()}
                title="AI Ustoz bilan muloqot va tahlil"
              >
                <span className="quick-ai-sparkle">✨</span>
                <span className="quick-ai-label">AI Chat</span>
              </button>
            </div>
            <div className="sub-nav-btns">
              <button
                className="sub-nav-arrow"
                disabled={selectedSubtitleIndex <= 0}
                onClick={() => handleSelectSubtitle(selectedSubtitleIndex - 1)}
                title="Oldingi gap"
              >
                ◀
              </button>
              {currentSub && (
                <button
                  className="sub-play-btn"
                  onClick={() => handlePlaySubtitleSegment(currentSub)}
                  title="Ushbu gapni qayta tinglash"
                >
                  ▶ Tinglash
                </button>
              )}
              <button
                className="sub-nav-arrow"
                disabled={selectedSubtitleIndex >= subtitles.length - 1}
                onClick={() => handleSelectSubtitle(selectedSubtitleIndex + 1)}
                title="Keyingi gap"
              >
                ▶
              </button>
            </div>
          </div>

          {/* English Sentence Text */}
          <div className="current-sub-text">
            {currentSub ? (
              currentSub.text.split(' ').map((w, i) => (
                <span
                  key={i}
                  className="subtitleWord clickable-word"
                  onClick={(e) => handleWordClick(e, w)}
                  onContextMenu={(e) => handleWordClick(e, w)}
                  title="So'z tarjimasi uchun bosing"
                >
                  {w}{' '}
                </span>
              ))
            ) : (
              <span style={{ opacity: 0.6 }}>Subtitrlar mavjud emas</span>
            )}
          </div>

          {/* Qisqacha Mazmun: Tarjima & Qisqa Grammatik Tahlil */}
          {(summaryData.translation || summaryData.grammarNote) && (
            <div className="sub-quick-summary-box">
              {summaryData.translation && (
                <div className="summary-translation-row">
                  <span className="summary-flag">🇺🇿</span>
                  <span className="summary-trans-text">«{summaryData.translation}»</span>
                </div>
              )}
              {summaryData.grammarNote && (
                <div className="summary-grammar-row">
                  <span className="summary-icon">🎯</span>
                  <div className="summary-grammar-text">
                    <ReactMarkdown>{summaryData.grammarNote}</ReactMarkdown>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Gapni tashkil qilgan so'zlar (Sentence Words List) */}
          {sentenceWords.length > 0 && (
            <div className="sentence-words-section">
              <div className="words-section-label">
                <span>🔤 Gapdagi so'zlar:</span>
              </div>
              <div className="words-chips-grid">
                {sentenceWords.map((sw, idx) => (
                  <div
                    key={idx}
                    className="sentence-word-chip"
                    onClick={(e) => handleWordClick(e, sw.text)}
                    title="Tarjimasi va talaffuzini ko'rish"
                  >
                    <span className="chip-en-text">{sw.text}</span>
                    {sw.translation && (
                      <span className="chip-uz-text">{sw.translation}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Button to Launch AI Tutor Modal */}
          <div className="ai-tutor-launch-row">
            <button
              className="btn-ai-tutor-launch"
              onClick={() => handleOpenAiTutorModal()}
              title="AI Ustoz bilan tahlil qilish va savol-javob oynasini ochish"
            >
              <div className="launch-btn-left">
                <span className="ai-sparkle-icon">✨</span>
                <span className="launch-btn-title">AI Ustoz Bilan Tahlil</span>
              </div>
              <span className="launch-btn-badge">Interaktiv Chat ➔</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading || hasSubscription === null) {
    return (
      <div className="player-loading-container">
        <div className="player-loading-spinner"></div>
        <p>Kino yuklanmoqda...</p>
      </div>
    );
  }

  if (!media) {
    return (
      <div className="player-error-container">
        <h3>Film yoki serial topilmadi</h3>
        <button onClick={() => navigate(-1)} className="btn-return">
          Ortga qaytish
        </button>
      </div>
    );
  }

  // Condition to render subtitle overlay inside video:
  // Render whenever active subtitles are present
  const shouldShowVideoSubtitles = activeSubtitles.length > 0;

  return (
    <div className={`player-page-root ${isFullscreen ? 'is-fullscreen' : ''}`} onClick={closeContextMenu}>
      {/* Top Header Bar with Clean Back Button and Title (Only in non-fullscreen) */}
      {!isFullscreen && (
        <header className="player-system-top-bar" ref={headerRef}>
          <button
            ref={backBtnRef}
            className="player-back-nav-btn"
            onClick={() => {
              if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate('/student');
              }
            }}
            title="Ortga qaytish"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="back-arrow-icon">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            <span>Ortga</span>
          </button>

          <div className="player-header-title-box">
            <h1 className="player-media-title">{media.title}</h1>
            {!media.isFilm && currentEpisode && (
              <span className="player-episode-badge">
                {isMobile ? `${currentEpisode.episodeNumber}-qism` : `${currentEpisode.episodeNumber}-qism: ${currentEpisode.title}`}
              </span>
            )}
            {media.level && (
              <span className="player-level-badge">{media.level}</span>
            )}
            <span className="player-views-badge" title="Ko'rishlar soni">
              👁 {(media.viewsCount || 0).toLocaleString()} ko'rishlar
            </span>
          </div>

          <div
            className="player-header-right-spacer"
            style={{ width: `${backBtnWidth}px` }}
            aria-hidden="true"
          />
        </header>
      )}

      {/* Main Container */}
      <main className="player-layout-container">
        {!hasSubscription ? (
          <div className="player-premium-lock-card">
            <div 
              className="premium-lock-badge" 
              style={
                canClaimBonus 
                  ? { background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff' } 
                  : { background: 'linear-gradient(135deg, #EF4444, #DC2626)', color: '#fff' }
              }
            >
              {canClaimBonus ? `🎁 ${bonusAmount.toLocaleString('uz-UZ')} so'm Bepul Bonus` : "⚠️ Tarif muddati tugagan"}
            </div>
            <h2 className="premium-lock-title">
              {canClaimBonus 
                ? `${bonusAmount.toLocaleString('uz-UZ')} so'm bonus bilan kinoni bepul boshlang!` 
                : "Tarif muddati tugagan — Kinoni ko'rishda davom eting!"}
            </h2>
            <p className="premium-lock-desc">
              {canClaimBonus 
                ? `Sizda yangi foydalanuvchi sifatida ${bonusAmount.toLocaleString('uz-UZ')} so'm boshlang'ich bonus mavjud! Bonusni oling va filmni darhol tomosha qilishni boshlang.`
                : `Kinolarni tomosha qilish va AI yordamchidan foydalanish uchun balansingizni minimal ${minAmount.toLocaleString('uz-UZ')}+ so'mga to'ldiring. Mablag'ingiz faqat ko'rgan daqiqalaringizgacha sarflanadi!`}
            </p>

            <div className="premium-lock-features">
              <div className="lock-feature-item">
                <span>🎬</span>
                <div>
                  <strong>Cheksiz kinolar va seriallar</strong>
                  <p>Ingliz tilidagi eng sara filmlar va interaktiv subtitrlar</p>
                </div>
              </div>
              <div className="lock-feature-item">
                <span>🤖</span>
                <div>
                  <strong>AI Ustoz tahlili va Chat</strong>
                  <p>Har bir gap bo'yicha grammatik tahlil va interaktiv suhbat</p>
                </div>
              </div>
              <div className="lock-feature-item">
                <span>{canClaimBonus ? '🎁' : '💳'}</span>
                <div>
                  <strong>
                    {canClaimBonus 
                      ? `${bonusAmount.toLocaleString('uz-UZ')} so'm Bepul Bonus` 
                      : `Balansni to'ldirish (Minimal ${minAmount.toLocaleString('uz-UZ')} so'm)`}
                  </strong>
                  <p>
                    {canClaimBonus 
                      ? "Bonus bilan bepul ko'ring — minutigacha hisoblab beriladi" 
                      : "Istalgan summa bilan to'ldiring — minutigacha hisoblab beriladi"}
                  </p>
                </div>
              </div>
            </div>

            <div className="premium-lock-actions">
              {canClaimBonus ? (
                <button 
                  className="btn-unlock-premium"
                  style={{ background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', boxShadow: '0 4px 16px rgba(16, 185, 129, 0.4)' }}
                  onClick={async () => {
                    const ok = await claimBonus('student_premium');
                    if (ok) {
                      await checkSubscription();
                    } else {
                      setIsSubscriptionModalOpen(true);
                    }
                  }}
                >
                  🎁 {bonusAmount.toLocaleString('uz-UZ')} bonusni olish va boshlash
                </button>
              ) : (
                <button 
                  className="btn-unlock-premium"
                  style={{ background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', boxShadow: '0 4px 16px rgba(16, 185, 129, 0.4)' }}
                  onClick={() => setIsSubscriptionModalOpen(true)}
                >
                  💳 Balansni to'ldirish ({minAmount.toLocaleString('uz-UZ')}+)
                </button>
              )}
              <button 
                className="btn-lock-back"
                onClick={() => {
                  if (window.history.length > 1) {
                    navigate(-1);
                  } else {
                    navigate('/student');
                  }
                }}
              >
                ← Ortga qaytish
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Video Player Column */}
            <section className="player-video-section">
              <div className="video-player-frame">
            <VideoPlayer
              src={videoUrl}
              poster={media.thumbnailUrl}
              title={!media.isFilm && currentEpisode ? `${media.title} (${currentEpisode.episodeNumber}-qism)` : media.title}
              initialTime={resumeTime}
              onTimeUpdate={handleTimeUpdate}
              onDurationChange={setDuration}
              onToggleAnalysis={() => setIsFullscreenDrawerOpen(prev => !prev)}
              isAnalysisOpen={isFullscreenDrawerOpen}
              onFullscreenChange={setIsFullscreen}
              onOpenAiChat={() => handleOpenAiTutorModal()}
              isMobile={isMobile}
            >
              {/* Subtitles Overlay inside Video (Hidden on mobile non-fullscreen) */}
              {shouldShowVideoSubtitles && (
                <div className="video-subtitle-overlay" onClick={handleSubtitleOverlayClick}>
                  <div className="subtitle-stack">
                    {activeSubtitles.map((activeSub) => (
                      <div key={activeSub.id} className="video-subtitle-line-wrap">
                        <div className="video-subtitle-text subtitle-animate">
                          {activeSub.text.split(' ').map((w, i) => (
                            <span
                              key={i}
                              className="subtitleWord"
                              onClick={(e) => handleWordClick(e, w)}
                              onContextMenu={(e) => handleWordClick(e, w)}
                              title="So'z tarjimasi"
                            >
                              {w}{' '}
                            </span>
                          ))}
                        </div>
                        <button
                          className="video-sub-ai-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            const realIdx = subtitles.findIndex(s => s.id === activeSub.id);
                            handleOpenAiTutorModal(realIdx !== -1 ? realIdx : undefined);
                          }}
                          title="AI Ustoz bilan gap tahlili va chat"
                        >
                          ✨ AI
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Floating Translation Tooltip */}
              {contextMenu.visible && (
                <div
                  className="player-translation-tooltip"
                  style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}
                >
                  <span className="tooltip-word">{contextMenu.text}</span>
                  <span className="tooltip-sep">—</span>
                  <span className="tooltip-meaning">{contextMenu.meaning || "Izlanmoqda..."}</span>
                </div>
              )}

              {/* Fullscreen YouTube-Style Subtitles Drawer */}
              {isFullscreen && isFullscreenDrawerOpen && (
                <div className={`player-fullscreen-drawer ${isMobile ? 'is-mobile-bottom-sheet' : 'animate-slide-left'}`}>
                  <div className="drawer-sheet-handle" />
                  <div className="drawer-header">
                    <div className="drawer-title-group">
                      <span className="drawer-eyebrow">Tahlil</span>
                      <h3 className="drawer-title">Subtitrlar</h3>
                    </div>
                    <button
                      className="drawer-close-btn"
                      onClick={() => setIsFullscreenDrawerOpen(false)}
                      title="Yopish"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="drawer-scroll-body">
                    {renderAnalysisBody(true)}
                  </div>
                </div>
              )}
            </VideoPlayer>
          </div>

          {/* Video Info, Views Count, Like/Dislike Action Bar (Directly below Video) */}
          <div className="player-video-meta-bar">
            <div className="video-meta-top">
              <h1 className="video-main-title">
                {!media.isFilm && currentEpisode 
                  ? `${media.title} · ${currentEpisode.episodeNumber}-qism: ${currentEpisode.title}`
                  : media.title}
              </h1>
            </div>

            <div className="video-meta-bottom-row">
              {/* Left: Views, Badges */}
              <div className="video-stats-group">
                <span className="video-views-badge" title="Ko'rishlar soni">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="views-eye-icon">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  <strong>{(media.viewsCount || 0).toLocaleString()}</strong> ko'rishlar
                </span>

                <span className={`video-type-pill ${media.isFilm ? 'pill-film' : 'pill-serial'}`}>
                  {media.isFilm ? 'Film' : 'Serial'}
                </span>

                {media.level && (
                  <span className="video-level-pill">
                    {media.level}
                  </span>
                )}

                {media.durationalMinutes && media.durationalMinutes > 0 && (
                  <span className="video-duration-pill">
                    ⏱ {media.durationalMinutes} daq
                  </span>
                )}
              </div>

              {/* Right: Like, Dislike, Share Buttons */}
              <div className="video-actions-group">
                <button
                  type="button"
                  className={`video-action-pill ${userHasLikedMedia ? 'is-active-like' : ''}`}
                  onClick={() => handleMediaReaction('like')}
                  title="Videoga Like bosish"
                >
                  <svg viewBox="0 0 24 24" fill={userHasLikedMedia ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2">
                    <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
                  </svg>
                  <span>{mediaLikesCount > 0 ? mediaLikesCount.toLocaleString() : 'Like'}</span>
                </button>

                <button
                  type="button"
                  className={`video-action-pill ${userHasDislikedMedia ? 'is-active-dislike' : ''}`}
                  onClick={() => handleMediaReaction('dislike')}
                  title="Videoga Dislike bosish"
                >
                  <svg viewBox="0 0 24 24" fill={userHasDislikedMedia ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2">
                    <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3" />
                  </svg>
                  {mediaDislikesCount > 0 && <span>{mediaDislikesCount.toLocaleString()}</span>}
                </button>

                <button
                  type="button"
                  className="video-action-pill share-pill"
                  onClick={handleShareMedia}
                  title="Havoladan nusxa olish"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="18" cy="5" r="3" />
                    <circle cx="6" cy="12" r="3" />
                    <circle cx="18" cy="19" r="3" />
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                  </svg>
                  <span>{copiedShare ? "Nusxalandi! ✓" : "Ulashish"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Episodes List (Right below Video on both mobile and desktop if multiple episodes exist) */}
          {!media.isFilm && media.episodes && media.episodes.length > 1 && (
            <div className="player-episodes-panel">
              <div className="episodes-panel-header">
                <div className="episodes-title-wrap">
                  <h3>🎬 Qismlar</h3>
                  <span className="episodes-count-pill">{media.episodes.length} ta qism</span>
                </div>

                <div className="episodes-quick-nav">
                  <button
                    className="ep-nav-btn"
                    disabled={!prevEpisode}
                    onClick={() => prevEpisode && handleSwitchEpisode(prevEpisode.id)}
                    title="Oldingi qism"
                  >
                    ◀ Oldingi
                  </button>
                  <button
                    className="ep-nav-btn"
                    disabled={!nextEpisode}
                    onClick={() => nextEpisode && handleSwitchEpisode(nextEpisode.id)}
                    title="Keyingi qism"
                  >
                    Keyingi ▶
                  </button>
                </div>
              </div>

              <div className="episodes-scroll-track">
                {media.episodes.map(ep => {
                  const isActive = ep.id === currentEpisodeId;
                  return (
                    <button
                      key={ep.id}
                      className={`episode-chip-card ${isActive ? 'is-active-ep' : ''}`}
                      onClick={() => handleSwitchEpisode(ep.id)}
                    >
                      <div className="episode-thumb-box">
                        <img
                          src={ep.thumbnailUrl || media.thumbnailUrl || "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=400&q=80"}
                          alt={ep.title}
                        />
                        {isActive && <div className="now-playing-pill">Ijroda</div>}
                      </div>
                      <div className="episode-meta-text">
                        <span className="ep-num-label">{ep.episodeNumber}-qism</span>
                        <span className="ep-title-label">{ep.title}</span>
                        {ep.durationalMinutes > 0 && (
                          <span className="ep-duration-label">{ep.durationalMinutes} daq</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* On Mobile: Subtitle Analysis comes RIGHT AFTER episodes and BEFORE description */}
          {isMobile && (
            <div className="player-mobile-analysis-card">
              <div className="analysis-card-title">
                <h3>📝 Subtitr tahlili</h3>
              </div>
              {renderAnalysisBody(false)}
            </div>
          )}

          {/* Media Description (Tavsif) */}
          <div className="player-details-card">
            <div className="details-header">
              <h3>ℹ️ Tavsif</h3>
              <div className="details-badges">
                {media.isFilm ? (
                  <span className="badge-film">Film</span>
                ) : (
                  <span className="badge-serial">Serial</span>
                )}
                {media.durationalMinutes && media.durationalMinutes > 0 && (
                  <span className="badge-duration">{media.durationalMinutes} daqiqa</span>
                )}
                <span className="badge-views">
                  👁 {(media.viewsCount || 0).toLocaleString()} ko'rishlar
                </span>
              </div>
            </div>
            <p className="details-description-text">{media.description || "Ushbu film uchun batafsil tavsif kiritilmagan."}</p>
          </div>

          {/* Comments Section */}
          <div className="player-comments-wrapper">
            <CommentsSection mediaId={media.id} />
          </div>
        </section>

        {/* Desktop Side Analysis Column (Hidden on mobile because it's rendered inline above) */}
        {!isMobile && (
          <aside className="player-desktop-side-panel">
            <div className="side-panel-header">
              <span className="side-panel-eyebrow">Jonli Tahlil</span>
              <h3 className="side-panel-title">Subtitrlar</h3>
            </div>
            {renderAnalysisBody(false)}
          </aside>
        )}
          </>
        )}
      </main>

      {/* AI Ustoz Bilan Tahlil - Dark Style Popup Screen Modal (Portaled into fullscreen element when in fullscreen) */}
      {showAiTutorModal && (modalMountNode || typeof document !== 'undefined') && createPortal(
        <div 
          className={`ai-tutor-modal-overlay ${(isFullscreen || Boolean(typeof document !== 'undefined' && document.fullscreenElement)) ? 'in-fullscreen' : ''} ${isClosingAiModal ? 'is-closing' : ''}`} 
          onClick={(e) => {
            e.stopPropagation();
            handleCloseAiTutorModal();
          }}
        >
          <div className={`ai-tutor-modal-container ${isChatInputFocused ? 'is-input-focused' : ''}`} onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="ai-modal-header">
              <div className="ai-modal-header-left">
                <div className="ai-modal-robot-badge">
                  <span>🤖</span>
                  <span className="online-indicator-dot" title="Onlayn"></span>
                </div>
                <div className="ai-modal-title-group">
                  <h3 className="ai-modal-title">AI Ustoz Bilan Tahlil</h3>
                  <span className="ai-modal-timing">
                    {currentSub ? `Vaqt: ${formatSecondsToMMSS(currentSub.startTimeSeconds)} - ${formatSecondsToMMSS(currentSub.endTimeSeconds)}` : 'Grammatik tahlil va jonli muloqot'}
                  </span>
                </div>
              </div>

              <div className="ai-modal-header-actions">
                <button
                  className="ai-modal-close-btn"
                  onClick={handleCloseAiTutorModal}
                  aria-label="Yopish"
                  title="Yopish (Esc)"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Target Subtitle Context Banner */}
            {currentSub && (
              <div className="ai-modal-sub-banner">
                <div className="ai-sub-banner-left">
                  <span className="ai-sub-banner-label">Tahlil qilinayotgan gap:</span>
                  <div className="ai-banner-en-line">
                    <span className="quote-mark">“</span>
                    <span className="quote-text">{currentSub.text}</span>
                    <span className="quote-mark">”</span>
                  </div>
                </div>
                <div className="ai-sub-banner-right">
                  <button
                    type="button"
                    className="ai-banner-play-btn"
                    onClick={() => handlePlaySubtitleSegment(currentSub)}
                    title="Ushbu gapni qayta tinglash"
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" width="13" height="13">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    <span>Tinglash</span>
                  </button>
                </div>
              </div>
            )}

            {/* Mobile Tab Switcher */}
            <div className="ai-modal-tabs-mobile">
              <button
                type="button"
                className={`ai-tab-mobile-btn ${aiModalActiveTab === 'analysis' ? 'active' : ''}`}
                onClick={() => setAiModalActiveTab('analysis')}
              >
                <span className="tab-icon">📖</span>
                <span>Umumiy tahlil</span>
              </button>
              <button
                type="button"
                className={`ai-tab-mobile-btn ${aiModalActiveTab === 'chat' ? 'active' : ''}`}
                onClick={() => setAiModalActiveTab('chat')}
              >
                <span className="tab-icon">💬</span>
                <span>AI Ustoz Chat</span>
                {chatMessages.length > 0 && <span className="tab-counter-pill">{chatMessages.length}</span>}
              </button>
            </div>

            {/* Two-Column Body Grid: Chat in center/left, Analysis on the right */}
            <div className="ai-modal-grid-body">
              {/* Column 1: Interactive AI Tutor Chat (Desktop: Center/Left; Mobile: Tab 2) */}
              <div className={`ai-modal-col-chat ${aiModalActiveTab === 'chat' ? 'is-active-tab' : ''}`}>
                <div className="ai-panel-header">
                  <div className="ai-panel-title-wrap">
                    <div className="ai-panel-avatar-mini">
                      <span>✨</span>
                    </div>
                    <div>
                      <h4 className="ai-panel-title-text">AI Ustoz Chat</h4>
                      <span className="ai-panel-sub-label">Grammatika va jonli suhbatdoshingiz</span>
                    </div>
                  </div>
                  <span className="ai-panel-status-pill">
                    <span className="pulse-indicator"></span> Jonli muloqot
                  </span>
                </div>

                {/* Chat Feed */}
                <div className="ai-modal-chat-feed" ref={modalChatFeedRef}>
                  {chatMessages.length === 0 && !isChatSending && !isStreaming ? (
                    <div className="ai-chat-feed-empty">
                      <div className="empty-ai-hero">
                        <div className="hero-avatar-glow">
                          <span className="hero-ai-emoji">✨</span>
                        </div>
                        <h4>AI Ustoz Bilan Muloqot</h4>
                        <p>
                          Ushbu gapning grammatikasi, so'z birikmalari yoki ma'nosi bo'yicha savol bering. AI Ustoz sizga do'stona va tushunarli tilda javob beradi.
                        </p>
                      </div>

                      <div className="empty-chat-suggestions">
                        <span className="suggestions-label">💡 Tavsiya etilgan savollar:</span>
                        <div className="suggestions-grid">
                          <button
                            type="button"
                            className="suggestion-card"
                            onClick={() => handleSendChatMessage("Nega aynan ushbu zamon ishlatildi?")}
                          >
                            <span className="sug-icon">⏳</span>
                            <span className="sug-text">Nega bu zamon ishlatildi?</span>
                          </button>
                          <button
                            type="button"
                            className="suggestion-card"
                            onClick={() => handleSendChatMessage("Shunga o'xshash 2 ta kundalik misol keltir.")}
                          >
                            <span className="sug-icon">📝</span>
                            <span className="sug-text">Kundalik hayotdan 2 ta misol</span>
                          </button>
                          <button
                            type="button"
                            className="suggestion-card"
                            onClick={() => handleSendChatMessage("Bu yerdagi iboralar va o'zak so'zlarni tushuntir.")}
                          >
                            <span className="sug-icon">🔍</span>
                            <span className="sug-text">Iboralar va o'zak so'zlar</span>
                          </button>
                          <button
                            type="button"
                            className="suggestion-card"
                            onClick={() => handleSendChatMessage("Gapning ma'nosini o'zbek tilida batafsil tushuntir.")}
                          >
                            <span className="sug-icon">🇺🇿</span>
                            <span className="sug-text">O'zbekcha to'liq ma'nosi</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    chatMessages.map((msg, mIdx) => {
                      const isLatestUser = mIdx === lastUserMsgIndex;
                      if (msg.role === 'User') {
                        return (
                          <div
                            key={mIdx}
                            ref={isLatestUser ? latestUserMsgRef : null}
                            className="ai-chat-bubble-row is-user-msg"
                          >
                            <div className="ai-chat-bubble-box">
                              <span className="ai-bubble-author">Siz</span>
                              <div className="ai-bubble-text">
                                <p>{msg.content}</p>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      // AI message with modern avatar & action
                      return (
                        <div key={mIdx} className="ai-chat-bubble-row is-ai-msg">
                          <div className="ai-msg-avatar-col">
                            <div className="ai-avatar-badge">
                              <span>✨</span>
                            </div>
                          </div>
                          <div className="ai-msg-content-col">
                            <div className="ai-msg-header">
                              <span className="ai-msg-name">AI Ustoz</span>
                              <span className="ai-msg-tag">Tilshunos</span>
                            </div>
                            <div className="ai-chat-bubble-box">
                              <div className="ai-bubble-text">
                                <ReactMarkdown>{msg.content}</ReactMarkdown>
                              </div>
                            </div>
                            <div className="ai-msg-footer">
                              <button
                                type="button"
                                className="ai-msg-action-btn"
                                onClick={() => handleCopyMessage(msg.content, mIdx)}
                                title="Nusxa olish"
                              >
                                {copiedMsgIndex === mIdx ? (
                                  <span>Nusxalandi! ✓</span>
                                ) : (
                                  <>
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13">
                                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                    </svg>
                                    <span>Nusxa olish</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {/* Typewriter Streaming AI Message */}
                  {isStreaming && streamingAiText !== null && (
                    <div
                      ref={latestAiMsgRef}
                      className="ai-chat-bubble-row is-ai-msg is-streaming"
                    >
                      <div className="ai-msg-avatar-col">
                        <div className="ai-avatar-badge is-pulsing">
                          <span>✨</span>
                        </div>
                      </div>
                      <div className="ai-msg-content-col">
                        <div className="ai-msg-header">
                          <span className="ai-msg-name">AI Ustoz</span>
                          <span className="ai-streaming-pill">Yozmoqda...</span>
                        </div>
                        <div className="ai-chat-bubble-box">
                          <div className="ai-bubble-text">
                            <ReactMarkdown>{streamingAiText}</ReactMarkdown>
                            <span className="streaming-cursor-pulse">▋</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Animated Thinking State */}
                  {isChatSending && (
                    <div
                      ref={latestAiMsgRef}
                      className="ai-chat-bubble-row is-ai-msg is-thinking-state"
                    >
                      <div className="ai-msg-avatar-col">
                        <div className="ai-avatar-badge is-thinking">
                          <span>✨</span>
                        </div>
                      </div>
                      <div className="ai-msg-content-col">
                        <div className="thinking-bubble-box">
                          <div className="thinking-sparkle-anim">
                            <span className="sparkle-dot s1"></span>
                            <span className="sparkle-dot s2"></span>
                            <span className="sparkle-dot s3"></span>
                          </div>
                          <span className="thinking-text-label">AI Ustoz tahlil qilmoqda...</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Invisible bottom anchor for auto-scroll */}
                  <div ref={chatBottomRef} style={{ height: 1, minHeight: 1, pointerEvents: 'none' }} />
                </div>

                {/* Quick Prompts Chips Row */}
                <div className="ai-modal-chips-row">
                  <button
                    type="button"
                    className="ai-modal-chip"
                    onClick={() => handleSendChatMessage("Nega aynan ushbu zamon ishlatildi?")}
                    disabled={isChatSending || isStreaming}
                  >
                    ⏳ Nega bu zamon?
                  </button>
                  <button
                    type="button"
                    className="ai-modal-chip"
                    onClick={() => handleSendChatMessage("Shunga o'xshash 2 ta kundalik misol keltir.")}
                    disabled={isChatSending || isStreaming}
                  >
                    📝 2 ta o'xshash misol
                  </button>
                  <button
                    type="button"
                    className="ai-modal-chip"
                    onClick={() => handleSendChatMessage("Bu yerdagi iboralar va o'zak so'zlarni tushuntir.")}
                    disabled={isChatSending || isStreaming}
                  >
                    🔍 Iboralar va so'zlar
                  </button>
                  <button
                    type="button"
                    className="ai-modal-chip"
                    onClick={() => handleSendChatMessage("Gapning ma'nosini o'zbek tilida batafsil tushuntir.")}
                    disabled={isChatSending || isStreaming}
                  >
                    🇺🇿 O'zbekcha batafsil
                  </button>
                </div>

                {/* Modern Chat Input Container */}
                <div className="ai-modal-input-container">
                  <div className="ai-modal-input-capsule">
                    <div className="ai-input-sparkle" title="AI Ustoz">
                      <span>✨</span>
                    </div>
                    <textarea
                      rows={1}
                      className="ai-modal-textarea"
                      placeholder={
                        isChatSending || isStreaming 
                          ? "AI javob yozmoqda..." 
                          : "AI Ustozga savol bering (Enter — jo'natish)..."
                      }
                      value={chatInput}
                      onChange={(e) => {
                        setChatInput(e.target.value);
                        e.target.style.height = 'auto';
                        e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                      }}
                      onFocus={() => setIsChatInputFocused(true)}
                      onBlur={() => setIsChatInputFocused(false)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          if (!isChatSending && !isStreaming && chatInput.trim()) {
                            handleSendChatMessage();
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      className={`ai-modal-send-btn ${chatInput.trim() ? 'is-active' : ''}`}
                      onClick={() => handleSendChatMessage()}
                      disabled={isChatSending || isStreaming || !chatInput.trim()}
                      title={
                        isChatSending || isStreaming 
                          ? "AI javobini kuting..." 
                          : !chatInput.trim() 
                            ? "Savolingizni yozing" 
                            : "Yuborish (Enter)"
                      }
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="send-arrow-svg">
                        <line x1="12" y1="19" x2="12" y2="5"></line>
                        <polyline points="5 12 12 5 19 12"></polyline>
                      </svg>
                    </button>
                  </div>
                  <div className="ai-input-hint-row">
                    <span>💡 Enter — jo'natish · Shift+Enter — yangi qator</span>
                  </div>
                </div>
              </div>

              {/* Column 2: Avvaldan qilingan umumiy tahlil (Desktop: Right; Mobile: Tab 1) */}
              <div className={`ai-modal-col-analysis ${aiModalActiveTab === 'analysis' ? 'is-active-tab' : ''}`}>
                <div className="ai-panel-header">
                  <div className="ai-panel-title-wrap">
                    <span className="ai-panel-icon">📖</span>
                    <h4>Avvaldan qilingan tahlil</h4>
                  </div>
                  <span className="ai-panel-badge">
                    {isAnalyzingSub ? "⏳ Tahlil qilinmoqda..." : "To'liq tahlil"}
                  </span>
                </div>

                <div className="ai-analysis-content-scroll">
                  {currentSub?.gaps && currentSub.gaps.length > 0 ? (
                    <>
                      {currentSub.gaps.map((gap, gIdx) => (
                        <div key={gap.id || gIdx} className="ai-gap-card-dark">
                          {gap.text && gap.text !== currentSub.text && (
                            <div className="ai-gap-target-badge">🎯 {gap.text}</div>
                          )}
                          <div className="ai-dark-markdown">
                            <ReactMarkdown>{gap.aiAnalysis || "Ushbu ibora grammatikasi tahlil qilinmoqda..."}</ReactMarkdown>
                          </div>
                        </div>
                      ))}

                      {/* Gapdagi so'zlar list */}
                      {sentenceWords.length > 0 && (
                        <div className="ai-modal-words-wrap">
                          <div className="ai-modal-words-title">🔤 Gapdagi so'zlar:</div>
                          <div className="ai-modal-chips-grid">
                            {sentenceWords.map((sw, idx) => (
                              <div
                                key={idx}
                                className="ai-modal-word-pill"
                                onClick={(e) => handleWordClick(e, sw.text)}
                                title="Tarjimasi va talaffuzini ko'rish"
                              >
                                <span className="pill-en">{sw.text}</span>
                                {sw.translation && <span className="pill-uz">{sw.translation}</span>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : isAnalyzingSub ? (
                    <div className="ai-modal-auto-analyzing">
                      <div className="auto-analyzing-icon-box">
                        <div className="auto-analyzing-pulse-ring"></div>
                        <span className="auto-analyzing-sparkle">✨</span>
                      </div>
                      <h5>Tahlil qilinmoqda...</h5>
                      <p>
                        AI Ustoz ushbu gapning grammatikasi, so'zma-so'z arxitekturasi va ma'nosini avtomatik tahlil qilmoqda.
                      </p>
                      <div className="analyzing-progress-loader">
                        <div className="analyzing-progress-bar"></div>
                      </div>
                    </div>
                  ) : (
                    <div className="ai-modal-no-analysis">
                      <div className="empty-analysis-icon">📝</div>
                      <h5>Tahlil topilmadi</h5>
                      <p>Ushbu gap bo'yicha tahlilni yaratish uchun tugmani bosing.</p>
                      <button
                        type="button"
                        className="btn-create-analysis-dark"
                        onClick={handleAnalyzeCurrentSub}
                        disabled={isAnalyzingSub}
                      >
                        {isAnalyzingSub ? "⏳ Tahlil qilinmoqda..." : "⚡ AI tahlilini yaratish"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>,
        modalMountNode || document.body
      )}

      {/* Subscription Plans Modal */}
      <SubscriptionPlansModal 
        isOpen={isSubscriptionModalOpen} 
        onClose={() => setIsSubscriptionModalOpen(false)}
        onSubscriptionUpdated={() => {
          checkSubscription();
        }}
      />
    </div>
  );
};

export default PlayerPage;
