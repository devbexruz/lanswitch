import { useState, useEffect, useRef } from 'react';
import { api, openTelegramBotChat } from '../utils/api';
import { autoFullscreenOnDesktop, toggleAppFullscreen, showTelegramBackButton, hideTelegramBackButton } from '../utils/telegram';
import type { 
  TeacherGroup, CreateAssignmentPayload, AssignmentSummary, 
  AssignmentReport, GroupMember, StudentTimelineAssignment,
  Book, BookPart, BookUnit, BookWord, QuizQuestion,
  CustomVocabularyCollection, AddCustomWordPayload
} from '../utils/api';
import { 
  PlusCircle, CheckCircle2, XCircle, AlertTriangle, Lock,
  Send, BookOpen, ChevronRight, RefreshCw, Clock, Shield,
  Trash2, Eye, Volume2, ArrowLeft, Trophy, Sparkles, Check,
  Film, Library, X, ChevronDown, Users, Maximize2, Minimize2, FileText, Video, Save, Download, ExternalLink, Settings, HelpCircle,
  GraduationCap, BarChart2, Calendar, AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import ProfileDropdown from '../components/ProfileDropdown';
import BottomNav from '../components/BottomNav';
import SubscriptionPlansModal from '../components/SubscriptionPlansModal';
import MoviesSection from '../components/MoviesSection';
import './MoviesPage.css';

// Uz-UZ friendly deadline formatter & presets helper
export const formatFriendlyDeadline = (isoDate?: string | null): { formatted: string; badge: string; isExpired: boolean; timeLeftStr: string } => {
  if (!isoDate) {
    return { formatted: 'Belgilanmagan (Muddatsiz)', badge: 'Muddatsiz', isExpired: false, timeLeftStr: 'Muddatsiz' };
  }
  const target = new Date(isoDate);
  if (isNaN(target.getTime())) {
    return { formatted: 'Belgilanmagan', badge: 'Muddatsiz', isExpired: false, timeLeftStr: 'Muddatsiz' };
  }
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  const isExpired = diffMs <= 0;

  const monthNames = [
    'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
    'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'
  ];
  const dayNames = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

  const dayOfWeek = dayNames[target.getDay()];
  const day = target.getDate();
  const month = monthNames[target.getMonth()];
  const hours = target.getHours().toString().padStart(2, '0');
  const minutes = target.getMinutes().toString().padStart(2, '0');
  const timeStr = `${hours}:${minutes}`;

  const dateStr = `${day}-${month}, ${dayOfWeek} • ${timeStr}`;

  if (isExpired) {
    const passedMins = Math.abs(Math.floor(diffMs / 60000));
    const passedHours = Math.floor(passedMins / 60);
    const passedDays = Math.floor(passedHours / 24);

    let passedStr = '';
    if (passedDays > 0) passedStr = `${passedDays} kun avval`;
    else if (passedHours > 0) passedStr = `${passedHours} soat avval`;
    else passedStr = `${Math.max(1, passedMins)} daqiqa avval`;

    return {
      formatted: dateStr,
      badge: `Muddati o'tgan (${passedStr})`,
      isExpired: true,
      timeLeftStr: passedStr
    };
  }

  // Future deadline
  const leftMins = Math.floor(diffMs / 60000);
  const leftHours = Math.floor(leftMins / 60);
  const leftDays = Math.floor(leftHours / 24);

  let leftStr = '';
  if (leftDays > 0) {
    const remHours = leftHours % 24;
    leftStr = remHours > 0 ? `${leftDays} kun ${remHours} soat` : `${leftDays} kun`;
  } else if (leftHours > 0) {
    const remMins = leftMins % 60;
    leftStr = remMins > 0 ? `${leftHours} soat ${remMins} daq` : `${leftHours} soat`;
  } else {
    leftStr = `${Math.max(1, leftMins)} daqiqa`;
  }

  const isToday = now.toDateString() === target.toDateString();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow = tomorrow.toDateString() === target.toDateString();

  let friendlyPrefix = '';
  if (isToday) friendlyPrefix = `Bugun ${timeStr}`;
  else if (isTomorrow) friendlyPrefix = `Ertaga ${timeStr}`;
  else friendlyPrefix = `${day}-${month} (${dayOfWeek}) ${timeStr}`;

  return {
    formatted: friendlyPrefix,
    badge: `Qolgan: ${leftStr}`,
    isExpired: false,
    timeLeftStr: leftStr
  };
};

export const getDeadlinePresets = () => {
  const now = new Date();

  // 1. Ertaga 20:00
  const d1 = new Date(now);
  d1.setDate(now.getDate() + 1);
  d1.setHours(20, 0, 0, 0);

  // 2. Ertaga 22:00
  const d2 = new Date(now);
  d2.setDate(now.getDate() + 1);
  d2.setHours(22, 0, 0, 0);

  // 3. 2 kundan keyin 20:00
  const d3 = new Date(now);
  d3.setDate(now.getDate() + 2);
  d3.setHours(20, 0, 0, 0);

  // 4. 3 kundan keyin 20:00
  const d4 = new Date(now);
  d4.setDate(now.getDate() + 3);
  d4.setHours(20, 0, 0, 0);

  // 5. 1 hafta (7 kundan keyin 20:00)
  const d5 = new Date(now);
  d5.setDate(now.getDate() + 7);
  d5.setHours(20, 0, 0, 0);

  const toInputVal = (d: Date) => {
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    const hours = d.getHours().toString().padStart(2, '0');
    const minutes = d.getMinutes().toString().padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  return [
    { label: 'Ertaga 20:00', iso: toInputVal(d1) },
    { label: 'Ertaga 22:00', iso: toInputVal(d2) },
    { label: '2 kundan keyin (20:00)', iso: toInputVal(d3) },
    { label: '3 kundan keyin (20:00)', iso: toInputVal(d4) },
    { label: '1 hafta', iso: toInputVal(d5) }
  ];
};

export default function TeacherDashboardPage() {
  const { user, isAuthenticated, isAuthLoading, checkAuth, setRole, hasSubscription, subscription, checkSubscription } = useAuth();
  const navigate = useNavigate();

  // Foydalanuvchi tizimga kirmagan bo'lsa, birdan asosiy sahifaga yo'naltirish
  useEffect(() => {
    if (!isAuthLoading && (!isAuthenticated || !user)) {
      navigate('/', { replace: true });
    }
  }, [isAuthLoading, isAuthenticated, user, navigate]);

  const [showSubscriptionModal, setShowSubscriptionModal] = useState(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return p.get('open_plans') === '1' || p.get('open_plans') === 'true';
    } catch {
      return false;
    }
  });
  const isTeacherRole = Boolean(user?.isAdmin || user?.role === 'Teacher');
  const isTeacherSubActive = Boolean(user?.isAdmin || user?.role === 'Teacher' || (hasSubscription && subscription?.targetRole === 'Teacher'));
  const userBalance = user?.balance ?? 0;
  const estTeacherDays = Math.floor(userBalance / 3300);
  const estTeacherHours = Math.floor((userBalance % 3300) / 137.5);
  const estTeacherDuration = estTeacherDays > 0 
    ? `${estTeacherDays} kun${estTeacherHours > 0 ? ` ${estTeacherHours} soat` : ''}` 
    : `${estTeacherHours} soat`;
  const [groupToDelete, setGroupToDelete] = useState<TeacherGroup | null>(null);
  const [isDeletingGroup, setIsDeletingGroup] = useState(false);

  // Obuna modal faqat foydalanuvchi tugmani bosgandagina ochiladi (avtomatik popup qilinmaydi)

  const handleAddGroupClick = () => {
    if (!isTeacherSubActive) {
      if (subscription?.targetRole === 'Student') {
        alert("Yangi guruh qo'shish va guruhni boshqarish faqat 'Ustoz' tarifida mavjud! Sizning joriy tarifingiz 'Student Premium'. Iltimos, tarifingizni 'Ustoz Standart' tarifiga o'tkazing!");
      } else {
        alert("Yangi guruh qo'shish uchun faol 'Ustoz' tarifiga ega bo'lishingiz kerak. Iltimos, avval tarif rejasini faollashtiring.");
      }
      setShowSubscriptionModal(true);
      return;
    }
    const anyLimitExceeded = groups.some(g => g.isGroupLimitExceeded);
    const maxGroups = subscription?.maxGroups ?? 0;
    if (!user?.isAdmin && (anyLimitExceeded || (maxGroups > 0 && groups.length >= maxGroups))) {
      alert(`Guruhlar soni tarifingizdagi limitdan (${maxGroups} ta) ko'p yoki unga teng bo'lganligi sababli yangi guruh qo'sha olmaysiz. Iltimos, ortiqcha guruhlarni o'chiring yoki tarifingizni upgrade qiling!`);
      setShowSubscriptionModal(true);
      return;
    }
    openTelegramBotChat('lanswitchbot');
  };

  const handleConfirmDeleteGroup = async () => {
    if (!groupToDelete) return;
    setIsDeletingGroup(true);
    try {
      await api.deleteGroup(groupToDelete.id, user?.id);
      alert("✅ Guruh muvaffaqiyatli o'chirildi va barcha ma'lumotlar alohida xavfsiz arxiv bazasiga nusxalandi.");
      const deletedId = groupToDelete.id;
      setGroupToDelete(null);
      await loadGroups();
      if (selectedGroup?.id === deletedId) {
        setSelectedGroup(null);
      }
    } catch (err: any) {
      alert(`❌ Xatolik: ${err.message || "Guruhni o'chirishda xatolik yuz berdi"}`);
    } finally {
      setIsDeletingGroup(false);
    }
  };

  // 1. Top Navigation: 3 Core Panels (Classroom, Movies, Vocabulary)
  const [mainTab, setMainTab] = useState<'classroom' | 'movies' | 'vocabulary'>(() => {
    const saved = localStorage.getItem('lanswitch_teacher_main_tab');
    return (saved === 'movies' || saved === 'vocabulary' || saved === 'classroom') ? saved : 'classroom';
  });

  // 2. Classroom & Group Management State
  const tab = 'All';
  const [groups, setGroups] = useState<TeacherGroup[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<TeacherGroup | null>(null);
  const [showGroupDrawer, setShowGroupDrawer] = useState(false);
  const [viewMode, setViewMode] = useState<'assignments' | 'students' | 'create_assignment'>(() => {
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    if (urlParams?.get('tab') === 'create_assignment' || urlParams?.get('draft_code')) {
      return 'create_assignment';
    }
    const saved = localStorage.getItem('lanswitch_teacher_view_mode');
    return (saved === 'assignments' || saved === 'students') ? saved : 'assignments';
  });
  const [assignments, setAssignments] = useState<AssignmentSummary[]>([]);
  const [assignmentTab, setAssignmentTab] = useState<'active' | 'history'>('active');

  // Edit Assignment Modal State
  const [editingAssignment, setEditingAssignment] = useState<AssignmentReport | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [editItems, setEditItems] = useState<{ id: number; title: string; itemType: string; instructions: string }[]>([]);
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [isSyncing, setIsSyncing] = useState(false);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);

  // Group Members Tab State
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [memberFilter, setMemberFilter] = useState<'active' | 'inactive'>('active');

  // Student Timeline Modal State
  const [showTimelineModal, setShowTimelineModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<GroupMember | null>(null);
  const [studentTimeline, setStudentTimeline] = useState<StudentTimelineAssignment[]>([]);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);

  // Assignment Report State ("Hisobot va tekshirish")
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState<AssignmentReport | null>(null);
  const [reportFilter, setReportFilter] = useState<'all' | 'full_done' | 'punishment' | 'punished' | 'pending'>('all');
  const [isReminding, setIsReminding] = useState(false);
  const [remindSuccess, setRemindSuccess] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [deletingAssignmentId, setDeletingAssignmentId] = useState<number | null>(null);
  const [sendingAttId, setSendingAttId] = useState<number | null>(null);

  // Punishment Comment Modal State
  const [penaltyModal, setPenaltyModal] = useState<{
    assignmentId: number;
    studentId: number;
    studentName: string;
    itemId?: number;
    itemTitle?: string;
  } | null>(null);
  const [penaltyComment, setPenaltyComment] = useState('');
  const [penaltyError, setPenaltyError] = useState<string | null>(null);
  const [isSubmittingPenalty, setIsSubmittingPenalty] = useState(false);

  // Student Detail Review Modal ("Ko'rish & Tekshirish")
  const [detailReviewStudent, setDetailReviewStudent] = useState<any | null>(null);

  // Jarimalar bajarilishi modal holati ("Jarimalar bajarildi")
  const [resolvePenaltyStudent, setResolvePenaltyStudent] = useState<any | null>(null);
  const [isResolvingPenalties, setIsResolvingPenalties] = useState(false);

  // Create Assignment Page State (Starts empty, customizable default template & AI command bar)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreatingAssignment, setIsCreatingAssignment] = useState(false);
  const [activeDraftCode, setActiveDraftCode] = useState<string | null>(() => {
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    return urlParams?.get('draft_code') || null;
  });
  const [customTitle, setCustomTitle] = useState(`${new Date().toLocaleDateString('uz-UZ')} Darsi`);
  const [customDeadline, setCustomDeadline] = useState<string>(() => {
    const d = new Date(Date.now() + 24 * 3600 * 1000);
    d.setHours(21, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [aiPromptInput, setAiPromptInput] = useState('');
  const [isRefiningDraft, setIsRefiningDraft] = useState(false);
  const [aiChatHistory, setAiChatHistory] = useState<Array<{ id: string; role: 'user' | 'assistant'; text: string; time: string }>>([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Assalomu alaykum ustoz! Men LanSwitch AI yordamchisiman. Topshiriq rejasiga nima qo'shish yoki o'zgartirish kerakligini tabiiy tilda yozing (masalan: '1. Essential Unit 4 ni qo'sh, 2. 1 daqiqa speaking ber, 3. Muddatni ertaga 21:00 qil').",
      time: 'Hozir'
    }
  ]);
  const aiTextareaRef = useRef<HTMLTextAreaElement>(null);
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);
  const [isAiChatMinimized, setIsAiChatMinimized] = useState(false);
  const [createMobileTab, setCreateMobileTab] = useState<'chat' | 'draft'>('chat');
  const [showCustomDeadlineInput, setShowCustomDeadlineInput] = useState(false);
  const [showCustomEditDeadlineInput, setShowCustomEditDeadlineInput] = useState(false);

  useEffect(() => {
    if (viewMode === 'create_assignment' && chatMessagesEndRef.current) {
      chatMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [aiChatHistory, isRefiningDraft, viewMode, createMobileTab]);
  const [showTemplateDropdown, setShowTemplateDropdown] = useState(false);
  const [items, setItems] = useState<Array<{
    orderIndex: number;
    itemType: 'TextReminder' | 'Vocabulary' | 'MediaSubmission';
    title: string;
    instructions: string;
    targetUnitId?: number;
    targetCustomCollectionId?: number;
    isReminderOnly?: boolean;
    vocabMode?: 'book' | 'custom';
  }>>([]);
  const [hasDefaultTemplate, setHasDefaultTemplate] = useState(() => {
    return !!localStorage.getItem('lanswitch_teacher_assignment_template');
  });

  // Books hierarchy for Create Assignment modal
  const [booksList, setBooksList] = useState<Book[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [bookPartsList, setBookPartsList] = useState<BookPart[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<number | null>(null);
  const [partUnitsList, setPartUnitsList] = useState<BookUnit[]>([]);

  // 3. Movies State (For Teachers)
  const [movies, setMovies] = useState<any[]>([]);
  const [movieSearch, setMovieSearch] = useState('');
  const [selectedMovieLevel, setSelectedMovieLevel] = useState<string>('All');
  const [selectedMovieCategory, setSelectedMovieCategory] = useState<number | 'all'>('all');
  const [selectedMovieType, setSelectedMovieType] = useState<'all' | 'film' | 'serial'>('all');
  const [movieLangFilter, setMovieLangFilter] = useState<'all' | 'en' | 'ru'>(() => {
    try {
      const saved = localStorage.getItem('lanswitch_movie_lang_filter');
      if (saved === 'all' || saved === 'en' || saved === 'ru') return saved;
      const appLang = localStorage.getItem('lanswitch_learning_lang');
      if (appLang === 'ru') return 'ru';
    } catch {}
    return 'all';
  });
  const [movieCategories, setMovieCategories] = useState<any[]>([]);
  const [continueWatching, setContinueWatching] = useState<any[]>([]);
  const [isLoadingMovies, setIsLoadingMovies] = useState(false);

  // 4. Vocabulary Browser State (For Teachers)
  const [vocabBooks, setVocabBooks] = useState<Book[]>([]);
  const [selectedVocabBook, setSelectedVocabBook] = useState<Book | null>(null);
  const [vocabParts, setVocabParts] = useState<BookPart[]>([]);
  const [selectedVocabPart, setSelectedVocabPart] = useState<BookPart | null>(null);
  const [vocabUnits, setVocabUnits] = useState<BookUnit[]>([]);
  const [vocabWords, setVocabWords] = useState<BookWord[]>([]);
  const [vocabStep, setVocabStep] = useState<'books' | 'parts' | 'units'>('books');

  // Flashcards & Quiz Modal State (For Teachers)
  const [vocabModalOpen, setVocabModalOpen] = useState(false);
  const [currentVocabTitle, setCurrentVocabTitle] = useState('Lug\'at');
  const [vocabMode, setVocabMode] = useState<'flashcards' | 'quiz'>('flashcards');
  const [currentWordIdx, setCurrentWordIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // 4.1 Custom Vocabulary Collections State (For Teachers)
  const [vocabTab, setVocabTab] = useState<'books' | 'custom'>('custom');
  const [customCollections, setCustomCollections] = useState<CustomVocabularyCollection[]>([]);
  const [selectedCustomCollection, setSelectedCustomCollection] = useState<CustomVocabularyCollection | null>(null);
  const [isLoadingCollections, setIsLoadingCollections] = useState(false);
  const [showCreateCollectionModal, setShowCreateCollectionModal] = useState(false);
  const [showAddWordModal, setShowAddWordModal] = useState(false);
  const [showAiWordsModal, setShowAiWordsModal] = useState(false);

  // Create Collection Form
  const [colTitle, setColTitle] = useState('');
  const [colDesc, setColDesc] = useState('');
  const [colScope, setColScope] = useState<'AllStudents' | 'Group'>('AllStudents');
  const [colGroupId, setColGroupId] = useState<number | null>(null);
  const [colLangId, setColLangId] = useState<number>(2); // 2: English, 3: Russian
  const [isSavingCollection, setIsSavingCollection] = useState(false);

  // Add Word Form
  const [newWordText, setNewWordText] = useState('');
  const [newWordUz, setNewWordUz] = useState('');
  const [newWordIpa, setNewWordIpa] = useState('');
  const [newWordPos, setNewWordPos] = useState('');
  const [newWordExample, setNewWordExample] = useState('');
  const [isAddingWord, setIsAddingWord] = useState(false);

  // AI Words Form
  const [aiWordLang, setAiWordLang] = useState('Ingliz tili');
  const [aiWordText, setAiWordText] = useState('');
  const [aiWordTheme, setAiWordTheme] = useState('');
  const [isGeneratingAiWords, setIsGeneratingAiWords] = useState(false);
  const [aiGeneratedWords, setAiGeneratedWords] = useState<AddCustomWordPayload[]>([]);
  const [isSavingAiWords, setIsSavingAiWords] = useState(false);

  useEffect(() => {
    // If URL has user_id or telegram_id, try to resolve and sync
    const urlParams = new URLSearchParams(window.location.search);
    const queryTgId = urlParams.get('telegram_id');
    if (!user && queryTgId) {
      api.getUserByTelegram(queryTgId).then(u => {
        if (u) {
          localStorage.setItem('lanswitch_user', JSON.stringify(u));
          checkAuth();
        }
      });
    }

    loadGroups();
  }, [tab, user?.id]);

  useEffect(() => {
    const tg = typeof window !== 'undefined' ? (window as any).Telegram?.WebApp : undefined;
    const platform = (tg?.platform || '').toLowerCase();
    const isMobile = ['android', 'ios'].includes(platform) || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');

    const updateFsState = () => {
      let fs = false;
      if (isMobile) {
        fs = Boolean(tg?.isFullscreen);
      } else {
        fs = Boolean(document.fullscreenElement || (document as any).webkitFullscreenElement);
      }
      setIsFullscreen(fs);
      document.documentElement.classList.toggle('is-fullscreen', fs);
      document.documentElement.classList.toggle('is-tma-fullscreen', fs);
      window.dispatchEvent(new Event('resize'));
    };

    if (tg) {
      try {
        tg.ready?.();
        tg.expand?.();
        autoFullscreenOnDesktop();
        if (typeof tg.setHeaderColor === 'function') {
          tg.setHeaderColor('#1D4ED8');
        }
        if (typeof tg.setBackgroundColor === 'function') {
          tg.setBackgroundColor('#EFF6FF');
        }

        // Listen for Telegram WebApp fullscreen change events (Bot API 8.0+)
        if (typeof tg.onEvent === 'function') {
          tg.onEvent('fullscreenChanged', updateFsState);
          tg.onEvent('fullscreenFailed', () => {
            tg.expand?.();
            updateFsState();
          });
        }
      } catch (e) {
        console.warn('Telegram WebApp full screen error:', e);
      }
    }

    const handleFsChange = () => {
      updateFsState();
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);

    updateFsState();

    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
      if (tg && typeof tg.offEvent === 'function') {
        try {
          tg.offEvent('fullscreenChanged', updateFsState);
        } catch {}
      }
    };
  }, []);

  const toggleFullscreen = () => {
    toggleAppFullscreen(isFullscreen, setIsFullscreen);
  };

  // Telegram Native BackButton synchronization
  useEffect(() => {
    if (penaltyModal) {
      showTelegramBackButton(() => setPenaltyModal(null));
    } else if (resolvePenaltyStudent) {
      showTelegramBackButton(() => setResolvePenaltyStudent(null));
    } else if (detailReviewStudent) {
      showTelegramBackButton(() => setDetailReviewStudent(null));
    } else if (showReportModal) {
      showTelegramBackButton(() => setShowReportModal(false));
    } else if (viewMode === 'create_assignment') {
      showTelegramBackButton(() => setViewMode('assignments'));
    } else if (showCreateModal) {
      showTelegramBackButton(() => setShowCreateModal(false));
    } else if (showTimelineModal) {
      showTelegramBackButton(() => setShowTimelineModal(false));
    } else if (showGroupDrawer) {
      showTelegramBackButton(() => setShowGroupDrawer(false));
    } else if (selectedGroup) {
      showTelegramBackButton(() => setSelectedGroup(null));
    } else if (mainTab !== 'classroom') {
      showTelegramBackButton(() => setMainTab('classroom'));
    } else {
      hideTelegramBackButton();
    }

    return () => {
      hideTelegramBackButton();
    };
  }, [
    penaltyModal, resolvePenaltyStudent, detailReviewStudent, 
    showReportModal, viewMode, showCreateModal, showTimelineModal, 
    showGroupDrawer, selectedGroup, mainTab
  ]);

  useEffect(() => {
    localStorage.setItem('lanswitch_last_route', '/teacher');
    checkSubscription();
    if (user && user.role !== 'Teacher') {
      setRole('Teacher').catch(console.warn);
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    localStorage.setItem('lanswitch_teacher_main_tab', mainTab);
    if (mainTab === 'movies') {
      loadMovies();
    } else if (mainTab === 'vocabulary') {
      loadVocabBooks();
      loadCustomCollections();
    }
  }, [mainTab]);

  useEffect(() => {
    localStorage.setItem('lanswitch_teacher_view_mode', viewMode);
    if (viewMode === 'create_assignment') {
      loadCustomCollections();
    }
  }, [viewMode]);

  const loadGroups = async () => {
    setIsLoadingGroups(true);
    const currentTeacherId = user?.id;
    const res = await api.getTeacherGroups(tab, currentTeacherId);
    setGroups(res);
    setIsLoadingGroups(false);

    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const queryDraftCode = urlParams?.get('draft_code');
    const queryGroupId = urlParams?.get('group_id');
    const queryTab = urlParams?.get('tab');

    if (res.length > 0) {
      let target: TeacherGroup | undefined;
      if (queryGroupId) {
        target = res.find(g => g.id.toString() === queryGroupId);
      }
      if (!target) {
        const savedGroupId = localStorage.getItem('lanswitch_teacher_selected_group_id');
        target = res.find(g => g.id.toString() === savedGroupId) || res.find(g => g.id === selectedGroup?.id) || res[0];
      }
      setSelectedGroup(target);
      loadGroupAssignments(target.id, currentTeacherId);
      loadMembers(target.id);
    } else {
      setSelectedGroup(null);
    }

    if (queryDraftCode) {
      setActiveDraftCode(queryDraftCode);
      setViewMode('create_assignment');
      api.getHomeworkDraft(queryDraftCode).then(draft => {
        if (draft) {
          if (draft.title) setCustomTitle(draft.title);
          if (draft.deadline) {
            try {
              setCustomDeadline(new Date(draft.deadline).toISOString().slice(0, 16));
            } catch {}
          }
          if (Array.isArray(draft.items)) {
            setItems(draft.items.map((it, idx) => ({
              orderIndex: idx + 1,
              itemType: it.itemType,
              title: it.title,
              instructions: it.instructions || '',
              targetUnitId: it.targetUnitId,
              vocabMode: 'book'
            })));
          }
          if (draft.groupId) {
            const foundGroup = res.find(g => g.id === draft.groupId);
            if (foundGroup) {
              setSelectedGroup(foundGroup);
            }
          }
        }
      });
    } else if (queryTab === 'create_assignment') {
      setViewMode('create_assignment');
    }
  };

  const loadGroupAssignments = async (groupId: number, teacherId?: number) => {
    const tId = teacherId ?? user?.id;
    const res = await api.getGroupAssignments(groupId, tId);
    setAssignments(res);
  };

  const loadMembers = async (groupId: number) => {
    const res = await api.getGroupMembersList(groupId, true);
    setMembers(res);
  };

  const handleSelectGroup = (g: TeacherGroup) => {
    setSelectedGroup(g);
    localStorage.setItem('lanswitch_teacher_selected_group_id', g.id.toString());
    loadGroupAssignments(g.id);
    loadMembers(g.id);
  };

  const handleSyncMembers = async () => {
    if (!selectedGroup) return;
    if (!isTeacherSubActive) {
      if (subscription?.targetRole === 'Student') {
        alert("Guruh a'zolarini yangilash va sinxronlash faqat 'Ustoz' tarifida mavjud! Sizning joriy tarifingiz 'Student Premium'. Iltimos, tarifingizni 'Ustoz Standart' tarifiga o'tkazing!");
      } else {
        alert("Guruh a'zolarini yangilash va boshqarish uchun faol 'Ustoz' tarifi talab qilinadi!");
      }
      setShowSubscriptionModal(true);
      return;
    }
    setIsSyncing(true);
    try {
      const res = await api.syncGroupMembers(selectedGroup.id, user?.id);
      alert(`✅ ${res.message || 'Guruh a\'zolari muvaffaqiyatli yangilandi!'}`);
      await loadGroups();
      await loadGroupAssignments(selectedGroup.id);
      await loadMembers(selectedGroup.id);
    } catch (err: any) {
      alert(`❌ Xatolik: ${err.message || 'Sinxronizatsiya muvaffaqiyatsiz bo\'ldi'}`);
    } finally {
      setIsSyncing(false);
    }
  };

  // Movies loader
  const loadMovies = async () => {
    setIsLoadingMovies(true);
    try {
      const [data, catRes] = await Promise.all([
        api.getMovies(),
        fetch('/api/media/categories').then(r => r.ok ? r.json() : []).catch(() => [])
      ]);
      setMovies(data);
      if (Array.isArray(catRes)) {
        setMovieCategories(catRes);
      }
    } catch (err) {
      console.error("Error loading movies or categories", err);
    } finally {
      setIsLoadingMovies(false);
    }
    fetchContinueWatching();
  };

  const fetchContinueWatching = async () => {
    if (!user?.id) return;
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('lanswitch_token');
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

  // Vocabulary books loader
  const loadVocabBooks = async () => {
    const books = await api.getBooks();
    setVocabBooks(books);
  };

  const handleSelectVocabBook = async (book: Book) => {
    setSelectedVocabBook(book);
    const parts = await api.getBookParts(book.id);
    setVocabParts(parts);
    setVocabStep('parts');
  };

  const handleSelectVocabPart = async (part: BookPart) => {
    setSelectedVocabPart(part);
    const units = await api.getBookUnits(part.id);
    setVocabUnits(units);
    setVocabStep('units');
  };

  const openVocabModalForUnit = async (unit: BookUnit, initialMode: 'flashcards' | 'quiz') => {
    setCurrentVocabTitle(unit.title);
    setVocabMode(initialMode);
    setCurrentWordIdx(0);
    setIsFlipped(false);
    setQuizFinished(false);
    setQuizScore(0);
    setQuizIdx(0);
    setSelectedOption(null);

    const words = await api.getUnitWords(unit.id);
    setVocabWords(words);

    const questions = await api.generateQuiz(unit.id);
    setQuizQuestions(questions);

    setVocabModalOpen(true);
  };

  const loadCustomCollections = async () => {
    const currentTeacherId = user?.id;
    if (!currentTeacherId) return;
    setIsLoadingCollections(true);
    try {
      const list = await api.getCustomCollections({ teacherId: currentTeacherId });
      setCustomCollections(list);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingCollections(false);
    }
  };

  const handleSelectCustomCollection = async (col: CustomVocabularyCollection) => {
    try {
      const full = await api.getCustomCollectionById(col.id);
      setSelectedCustomCollection(full || col);
    } catch {
      setSelectedCustomCollection(col);
    }
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!colTitle.trim() || !user?.id) return;
    setIsSavingCollection(true);
    try {
      const created = await api.createCustomCollection({
        title: colTitle.trim(),
        description: colDesc.trim() || undefined,
        languageId: colLangId,
        targetScope: colScope,
        targetGroupId: colScope === 'Group' ? (colGroupId ?? undefined) : undefined
      }, user.id);
      setShowCreateCollectionModal(false);
      setColTitle('');
      setColDesc('');
      setColScope('AllStudents');
      setColGroupId(null);
      await loadCustomCollections();
      setSelectedCustomCollection(created);
    } catch (err: any) {
      alert(err.message || "To'plam yaratishda xatolik yuz berdi");
    } finally {
      setIsSavingCollection(false);
    }
  };

  const handleDeleteCollection = async (colId: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm("Haqiqatan ham ushbu lug'atlar to'plamini o'chirmoqchimisiz?")) return;
    try {
      await api.deleteCustomCollection(colId);
      if (selectedCustomCollection?.id === colId) {
        setSelectedCustomCollection(null);
      }
      await loadCustomCollections();
    } catch (err: any) {
      alert(err.message || "To'plamni o'chirishda xatolik");
    }
  };

  const handleAddSingleWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomCollection || !newWordText.trim() || !newWordUz.trim()) return;
    setIsAddingWord(true);
    try {
      await api.addWordsToCustomCollection(selectedCustomCollection.id, [{
        word: newWordText.trim(),
        translationUz: newWordUz.trim(),
        ipa: newWordIpa.trim() || undefined,
        partOfSpeech: newWordPos.trim() || undefined,
        exampleSentence: newWordExample.trim() || undefined
      }]);
      setShowAddWordModal(false);
      setNewWordText('');
      setNewWordUz('');
      setNewWordIpa('');
      setNewWordPos('');
      setNewWordExample('');
      const updated = await api.getCustomCollectionById(selectedCustomCollection.id);
      if (updated) setSelectedCustomCollection(updated);
      await loadCustomCollections();
    } catch (err: any) {
      alert(err.message || "So'zni qo'shishda xatolik");
    } finally {
      setIsAddingWord(false);
    }
  };

  const handleDeleteWord = async (wordId: number) => {
    if (!selectedCustomCollection) return;
    if (!confirm("So'zni o'chirmoqchimisiz?")) return;
    try {
      await api.deleteCustomWord(wordId);
      const updated = await api.getCustomCollectionById(selectedCustomCollection.id);
      if (updated) setSelectedCustomCollection(updated);
      await loadCustomCollections();
    } catch (err: any) {
      alert(err.message || "So'zni o'chirishda xatolik");
    }
  };

  const handleGenerateAiWords = async () => {
    if (!aiWordText.trim()) {
      alert("Iltimos, matn yoki so'zlar ro'yxatini kiriting");
      return;
    }
    setIsGeneratingAiWords(true);
    try {
      const generated = await api.aiGenerateVocabularyWords({
        text: aiWordText.trim(),
        language: aiWordLang,
        contextOrTheme: aiWordTheme.trim() || undefined
      });
      setAiGeneratedWords(generated);
    } catch (err: any) {
      alert(err.message || "AI generatsiyasida xatolik yuz berdi");
    } finally {
      setIsGeneratingAiWords(false);
    }
  };

  const handleSaveAiWordsToCollection = async () => {
    if (!selectedCustomCollection || aiGeneratedWords.length === 0) return;
    setIsSavingAiWords(true);
    try {
      await api.addWordsToCustomCollection(selectedCustomCollection.id, aiGeneratedWords);
      setShowAiWordsModal(false);
      setAiGeneratedWords([]);
      setAiWordText('');
      const updated = await api.getCustomCollectionById(selectedCustomCollection.id);
      if (updated) setSelectedCustomCollection(updated);
      await loadCustomCollections();
    } catch (err: any) {
      alert(err.message || "So'zlarni to'plamga saqlashda xatolik");
    } finally {
      setIsSavingAiWords(false);
    }
  };

  const openVocabModalForCustomCollection = async (col: CustomVocabularyCollection, initialMode: 'flashcards' | 'quiz') => {
    setCurrentVocabTitle(col.title);
    setVocabMode(initialMode);
    setCurrentWordIdx(0);
    setIsFlipped(false);
    setQuizFinished(false);
    setQuizScore(0);
    setQuizIdx(0);
    setSelectedOption(null);

    let fullCol = col;
    if (!fullCol.words || fullCol.words.length === 0) {
      const f = await api.getCustomCollectionById(col.id);
      if (f) fullCol = f;
    }

    const bWords: BookWord[] = (fullCol.words || []).map(w => ({
      id: w.id,
      unitId: 0,
      word: w.word,
      ipa: w.ipa,
      translationUz: w.translationUz,
      partOfSpeech: w.partOfSpeech,
      exampleSentence: w.exampleSentence
    }));
    setVocabWords(bWords);

    const questions = await api.generateCustomCollectionQuiz(col.id);
    setQuizQuestions(questions);

    setVocabModalOpen(true);
  };

  const playPronunciation = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleQuizAnswer = (optionIdx: number, isCorrect: boolean) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionIdx);
    if (isCorrect) setQuizScore(prev => prev + 1);

    setTimeout(() => {
      if (quizIdx + 1 < quizQuestions.length) {
        setQuizIdx(prev => prev + 1);
        setSelectedOption(null);
      } else {
        setQuizFinished(true);
      }
    }, 1200);
  };

  // Report & Review Full-Screen View
  const handleOpenReport = async (assignmentId: number) => {
    if (selectedGroup?.isSubscriptionExpired || !isTeacherSubActive) {
      if (subscription?.targetRole === 'Student') {
        alert("Topshiriqlarni tekshirish faqat 'Ustoz' tarifida mavjud. Iltimos, tarifingizni 'Ustoz Standart' tarifiga o'tkazing!");
      } else if ((user?.balance || 0) > 0) {
        alert("Ustozlik tarifi faol emas. Balansingizdagi mablag' bilan tarifingizni 'Ustoz Standart' tarifiga o'tkazing!");
      } else {
        alert("Topshiriqlarni tekshirish va hisobotlar uchun hisobingizga pul tashlang (balansni to'ldiring) va 'Ustoz Standart' tarifini faollashtiring!");
      }
      setShowSubscriptionModal(true);
      return;
    }
    try {
      const rep = await api.getAssignmentReport(assignmentId, user?.id);
      if (rep) {
        setSelectedReport(rep);
        setShowReportModal(true);
        setReportFilter('all');
        setRemindSuccess(null);
        setDetailReviewStudent(null);
      }
    } catch (err: any) {
      alert(err.message || "Hisobotlar bo'limidan foydalanish uchun balansingizni to'ldiring!");
      setShowSubscriptionModal(true);
    }
  };

  const handleOpenEditModal = async (assignmentId: number) => {
    setIsLoadingEdit(true);
    try {
      const rep = await api.getAssignmentReport(assignmentId, user?.id);
      if (rep) {
        setEditingAssignment(rep);
        setEditTitle(rep.title || '');
        if (rep.deadline) {
          const d = new Date(rep.deadline);
          const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
          setEditDeadline(localIso);
        } else {
          setEditDeadline('');
        }
        setEditItems((rep.items || []).map((it: any) => ({
          id: it.id,
          title: it.title,
          itemType: it.itemType,
          instructions: it.instructions || ''
        })));
      }
    } catch (err: any) {
      alert(`Xatolik: ${err.message || 'Vazifani yuklab bo\'lmadi'}`);
    } finally {
      setIsLoadingEdit(false);
    }
  };

  const handleSaveEditAssignment = async () => {
    if (!editingAssignment) return;
    if (!editTitle.trim()) {
      alert("Iltimos, dars nomini kiriting!");
      return;
    }
    if (!editDeadline) {
      alert("Iltimos, topshirish muddatini belgilang!");
      return;
    }
    setIsSavingEdit(true);
    try {
      const res = await api.updateAssignment(
        editingAssignment.assignmentId,
        {
          title: editTitle.trim(),
          deadline: new Date(editDeadline).toISOString(),
          items: editItems.map(it => ({ id: it.id, instructions: it.instructions }))
        },
        user?.id
      );
      if (res.success) {
        alert("✅ Vazifa muvaffaqiyatli yangilandi!");
        setEditingAssignment(null);
        if (selectedGroup) {
          await loadGroupAssignments(selectedGroup.id);
        }
      } else {
        alert(`❌ Xatolik: ${res.message || 'Yangilab bo\'lmadi'}`);
      }
    } catch (err: any) {
      alert(`❌ Xatolik: ${err.message || 'Saqlashda xatolik yuz berdi'}`);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleRemindMissing = async () => {
    if (!selectedReport) return;
    setIsReminding(true);
    setRemindSuccess(null);
    const ok = await api.remindMissingStudents(selectedReport.assignmentId, user?.id);
    if (ok) {
      setRemindSuccess('Bot orqali topshirmagan o\'quvchilarga eslatma yuborildi!');
    } else {
      alert('Eslatma yuborishda xatolik yuz berdi');
    }
    setIsReminding(false);
  };

  const handleSetStudentStatus = async (assignmentId: number, studentId: number, status: number, comment?: string) => {
    if (status === 0 && !comment) {
      // Find student name to open penalty modal
      const st = selectedReport?.submittedStudents.find(s => s.studentId === studentId) ||
                 selectedReport?.missingStudents.find(s => s.studentId === studentId);
      setPenaltyModal({
        assignmentId,
        studentId,
        studentName: st?.fullName || 'Talaba'
      });
      setPenaltyComment('');
      setPenaltyError(null);
      return;
    }

    const res = await api.setStudentAssignmentStatus(assignmentId, studentId, status, user?.id, comment);
    if (res.success) {
      const rep = await api.getAssignmentReport(assignmentId, user?.id);
      if (rep) {
        setSelectedReport(rep);
        if (detailReviewStudent && detailReviewStudent.studentId === studentId) {
          const updated = rep.submittedStudents.find(s => s.studentId === studentId) ||
                          rep.missingStudents.find(s => s.studentId === studentId);
          if (updated) setDetailReviewStudent(updated);
        }
      }
      if (selectedGroup) loadGroupAssignments(selectedGroup.id);
    } else {
      alert(res.message || 'Xatolik yuz berdi');
    }
  };

  const handleSetItemStatus = async (
    assignmentId: number,
    itemId: number,
    studentId: number,
    status: number,
    itemTitle?: string,
    studentName?: string,
    comment?: string
  ) => {
    if (status === 0 && !comment) {
      setPenaltyModal({
        assignmentId,
        studentId,
        studentName: studentName || 'Talaba',
        itemId,
        itemTitle: itemTitle || 'Topshiriq qismi'
      });
      setPenaltyComment('');
      setPenaltyError(null);
      return;
    }

    const res = await api.setStudentItemStatus(assignmentId, itemId, studentId, status, user?.id, comment);
    if (res.success) {
      const rep = await api.getAssignmentReport(assignmentId, user?.id);
      if (rep) {
        setSelectedReport(rep);
        if (detailReviewStudent && detailReviewStudent.studentId === studentId) {
          const updated = rep.submittedStudents.find(s => s.studentId === studentId) ||
                          rep.missingStudents.find(s => s.studentId === studentId);
          if (updated) setDetailReviewStudent(updated);
        }
      }
      if (selectedGroup) loadGroupAssignments(selectedGroup.id);
    } else {
      alert(res.message || 'Xatolik yuz berdi');
    }
  };

  const handleConfirmPenalty = async () => {
    if (!penaltyModal) return;
    if (!penaltyComment.trim()) {
      setPenaltyError("Jarima qo'llash uchun jazo izohi yozilishi shart!");
      return;
    }

    setIsSubmittingPenalty(true);
    setPenaltyError(null);
    try {
      const res = penaltyModal.itemId
        ? await api.setStudentItemStatus(
            penaltyModal.assignmentId,
            penaltyModal.itemId,
            penaltyModal.studentId,
            0,
            user?.id,
            penaltyComment.trim()
          )
        : await api.setStudentAssignmentStatus(
            penaltyModal.assignmentId,
            penaltyModal.studentId,
            0,
            user?.id,
            penaltyComment.trim()
          );

      if (res.success) {
        const rep = await api.getAssignmentReport(penaltyModal.assignmentId, user?.id);
        if (rep) {
          setSelectedReport(rep);
          if (detailReviewStudent && detailReviewStudent.studentId === penaltyModal.studentId) {
            const updated = rep.submittedStudents.find(s => s.studentId === penaltyModal.studentId) ||
                            rep.missingStudents.find(s => s.studentId === penaltyModal.studentId);
            if (updated) setDetailReviewStudent(updated);
          }
        }
        if (selectedGroup) loadGroupAssignments(selectedGroup.id);
        setPenaltyModal(null);
        setPenaltyComment('');
      } else {
        setPenaltyError(res.message || "Xatolik yuz berdi");
      }
    } finally {
      setIsSubmittingPenalty(false);
    }
  };

  const handleResolveStudentPenalties = async (student: any) => {
    if (!selectedReport || !student) return;
    setIsResolvingPenalties(true);

    try {
      const penalizedItems = (student.items || []).filter((i: any) => i.mySubmissionStatus === 0);

      if (penalizedItems.length > 0) {
        for (const item of penalizedItems) {
          await api.setStudentItemStatus(
            selectedReport.assignmentId,
            item.id,
            student.studentId,
            2,
            user?.id,
            item.mySubmissionComment ? `${item.mySubmissionComment} (Jarima bajarildi)` : "Jarima bajarildi deb tasdiqlandi"
          );
        }
      } else {
        await api.setStudentAssignmentStatus(
          selectedReport.assignmentId,
          student.studentId,
          2,
          user?.id,
          "Jarima bajarildi deb tasdiqlandi"
        );
      }

      const rep = await api.getAssignmentReport(selectedReport.assignmentId, user?.id);
      if (rep) {
        setSelectedReport(rep);
        if (detailReviewStudent && detailReviewStudent.studentId === student.studentId) {
          const updated = rep.submittedStudents.find(s => s.studentId === student.studentId) ||
                          rep.missingStudents.find(s => s.studentId === student.studentId);
          if (updated) setDetailReviewStudent(updated);
        }
      }
      if (selectedGroup) loadGroupAssignments(selectedGroup.id);
      setResolvePenaltyStudent(null);
    } catch (err) {
      console.error('Error resolving penalties:', err);
      alert('Jarimalarni bajarildi deb belgilashda xatolik yuz berdi');
    } finally {
      setIsResolvingPenalties(false);
    }
  };

  const handleRemoveMember = async (studentId: number) => {
    if (!selectedGroup) return;
    if (!isTeacherSubActive) {
      if (subscription?.targetRole === 'Student') {
        alert("O'quvchilarni guruhdan chiqarish faqat 'Ustoz' tarifida mavjud! Sizning joriy tarifingiz 'Student Premium'. Iltimos, tarifingizni 'Ustoz Standart' tarifiga o'tkazing!");
      } else {
        alert("Guruh a'zolarini boshqarish uchun faol 'Ustoz' tarifi talab qilinadi!");
      }
      setShowSubscriptionModal(true);
      return;
    }
    if (!window.confirm("Haqiqatdan ham ushbu o'quvchini tizimdan o'chirmoqchimisiz? (Telegram guruhdan chiqarilmaydi, faqat tizimda yashiriladi)")) return;
    const ok = await api.removeMember(selectedGroup.id, studentId, user?.id);
    if (ok) {
      await loadMembers(selectedGroup.id);
      await loadGroups();
    }
  };

  const handleRestoreMember = async (studentId: number) => {
    if (!selectedGroup) return;
    if (!isTeacherSubActive) {
      if (subscription?.targetRole === 'Student') {
        alert("O'quvchilarni guruhga qayta qo'shish faqat 'Ustoz' tarifida mavjud! Sizning joriy tarifingiz 'Student Premium'. Iltimos, tarifingizni 'Ustoz Standart' tarifiga o'tkazing!");
      } else {
        alert("Guruh a'zolarini boshqarish uchun faol 'Ustoz' tarifi talab qilinadi!");
      }
      setShowSubscriptionModal(true);
      return;
    }
    const ok = await api.restoreMember(selectedGroup.id, studentId, user?.id);
    if (ok) {
      await loadMembers(selectedGroup.id);
      await loadGroups();
    }
  };

  const handleOpenTimeline = async (student: GroupMember) => {
    if (!selectedGroup) return;
    setSelectedStudent(student);
    setIsLoadingTimeline(true);
    setShowTimelineModal(true);
    const data = await api.getStudentTimelineHistory(selectedGroup.id, student.studentId);
    setStudentTimeline(data);
    setIsLoadingTimeline(false);
  };

  const handleDeleteAssignment = async (assignmentId: number, title: string) => {
    const ok = window.confirm(`"${title}" nomli vazifani haqiqatan ham butunlay o'chirmoqchimisiz?\n\nUndagi barcha topshiriqlar, talabalarning yuborgan javoblari va baholari o'chib ketadi.`);
    if (!ok) return;

    setDeletingAssignmentId(assignmentId);
    try {
      const res = await api.deleteAssignment(assignmentId, user?.id);
      if (res.success) {
        setAssignments(prev => prev.filter(a => a.id !== assignmentId));
        if (selectedReport?.assignmentId === assignmentId) {
          setShowReportModal(false);
          setSelectedReport(null);
          setDetailReviewStudent(null);
        }
        alert("Vazifa muvaffaqiyatli o'chirildi!");
      } else {
        alert(res.message || "Vazifani o'chirishda xatolik yuz berdi");
      }
    } catch (e: any) {
      alert("Xatolik: " + (e?.message || "Server bilan aloqa xatosi"));
    } finally {
      setDeletingAssignmentId(null);
    }
  };

  const handleDeleteAttachmentByTeacher = async (attachmentId: number) => {
    const ok = window.confirm("Ushbu biriktirilgan faylni o'chirmoqchimisiz?");
    if (!ok) return;

    const okDel = await api.deleteAttachment(attachmentId, user?.id);
    if (okDel) {
      if (detailReviewStudent) {
        const updatedItems = detailReviewStudent.items?.map((it: any) => ({
          ...it,
          attachments: it.attachments?.filter((a: any) => a.id !== attachmentId)
        }));
        setDetailReviewStudent({
          ...detailReviewStudent,
          items: updatedItems
        });
      }
      if (selectedReport) {
        handleOpenReport(selectedReport.assignmentId);
      }
      alert("Fayl muvaffaqiyatli o'chirildi!");
    } else {
      alert("Faylni o'chirib bo'lmadi!");
    }
  };

  const handleSendAttachmentToBot = async (attachmentId: number) => {
    if (sendingAttId === attachmentId) return;
    setSendingAttId(attachmentId);

    try {
      const res = await api.sendAttachmentToBot(attachmentId, user?.id);
      if (!res.success) {
        alert(res.message || "Xatolik: Faylni Telegram botga yuborib bo'lmadi.");
        setSendingAttId(null);
        return;
      }

      openTelegramBotChat(res.botUsername || 'lanswitchbot');
    } catch (err: any) {
      alert("Xatolik: " + (err?.message || "Faylni botga yuborib bo'lmadi"));
    } finally {
      setSendingAttId(null);
    }
  };

  const handleOpenCreateModal = async () => {
    if (!isTeacherSubActive) {
      if (subscription?.targetRole === 'Student') {
        alert("Guruhda yangi vazifa yaratish va guruhni boshqarish faqat 'Ustoz' tarifida mavjud! Sizning joriy tarifingiz 'Student Premium'. Talaba rejimida guruhlarni boshqarish cheklangan. Iltimos, tarifingizni 'Ustoz Standart' tarifiga o'tkazing!");
      } else {
        alert("Guruhda yangi vazifa yaratish uchun hisobingizda faol 'Ustoz' tarifi bo'lishi lozim. Iltimos, tarif rejasini faollashtiring.");
      }
      setShowSubscriptionModal(true);
      return;
    }
    if (selectedGroup?.isSubscriptionExpired || selectedGroup?.isGroupLimitExceeded) {
      if (selectedGroup?.isGroupLimitExceeded) {
        alert("Guruhlaringiz soni tarif limitidan oshib ketganligi sababli hech qaysi guruh ishlamaydi. Iltimos, ortiqcha guruhlarni o'chiring yoki tarifingizni upgrade qiling!");
      } else {
        alert("Ustoz tarifi muddati tugaganligi sababli yangi vazifa yarata olmaysiz. Iltimos, tarifni yangilang!");
      }
      setShowSubscriptionModal(true);
      return;
    }
    // Starts empty by default as requested
    setItems([]);
    setCustomTitle(`${new Date().toLocaleDateString('uz-UZ')} Darsi`);
    const defaultDl = new Date(Date.now() + 24 * 3600 * 1000);
    defaultDl.setHours(21, 0, 0, 0);
    setCustomDeadline(defaultDl.toISOString().slice(0, 16));

    if (selectedGroup) {
      try {
        const draft = await api.initHomeworkDraft(selectedGroup.id, user?.id);
        if (draft) {
          setActiveDraftCode(draft.draftCode);
        } else {
          setActiveDraftCode(null);
        }
      } catch {
        setActiveDraftCode(null);
      }
    }
    setIsAiChatMinimized(false);
    setCreateMobileTab('chat');
    setViewMode('create_assignment');
  };

  const handlePromptTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setAiPromptInput(e.target.value);
    if (aiTextareaRef.current) {
      aiTextareaRef.current.style.height = 'auto';
      const newHeight = Math.min(Math.max(aiTextareaRef.current.scrollHeight, 44), 160);
      aiTextareaRef.current.style.height = `${newHeight}px`;
    }
  };

  const handlePromptKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (aiPromptInput.trim() && !isRefiningDraft) {
        handleRefineDraft();
      }
    }
  };

  const handleApplyPill = (pillText: string) => {
    setAiPromptInput(prev => {
      const next = prev.trim() ? `${prev}\n• ${pillText}` : pillText;
      setTimeout(() => {
        if (aiTextareaRef.current) {
          aiTextareaRef.current.style.height = 'auto';
          const newH = Math.min(Math.max(aiTextareaRef.current.scrollHeight, 44), 160);
          aiTextareaRef.current.style.height = `${newH}px`;
          aiTextareaRef.current.focus();
        }
      }, 0);
      return next;
    });
  };

  const handleRefineDraft = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const prompt = aiPromptInput.trim();
    if (!prompt) return;

    if (!selectedGroup) {
      alert("Iltimos, avval guruhni tanlang");
      return;
    }

    const timeStr = new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
    setAiChatHistory(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        role: 'user',
        text: prompt,
        time: timeStr
      }
    ]);

    setIsRefiningDraft(true);
    try {
      let draftCode = activeDraftCode;
      if (!draftCode) {
        const initRes = await api.initHomeworkDraft(selectedGroup.id, user?.id);
        if (initRes) {
          draftCode = initRes.draftCode;
          setActiveDraftCode(draftCode);
        }
      }

      if (!draftCode) {
        alert("Qoralama bilan bog'lanishda xatolik yuz berdi");
        return;
      }

      // Sync current manual changes first
      await api.updateHomeworkDraft(draftCode, {
        title: customTitle.trim(),
        deadline: customDeadline ? new Date(customDeadline).toISOString() : new Date().toISOString(),
        items: items.map(it => ({
          itemType: it.itemType,
          title: it.title,
          instructions: it.instructions || '',
          targetUnitId: it.targetUnitId
        }))
      });

      const refined = await api.refineHomeworkDraft(draftCode, prompt);
      if (refined) {
        if (refined.title) setCustomTitle(refined.title);
        if (refined.deadline) {
          try {
            setCustomDeadline(new Date(refined.deadline).toISOString().slice(0, 16));
          } catch {}
        }
        if (Array.isArray(refined.items)) {
          setItems(refined.items.map((it, idx) => ({
            orderIndex: idx + 1,
            itemType: it.itemType,
            title: it.title,
            instructions: it.instructions || '',
            targetUnitId: it.targetUnitId,
            vocabMode: 'book'
          })));
        }
        setAiPromptInput('');
        if (aiTextareaRef.current) {
          aiTextareaRef.current.style.height = 'auto';
        }

        const count = refined.items?.length || 0;
        setAiChatHistory(prev => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            text: `Vazifalar yangilandi! Jami ${count} ta topshiriq rejalashtirildi. Reja va muddat moslashtirildi. Yana biror o'zgartirish kiritishni xohlaysizmi?`,
            time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      } else {
        alert("AI topshiriqni yangilashda javob bera olmadi. Iltimos qayta urinib ko'ring.");
      }
    } catch (err: any) {
      alert("Xatolik: " + (err?.message || "AI bilan aloqada xatolik"));
    } finally {
      setIsRefiningDraft(false);
    }
  };

  const handlePublishDraft = async () => {
    if (!selectedGroup) return;
    if (!isTeacherSubActive) {
      alert("Vazifa e'lon qilish uchun faol 'Ustoz' tarifi talab qilinadi!");
      setShowSubscriptionModal(true);
      return;
    }
    if (items.length === 0) {
      alert("Topshiriq e'lon qilish uchun kamida 1 ta vazifa bo'limi qo'shilishi shart!");
      return;
    }
    if (!customTitle.trim()) {
      alert("Iltimos, topshiriq sarlavhasini kiriting!");
      return;
    }

    setIsCreatingAssignment(true);
    try {
      if (activeDraftCode) {
        await api.updateHomeworkDraft(activeDraftCode, {
          title: customTitle.trim(),
          deadline: customDeadline ? new Date(customDeadline).toISOString() : new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
          items: items.map(it => ({
            itemType: it.itemType,
            title: it.title,
            instructions: it.instructions || '',
            targetUnitId: it.targetUnitId,
            targetCustomCollectionId: it.targetCustomCollectionId,
            isReminderOnly: Boolean(it.isReminderOnly)
          }))
        });

        const ok = await api.publishHomeworkDraft(activeDraftCode, user?.id);
        if (ok) {
          alert("✅ Vazifa muvaffaqiyatli Telegram guruhga e'lon qilindi!");
          setActiveDraftCode(null);
          setViewMode('assignments');
          await loadGroupAssignments(selectedGroup.id);
          return;
        }
      }

      // Fallback
      const payload: CreateAssignmentPayload = {
        groupId: selectedGroup.id,
        title: customTitle.trim(),
        deadline: customDeadline ? new Date(customDeadline).toISOString() : new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
        items: items.map((it, idx) => ({
          ...it,
          orderIndex: idx + 1,
          targetCustomCollectionId: it.targetCustomCollectionId,
          isReminderOnly: Boolean(it.isReminderOnly)
        }))
      };
      await api.createAssignment(payload, user?.id);
      alert("✅ Vazifa muvaffaqiyatli Telegram guruhga e'lon qilindi!");
      setViewMode('assignments');
      await loadGroupAssignments(selectedGroup.id);
    } catch (e: any) {
      alert("Vazifani yaratishda xatolik yuz berdi: " + (e?.message || "Server xatosi"));
    } finally {
      setIsCreatingAssignment(false);
    }
  };

  const handleMoveItem = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === items.length - 1) return;
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const copy = [...items];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    setItems(copy);
  };

  const handleSaveCurrentAsTemplate = () => {
    if (items.length === 0) {
      alert("Shablon sifatida saqlash uchun kamida 1 ta topshiriq bo'limi qo'shing!");
      return;
    }
    localStorage.setItem('lanswitch_teacher_assignment_template', JSON.stringify({
      title: customTitle,
      items
    }));
    setHasDefaultTemplate(true);
    alert("✅ Hozirgi topshiriqlar Standart Shablon sifatida saqlandi! Har doim yangi vazifa tuzayotganda 'Standart shablonni yuklash' tugmasi bilan yuklashingiz mumkin.");
  };

  const handleLoadSavedTemplate = () => {
    const saved = localStorage.getItem('lanswitch_teacher_assignment_template');
    if (!saved) {
      alert("Hozircha saqlangan standart shablon mavjud emas.");
      return;
    }
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.items) && parsed.items.length > 0) {
        setItems(parsed.items);
        if (parsed.title) setCustomTitle(parsed.title);
      } else {
        alert("Saqlangan shablon bo'sh.");
      }
    } catch {
      alert("Shablonni yuklashda xatolik yuz berdi");
    }
  };

  const handleAddItem = (type: 'TextReminder' | 'Vocabulary' | 'MediaSubmission') => {
    let title = '';
    let instructions = '';
    let targetUnitId = partUnitsList[0]?.id || 1;

    if (type === 'Vocabulary') {
      title = `So'z boyligi va test`;
      instructions = 'Belgilangan darslik so\'zlarini yodlang va kamida 70% natija bilan test topshiring';
    } else if (type === 'MediaSubmission') {
      title = `Video / Audio vazifa (Bot)`;
      instructions = 'Mavzu yuzasidan 1 daqiqalik video yoki audio yozib Telegram botga yuboring';
    } else {
      title = `Kitob o'qish / Qoidalar`;
      instructions = 'Darslikdagi matnni o\'qib, yangi qoidalarni daftarga qayd qiling';
    }

    setItems(prev => [...prev, {
      orderIndex: prev.length + 1,
      itemType: type,
      title,
      instructions,
      targetUnitId,
      vocabMode: 'book'
    }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(prev => prev.filter((_, idx) => idx !== index));
  };

  // Load Books Hierarchy for Create Assignment Modal / Page
  useEffect(() => {
    if (viewMode === 'create_assignment' || showCreateModal) {
      if (booksList.length === 0) {
        api.getBooks().then(res => {
          setBooksList(res);
          if (res.length > 0) {
            const firstBook = res[0];
            setSelectedBookId(firstBook.id);
            api.getBookParts(firstBook.id).then(parts => {
              setBookPartsList(parts);
              if (parts.length > 0) {
                setSelectedPartId(parts[0].id);
                api.getBookUnits(parts[0].id).then(units => {
                  setPartUnitsList(units);
                });
              }
            });
          }
        });
      }
    }
  }, [viewMode, showCreateModal]);

  const handleBookSelect = async (bookId: number) => {
    setSelectedBookId(bookId);
    const parts = await api.getBookParts(bookId);
    setBookPartsList(parts);
    if (parts.length > 0) {
      setSelectedPartId(parts[0].id);
      const units = await api.getBookUnits(parts[0].id);
      setPartUnitsList(units);
    } else {
      setSelectedPartId(null);
      setPartUnitsList([]);
    }
  };

  const handlePartSelect = async (partId: number) => {
    setSelectedPartId(partId);
    const units = await api.getBookUnits(partId);
    setPartUnitsList(units);
  };

  const filteredMembers = members.filter(m => memberFilter === 'active' ? m.isActive : !m.isActive);

  return (
    <div
      className={`app-page-wrapper ${viewMode === 'create_assignment' ? 'no-sidebar full-content' : ''}`}
      style={{
        minHeight: '100vh',
        background: 'var(--ice-blue-bg)',
        paddingBottom: 'calc(110px + var(--safe-area-bottom, env(safe-area-inset-bottom, 0px)))',
        fontFamily: 'var(--font-main)'
      }}
    >
      {/* ======================================================== */}
      {/* 1. TOPBAR (IDENTICAL TO STUDENT TOPBAR)                  */}
      {/* ======================================================== */}
      <header className="app-topbar" style={{
        background: 'linear-gradient(135deg, #1D4ED8 0%, #2563EB 100%)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.15)',
        paddingTop: 'calc(14px + var(--safe-area-top, env(safe-area-inset-top, 0px)))',
        paddingBottom: '14px',
        paddingLeft: 'calc(16px + var(--safe-area-left, env(safe-area-inset-left, 0px)))',
        paddingRight: 'calc(16px + var(--safe-area-right, env(safe-area-inset-right, 0px)))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 40,
        boxShadow: '0 4px 16px rgba(37, 99, 235, 0.2)'
      }}>
        {/* Left: Group Switcher or Section Title */}
        {mainTab === 'classroom' ? (
          <button
            onClick={() => setShowGroupDrawer(true)}
            className="topbar-group-btn"
            title={selectedGroup ? selectedGroup.title : 'Guruhni tanlang'}
            style={{
              background: 'rgba(255, 255, 255, 0.18)',
              border: '1.5px solid rgba(255, 255, 255, 0.28)',
              color: '#FFFFFF',
              borderRadius: '16px',
              padding: '6px 12px 6px 8px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
              maxWidth: '320px',
              minWidth: '140px',
              flex: '1 1 auto',
              transition: 'all 0.2s ease',
              textAlign: 'left'
            }}
          >
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 100%)',
              color: '#1D4ED8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.18)',
              position: 'relative',
              border: '1.5px solid rgba(255, 255, 255, 0.8)'
            }}>
              <Users size={18} strokeWidth={2.4} />
              {selectedGroup && (
                <span style={{
                  position: 'absolute',
                  bottom: '-3px',
                  right: '-4px',
                  fontSize: '11px',
                  lineHeight: 1,
                  filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.4))'
                }}>
                  {selectedGroup.languageId === 3 ? '🇷🇺' : '🇬🇧'}
                </span>
              )}
            </div>
            <div style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
              <div style={{ fontSize: '10px', fontWeight: 800, color: 'rgba(255, 255, 255, 0.85)', textTransform: 'uppercase', letterSpacing: '0.5px', lineHeight: 1 }}>
                Guruh
              </div>
              <div style={{
                fontSize: '13.5px',
                fontWeight: 900,
                color: '#FFFFFF',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                marginTop: '2px',
                lineHeight: 1.25
              }}>
                {selectedGroup ? selectedGroup.title : (groups.length === 0 ? 'Guruh ulanmagan' : 'Guruhni tanlang')}
              </div>
            </div>
            <ChevronDown size={15} color="#FFFFFF" style={{ flexShrink: 0, opacity: 0.9 }} />
          </button>
        ) : mainTab === 'movies' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Film size={22} color="#FFFFFF" />
            <span style={{ fontSize: '18px', fontWeight: 900, color: '#FFFFFF' }}>Kinolar</span>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Library size={22} color="#FFFFFF" />
            <span style={{ fontSize: '18px', fontWeight: 900, color: '#FFFFFF' }}>Lug'atlarim</span>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Documentation & Help Button */}
          <button
            type="button"
            onClick={() => navigate('/docs?role=teacher')}
            title="Qo'llanma va Yordam (PDF yuklab olish)"
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.18)',
              border: '1.5px solid rgba(255, 255, 255, 0.28)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
              transition: 'all 0.2s ease',
              flexShrink: 0
            }}
          >
            <HelpCircle size={18} />
          </button>

          <button
            onClick={toggleFullscreen}
            className="hide-on-small-mobile"
            title={isFullscreen ? "To'liq ekrandan chiqish" : "To'liq ekran (Full screen)"}
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.18)',
              border: '1.5px solid rgba(255, 255, 255, 0.28)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
              transition: 'all 0.2s ease',
              flexShrink: 0
            }}
          >
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>

          {/* User Profile Dropdown with DB Role Switcher */}
          <ProfileDropdown onNavigateTab={(t) => setMainTab(t as any)} variant="teacher" />
        </div>
      </header>

      <main style={{
        maxWidth: viewMode === 'create_assignment' ? '1400px' : '1240px',
        margin: '24px auto',
        padding: '0 20px',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        {/* If user is not authenticated -> Show Login Banner */}
        {!isAuthenticated && (
          <div style={{ maxWidth: '640px', margin: '48px auto', background: 'var(--pure-white)', borderRadius: '28px', border: '2px solid var(--sky-border)', padding: '44px 32px', textAlign: 'center', boxShadow: 'var(--shadow-modal)' }}>
            <div style={{ width: '84px', height: '84px', borderRadius: '50%', background: 'var(--ice-blue-bg)', color: 'var(--primary-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', border: '2px solid var(--sky-border)' }}>
              <Shield size={44} />
            </div>
            
            <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--primary-blue)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
              Avtorizatsiya talab qilinadi
            </div>
            <h2 style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '12px' }}>
              O'qituvchi Paneliga Kirish
            </h2>
            <p style={{ fontSize: '15px', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '28px' }}>
              O'qituvchi panelidan foydalanish, guruhlarni boshqarish va uyga vazifalarni tekshirish uchun avval Telegram botimizga <strong>/start</strong> bosing.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '380px', margin: '0 auto' }}>
              <a 
                href="https://t.me/lanswitchbot?start=login" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="btn-big-blue" 
                style={{ width: '100%', minHeight: '54px', fontSize: '16px' }}
              >
                <Send size={20} />
                <span>🚀 BOTGA START BOSISH / KIRISH</span>
              </a>

              <button 
                onClick={() => checkAuth()} 
                className="btn-big-white" 
                style={{ width: '100%', minHeight: '48px', fontSize: '15px' }}
              >
                <RefreshCw size={16} />
                <span>Kirgan bo'lsangiz, qayta tekshirish</span>
              </button>
            </div>
          </div>
        )}

        {/* If user is authenticated */}
        {isAuthenticated && (
          <>
            {/* ======================================================== */}
            {/* 2. TAB: CLASSROOM & ASSIGNMENTS MANAGEMENT              */}
            {/* ======================================================== */}
            {mainTab === 'classroom' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {!selectedGroup ? (
                  groups.length === 0 ? (
                    <div style={{
                      padding: '40px 24px',
                      background: 'var(--pure-white)',
                      borderRadius: 'var(--radius-card)',
                      border: '2px dashed var(--sky-border)',
                      margin: '12px 0',
                      textAlign: 'center'
                    }}>
                      <div style={{
                        width: '72px',
                        height: '72px',
                        borderRadius: '9999px',
                        background: 'var(--ice-blue-bg)',
                        color: 'var(--primary-blue)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 18px',
                        border: '2px solid var(--sky-border)'
                      }}>
                        <Users size={34} />
                      </div>
                      <h3 style={{ fontSize: '20px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '8px' }}>
                        Hali guruhlar ulanmagan
                      </h3>
                      <p style={{ fontSize: '14px', color: 'var(--text-navy-secondary)', lineHeight: 1.6, maxWidth: '480px', margin: '0 auto 20px' }}>
                        O'quvchilaringiz mavjud bo'lgan Telegram guruhingizga <b>@lanswitchbot</b> ni qo'shing va uni <b>Administrator</b> qiling. Shunda guruh va uning a'zolari ushbu panelda avtomatik paydo bo'ladi.
                      </p>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '380px', margin: '0 auto' }}>
                        <button
                          type="button"
                          onClick={handleAddGroupClick}
                          className="btn-big-blue"
                          style={{ width: '100%', minHeight: '48px', fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                        >
                          <Send size={18} />
                          <span>➕ Botni guruhga qo'shish</span>
                        </button>
                        
                        {/* Status & Guidance Card for Teacher Dashboard */}
                        {!isTeacherRole && subscription?.targetRole === 'Student' ? (
                          <div style={{
                            padding: '18px 20px',
                            background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.05) 0%, rgba(59, 130, 246, 0.1) 100%)',
                            borderRadius: '16px',
                            border: '1.5px solid #93C5FD',
                            textAlign: 'left',
                            marginTop: '8px',
                            boxShadow: '0 4px 16px rgba(37, 99, 235, 0.08)'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                              <span style={{ fontSize: '22px' }}>🎓</span>
                              <div>
                                <div style={{ fontSize: '15px', fontWeight: 900, color: '#1E40AF' }}>
                                  Siz hozirda "Talaba" tarifidasiz
                                </div>
                                <span style={{ background: '#2563EB', color: '#fff', fontSize: '10px', padding: '1px 6px', borderRadius: '4px', fontWeight: 800 }}>
                                  Talaba tarifi faol
                                </span>
                              </div>
                            </div>
                            
                            <p style={{ fontSize: '13px', color: '#1E3A8A', lineHeight: 1.55, margin: '8px 0 10px 0' }}>
                              O'qituvchi bo'limida guruhlarni boshqarish, dars topshiriqlarini yaratish va talabalarni tahlil qilish uchun tarifingizni <b>"Ustoz"</b> tarifiga yangilashingiz lozim.
                            </p>

                            <div style={{
                              background: '#FFFFFF',
                              borderRadius: '12px',
                              padding: '12px 14px',
                              border: '1px solid #BFDBFE',
                              fontSize: '12.5px',
                              color: '#1E40AF',
                              lineHeight: 1.5,
                              marginBottom: '12px'
                            }}>
                              {userBalance > 0 ? (
                                <div>
                                  💰 <b>Balans hisob-kitobi:</b> Joriy balansingiz (<b>{userBalance.toLocaleString('uz-UZ')} so'm</b>) Ustoz Standart tarifida <b>taxminan {estTeacherDuration}</b>ga yetadi.
                                </div>
                              ) : (
                                <div>
                                  💰 <b>Balans to'ldirish:</b> Ustoz imkoniyatlarini boshlash uchun balansingizni to'ldiring (minimum 15 000 so'm bo'lsa ham). <br />
                                  <span style={{ color: '#2563EB', fontWeight: 800 }}>📌 (15 000 so'm Ustoz Standart tarifida taxminan 4-5 kunga yetadi)</span>
                                </div>
                              )}
                              <div style={{ marginTop: '8px', color: '#047857', fontWeight: 700, borderTop: '1px dashed #BFDBFE', paddingTop: '6px' }}>
                                🔄 <b>Eski tarifga oson qaytish:</b> Istalgan vaqtda hech qanday xarajat yoki qiyinchiliksiz, qoldiqlaringiz saqlangan holda yana avvalgi Talaba rejimiga osongina qaytishingiz mumkin.
                              </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <button
                                type="button"
                                onClick={() => setShowSubscriptionModal(true)}
                                style={{
                                  width: '100%',
                                  minHeight: '44px',
                                  fontSize: '13.5px',
                                  fontWeight: 900,
                                  background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  borderRadius: '10px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '6px',
                                  boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)'
                                }}
                              >
                                <span>⭐ Ustoz tarifiga o'tish</span>
                              </button>

                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await setRole('Student');
                                  } catch (e) {
                                    console.warn(e);
                                  }
                                  localStorage.setItem('lanswitch_last_route', '/student');
                                  const search = window.location.search || '';
                                  navigate(`/student${search}`);
                                }}
                                className="btn-big-white"
                                style={{ width: '100%', minHeight: '40px', fontSize: '13px', fontWeight: 700 }}
                              >
                                <span>🎓 Talaba rejimiga qaytish</span>
                              </button>
                            </div>
                          </div>
                        ) : !isTeacherSubActive ? (
                          <div style={{
                            padding: '18px 20px',
                            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.05) 0%, rgba(220, 38, 38, 0.1) 100%)',
                            borderRadius: '16px',
                            border: '1.5px solid #FCA5A5',
                            textAlign: 'left',
                            marginTop: '8px',
                            boxShadow: '0 4px 16px rgba(239, 68, 68, 0.08)'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                              <span style={{ fontSize: '22px' }}>⚠️</span>
                              <div>
                                <div style={{ fontSize: '15px', fontWeight: 900, color: '#B91C1C' }}>
                                  Balans tugagan (0 so'm)
                                </div>
                                <span style={{ background: '#DC2626', color: '#fff', fontSize: '10px', padding: '1px 6px', borderRadius: '4px', fontWeight: 800 }}>
                                  Ustoz tarifi to'xtatilgan
                                </span>
                              </div>
                            </div>

                            <p style={{ fontSize: '13px', color: '#991B1B', lineHeight: 1.55, margin: '8px 0 10px 0' }}>
                              Tarifingiz bo'yicha hisob balansi tugaganligi sababli o'qituvchi boshqaruvi va topshiriqlar vaqtinchalik to'xtatilgan. Yana davom etish va barcha to'liq imkoniyatlardan foydalanish uchun balansingizni to'ldiring — <b>minimum 15 000 so'm bo'lsa ham!</b>
                            </p>

                            <div style={{
                              background: '#FFFFFF',
                              borderRadius: '12px',
                              padding: '12px 14px',
                              border: '1px solid #FECACA',
                              fontSize: '12.5px',
                              color: '#991B1B',
                              lineHeight: 1.5,
                              marginBottom: '12px'
                            }}>
                              📌 <b>(15 000 so'm Ustoz Standart tarifida taxminan 4-5 kunga yetadi)</b>
                              <div style={{ marginTop: '6px', color: '#4B5563', fontSize: '11.5px' }}>
                                Istalgan vaqtda talaba rejimiga o'tib kinolar va lug'atdan mustaqil foydalanishingiz mumkin.
                              </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <button
                                type="button"
                                onClick={() => setShowSubscriptionModal(true)}
                                style={{
                                  width: '100%',
                                  minHeight: '44px',
                                  fontSize: '13.5px',
                                  fontWeight: 900,
                                  background: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  borderRadius: '10px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '6px',
                                  boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)'
                                }}
                              >
                                <span>💳 Balansni to'ldirish (15 000 so'mdan)</span>
                              </button>

                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await setRole('Student');
                                  } catch (e) {
                                    console.warn(e);
                                  }
                                  localStorage.setItem('lanswitch_last_route', '/student');
                                  const search = window.location.search || '';
                                  navigate(`/student${search}`);
                                }}
                                className="btn-big-white"
                                style={{ width: '100%', minHeight: '40px', fontSize: '13px', fontWeight: 700 }}
                              >
                                <span>🎓 Talaba rejimiga o'tish</span>
                              </button>
                            </div>
                          </div>
                        ) : !isTeacherRole ? (
                          <div style={{
                            padding: '16px',
                            background: '#F8FAFC',
                            borderRadius: '14px',
                            border: '1px solid #E2E8F0',
                            textAlign: 'left',
                            marginTop: '4px'
                          }}>
                            <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', marginBottom: '4px' }}>
                              🎓 Siz o'quvchimisiz?
                            </div>
                            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '12px' }}>
                              Agar siz talaba bo'lsangiz, kinolar va lug'atdan mustaqil foydalanish yoki topshiriqlarni ko'rish uchun talaba rejimiga o'ting.
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await setRole('Student');
                                } catch (e) {
                                  console.warn(e);
                                }
                                localStorage.setItem('lanswitch_last_route', '/student');
                                const search = window.location.search || '';
                                navigate(`/student${search}`);
                              }}
                              className="btn-big-white"
                              style={{ width: '100%', minHeight: '42px', fontSize: '13px' }}
                            >
                              <span>🎓 Talaba rejimiga o'tish</span>
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div style={{
                      padding: '48px 20px',
                      textAlign: 'center',
                      background: 'var(--pure-white)',
                      borderRadius: 'var(--radius-card)',
                      border: '2px dashed var(--sky-border)',
                      margin: '12px 0'
                    }}>
                      <div style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '9999px',
                        background: 'var(--ice-blue-bg)',
                        color: 'var(--primary-blue)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 16px'
                      }}>
                        <BookOpen size={28} />
                      </div>
                      <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '8px' }}>
                        Guruh tanlanmagan
                      </h3>
                      <p style={{ fontSize: '14px', color: 'var(--text-muted)', maxWidth: '360px', margin: '0 auto 20px' }}>
                        Topshiriqlarni ko'rish va boshqarish uchun guruhni tanlang.
                      </p>
                      <button
                        onClick={() => setShowGroupDrawer(true)}
                        className="btn-big-blue"
                        style={{ margin: '0 auto' }}
                      >
                        <span>Guruhni tanlash</span>
                      </button>
                    </div>
                  )
                ) : (
                  <>
                    {/* RED WARNING NOTICE IF GROUP LIMIT IS EXCEEDED OR SUBSCRIPTION EXPIRED */}
                    {selectedGroup?.isGroupLimitExceeded ? (
                      <div style={{
                        background: '#FEF2F2',
                        border: '1.5px solid #FCA5A5',
                        borderRadius: '16px',
                        padding: '16px 20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px',
                        boxShadow: '0 2px 10px rgba(239, 68, 68, 0.08)',
                        margin: '6px 0 16px 0'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 280px' }}>
                          <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            background: '#FEE2E2',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            <AlertTriangle size={22} color="#DC2626" />
                          </div>
                          <div>
                            <div style={{ fontWeight: 900, color: '#B91C1C', fontSize: '15px' }}>
                              ⚠️ Guruhlaringiz soni tarif rejangizdagi limitdan oshib ketgan!
                            </div>
                            <div style={{ color: '#DC2626', fontSize: '13px', marginTop: '2px', lineHeight: 1.4 }}>
                              Tarifingiz bo'yicha ruxsat etilgan limit: <strong>{selectedGroup.groupLimit ?? 0} ta</strong> guruh. Sizda esa hozir <strong>{selectedGroup.currentGroupCount ?? groups.length} ta</strong> guruh mavjud. Shu sababli hech qaysi guruh ishlamaydi. Tizim ishlashi uchun ortiqcha guruhlarni o'chiring yoki tarifingizni upgrade qiling!
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => setShowGroupDrawer(true)}
                            style={{
                              padding: '10px 16px',
                              background: '#FFFFFF',
                              color: '#DC2626',
                              border: '1.5px solid #FCA5A5',
                              borderRadius: '10px',
                              fontWeight: 800,
                              fontSize: '13px',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            Ortiqcha guruhni o'chirish
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowSubscriptionModal(true)}
                            style={{
                              padding: '10px 18px',
                              background: '#DC2626',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '10px',
                              fontWeight: 800,
                              fontSize: '13px',
                              cursor: 'pointer',
                              boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            Tarifni oshirish (Upgrade)
                          </button>
                        </div>
                      </div>
                    ) : (!isTeacherSubActive || selectedGroup?.isSubscriptionExpired) && (
                      <div style={{
                        background: subscription?.targetRole === 'Student' ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.05) 0%, rgba(59, 130, 246, 0.1) 100%)' : '#FEF2F2',
                        border: subscription?.targetRole === 'Student' ? '1.5px solid #93C5FD' : '1.5px solid #FCA5A5',
                        borderRadius: '16px',
                        padding: '16px 20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '14px',
                        boxShadow: subscription?.targetRole === 'Student' ? '0 4px 16px rgba(37, 99, 235, 0.08)' : '0 4px 16px rgba(239, 68, 68, 0.12)',
                        margin: '6px 0 16px 0'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: '1 1 300px' }}>
                          <div style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            background: subscription?.targetRole === 'Student' ? '#DBEAFE' : '#FEE2E2',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            {subscription?.targetRole === 'Student' ? (
                              <GraduationCap size={22} color="#1D4ED8" />
                            ) : (
                              <Lock size={22} color="#DC2626" />
                            )}
                          </div>
                          <div>
                            <div style={{ fontWeight: 900, color: subscription?.targetRole === 'Student' ? '#1E40AF' : '#B91C1C', fontSize: '15.5px' }}>
                              {subscription?.targetRole === 'Student'
                                ? "🎓 Siz hozirda \"Talaba\" tarifidasiz (Guruh boshqaruvi cheklangan)"
                                : "⚠️ Balans tugagan (0 so'm) — Ustoz tarifi to'xtatilgan"}
                            </div>
                            <div style={{ color: subscription?.targetRole === 'Student' ? '#1E3A8A' : '#DC2626', fontSize: '13px', marginTop: '4px', lineHeight: 1.5 }}>
                              {subscription?.targetRole === 'Student' ? (
                                <>
                                  O'qituvchi bo'limida topshiriqlar yaratish va talabalarni boshqarish uchun tarifingizni <b>"Ustoz"</b> tarifiga yangilashingiz lozim.
                                  <div style={{ marginTop: '4px', fontWeight: 700, color: '#1D4ED8' }}>
                                    {userBalance > 0
                                      ? `💰 Balansingiz (${userBalance.toLocaleString('uz-UZ')} so'm) Ustoz tarifida taxminan ${estTeacherDuration}ga yetadi.`
                                      : `💰 Balansni minimum 15 000 so'mga to'ldirish kifoya (15 000 so'm Ustoz Standart tarifida taxminan 4-5 kunga yetadi).`}
                                  </div>
                                  <div style={{ marginTop: '3px', color: '#047857', fontWeight: 600 }}>
                                    🔄 Istalgan vaqtda avvalgi Talaba rejimiga osongina qaytishingiz mumkin.
                                  </div>
                                </>
                              ) : (
                                <>
                                  Hisob balansingiz tugaganligi sababli guruh topshiriqlari to'xtatilgan. Davom etish va barcha imkoniyatlardan foydalanish uchun balansingizni to'ldiring — <b>minimum 15 000 so'm</b> bo'lsa ham!
                                  <div style={{ marginTop: '4px', fontWeight: 800, color: '#B91C1C' }}>
                                    📌 (15 000 so'm Ustoz Standart tarifida taxminan 4-5 kunga yetadi)
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => setShowSubscriptionModal(true)}
                            style={{
                              padding: '10px 18px',
                              background: subscription?.targetRole === 'Student' ? 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)' : '#DC2626',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '10px',
                              fontWeight: 800,
                              fontSize: '13px',
                              cursor: 'pointer',
                              boxShadow: subscription?.targetRole === 'Student' ? '0 4px 12px rgba(37, 99, 235, 0.25)' : '0 4px 12px rgba(220, 38, 38, 0.25)',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {subscription?.targetRole === 'Student' ? "⭐ Ustoz tarifiga o'tish" : "💳 Balansni to'ldirish"}
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await setRole('Student');
                              } catch (e) {
                                console.warn(e);
                              }
                              localStorage.setItem('lanswitch_last_route', '/student');
                              const search = window.location.search || '';
                              navigate(`/student${search}`);
                            }}
                            className="btn-big-white"
                            style={{
                              padding: '9px 14px',
                              minHeight: 'auto',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              whiteSpace: 'nowrap'
                            }}
                          >
                            <span>🎓 Talaba rejimiga o'tish</span>
                          </button>
                        </div>
                      </div>
                    )}

                {/* 2.1 VIEW MODE: CREATE & REFINE ASSIGNMENT (FULL PAGE) */}
                {/* 2.1 VIEW MODE: CREATE & REFINE ASSIGNMENT (COPILOT + COMPACT DRAFT WORKSPACE) */}
                {viewMode === 'create_assignment' && (
                  <div className="create-assignment-container" style={{ paddingBottom: '80px' }}>
                    {/* Top Header & Navigation Bar */}
                    <div style={{
                      background: 'var(--pure-white)',
                      borderRadius: '20px',
                      padding: '14px 20px',
                      border: '1.5px solid var(--sky-border)',
                      boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px',
                      position: 'sticky',
                      top: '72px',
                      zIndex: 35
                    }}>
                      {/* Left: Back button & Title */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            if (items.length > 0 && !window.confirm("Kiritilgan o'zgarishlar saqlanmasligi mumkin. Chiqishni xohlaysizmi?")) return;
                            setViewMode('assignments');
                          }}
                          style={{
                            background: '#F1F5F9',
                            border: '1px solid #CBD5E1',
                            borderRadius: '12px',
                            padding: '8px 14px',
                            fontSize: '13px',
                            fontWeight: 800,
                            color: 'var(--text-navy)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <ArrowLeft size={16} />
                          <span>Orqaga</span>
                        </button>

                        <div>
                          <div style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-navy)', lineHeight: 1.2 }}>
                            Vazifa Tuzish & AI Copilot
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--primary-blue)', fontWeight: 700, marginTop: '2px' }}>
                            Guruh: <strong>{selectedGroup?.title || 'Tanlanmagan'}</strong>
                            {activeDraftCode && <span style={{ marginLeft: '8px', color: '#64748B', fontSize: '11px' }}>(Loyiha #{activeDraftCode})</span>}
                          </div>
                        </div>
                      </div>

                      {/* Mobile View Switcher (Visible on mobile/tablet) */}
                      <div className="show-on-mobile-only" style={{ display: 'none' }}>
                        <div style={{ display: 'flex', background: '#F1F5F9', borderRadius: '12px', padding: '3px', border: '1px solid #CBD5E1' }}>
                          <button
                            type="button"
                            onClick={() => setCreateMobileTab('chat')}
                            style={{
                              padding: '6px 14px',
                              borderRadius: '9px',
                              border: 'none',
                              background: createMobileTab === 'chat' ? 'var(--primary-blue)' : 'transparent',
                              color: createMobileTab === 'chat' ? '#fff' : 'var(--text-navy)',
                              fontSize: '12.5px',
                              fontWeight: 800,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            <Sparkles size={13} />
                            <span>AI Chat</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCreateMobileTab('draft')}
                            style={{
                              padding: '6px 14px',
                              borderRadius: '9px',
                              border: 'none',
                              background: createMobileTab === 'draft' ? 'var(--primary-blue)' : 'transparent',
                              color: createMobileTab === 'draft' ? '#fff' : 'var(--text-navy)',
                              fontSize: '12.5px',
                              fontWeight: 800,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            <span>📋 Topshiriq ({items.length})</span>
                          </button>
                        </div>
                      </div>

                      {/* Right: Actions & Publish Toolbar */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        {/* Toggle AI Chat Minimize / Restore (Desktop) */}
                        <button
                          type="button"
                          onClick={() => setIsAiChatMinimized(prev => !prev)}
                          className="hide-on-mobile"
                          style={{
                            padding: '8px 14px',
                            borderRadius: '11px',
                            background: isAiChatMinimized ? '#EFF6FF' : '#F8FAFC',
                            border: `1.5px solid ${isAiChatMinimized ? '#93C5FD' : '#CBD5E1'}`,
                            color: isAiChatMinimized ? '#1D4ED8' : '#475569',
                            fontSize: '12.5px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          {isAiChatMinimized ? (
                            <>
                              <Sparkles size={14} color="#2563EB" />
                              <span>✨ AI Chatni ochish</span>
                            </>
                          ) : (
                            <>
                              <Minimize2 size={14} />
                              <span>🗕 Chatni yashirish (Qo'lda tuzish)</span>
                            </>
                          )}
                        </button>

                        {/* Shablon Menu Dropdown */}
                        <div style={{ position: 'relative' }}>
                          <button
                            type="button"
                            onClick={() => setShowTemplateDropdown(prev => !prev)}
                            style={{
                              padding: '8px 12px',
                              borderRadius: '10px',
                              background: '#F0FDF4',
                              border: '1.5px solid #86EFAC',
                              color: '#166534',
                              fontSize: '12px',
                              fontWeight: 800,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '5px'
                            }}
                          >
                            <Sparkles size={14} />
                            <span>Shablon</span>
                            <ChevronDown size={12} />
                          </button>

                          {showTemplateDropdown && (
                            <div style={{
                              position: 'absolute',
                              top: '100%',
                              right: 0,
                              marginTop: '6px',
                              background: '#fff',
                              border: '1.5px solid var(--sky-border)',
                              borderRadius: '12px',
                              boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                              zIndex: 50,
                              minWidth: '220px',
                              padding: '6px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '4px'
                            }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setShowTemplateDropdown(false);
                                  handleSaveCurrentAsTemplate();
                                }}
                                disabled={items.length === 0}
                                style={{
                                  padding: '8px 12px',
                                  borderRadius: '8px',
                                  background: 'transparent',
                                  border: 'none',
                                  textAlign: 'left',
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  color: items.length > 0 ? 'var(--text-navy)' : '#94A3B8',
                                  cursor: items.length > 0 ? 'pointer' : 'not-allowed',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px'
                                }}
                              >
                                <Save size={14} color="#16A34A" />
                                <span>Hozirgisini saqlash</span>
                              </button>

                              {hasDefaultTemplate && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowTemplateDropdown(false);
                                    handleLoadSavedTemplate();
                                  }}
                                  style={{
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    background: 'transparent',
                                    border: 'none',
                                    textAlign: 'left',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    color: 'var(--text-navy)',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px'
                                  }}
                                >
                                  <Download size={14} color="#2563EB" />
                                  <span>Standart shablonni yuklash</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Publish Button */}
                        <button
                          type="button"
                          onClick={handlePublishDraft}
                          disabled={items.length === 0 || isCreatingAssignment}
                          className="btn-big-blue"
                          style={{
                            minHeight: '38px',
                            padding: '0 18px',
                            fontSize: '13px',
                            opacity: (items.length === 0 || isCreatingAssignment) ? 0.6 : 1,
                            cursor: (items.length === 0 || isCreatingAssignment) ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                          }}
                        >
                          {isCreatingAssignment ? (
                            <>
                              <RefreshCw className="animate-spin" size={14} />
                              <span>Yuklanmoqda...</span>
                            </>
                          ) : (
                            <>
                              <span>🚀 E'lon qilish ({items.length})</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Notice Banner when AI Chat is Minimized on Desktop */}
                    {isAiChatMinimized && (
                      <div style={{
                        background: '#EFF6FF',
                        border: '1.5px solid #BFDBFE',
                        borderRadius: '16px',
                        padding: '12px 18px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        maxWidth: '900px',
                        margin: '0 auto',
                        width: '100%'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#1E40AF', fontWeight: 700 }}>
                          <Sparkles size={16} color="#2563EB" />
                          <span>AI Chat yashirildi. Siz topshiriqni to'liq qo'lda tahrirlamoqdasiz.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsAiChatMinimized(false)}
                          style={{
                            background: '#2563EB',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '10px',
                            padding: '6px 14px',
                            fontSize: '12px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px'
                          }}
                        >
                          <Sparkles size={13} />
                          <span>AI Chatni ochish</span>
                        </button>
                      </div>
                    )}

                    {/* MAIN WORKSPACE: Side-by-Side (Desktop) or Tabbed (Mobile) */}
                    <div className={`create-assignment-layout ${isAiChatMinimized ? 'minimized' : ''}`}>
                      {/* ======================================================== */}
                      {/* LEFT PANEL: Topshiriq Loyihasi & Qo'lda Tuzish Boshqaruvi */}
                      {/* ======================================================== */}
                      <div
                        className={`draft-editor-panel ${createMobileTab === 'draft' ? 'active-mobile-view' : 'hide-mobile-view'}`}
                        style={{
                          background: 'var(--pure-white)',
                          borderRadius: '20px',
                          border: '1.5px solid var(--sky-border)',
                          padding: '18px 20px',
                          boxShadow: '0 2px 12px rgba(0,0,0,0.03)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '16px'
                        }}
                      >
                        {/* Draft Panel Header */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px solid #E2E8F0' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '18px' }}>📋</span>
                            <span style={{ fontSize: '15px', fontWeight: 900, color: 'var(--text-navy)' }}>
                              Topshiriq Loyihasi
                            </span>
                            <span style={{
                              background: '#EFF6FF',
                              color: '#1D4ED8',
                              padding: '2px 8px',
                              borderRadius: '8px',
                              fontSize: '11px',
                              fontWeight: 900
                            }}>
                              {items.length} ta qism
                            </span>
                          </div>

                          {/* Mobile quick button to go back to chat */}
                          <button
                            type="button"
                            onClick={() => setCreateMobileTab('chat')}
                            className="show-on-mobile-only"
                            style={{
                              background: '#EFF6FF',
                              border: '1px solid #BFDBFE',
                              borderRadius: '8px',
                              padding: '4px 10px',
                              fontSize: '11.5px',
                              fontWeight: 800,
                              color: '#1D4ED8',
                              cursor: 'pointer',
                              display: 'none',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            <Sparkles size={12} />
                            <span>AI Chatga qaytish</span>
                          </button>
                        </div>

                        {/* Title Input */}
                        <div>
                          <label style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '5px' }}>
                            📝 Vazifa nomi / Mavzusi:
                          </label>
                          <input
                            type="text"
                            value={customTitle}
                            onChange={e => setCustomTitle(e.target.value)}
                            placeholder="Masalan: Unit 5 darsi va yangi so'zlar"
                            style={{
                              width: '100%',
                              padding: '10px 14px',
                              borderRadius: '12px',
                              border: '1.5px solid var(--sky-border)',
                              fontSize: '13.5px',
                              fontWeight: 700,
                              background: 'var(--ice-blue-bg)',
                              color: 'var(--text-navy)',
                              outline: 'none'
                            }}
                          />
                        </div>

                        {/* DEADLINE PICKER (Chiroyli, sodda va 1-bosishda) */}
                        <div style={{
                          background: '#F8FAFC',
                          border: '1.5px solid var(--sky-border)',
                          borderRadius: '16px',
                          padding: '12px 14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                            <label style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--text-navy)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Clock size={14} color="#2563EB" />
                              <span>Topshirish muddati (Deadline):</span>
                            </label>
                            {customDeadline && (
                              <span style={{
                                fontSize: '11px',
                                fontWeight: 800,
                                padding: '2px 8px',
                                borderRadius: '6px',
                                background: formatFriendlyDeadline(customDeadline).isExpired ? '#FEE2E2' : '#EFF6FF',
                                color: formatFriendlyDeadline(customDeadline).isExpired ? '#DC2626' : '#2563EB'
                              }}>
                                {formatFriendlyDeadline(customDeadline).badge}
                              </span>
                            )}
                          </div>

                          {/* Inson tushunadigan o'zbekcha chiroyli ko'rinish */}
                          <div style={{
                            background: '#FFFFFF',
                            border: '1px solid #E2E8F0',
                            borderRadius: '10px',
                            padding: '8px 12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '18px' }}>📅</span>
                              <div>
                                <div style={{ fontSize: '13px', fontWeight: 900, color: 'var(--text-navy)' }}>
                                  {formatFriendlyDeadline(customDeadline).formatted}
                                </div>
                                <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: 600 }}>
                                  {customDeadline ? "Vaqt o'tgach vazifa arxivga o'tadi" : "Muddatsiz"}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setShowCustomDeadlineInput(prev => !prev)}
                              style={{
                                background: showCustomDeadlineInput ? '#EFF6FF' : '#F1F5F9',
                                border: '1px solid',
                                borderColor: showCustomDeadlineInput ? '#93C5FD' : '#CBD5E1',
                                color: showCustomDeadlineInput ? '#1D4ED8' : '#475569',
                                borderRadius: '7px',
                                padding: '5px 8px',
                                fontSize: '11px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '3px'
                              }}
                            >
                              <Calendar size={12} />
                              <span>{showCustomDeadlineInput ? "Yashirish" : "Aniq soat..."}</span>
                            </button>
                          </div>

                          {/* 1-Tap Quick Presets */}
                          <div>
                            <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748B', marginBottom: '5px' }}>
                              Tezkor muddatlar (1 bosishda tanlang):
                            </div>
                            <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                              {getDeadlinePresets().map((p, idx) => {
                                const isSelected = customDeadline === p.iso;
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setCustomDeadline(p.iso)}
                                    style={{
                                      padding: '5px 9px',
                                      borderRadius: '8px',
                                      fontSize: '11px',
                                      fontWeight: 800,
                                      cursor: 'pointer',
                                      border: isSelected ? '1.5px solid #2563EB' : '1px solid #CBD5E1',
                                      background: isSelected ? '#2563EB' : '#FFFFFF',
                                      color: isSelected ? '#FFFFFF' : 'var(--text-navy)',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                      boxShadow: isSelected ? '0 2px 6px rgba(37,99,235,0.2)' : 'none',
                                      transition: 'all 0.15s'
                                    }}
                                  >
                                    <span>⚡ {p.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Exact custom datetime picker (hidden unless toggled) */}
                          {showCustomDeadlineInput && (
                            <div style={{ marginTop: '2px' }}>
                              <input
                                type="datetime-local"
                                value={customDeadline}
                                onChange={e => setCustomDeadline(e.target.value)}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  borderRadius: '8px',
                                  border: '1.5px solid #3B82F6',
                                  fontSize: '13px',
                                  fontWeight: 700,
                                  background: '#fff',
                                  color: 'var(--text-navy)',
                                  outline: 'none'
                                }}
                              />
                            </div>
                          )}
                        </div>

                        {/* Manual Action Buttons Toolbar */}
                        <div>
                          <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-navy)', marginBottom: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span>Qo'lda topshiriq qo'shish:</span>
                            <span style={{ fontSize: '10.5px', color: '#64748B' }}>Yoki AI chatda buyruq bering</span>
                          </div>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => handleAddItem('Vocabulary')}
                              className="btn-big-white"
                              style={{
                                minHeight: '34px',
                                padding: '0 10px',
                                fontSize: '11.5px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                border: '1.5px solid #93C5FD',
                                color: '#1D4ED8',
                                background: '#EFF6FF',
                                borderRadius: '9px'
                              }}
                            >
                              <BookOpen size={13} />
                              <span>+ Lug'at</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleAddItem('MediaSubmission')}
                              className="btn-big-white"
                              style={{
                                minHeight: '34px',
                                padding: '0 10px',
                                fontSize: '11.5px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                border: '1.5px solid #C084FC',
                                color: '#7E22CE',
                                background: '#FAF5FF',
                                borderRadius: '9px'
                              }}
                            >
                              <Video size={13} />
                              <span>+ Media</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleAddItem('TextReminder')}
                              className="btn-big-white"
                              style={{
                                minHeight: '34px',
                                padding: '0 10px',
                                fontSize: '11.5px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                border: '1.5px solid #FCD34D',
                                color: '#B45309',
                                background: '#FEF9C3',
                                borderRadius: '9px'
                              }}
                            >
                              <FileText size={13} />
                              <span>+ Matn</span>
                            </button>
                          </div>
                        </div>

                        {/* Items List (Compact & Easy to Reorder) */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          <div style={{ fontSize: '13px', fontWeight: 900, color: 'var(--text-navy)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span>📋 Rejalashtirilgan qismlar:</span>
                            <span style={{ fontSize: '11px', color: '#64748B' }}>{items.length} ta qism</span>
                          </div>

                          {items.length === 0 ? (
                            <div style={{
                              background: '#F8FAFC',
                              border: '1.5px dashed #CBD5E1',
                              borderRadius: '14px',
                              padding: '24px 16px',
                              textAlign: 'center',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '10px'
                            }}>
                              <div style={{ fontSize: '24px' }}>📝</div>
                              <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-navy)' }}>
                                Topshiriqlar ro'yxati bo'sh
                              </div>
                              <p style={{ fontSize: '11.5px', color: '#64748B', maxWidth: '300px', margin: 0, lineHeight: 1.4 }}>
                                O'ng tarafdagi AI yordamchiga yozing (masalan: <em>"Essential Unit 4 ni qo'sh va video topshiriq ber"</em>) yoki yuqoridagi tugmalardan qo'shing.
                              </p>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '420px', overflowY: 'auto', paddingRight: '2px' }}>
                              {items.map((it, idx) => (
                                <div
                                  key={idx}
                                  style={{
                                    padding: '10px 12px',
                                    borderRadius: '12px',
                                    border: '1px solid #E2E8F0',
                                    background: idx % 2 === 1 ? '#F8FAFC' : '#fff',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '6px'
                                  }}
                                >
                                  {/* Row 1: Number, Badge, Title Input, Move/Delete actions */}
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                    <div style={{
                                      width: '22px',
                                      height: '22px',
                                      borderRadius: '50%',
                                      background: '#EFF6FF',
                                      color: '#1D4ED8',
                                      fontSize: '11px',
                                      fontWeight: 900,
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0
                                    }}>
                                      {idx + 1}
                                    </div>

                                    <span style={{
                                      background: it.itemType === 'Vocabulary' ? '#EFF6FF' : it.itemType === 'MediaSubmission' ? '#FAF5FF' : '#FEF3C7',
                                      color: it.itemType === 'Vocabulary' ? '#1D4ED8' : it.itemType === 'MediaSubmission' ? '#7E22CE' : '#B45309',
                                      padding: '2px 7px',
                                      borderRadius: '6px',
                                      fontSize: '11px',
                                      fontWeight: 800,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                      flexShrink: 0
                                    }}>
                                      {it.itemType === 'Vocabulary' && <><BookOpen size={11} /> Lug'at</>}
                                      {it.itemType === 'MediaSubmission' && <><Video size={11} /> Media</>}
                                      {it.itemType === 'TextReminder' && <><FileText size={11} /> Matn</>}
                                    </span>

                                    <input
                                      type="text"
                                      value={it.title}
                                      onChange={e => {
                                        const copy = [...items];
                                        copy[idx].title = e.target.value;
                                        setItems(copy);
                                      }}
                                      placeholder="Topshiriq nomi"
                                      style={{
                                        flex: '1 1 140px',
                                        minWidth: '120px',
                                        padding: '5px 8px',
                                        borderRadius: '7px',
                                        border: '1px solid var(--sky-border)',
                                        fontSize: '12.5px',
                                        fontWeight: 700,
                                        color: 'var(--text-navy)',
                                        background: '#fff'
                                      }}
                                    />

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '3px', marginLeft: 'auto' }}>
                                      <button
                                        type="button"
                                        onClick={() => handleMoveItem(idx, 'up')}
                                        disabled={idx === 0}
                                        style={{
                                          background: '#F1F5F9',
                                          border: '1px solid #CBD5E1',
                                          borderRadius: '5px',
                                          width: '22px',
                                          height: '22px',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          cursor: idx === 0 ? 'not-allowed' : 'pointer',
                                          opacity: idx === 0 ? 0.3 : 1,
                                          fontSize: '9px',
                                          fontWeight: 900
                                        }}
                                        title="Yuqoriga"
                                      >
                                        ▲
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleMoveItem(idx, 'down')}
                                        disabled={idx === items.length - 1}
                                        style={{
                                          background: '#F1F5F9',
                                          border: '1px solid #CBD5E1',
                                          borderRadius: '5px',
                                          width: '22px',
                                          height: '22px',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          cursor: idx === items.length - 1 ? 'not-allowed' : 'pointer',
                                          opacity: idx === items.length - 1 ? 0.3 : 1,
                                          fontSize: '9px',
                                          fontWeight: 900
                                        }}
                                        title="Pastga"
                                      >
                                        ▼
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveItem(idx)}
                                        style={{
                                          background: '#FEE2E2',
                                          border: '1px solid #FECACA',
                                          color: '#DC2626',
                                          borderRadius: '5px',
                                          width: '22px',
                                          height: '22px',
                                          cursor: 'pointer',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center'
                                        }}
                                        title="O'chirish"
                                      >
                                        <Trash2 size={11} />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Row 2: Vocabulary configuration dropdowns or Instructions */}
                                  {it.itemType === 'Vocabulary' ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '2px' }}>
                                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const copy = [...items];
                                            copy[idx].vocabMode = 'book';
                                            copy[idx].targetCustomCollectionId = undefined;
                                            setItems(copy);
                                          }}
                                          style={{
                                            padding: '4px 8px',
                                            borderRadius: '6px',
                                            border: it.vocabMode === 'book' ? '1.5px solid var(--primary-blue)' : '1px solid var(--sky-border)',
                                            background: it.vocabMode === 'book' ? 'var(--primary-blue)' : '#fff',
                                            color: it.vocabMode === 'book' ? '#fff' : 'var(--text-navy)',
                                            fontSize: '11px',
                                            fontWeight: 800,
                                            cursor: 'pointer'
                                          }}
                                        >
                                          📚 Kitob
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const copy = [...items];
                                            copy[idx].vocabMode = 'custom';
                                            copy[idx].targetUnitId = undefined;
                                            setItems(copy);
                                          }}
                                          style={{
                                            padding: '4px 8px',
                                            borderRadius: '6px',
                                            border: it.vocabMode === 'custom' ? '1.5px solid var(--primary-blue)' : '1px solid var(--sky-border)',
                                            background: it.vocabMode === 'custom' ? 'var(--primary-blue)' : '#fff',
                                            color: it.vocabMode === 'custom' ? '#fff' : 'var(--text-navy)',
                                            fontSize: '11px',
                                            fontWeight: 800,
                                            cursor: 'pointer'
                                          }}
                                        >
                                          ⭐ O'z lug'atim
                                        </button>

                                        <label style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '4px',
                                          fontSize: '10.5px',
                                          fontWeight: 800,
                                          color: it.isReminderOnly ? '#92400E' : 'var(--text-navy)',
                                          marginLeft: 'auto',
                                          cursor: 'pointer'
                                        }}>
                                          <input
                                            type="checkbox"
                                            checked={Boolean(it.isReminderOnly)}
                                            onChange={e => {
                                              const copy = [...items];
                                              copy[idx].isReminderOnly = e.target.checked;
                                              setItems(copy);
                                            }}
                                            style={{ cursor: 'pointer' }}
                                          />
                                          <span>Eslatmali</span>
                                        </label>
                                      </div>

                                      {it.vocabMode === 'book' ? (
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '4px' }}>
                                          <select
                                            value={selectedBookId || ''}
                                            onChange={e => handleBookSelect(Number(e.target.value))}
                                            style={{ width: '100%', padding: '5px 6px', borderRadius: '6px', border: '1px solid var(--sky-border)', fontSize: '11.5px', background: '#fff' }}
                                          >
                                            {booksList.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
                                          </select>
                                          <select
                                            value={selectedPartId || ''}
                                            onChange={e => handlePartSelect(Number(e.target.value))}
                                            style={{ width: '100%', padding: '5px 6px', borderRadius: '6px', border: '1px solid var(--sky-border)', fontSize: '11.5px', background: '#fff' }}
                                          >
                                            {bookPartsList.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                                          </select>
                                          <select
                                            value={it.targetUnitId || ''}
                                            onChange={e => {
                                              const copy = [...items];
                                              copy[idx].targetUnitId = Number(e.target.value);
                                              setItems(copy);
                                            }}
                                            style={{ width: '100%', padding: '5px 6px', borderRadius: '6px', border: '1px solid var(--sky-border)', fontSize: '11.5px', background: '#fff' }}
                                          >
                                            {partUnitsList.map(u => <option key={u.id} value={u.id}>{u.title}</option>)}
                                          </select>
                                        </div>
                                      ) : (
                                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                          <select
                                            value={it.targetCustomCollectionId || ''}
                                            onChange={e => {
                                              const copy = [...items];
                                              const colId = Number(e.target.value);
                                              copy[idx].targetCustomCollectionId = colId || undefined;
                                              const foundCol = customCollections.find(c => c.id === colId);
                                              if (foundCol) {
                                                copy[idx].title = `Lug'at: ${foundCol.title}`;
                                              }
                                              setItems(copy);
                                            }}
                                            style={{ flex: 1, padding: '5px 8px', borderRadius: '6px', border: '1.5px solid var(--sky-border)', fontSize: '11.5px', background: '#fff', fontWeight: 600 }}
                                          >
                                            <option value="">-- To'plamni tanlang --</option>
                                            {customCollections.map(col => (
                                              <option key={col.id} value={col.id}>
                                                {col.title} ({col.wordsCount} ta)
                                              </option>
                                            ))}
                                          </select>
                                        </div>
                                      )}
                                    </div>
                                  ) : null}

                                  {/* Instructions input for Media and Text */}
                                  {!(it.itemType === 'Vocabulary' && it.vocabMode === 'custom') && (
                                    <input
                                      type="text"
                                      value={it.instructions || ''}
                                      onChange={e => {
                                        const copy = [...items];
                                        copy[idx].instructions = e.target.value;
                                        setItems(copy);
                                      }}
                                      placeholder={
                                        it.itemType === 'MediaSubmission'
                                          ? "Izoh: 1 daqiqalik video yozib botga yuboring"
                                          : it.itemType === 'TextReminder'
                                          ? "Izoh: 32-betdagi 4-mashqni yozma bajarish"
                                          : "Izoh / Yo'riqnoma (ixtiyoriy)"
                                      }
                                      style={{
                                        width: '100%',
                                        padding: '5px 8px',
                                        borderRadius: '6px',
                                        border: '1px solid #E2E8F0',
                                        fontSize: '11.5px',
                                        color: 'var(--text-navy)',
                                        background: '#fff'
                                      }}
                                    />
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Bottom Publish Button inside Draft Panel */}
                        <button
                          type="button"
                          onClick={handlePublishDraft}
                          disabled={items.length === 0 || isCreatingAssignment}
                          className="btn-big-blue"
                          style={{
                            width: '100%',
                            minHeight: '44px',
                            padding: '0 20px',
                            fontSize: '14px',
                            fontWeight: 900,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            borderRadius: '12px',
                            marginTop: '6px',
                            opacity: (items.length === 0 || isCreatingAssignment) ? 0.6 : 1,
                            cursor: (items.length === 0 || isCreatingAssignment) ? 'not-allowed' : 'pointer'
                          }}
                        >
                          {isCreatingAssignment ? (
                            <>
                              <RefreshCw className="animate-spin" size={16} />
                              <span>E'lon qilinmoqda...</span>
                            </>
                          ) : (
                            <>
                              <span>🚀 Guruhga e'lon qilish ({items.length})</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* ======================================================== */}
                      {/* RIGHT PANEL: LanSwitch AI Copilot Chat Workspace */}
                      {/* ======================================================== */}
                      {!isAiChatMinimized && (
                        <div
                          className={`ai-copilot-workspace ${isRefiningDraft ? 'generating' : ''} ${createMobileTab === 'chat' ? 'active-mobile-view' : 'hide-mobile-view'}`}
                        >
                          {/* Iridescent shimmer bar when AI is processing */}
                          {isRefiningDraft && <div className="ai-shimmer-bar" />}

                          {/* Copilot Header */}
                          <div className="ai-dock-header" style={{ padding: '12px 16px', background: '#fff', borderBottom: '1px solid #E2E8F0' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div className="ai-badge-pill" style={{ padding: '4px 12px', fontSize: '12px' }}>
                                <Sparkles size={14} color="#2563EB" style={{ animation: isRefiningDraft ? 'spin 3s linear infinite' : 'none' }} />
                                <span>LanSwitch AI Copilot</span>
                                <span style={{ fontSize: '10px', opacity: 0.75, fontWeight: 700 }}>• Gemini 2.5</span>
                              </div>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', color: '#10B981', fontWeight: 800 }}>
                                <span className="ai-live-dot" />
                                <span>Faol</span>
                              </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              {isRefiningDraft ? (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: '#2563EB', fontWeight: 700 }}>
                                  <span>AI tahlil qilmoqda</span>
                                  <span className="ai-typing-indicator">
                                    <span className="ai-typing-dot" />
                                    <span className="ai-typing-dot" />
                                    <span className="ai-typing-dot" />
                                  </span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setIsAiChatMinimized(true)}
                                  className="hide-on-mobile"
                                  style={{
                                    background: 'transparent',
                                    border: '1px solid #CBD5E1',
                                    borderRadius: '8px',
                                    padding: '4px 10px',
                                    fontSize: '11.5px',
                                    fontWeight: 700,
                                    color: '#64748B',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}
                                  title="Chatni yashirish va faqat qo'lda tuzish"
                                >
                                  <Minimize2 size={12} />
                                  <span>Yashirish</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Mobile sticky top draft summary pill */}
                          <div
                            className="show-on-mobile-only"
                            style={{
                              background: '#EFF6FF',
                              borderBottom: '1px solid #BFDBFE',
                              padding: '8px 14px',
                              display: 'none',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '8px'
                            }}
                          >
                            <div style={{ fontSize: '12px', fontWeight: 700, color: '#1E40AF' }}>
                              📋 <strong>{items.length} ta topshiriq</strong> rejalashtirilgan
                            </div>
                            <button
                              type="button"
                              onClick={() => setCreateMobileTab('draft')}
                              style={{
                                background: '#2563EB',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '4px 10px',
                                fontSize: '11.5px',
                                fontWeight: 800,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <span>Ko'rish / Qo'lda sozlash →</span>
                            </button>
                          </div>

                          {/* Messages Scroll Stream */}
                          <div className="ai-copilot-chat-messages">
                            {aiChatHistory.map(msg => (
                              <div
                                key={msg.id}
                                className={`ai-msg-bubble ${msg.role === 'user' ? 'user' : 'assistant'}`}
                                style={{ maxWidth: '88%' }}
                              >
                                <div style={{ fontSize: '10.5px', opacity: 0.75, marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  {msg.role === 'user' ? 'Siz' : '✦ LanSwitch AI Copilot'} &bull; {msg.time}
                                </div>
                                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>{msg.text}</div>
                              </div>
                            ))}

                            {isRefiningDraft && (
                              <div className="ai-msg-bubble assistant" style={{ background: '#F0F9FF', borderColor: '#BAE6FD', maxWidth: '88%' }}>
                                <div style={{ fontSize: '12px', color: '#0284C7', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <RefreshCw className="animate-spin" size={14} />
                                  <span>Gemini AI topshiriq rejasiga o'zgartirish kiritmoqda...</span>
                                </div>
                              </div>
                            )}

                            <div ref={chatMessagesEndRef} />
                          </div>

                          {/* Suggestion Pills / Quick Prompts */}
                          <div className="ai-pills-scroll" style={{ background: '#fff', borderTop: '1px solid #F1F5F9' }}>
                            {[
                              { label: "Essential Unit 4 ni qo'sh", icon: "📚" },
                              { label: "1 daqiqalik video vazifasini qo'sh", icon: "🎙" },
                              { label: "Muddatni ertaga 20:00 qil", icon: "⏰" },
                              { label: "Standart to'liq dars tuz (Lug'at + Speaking)", icon: "🪄" },
                              { label: "Workbook 12-bet mashqlarini qo'sh", icon: "📖" },
                              { label: "Oxirgi vazifani o'chirib tashla", icon: "🗑" }
                            ].map((pill, pIdx) => (
                              <button
                                key={pIdx}
                                type="button"
                                onClick={() => handleApplyPill(pill.label)}
                                className="ai-smart-pill"
                              >
                                <span>{pill.icon}</span>
                                <span>{pill.label}</span>
                              </button>
                            ))}
                          </div>

                          {/* Multi-line AI Input Body */}
                          <div className="ai-input-body" style={{ background: '#fff', borderTop: '1px solid #E2E8F0', padding: '10px 16px 14px' }}>
                            <textarea
                              ref={aiTextareaRef}
                              value={aiPromptInput}
                              onChange={handlePromptTextareaChange}
                              onKeyDown={handlePromptKeyDown}
                              disabled={isRefiningDraft}
                              placeholder="AI ga erkin buyruq bering... Masalan:&#10;• Essential Unit 4 ni qo'sh&#10;• 1 daqiqalik audio speaking vazifasi ber&#10;• Muddatni ertaga 20:00 qil"
                              className="ai-textarea"
                              rows={1}
                              style={{ maxHeight: '140px', minHeight: '44px' }}
                            />

                            {/* Bottom Toolbar inside AI Box */}
                            <div className="ai-dock-bottom-toolbar">
                              <div className="ai-keyboard-hint">
                                <Sparkles size={13} color="#2563EB" />
                                <span><kbd>Enter ↵</kbd> jo'natish &bull; <kbd>Shift + Enter</kbd> yangi qator</span>
                                {aiPromptInput.trim() && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAiPromptInput('');
                                      if (aiTextareaRef.current) aiTextareaRef.current.style.height = 'auto';
                                    }}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: '#94A3B8',
                                      fontSize: '11px',
                                      cursor: 'pointer',
                                      marginLeft: '6px',
                                      textDecoration: 'underline'
                                    }}
                                  >
                                    Tozalash
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRefineDraft()}
                                disabled={!aiPromptInput.trim() || isRefiningDraft}
                                className="btn-ai-send"
                              >
                                {isRefiningDraft ? (
                                  <>
                                    <RefreshCw className="animate-spin" size={15} />
                                    <span>AI O'ylamoqda...</span>
                                  </>
                                ) : (
                                  <>
                                    <Send size={14} />
                                    <span>AI Bilan Tuzish</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Floating Reopen Button if AI Chat is minimized */}
                    {isAiChatMinimized && (
                      <button
                        type="button"
                        onClick={() => setIsAiChatMinimized(false)}
                        className="ai-floating-reopen-btn"
                        title="AI Copilot Chatni qayta ochish"
                      >
                        <Sparkles size={18} />
                        <span>AI Chatni ochish</span>
                      </button>
                    )}
                  </div>
                )}

                {/* 2.2 VIEW MODE: DARSLAR (ASSIGNMENTS LIST) */}
                {viewMode === 'assignments' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', margin: '4px 0' }}>
                      <div>
                        <h2 style={{ fontSize: '20px', fontWeight: 900, color: 'var(--text-navy)', margin: 0 }}>
                          📋 Dars Vazifalari
                        </h2>
                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                          Guruh bo'yicha e'lon qilingan topshiriqlar va hisobotlar
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {selectedGroup?.isOwner && (
                          <button
                            type="button"
                            onClick={() => setGroupToDelete(selectedGroup)}
                            title="Guruhni o'chirish"
                            style={{
                              background: '#FEE2E2',
                              color: '#DC2626',
                              border: '1.5px solid #FECACA',
                              borderRadius: '10px',
                              padding: '8px 14px',
                              fontSize: '13px',
                              fontWeight: 800,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              cursor: 'pointer',
                              minHeight: '40px'
                            }}
                          >
                            <Trash2 size={16} />
                            <span>Guruhni o'chirish</span>
                          </button>
                        )}
                        <button
                          onClick={handleOpenCreateModal}
                          disabled={!selectedGroup}
                          className="btn-big-blue"
                          style={{
                            minHeight: '40px',
                            padding: '0 18px',
                            fontSize: '13px',
                            ...(!isTeacherSubActive || selectedGroup?.isSubscriptionExpired ? {
                              background: '#EF4444',
                              borderColor: '#DC2626',
                              boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)'
                            } : {})
                          }}
                        >
                          <PlusCircle size={16} />
                          <span>{(!isTeacherSubActive || selectedGroup?.isSubscriptionExpired) ? "🔒 Yangi Vazifa (Cheklangan)" : "Yangi Vazifa Tuzish"}</span>
                        </button>
                      </div>
                    </div>

                    {/* Active vs History (Arxiv) Tabs */}
                    {(() => {
                      const now = new Date();
                      const activeAssignments = assignments.filter(a => !a.deadline || new Date(a.deadline) > now);
                      const historyAssignments = assignments.filter(a => a.deadline && new Date(a.deadline) <= now);
                      const displayedAssignments = assignmentTab === 'active' ? activeAssignments : historyAssignments;

                      return (
                        <>
                          <div style={{ display: 'flex', gap: '8px', background: '#F1F5F9', padding: '4px', borderRadius: '12px', width: 'fit-content' }}>
                            <button
                              type="button"
                              onClick={() => setAssignmentTab('active')}
                              style={{
                                padding: '8px 16px',
                                borderRadius: '10px',
                                border: 'none',
                                background: assignmentTab === 'active' ? '#fff' : 'transparent',
                                color: assignmentTab === 'active' ? '#1D4ED8' : '#64748B',
                                fontWeight: 800,
                                fontSize: '13px',
                                cursor: 'pointer',
                                boxShadow: assignmentTab === 'active' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                              }}
                            >
                              <span>🟢 Faol Vazifalar</span>
                              <span style={{
                                background: assignmentTab === 'active' ? '#DBEAFE' : '#E2E8F0',
                                color: assignmentTab === 'active' ? '#1D4ED8' : '#64748B',
                                padding: '2px 8px',
                                borderRadius: '10px',
                                fontSize: '11px',
                                fontWeight: 900
                              }}>
                                {activeAssignments.length}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setAssignmentTab('history')}
                              style={{
                                padding: '8px 16px',
                                borderRadius: '10px',
                                border: 'none',
                                background: assignmentTab === 'history' ? '#fff' : 'transparent',
                                color: assignmentTab === 'history' ? '#1D4ED8' : '#64748B',
                                fontWeight: 800,
                                fontSize: '13px',
                                cursor: 'pointer',
                                boxShadow: assignmentTab === 'history' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                              }}
                            >
                              <span>📜 Topshiriqlar Tarixi</span>
                              <span style={{
                                background: assignmentTab === 'history' ? '#DBEAFE' : '#E2E8F0',
                                color: assignmentTab === 'history' ? '#1D4ED8' : '#64748B',
                                padding: '2px 8px',
                                borderRadius: '10px',
                                fontSize: '11px',
                                fontWeight: 900
                              }}>
                                {historyAssignments.length}
                              </span>
                            </button>
                          </div>

                          {displayedAssignments.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)', background: 'var(--pure-white)', borderRadius: '20px', border: '1.5px dashed var(--sky-border)' }}>
                              {assignmentTab === 'active' 
                                ? "Ushbu guruhda ayni paytda faol topshiriqlar mavjud emas." 
                                : "Topshiriqlar tarixi bo'sh. Muddati o'tgan topshiriqlar mavjud emas."}
                            </div>
                          ) : (
                            displayedAssignments.map(ass => {
                              const isExpired = ass.deadline && new Date(ass.deadline) <= now;
                              const deadlineInfo = formatFriendlyDeadline(ass.deadline);
                              const totalStudents = ass.submittedCount + ass.missingCount;
                              const progressPct = totalStudents > 0 ? Math.round((ass.submittedCount / totalStudents) * 100) : 0;

                              return (
                                <div
                                  key={ass.id}
                                  className={`assignment-card-structured ${isExpired ? 'expired' : ''}`}
                                >
                                  {/* Top Header Row: Status Badge + Sub status + Top-Right Actions */}
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                      {isExpired ? (
                                        <span style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '5px',
                                          background: '#F1F5F9',
                                          border: '1px solid #CBD5E1',
                                          color: '#475569',
                                          borderRadius: '8px',
                                          padding: '3px 10px',
                                          fontSize: '11.5px',
                                          fontWeight: 800
                                        }}>
                                          <Clock size={12} />
                                          <span>Muddati tugagan (Arxiv)</span>
                                        </span>
                                      ) : (
                                        <span style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '5px',
                                          background: '#DCFCE7',
                                          border: '1px solid #86EFAC',
                                          color: '#15803D',
                                          borderRadius: '8px',
                                          padding: '3px 10px',
                                          fontSize: '11.5px',
                                          fontWeight: 800
                                        }}>
                                          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#16A34A', display: 'inline-block' }} />
                                          <span>Faol topshiriq</span>
                                        </span>
                                      )}

                                      <span style={{
                                        background: '#EFF6FF',
                                        color: '#1D4ED8',
                                        border: '1px solid #BFDBFE',
                                        borderRadius: '8px',
                                        padding: '3px 9px',
                                        fontSize: '11.5px',
                                        fontWeight: 800
                                      }}>
                                        📌 {ass.itemsCount} ta qism
                                      </span>

                                      {(!isTeacherSubActive || selectedGroup?.isSubscriptionExpired) && (
                                        <span style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '4px',
                                          background: '#FEE2E2',
                                          border: '1px solid #FECACA',
                                          color: '#DC2626',
                                          borderRadius: '8px',
                                          padding: '3px 9px',
                                          fontSize: '11px',
                                          fontWeight: 800
                                        }}>
                                          <AlertTriangle size={12} />
                                          <span>Talabalarga ko'rinmaydi</span>
                                        </span>
                                      )}
                                    </div>

                                    {/* Top-Right Corner Actions: Settings & Delete */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditModal(ass.id)}
                                        disabled={isLoadingEdit}
                                        title="Topshiriq sozlamalari va tahrirlash"
                                        style={{
                                          background: '#F1F5F9',
                                          color: '#334155',
                                          border: '1px solid #CBD5E1',
                                          borderRadius: '9px',
                                          padding: '6px 12px',
                                          fontSize: '12px',
                                          fontWeight: 800,
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '5px',
                                          cursor: 'pointer',
                                          transition: 'all 0.15s ease'
                                        }}
                                      >
                                        <Settings size={14} />
                                        <span>Sozlamalar</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => handleDeleteAssignment(ass.id, ass.title)}
                                        disabled={deletingAssignmentId === ass.id}
                                        title="Vazifani o'chirish"
                                        style={{
                                          background: '#FEF2F2',
                                          color: '#DC2626',
                                          border: '1px solid #FECACA',
                                          borderRadius: '9px',
                                          padding: '6px 10px',
                                          fontSize: '12px',
                                          fontWeight: 800,
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '4px',
                                          cursor: 'pointer',
                                          transition: 'all 0.15s ease'
                                        }}
                                      >
                                        <Trash2 size={13} />
                                        <span>{deletingAssignmentId === ass.id ? "..." : "O'chirish"}</span>
                                      </button>
                                    </div>
                                  </div>

                                  {/* Title & Deadline Section */}
                                  <div>
                                    <div style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '6px', lineHeight: 1.3 }}>
                                      {ass.title}
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px', fontSize: '12.5px', color: '#64748B' }}>
                                      <span>📅 Berildi: {new Date(ass.createdAt).toLocaleDateString('uz-UZ')}</span>
                                      {ass.deadline && (
                                        <div style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '5px',
                                          background: deadlineInfo.isExpired ? '#FEF2F2' : '#EFF6FF',
                                          color: deadlineInfo.isExpired ? '#DC2626' : '#2563EB',
                                          border: `1px solid ${deadlineInfo.isExpired ? '#FECACA' : '#BFDBFE'}`,
                                          padding: '2px 9px',
                                          borderRadius: '7px',
                                          fontWeight: 800,
                                          fontSize: '12px'
                                        }}>
                                          <Clock size={12} />
                                          <span>{deadlineInfo.formatted}</span>
                                          <span style={{ opacity: 0.85, fontWeight: 700 }}>({deadlineInfo.badge})</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Visual Progress Meter & Submissions breakdown */}
                                  <div style={{
                                    background: '#F8FAFC',
                                    border: '1px solid #E2E8F0',
                                    borderRadius: '14px',
                                    padding: '12px 14px'
                                  }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', fontSize: '12.5px' }}>
                                      <span style={{ fontWeight: 800, color: 'var(--text-navy)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <BarChart2 size={14} color="#2563EB" />
                                        <span>Topshirish holati:</span>
                                      </span>
                                      <span style={{ fontWeight: 900, color: ass.submittedCount > 0 ? '#15803D' : '#64748B' }}>
                                        {totalStudents > 0 ? `${ass.submittedCount}/${totalStudents} ta topshirdi (${progressPct}%)` : 'Topshiriq yangi'}
                                      </span>
                                    </div>

                                    <div style={{ height: '7px', width: '100%', background: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                                      <div style={{
                                        height: '100%',
                                        width: `${progressPct}%`,
                                        background: isExpired ? 'linear-gradient(90deg, #94A3B8, #64748B)' : 'linear-gradient(90deg, #10B981, #059669)',
                                        borderRadius: '4px',
                                        transition: 'width 0.4s ease'
                                      }} />
                                    </div>

                                    <div style={{ display: 'flex', gap: '16px', marginTop: '10px', fontSize: '12px', fontWeight: 800 }}>
                                      <span style={{ color: '#15803D', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <CheckCircle2 size={14} /> {ass.submittedCount} ta topshirdi
                                      </span>
                                      <span style={{ color: ass.missingCount > 0 ? '#DC2626' : '#94A3B8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <AlertCircle size={14} /> {ass.missingCount} ta kutilmoqda
                                      </span>
                                    </div>
                                  </div>

                                  {/* Card Bottom CTA Row: Big Distinct Primary Button & Deadline Extension */}
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenReport(ass.id)}
                                      className="btn-big-blue"
                                      style={{
                                        flex: '1 1 240px',
                                        minHeight: '44px',
                                        padding: '0 20px',
                                        fontSize: '14px',
                                        fontWeight: 900,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px',
                                        borderRadius: '12px',
                                        boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)',
                                        ...( (selectedGroup?.isSubscriptionExpired || !isTeacherSubActive) ? {
                                          background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                                          boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)',
                                          border: 'none'
                                        } : {} )
                                      }}
                                    >
                                      <BarChart2 size={16} />
                                      <span>{(selectedGroup?.isSubscriptionExpired || !isTeacherSubActive)
                                        ? (subscription?.targetRole === 'Student' ? "🔒 Natijalar (Tarifni o'tkazing)" : "🔒 Natijalar (Balansni to'ldiring)")
                                        : `📊 Natijalar & Tekshirish (${ass.submittedCount} ta topshirildi) →`}</span>
                                    </button>

                                    {isExpired && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditModal(ass.id)}
                                        disabled={isLoadingEdit}
                                        title="Muddatni uzaytirish va tahrirlash"
                                        style={{
                                          minHeight: '44px',
                                          padding: '0 16px',
                                          background: '#EFF6FF',
                                          color: '#1D4ED8',
                                          border: '1.5px solid #93C5FD',
                                          borderRadius: '12px',
                                          fontSize: '13px',
                                          fontWeight: 800,
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '6px',
                                          cursor: 'pointer',
                                          whiteSpace: 'nowrap'
                                        }}
                                      >
                                        <Clock size={15} />
                                        <span>⏰ Muddatni uzaytirish</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* 2.3 VIEW MODE: O'QUVCHILAR RO'YXATI & TIMELINE */}
                {viewMode === 'students' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', margin: '4px 0' }}>
                      <div>
                        <h2 style={{ fontSize: '20px', fontWeight: 900, color: 'var(--text-navy)', margin: 0 }}>
                          👥 O'quvchilar & Tarix
                        </h2>
                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                          Guruh o'quvchilari ro'yxati va har bir o'quvchining vazifalar tarixi
                        </p>
                      </div>
                      <button
                        onClick={handleSyncMembers}
                        disabled={isSyncing || !selectedGroup}
                        title="Guruhdagi yangi start bosgan o'quvchilarni sinxronlashtirish"
                        className="btn-big-white"
                        style={{
                          minHeight: '40px',
                          padding: '0 16px',
                          fontSize: '13px',
                          ...(!isTeacherSubActive ? { borderColor: '#FCA5A5', color: '#DC2626' } : {})
                        }}
                      >
                        <RefreshCw size={15} className={isSyncing ? 'spin' : ''} />
                        <span>{isSyncing ? "Yangilanmoqda..." : !isTeacherSubActive ? "🔒 A'zolarni yangilash (Cheklangan)" : "A'zolarni yangilash"}</span>
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                      <button
                        onClick={() => setMemberFilter('active')}
                        style={{
                          padding: '6px 16px',
                          borderRadius: 'var(--radius-pill)',
                          border: memberFilter === 'active' ? '2px solid var(--primary-blue)' : '1px solid var(--sky-border)',
                          background: memberFilter === 'active' ? 'var(--primary-blue)' : 'var(--pure-white)',
                          color: memberFilter === 'active' ? '#fff' : 'var(--text-navy)',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer'
                        }}
                      >
                        Faol a'zolar
                      </button>
                      <button
                        onClick={() => setMemberFilter('inactive')}
                        style={{
                          padding: '6px 16px',
                          borderRadius: 'var(--radius-pill)',
                          border: memberFilter === 'inactive' ? '2px solid var(--primary-blue)' : '1px solid var(--sky-border)',
                          background: memberFilter === 'inactive' ? 'var(--primary-blue)' : 'var(--pure-white)',
                          color: memberFilter === 'inactive' ? '#fff' : 'var(--text-navy)',
                          fontWeight: 700,
                          fontSize: '13px',
                          cursor: 'pointer'
                        }}
                      >
                        O'chirilgan (Yashirilgan)
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
                      {filteredMembers.map(m => (
                        <div
                          key={m.studentId}
                          style={{
                            background: 'var(--pure-white)',
                            border: '1.5px solid var(--sky-border)',
                            borderRadius: '16px',
                            padding: '16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            boxShadow: 'var(--shadow-subtle)'
                          }}
                        >
                          <div
                            onClick={() => handleOpenTimeline(m)}
                            style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', flex: 1 }}
                          >
                            <img
                              src={m.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80"}
                              alt={m.fullName}
                              style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                            />
                            <div>
                              <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-navy)' }}>{m.fullName}</div>
                              <div style={{ fontSize: '12px', color: 'var(--primary-blue)', fontWeight: 600 }}>Tarixni ko'rish ➔</div>
                            </div>
                          </div>

                          {m.isActive ? (
                            <button
                              onClick={() => handleRemoveMember(m.studentId)}
                              title={!isTeacherSubActive ? "Cheklangan (Faqat Ustoz tarifi)" : "Tizimdan o'chirish"}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: !isTeacherSubActive ? '#94A3B8' : 'var(--status-danger)',
                                cursor: 'pointer',
                                padding: '6px'
                              }}
                            >
                              <Trash2 size={16} />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleRestoreMember(m.studentId)}
                              title={!isTeacherSubActive ? "Cheklangan (Faqat Ustoz tarifi)" : "Qayta qo'shish"}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: !isTeacherSubActive ? '#94A3B8' : 'var(--primary-blue)',
                                cursor: 'pointer',
                                padding: '6px'
                              }}
                            >
                              <RefreshCw size={15} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

            {/* ======================================================== */}
            {/* 3. TAB: KINOLAR (ENGLISH & RUSSIAN MOVIES FOR TEACHERS)   */}
            {/* ======================================================== */}
            {mainTab === 'movies' && (
              <div style={{ width: '100%', overflow: 'visible' }}>
                <MoviesSection
                  movies={movies}
                  continueWatching={continueWatching}
                  movieCategories={movieCategories}
                  isLoadingMovies={isLoadingMovies}
                  movieLangFilter={movieLangFilter}
                  setMovieLangFilter={setMovieLangFilter}
                  selectedMovieType={selectedMovieType}
                  setSelectedMovieType={setSelectedMovieType}
                  selectedMovieCategory={selectedMovieCategory}
                  setSelectedMovieCategory={setSelectedMovieCategory}
                  selectedMovieLevel={selectedMovieLevel}
                  setSelectedMovieLevel={setSelectedMovieLevel}
                  movieSearch={movieSearch}
                  setMovieSearch={setMovieSearch}
                  handleResumeWatching={handleResumeWatching}
                  handleRemoveHistory={handleRemoveHistory}
                  getCategoryIcon={getCategoryIcon}
                  isTeacher={true}
                />
              </div>
            )}

            {/* ======================================================== */}
            {/* 4. TAB: LUG'AT & TEST (VOCABULARY BUILDER FOR TEACHERS)   */}
            {/* ======================================================== */}
            {mainTab === 'vocabulary' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Sub-tab switcher */}
                <div style={{
                  display: 'flex',
                  background: 'var(--ice-blue-bg)',
                  padding: '4px',
                  borderRadius: '14px',
                  gap: '6px',
                  border: '1.5px solid var(--sky-border)',
                  maxWidth: '480px'
                }}>
                  <button
                    onClick={() => {
                      setVocabTab('custom');
                      setSelectedCustomCollection(null);
                    }}
                    style={{
                      flex: 1,
                      padding: '10px 16px',
                      borderRadius: '10px',
                      border: 'none',
                      background: vocabTab === 'custom' ? 'var(--primary-blue)' : 'transparent',
                      color: vocabTab === 'custom' ? '#fff' : 'var(--text-navy)',
                      fontWeight: 800,
                      fontSize: '13.5px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      transition: 'all 0.2s',
                      boxShadow: vocabTab === 'custom' ? '0 2px 8px rgba(37,99,235,0.25)' : 'none'
                    }}
                  >
                    <Sparkles size={16} />
                    <span>O'z lug'atlarim ({customCollections.length})</span>
                  </button>

                  <button
                    onClick={() => {
                      setVocabTab('books');
                      setVocabStep('books');
                    }}
                    style={{
                      flex: 1,
                      padding: '10px 16px',
                      borderRadius: '10px',
                      border: 'none',
                      background: vocabTab === 'books' ? 'var(--primary-blue)' : 'transparent',
                      color: vocabTab === 'books' ? '#fff' : 'var(--text-navy)',
                      fontWeight: 800,
                      fontSize: '13.5px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      transition: 'all 0.2s',
                      boxShadow: vocabTab === 'books' ? '0 2px 8px rgba(37,99,235,0.25)' : 'none'
                    }}
                  >
                    <BookOpen size={16} />
                    <span>Darslik Kitoblar</span>
                  </button>
                </div>

                {/* 4.A CUSTOM VOCABULARY COLLECTIONS */}
                {vocabTab === 'custom' && (
                  <div>
                    {selectedCustomCollection ? (
                      /* Detail view for selected collection */
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{
                          background: 'var(--pure-white)',
                          borderRadius: '20px',
                          border: '2px solid var(--sky-border)',
                          padding: '20px',
                          boxShadow: 'var(--shadow-card)'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <button
                                onClick={() => setSelectedCustomCollection(null)}
                                className="btn-big-white"
                                style={{ minHeight: '36px', padding: '0 12px', fontSize: '12.5px' }}
                              >
                                <ArrowLeft size={15} />
                                <span>Barcha to'plamlar</span>
                              </button>
                              <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-navy)', margin: 0 }}>
                                {selectedCustomCollection.title}
                              </h3>
                            </div>

                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <button
                                onClick={() => setShowAddWordModal(true)}
                                className="btn-big-white"
                                style={{ minHeight: '36px', padding: '0 14px', fontSize: '12.5px', color: 'var(--primary-blue)', borderColor: '#BFDBFE' }}
                              >
                                <PlusCircle size={15} />
                                <span>Qo'lda so'z qo'shish</span>
                              </button>

                              <button
                                onClick={() => {
                                  setAiWordLang(selectedCustomCollection.languageId === 3 ? 'Rus tili' : 'Ingliz tili');
                                  setShowAiWordsModal(true);
                                }}
                                className="btn-big-blue"
                                style={{ minHeight: '36px', padding: '0 14px', fontSize: '12.5px', background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
                              >
                                <Sparkles size={15} />
                                <span>AI bilan so'zlar qo'shish</span>
                              </button>

                              <button
                                onClick={() => openVocabModalForCustomCollection(selectedCustomCollection, 'flashcards')}
                                disabled={!selectedCustomCollection.words || selectedCustomCollection.words.length === 0}
                                className="btn-big-white"
                                style={{ minHeight: '36px', padding: '0 14px', fontSize: '12.5px' }}
                              >
                                <Volume2 size={15} />
                                <span>Flashcards</span>
                              </button>

                              <button
                                onClick={() => openVocabModalForCustomCollection(selectedCustomCollection, 'quiz')}
                                disabled={!selectedCustomCollection.words || selectedCustomCollection.words.length === 0}
                                className="btn-big-blue"
                                style={{ minHeight: '36px', padding: '0 14px', fontSize: '12.5px' }}
                              >
                                <Trophy size={15} />
                                <span>Test</span>
                              </button>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                            <span style={{
                              background: '#EFF6FF',
                              color: '#1D4ED8',
                              padding: '4px 10px',
                              borderRadius: '8px',
                              fontSize: '12px',
                              fontWeight: 800
                            }}>
                              {selectedCustomCollection.languageId === 3 ? '🇷🇺 Rus tili' : '🇬🇧 Ingliz tili'}
                            </span>

                            <span style={{
                              background: selectedCustomCollection.targetScope === 'AllStudents' ? '#F0FDF4' : '#FAF5FF',
                              color: selectedCustomCollection.targetScope === 'AllStudents' ? '#166534' : '#7E22CE',
                              padding: '4px 10px',
                              borderRadius: '8px',
                              fontSize: '12px',
                              fontWeight: 800
                            }}>
                              {selectedCustomCollection.targetScope === 'AllStudents' ? "👥 Barcha o'quvchilarim" : `🏷️ Guruh: ${selectedCustomCollection.targetGroupTitle || 'Tanlangan'}`}
                            </span>

                            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)' }}>
                              Jami: {selectedCustomCollection.words?.length || 0} ta so'z
                            </span>
                          </div>

                          {selectedCustomCollection.description && (
                            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '10px', marginBottom: 0 }}>
                              {selectedCustomCollection.description}
                            </p>
                          )}
                        </div>

                        {/* Words List */}
                        {(!selectedCustomCollection.words || selectedCustomCollection.words.length === 0) ? (
                          <div style={{
                            background: 'var(--pure-white)',
                            borderRadius: '18px',
                            border: '1.5px dashed var(--sky-border)',
                            padding: '40px 20px',
                            textAlign: 'center',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '14px'
                          }}>
                            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-blue)', fontSize: '24px' }}>
                              📖
                            </div>
                            <div>
                              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-navy)', marginBottom: '4px' }}>
                                Ushbu to'plamda hali so'zlar yo'q
                              </div>
                              <p style={{ fontSize: '13px', color: 'var(--text-muted)', maxWidth: '440px', margin: '0 auto' }}>
                                So'zlarni birma-bir qo'lda kiritishingiz yoki AI orqali har qanday matn/ro'yxatdan bir necha soniyada generatsiya qilishingiz mumkin.
                              </p>
                            </div>
                            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                              <button
                                onClick={() => setShowAddWordModal(true)}
                                className="btn-big-white"
                                style={{ minHeight: '38px', padding: '0 16px', fontSize: '13px' }}
                              >
                                <PlusCircle size={15} />
                                <span>Qo'lda so'z kiritish</span>
                              </button>
                              <button
                                onClick={() => {
                                  setAiWordLang(selectedCustomCollection.languageId === 3 ? 'Rus tili' : 'Ingliz tili');
                                  setShowAiWordsModal(true);
                                }}
                                className="btn-big-blue"
                                style={{ minHeight: '38px', padding: '0 18px', fontSize: '13px', background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
                              >
                                <Sparkles size={15} />
                                <span>AI bilan matndan chiqarish</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '12px' }}>
                            {selectedCustomCollection.words.map((w, wIdx) => (
                              <div
                                key={w.id}
                                style={{
                                  background: 'var(--pure-white)',
                                  borderRadius: '16px',
                                  border: '1.5px solid var(--sky-border)',
                                  padding: '16px 18px',
                                  boxShadow: 'var(--shadow-subtle)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'space-between',
                                  gap: '10px'
                                }}
                              >
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      <span style={{ fontSize: '12px', fontWeight: 900, color: 'var(--primary-blue)', background: '#EFF6FF', width: '22px', height: '22px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {wIdx + 1}
                                      </span>
                                      <span style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-navy)' }}>
                                        {w.word}
                                      </span>
                                      {w.ipa && (
                                        <span style={{ fontSize: '13px', color: 'var(--primary-blue)', fontFamily: 'monospace' }}>
                                          {w.ipa}
                                        </span>
                                      )}
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                      <button
                                        type="button"
                                        onClick={() => playPronunciation(w.word)}
                                        style={{ background: '#EFF6FF', border: 'none', borderRadius: '6px', padding: '4px', cursor: 'pointer', color: 'var(--primary-blue)' }}
                                        title="Talaffuzni eshitish"
                                      >
                                        <Volume2 size={16} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteWord(w.id)}
                                        style={{ background: '#FEE2E2', border: 'none', borderRadius: '6px', padding: '4px', cursor: 'pointer', color: '#DC2626' }}
                                        title="O'chirish"
                                      >
                                        <Trash2 size={15} />
                                      </button>
                                    </div>
                                  </div>

                                  <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#15803D', marginTop: '6px' }}>
                                    ➔ {w.translationUz}
                                  </div>

                                  {w.partOfSpeech && (
                                    <span style={{ display: 'inline-block', fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', background: '#F1F5F9', padding: '2px 6px', borderRadius: '4px', marginTop: '4px' }}>
                                      {w.partOfSpeech}
                                    </span>
                                  )}

                                  {w.exampleSentence && (
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic', marginTop: '6px', background: '#F8FAFC', padding: '6px 10px', borderRadius: '8px', borderLeft: '3px solid var(--primary-blue)' }}>
                                      "{w.exampleSentence}"
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Collections Overview Grid */
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                          <div>
                            <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-navy)', margin: 0 }}>
                              Mening Lug'atlar Jamlanmalarim
                            </h3>
                            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px', marginBottom: 0 }}>
                              Kitoblardan tashqari o'zingiz yaratgan yoki AI orqali yig'ilgan to'plamlar
                            </p>
                          </div>

                          <button
                            onClick={() => setShowCreateCollectionModal(true)}
                            className="btn-big-blue"
                            style={{ minHeight: '40px', padding: '0 18px', fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '8px' }}
                          >
                            <PlusCircle size={16} />
                            <span>Yangi to'plam yaratish</span>
                          </button>
                        </div>

                        {isLoadingCollections ? (
                          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            <RefreshCw className="animate-spin" size={24} style={{ margin: '0 auto 8px' }} />
                            <div>Yuklanmoqda...</div>
                          </div>
                        ) : customCollections.length === 0 ? (
                          <div style={{
                            background: 'var(--pure-white)',
                            borderRadius: '20px',
                            border: '1.5px dashed var(--sky-border)',
                            padding: '48px 24px',
                            textAlign: 'center',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '14px'
                          }}>
                            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-blue)', fontSize: '28px' }}>
                              ⭐
                            </div>
                            <div>
                              <div style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '4px' }}>
                                Hozircha maxsus lug'atlar to'plami yo'q
                              </div>
                              <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', maxWidth: '480px', margin: '0 auto' }}>
                                O'zingiz yoki guruhlaringiz uchun yangi mavzuli lug'at to'plami oching. AI yordamida istalgan matndan bir zumda so'zlar va tarjimalarni ajratib olishingiz mumkin.
                              </p>
                            </div>
                            <button
                              onClick={() => setShowCreateCollectionModal(true)}
                              className="btn-big-blue"
                              style={{ minHeight: '42px', padding: '0 20px', fontSize: '14px' }}
                            >
                              <PlusCircle size={17} />
                              <span>Birinchi to'plamni yaratish</span>
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
                            {customCollections.map(col => (
                              <div
                                key={col.id}
                                onClick={() => handleSelectCustomCollection(col)}
                                style={{
                                  background: 'var(--pure-white)',
                                  borderRadius: '18px',
                                  border: '2px solid var(--sky-border)',
                                  padding: '20px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'space-between',
                                  boxShadow: 'var(--shadow-card)',
                                  transition: 'all 0.15s ease'
                                }}
                              >
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                                    <span style={{
                                      background: col.languageId === 3 ? '#EFF6FF' : '#F0FDF4',
                                      color: col.languageId === 3 ? '#1D4ED8' : '#166534',
                                      padding: '3px 8px',
                                      borderRadius: '6px',
                                      fontSize: '11px',
                                      fontWeight: 800
                                    }}>
                                      {col.languageId === 3 ? '🇷🇺 Rus tili' : '🇬🇧 Ingliz tili'}
                                    </span>

                                    <span style={{
                                      background: col.targetScope === 'AllStudents' ? '#EFF6FF' : '#FAF5FF',
                                      color: col.targetScope === 'AllStudents' ? '#1D4ED8' : '#7E22CE',
                                      padding: '3px 8px',
                                      borderRadius: '6px',
                                      fontSize: '11px',
                                      fontWeight: 800
                                    }}>
                                      {col.targetScope === 'AllStudents' ? "👥 Barcha o'quvchilarim" : (col.targetGroupTitle ? `🏷️ ${col.targetGroupTitle}` : "Guruh")}
                                    </span>
                                  </div>

                                  <div style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '6px' }}>
                                    {col.title}
                                  </div>

                                  {col.description && (
                                    <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.4, marginBottom: '12px' }}>
                                      {col.description}
                                    </div>
                                  )}
                                </div>

                                <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                  <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--primary-blue)' }}>
                                    📚 {col.wordsCount} ta so'z
                                  </span>

                                  <div style={{ display: 'flex', gap: '6px' }}>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleSelectCustomCollection(col);
                                        setAiWordLang(col.languageId === 3 ? 'Rus tili' : 'Ingliz tili');
                                        setShowAiWordsModal(true);
                                      }}
                                      className="btn-big-white"
                                      style={{ minHeight: '32px', padding: '0 10px', fontSize: '11.5px', color: '#7C3AED', borderColor: '#DDD6FE' }}
                                      title="AI bilan so'zlar qo'shish"
                                    >
                                      <Sparkles size={13} />
                                      <span>AI</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={(e) => handleDeleteCollection(col.id, e)}
                                      className="btn-big-white"
                                      style={{ minHeight: '32px', padding: '0 8px', fontSize: '11.5px', color: '#DC2626', borderColor: '#FECACA' }}
                                      title="O'chirish"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 4.B TEXTBOOK BOOKS HIERARCHY */}
                {vocabTab === 'books' && (
                  <div>
                    {/* Breadcrumbs */}
                    {vocabStep !== 'books' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                        <button
                          onClick={() => {
                            if (vocabStep === 'units') setVocabStep('parts');
                            else if (vocabStep === 'parts') setVocabStep('books');
                          }}
                          className="btn-big-white"
                          style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }}
                        >
                          <ArrowLeft size={16} />
                          <span>Orqaga</span>
                        </button>
                        <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-navy)' }}>
                          {selectedVocabBook?.title} {selectedVocabPart ? `➔ ${selectedVocabPart.title}` : ''}
                        </span>
                      </div>
                    )}

                    {/* Books View */}
                    {vocabStep === 'books' && (
                      <div>
                        <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '14px' }}>
                          Darsliklar va Lug'atlar
                        </h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                          {vocabBooks.map(book => (
                            <div
                              key={book.id}
                              onClick={() => handleSelectVocabBook(book)}
                              style={{
                                background: 'var(--pure-white)',
                                borderRadius: '18px',
                                border: '2px solid var(--sky-border)',
                                padding: '24px 20px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                boxShadow: 'var(--shadow-card)',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--ice-blue-bg)', color: 'var(--primary-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <BookOpen size={24} />
                                </div>
                                <div>
                                  <div style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-navy)' }}>{book.title}</div>
                                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{book.description || "Ingliz tili lug'at kitobi"}</div>
                                </div>
                              </div>
                              <ChevronRight size={20} color="var(--primary-blue)" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Parts View */}
                    {vocabStep === 'parts' && (
                      <div>
                        <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '14px' }}>
                          {selectedVocabBook?.title} — Bo'limlar
                        </h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
                          {vocabParts.map(part => (
                            <div
                              key={part.id}
                              onClick={() => handleSelectVocabPart(part)}
                              style={{
                                background: 'var(--pure-white)',
                                borderRadius: '16px',
                                border: '1.5px solid var(--sky-border)',
                                padding: '18px 20px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                boxShadow: 'var(--shadow-subtle)'
                              }}
                            >
                              <div>
                                <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-navy)' }}>{part.title}</div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{part.partNumber}-qism</div>
                              </div>
                              <ChevronRight size={18} color="var(--primary-blue)" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Units View */}
                    {vocabStep === 'units' && (
                      <div>
                        <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '14px' }}>
                          Unitlar ro'yxati
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {vocabUnits.map(unit => (
                            <div
                              key={unit.id}
                              style={{
                                background: 'var(--pure-white)',
                                borderRadius: '16px',
                                border: '1.5px solid var(--sky-border)',
                                padding: '16px 20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: '12px',
                                boxShadow: 'var(--shadow-subtle)'
                              }}
                            >
                              <div>
                                <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-navy)' }}>{unit.title}</div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Unit #{unit.unitNumber}</div>
                              </div>

                              <div style={{ display: 'flex', gap: '10px' }}>
                                <button
                                  onClick={() => openVocabModalForUnit(unit, 'flashcards')}
                                  className="btn-big-white"
                                  style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }}
                                >
                                  <Sparkles size={15} />
                                  <span>Flashcards</span>
                                </button>

                                <button
                                  onClick={() => openVocabModalForUnit(unit, 'quiz')}
                                  className="btn-big-blue"
                                  style={{ minHeight: '38px', padding: '0 16px', fontSize: '13px' }}
                                >
                                  <Trophy size={15} />
                                  <span>Testdan o'tish</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* 5.1 CREATE CUSTOM VOCABULARY COLLECTION MODAL */}
      {showCreateCollectionModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 120,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--pure-white)',
            borderRadius: '24px',
            maxWidth: '520px',
            width: '100%',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-modal)',
            border: '2px solid var(--sky-border)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1.5px solid var(--sky-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--ice-blue-bg)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={20} color="var(--primary-blue)" />
                <span style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-navy)' }}>
                  Yangi Lug'atlar Jamlanmasi
                </span>
              </div>
              <button
                onClick={() => setShowCreateCollectionModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateCollection} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                  📝 To'plam nomi / Mavzusi *
                </label>
                <input
                  type="text"
                  required
                  value={colTitle}
                  onChange={e => setColTitle(e.target.value)}
                  placeholder="Masalan: Restoran va Taomlar mavzusi yoki A2 Top so'zlar"
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid var(--sky-border)', fontSize: '14px', fontWeight: 600 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                    🌐 Tili
                  </label>
                  <select
                    value={colLangId}
                    onChange={e => setColLangId(Number(e.target.value))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid var(--sky-border)', fontSize: '13.5px', fontWeight: 700, background: '#fff' }}
                  >
                    <option value={2}>🇬🇧 Ingliz tili</option>
                    <option value={3}>🇷🇺 Rus tili</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                    👥 Ko'rinish doirasi
                  </label>
                  <select
                    value={colScope}
                    onChange={e => setColScope(e.target.value as 'AllStudents' | 'Group')}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid var(--sky-border)', fontSize: '13.5px', fontWeight: 700, background: '#fff' }}
                  >
                    <option value="AllStudents">👥 Barcha o'quvchilarim</option>
                    <option value="Group">🏷️ Faqat muayyan guruh</option>
                  </select>
                </div>
              </div>

              {colScope === 'Group' && (
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                    🎯 Guruhni tanlang *
                  </label>
                  <select
                    required
                    value={colGroupId || ''}
                    onChange={e => setColGroupId(Number(e.target.value) || null)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid var(--sky-border)', fontSize: '13.5px', fontWeight: 700, background: '#fff' }}
                  >
                    <option value="">-- Guruhni tanlang --</option>
                    {groups.map(g => (
                      <option key={g.id} value={g.id}>{g.title}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                  💬 Qisqacha tavsif (ixtiyoriy)
                </label>
                <textarea
                  rows={2}
                  value={colDesc}
                  onChange={e => setColDesc(e.target.value)}
                  placeholder="Ushbu to'plam nima haqida yoki qaysi dars uchun mo'ljallangan..."
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid var(--sky-border)', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateCollectionModal(false)}
                  className="btn-big-white"
                  style={{ flex: 1, minHeight: '44px' }}
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={isSavingCollection || !colTitle.trim()}
                  className="btn-big-blue"
                  style={{ flex: 1.5, minHeight: '44px' }}
                >
                  {isSavingCollection ? 'Saqlanmoqda...' : '✅ To\'plamni yaratish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5.2 ADD WORD MANUALLY MODAL */}
      {showAddWordModal && selectedCustomCollection && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 120,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--pure-white)',
            borderRadius: '24px',
            maxWidth: '480px',
            width: '100%',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-modal)',
            border: '2px solid var(--sky-border)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1.5px solid var(--sky-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--ice-blue-bg)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <PlusCircle size={20} color="var(--primary-blue)" />
                <span style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-navy)' }}>
                  Qo'lda so'z qo'shish
                </span>
              </div>
              <button
                onClick={() => setShowAddWordModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddSingleWord} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                  🔤 So'z (Inglizcha yoki Ruscha) *
                </label>
                <input
                  type="text"
                  required
                  value={newWordText}
                  onChange={e => setNewWordText(e.target.value)}
                  placeholder="Masalan: Breakthrough yoki Упорство"
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid var(--sky-border)', fontSize: '14px', fontWeight: 700 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                  🇺🇿 O'zbekcha tarjimasi *
                </label>
                <input
                  type="text"
                  required
                  value={newWordUz}
                  onChange={e => setNewWordUz(e.target.value)}
                  placeholder="Masalan: Muhim kashfiyot, yutuq"
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid var(--sky-border)', fontSize: '14px', fontWeight: 700 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                    Transkripsiya (IPA)
                  </label>
                  <input
                    type="text"
                    value={newWordIpa}
                    onChange={e => setNewWordIpa(e.target.value)}
                    placeholder="/ˈbreɪkˌθruː/"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid var(--sky-border)', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                    So'z turkumi
                  </label>
                  <select
                    value={newWordPos}
                    onChange={e => setNewWordPos(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid var(--sky-border)', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">-- Tanlang --</option>
                    <option value="noun">Ot (noun)</option>
                    <option value="verb">Fe'l (verb)</option>
                    <option value="adjective">Sifat (adjective)</option>
                    <option value="adverb">Ravish (adverb)</option>
                    <option value="idiom">Idiom / Ibora</option>
                    <option value="phrasal verb">Phrasal verb</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                  Misol gap (Example)
                </label>
                <input
                  type="text"
                  value={newWordExample}
                  onChange={e => setNewWordExample(e.target.value)}
                  placeholder="Scientists made a major breakthrough in cancer research."
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1.5px solid var(--sky-border)', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddWordModal(false)}
                  className="btn-big-white"
                  style={{ flex: 1, minHeight: '42px' }}
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={isAddingWord || !newWordText.trim() || !newWordUz.trim()}
                  className="btn-big-blue"
                  style={{ flex: 1.5, minHeight: '42px' }}
                >
                  {isAddingWord ? 'Qo\'shilmoqda...' : '➕ So\'zni saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5.3 AI VOCABULARY GENERATOR MODAL */}
      {showAiWordsModal && selectedCustomCollection && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 120,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--pure-white)',
            borderRadius: '24px',
            maxWidth: '680px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-modal)',
            border: '2px solid var(--sky-border)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1.5px solid var(--sky-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg, #EFF6FF 0%, #F5F3FF 100%)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={20} color="#7C3AED" />
                <span style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-navy)' }}>
                  ✨ AI orqali so'zlar qo'shish ({selectedCustomCollection.title})
                </span>
              </div>
              <button
                onClick={() => {
                  setShowAiWordsModal(false);
                  setAiGeneratedWords([]);
                }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                    🌐 Tili *
                  </label>
                  <input
                    type="text"
                    value={aiWordLang}
                    onChange={e => setAiWordLang(e.target.value)}
                    placeholder="Masalan: Ingliz tili, Rus tili, Nemis tili..."
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid var(--sky-border)', fontSize: '13.5px', fontWeight: 700 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                    🎯 Mavzu / Kontekst (ixtiyoriy)
                  </label>
                  <input
                    type="text"
                    value={aiWordTheme}
                    onChange={e => setAiWordTheme(e.target.value)}
                    placeholder="Masalan: B2 IT so'zlari yoki Sayohat"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid var(--sky-border)', fontSize: '13.5px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                  📄 So'zlar ro'yxati yoki Matn *
                </label>
                <textarea
                  rows={4}
                  value={aiWordText}
                  onChange={e => setAiWordText(e.target.value)}
                  placeholder={"Istalgan ko'rinishda kiriting:\n- So'zlar ro'yxati: acquire, sustainable, hesitate, negotiate...\n- Yoki to'liq matn (kitobdan/maqoladan parcha). AI undan barcha muhim so'zlarni ajratib oladi."}
                  style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '1.5px solid var(--sky-border)', fontSize: '13px', lineHeight: 1.5 }}
                />
              </div>

              <button
                type="button"
                onClick={handleGenerateAiWords}
                disabled={isGeneratingAiWords || !aiWordText.trim()}
                className="btn-big-blue"
                style={{
                  minHeight: '44px',
                  background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  fontSize: '14px',
                  boxShadow: '0 4px 14px rgba(124,58,237,0.3)'
                }}
              >
                {isGeneratingAiWords ? (
                  <>
                    <RefreshCw className="animate-spin" size={16} />
                    <span>AI tahlil qilmoqda va so'zlarni tayyorlamoqda...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>AI orqali tahlil qilish va chiqarish</span>
                  </>
                )}
              </button>

              {/* AI Generated Preview List */}
              {aiGeneratedWords.length > 0 && (
                <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '14px', fontWeight: 900, color: '#15803D' }}>
                      ✅ Topilgan so'zlar: {aiGeneratedWords.length} ta
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Keraksizlarini ❌ tugmasi orqali olib tashlashingiz mumkin
                    </span>
                  </div>

                  <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', border: '1.5px solid var(--sky-border)', borderRadius: '12px', padding: '10px' }}>
                    {aiGeneratedWords.map((w, idx) => (
                      <div
                        key={idx}
                        style={{
                          background: '#F8FAFC',
                          borderRadius: '10px',
                          padding: '10px 12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px'
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: 900, fontSize: '15px', color: 'var(--text-navy)' }}>{w.word}</span>
                            {w.ipa && <span style={{ fontSize: '12px', color: 'var(--primary-blue)', fontFamily: 'monospace' }}>{w.ipa}</span>}
                            {w.partOfSpeech && <span style={{ fontSize: '10px', fontWeight: 800, color: '#64748B', background: '#E2E8F0', padding: '1px 5px', borderRadius: '4px' }}>{w.partOfSpeech}</span>}
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: 700, color: '#166534', marginTop: '2px' }}>
                            ➔ {w.translationUz}
                          </div>
                          {w.exampleSentence && (
                            <div style={{ fontSize: '11.5px', color: '#64748B', fontStyle: 'italic', marginTop: '3px' }}>
                              "{w.exampleSentence}"
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setAiGeneratedWords(prev => prev.filter((_, i) => i !== idx))}
                          style={{ background: '#FEE2E2', border: 'none', borderRadius: '6px', padding: '6px', cursor: 'pointer', color: '#DC2626' }}
                          title="Ro'yxatdan o'chirish"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveAiWordsToCollection}
                    disabled={isSavingAiWords}
                    className="btn-big-blue"
                    style={{ minHeight: '44px', background: '#16A34A', fontSize: '14px', marginTop: '4px' }}
                  >
                    {isSavingAiWords ? 'Saqlanmoqda...' : `💾 Barcha ${aiGeneratedWords.length} ta so'zni to'plamga saqlash`}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. VOCABULARY FLASHCARD & QUIZ MODAL                     */}
      {/* ======================================================== */}
      {vocabModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--pure-white)',
            borderRadius: '24px',
            maxWidth: '560px',
            width: '100%',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-modal)',
            border: '2px solid var(--sky-border)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {/* Modal Top */}
            <div style={{ padding: '16px 20px', borderBottom: '1.5px solid var(--sky-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--ice-blue-bg)' }}>
              <div>
                <div style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-navy)' }}>{currentVocabTitle}</div>
                <div style={{ fontSize: '12px', color: 'var(--primary-blue)', fontWeight: 700 }}>
                  {vocabMode === 'flashcards' ? "Flashcards (Kartochkalar)" : "4 Variantli Test"}
                </div>
              </div>
              <button onClick={() => setVocabModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '18px', fontWeight: 800, cursor: 'pointer' }}>✕</button>
            </div>

            {/* Flashcards View */}
            {vocabMode === 'flashcards' && vocabWords.length > 0 && (
              <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div
                  onClick={() => setIsFlipped(prev => !prev)}
                  style={{
                    background: isFlipped ? 'var(--ice-blue-bg)' : 'var(--pure-white)',
                    border: '2px solid var(--sky-border)',
                    borderRadius: '20px',
                    padding: '36px 24px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    minHeight: '220px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'var(--shadow-card)'
                  }}
                >
                  {!isFlipped ? (
                    <>
                      <div style={{ fontSize: '32px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '8px' }}>
                        {vocabWords[currentWordIdx]?.word}
                      </div>
                      {vocabWords[currentWordIdx]?.ipa && (
                        <div style={{ fontSize: '16px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                          /{vocabWords[currentWordIdx]?.ipa}/
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playPronunciation(vocabWords[currentWordIdx]?.word);
                        }}
                        style={{ background: 'var(--ice-blue-bg)', border: '1px solid var(--sky-border)', borderRadius: '9999px', padding: '6px 14px', fontSize: '13px', fontWeight: 700, color: 'var(--primary-blue)', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
                      >
                        <Volume2 size={16} /> Talaffuzni tinglash
                      </button>
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--primary-blue)', textTransform: 'uppercase', marginBottom: '6px' }}>
                        Tarjimasi:
                      </div>
                      <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '12px' }}>
                        {vocabWords[currentWordIdx]?.translationUz}
                      </div>
                      {vocabWords[currentWordIdx]?.exampleSentence && (
                        <div style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                          "{vocabWords[currentWordIdx]?.exampleSentence}"
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    disabled={currentWordIdx === 0}
                    onClick={() => {
                      setIsFlipped(false);
                      setCurrentWordIdx(prev => Math.max(0, prev - 1));
                    }}
                    className="btn-big-white"
                    style={{ minHeight: '44px', padding: '0 16px', fontSize: '13px' }}
                  >
                    Oldingi
                  </button>
                  <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-navy)' }}>
                    {currentWordIdx + 1} / {vocabWords.length}
                  </span>
                  <button
                    disabled={currentWordIdx === vocabWords.length - 1}
                    onClick={() => {
                      setIsFlipped(false);
                      setCurrentWordIdx(prev => Math.min(vocabWords.length - 1, prev + 1));
                    }}
                    className="btn-big-blue"
                    style={{ minHeight: '44px', padding: '0 16px', fontSize: '13px' }}
                  >
                    Keyingi
                  </button>
                </div>
              </div>
            )}

            {/* Quiz View */}
            {vocabMode === 'quiz' && (
              <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {!quizFinished ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 800 }}>
                      <span>Savol {quizIdx + 1} / {quizQuestions.length}</span>
                      <span style={{ color: 'var(--primary-blue)' }}>Ball: {quizScore}</span>
                    </div>

                    {quizQuestions[quizIdx] && (
                      <div style={{ background: 'var(--ice-blue-bg)', borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1.5px solid var(--sky-border)' }}>
                        <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--text-navy)' }}>
                          {quizQuestions[quizIdx].questionText}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {quizQuestions[quizIdx]?.options.map((opt, oIdx) => (
                        <button
                          key={oIdx}
                          disabled={selectedOption !== null}
                          onClick={() => handleQuizAnswer(oIdx, opt.isCorrect)}
                          style={{
                            minHeight: '50px',
                            borderRadius: 'var(--radius-pill)',
                            border: '1.5px solid var(--sky-border)',
                            background: selectedOption !== null && opt.isCorrect ? '#DCFCE7' : selectedOption === oIdx && !opt.isCorrect ? '#FEE2E2' : '#fff',
                            color: 'var(--text-navy)',
                            fontWeight: 700,
                            fontSize: '15px',
                            cursor: 'pointer',
                            padding: '0 20px',
                            textAlign: 'left'
                          }}
                        >
                          {['A)', 'B)', 'C)', 'D)'][oIdx]} {opt.text}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign: 'center', padding: '24px' }}>
                    <div style={{ fontSize: '44px', marginBottom: '8px' }}>🏆</div>
                    <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--text-navy)', marginBottom: '6px' }}>
                      Test yakunlandi!
                    </div>
                    <div style={{ fontSize: '15px', color: 'var(--text-muted)', marginBottom: '20px' }}>
                      Natijangiz: {quizScore} / {quizQuestions.length} ({Math.round((quizScore / (quizQuestions.length || 1)) * 100)}%)
                    </div>
                    <button onClick={() => setVocabModalOpen(false)} className="btn-big-blue" style={{ width: '100%', minHeight: '48px', fontSize: '15px' }}>
                      Yakunlash
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 7.9. EDIT ASSIGNMENT & EXTEND DEADLINE MODAL             */}
      {/* ======================================================== */}
      {editingAssignment && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(6px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '24px',
            maxWidth: '650px',
            width: '100%',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
            border: '1.5px solid var(--sky-border)',
            overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1.5px solid var(--sky-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#F8FAFC'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: '#EFF6FF',
                  color: '#2563EB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Settings size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-navy)', margin: 0 }}>
                    Topshiriq Sozlamalari & Muddat
                  </h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                    Mavzu, topshirish muddati va qismlar izohini tahrirlash
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditingAssignment(null)}
                style={{
                  background: '#F1F5F9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '36px',
                  height: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#64748B'
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Title */}
              <div>
                <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'block', marginBottom: '6px' }}>
                  📌 Dars mavzusi / Sarlavhasi:
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1.5px solid var(--sky-border)',
                    fontSize: '14px',
                    fontWeight: 700,
                    background: 'var(--ice-blue-bg)',
                    color: 'var(--text-navy)',
                    outline: 'none'
                  }}
                />
              </div>

              {/* Deadline */}
              <div style={{
                background: '#F8FAFC',
                border: '1.5px solid var(--sky-border)',
                borderRadius: '16px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={15} color="#2563EB" />
                    <span>⏰ Topshirish muddati (Deadline):</span>
                  </label>
                  {editDeadline && (
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      background: formatFriendlyDeadline(editDeadline).isExpired ? '#FEE2E2' : '#EFF6FF',
                      color: formatFriendlyDeadline(editDeadline).isExpired ? '#DC2626' : '#2563EB'
                    }}>
                      {formatFriendlyDeadline(editDeadline).badge}
                    </span>
                  )}
                </div>

                {/* Friendly human-readable display */}
                <div style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '10px',
                  padding: '8px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '18px' }}>📅</span>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 900, color: 'var(--text-navy)' }}>
                        {formatFriendlyDeadline(editDeadline).formatted}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>
                        {formatFriendlyDeadline(editDeadline).isExpired
                          ? "Muddati o'tgan (Arxivda). Yangi vaqt tanlasangiz, vazifa faolga aylanadi."
                          : "Belgilangan vaqtda vazifa avtomatik arxivga o'tadi."}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCustomEditDeadlineInput(prev => !prev)}
                    style={{
                      background: showCustomEditDeadlineInput ? '#EFF6FF' : '#F1F5F9',
                      border: '1px solid',
                      borderColor: showCustomEditDeadlineInput ? '#93C5FD' : '#CBD5E1',
                      color: showCustomEditDeadlineInput ? '#1D4ED8' : '#475569',
                      borderRadius: '8px',
                      padding: '5px 10px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Calendar size={13} />
                    <span>{showCustomEditDeadlineInput ? "Yashirish" : "Aniq soat..."}</span>
                  </button>
                </div>

                {/* 1-Tap Quick Presets */}
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', marginBottom: '5px' }}>
                    Muddatni 1 bosishda uzaytirish:
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {getDeadlinePresets().map((p, idx) => {
                      const isSelected = editDeadline === p.iso;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setEditDeadline(p.iso)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: '8px',
                            fontSize: '11.5px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            border: isSelected ? '1.5px solid #2563EB' : '1px solid #CBD5E1',
                            background: isSelected ? '#2563EB' : '#FFFFFF',
                            color: isSelected ? '#FFFFFF' : 'var(--text-navy)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                            boxShadow: isSelected ? '0 2px 6px rgba(37,99,235,0.2)' : 'none',
                            transition: 'all 0.15s'
                          }}
                        >
                          <span>⚡ {p.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Exact custom datetime picker (hidden unless toggled) */}
                {showCustomEditDeadlineInput && (
                  <div style={{ marginTop: '2px' }}>
                    <input
                      type="datetime-local"
                      value={editDeadline}
                      onChange={e => setEditDeadline(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        border: '1.5px solid #3B82F6',
                        fontSize: '13.5px',
                        fontWeight: 700,
                        background: '#fff',
                        color: 'var(--text-navy)',
                        outline: 'none'
                      }}
                    />
                  </div>
                )}

                <p style={{ fontSize: '11.5px', color: '#64748B', margin: '4px 0 0' }}>
                  💡 Muddatni kelajakdagi vaqtga uzaytirsangiz, ushbu vazifa avtomatik tarzda "Faol Vazifalar" ro'yxatiga qaytadi va talabalarga ko'rinadi.
                </p>
              </div>

              {/* Items Instructions Edit */}
              <div>
                <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-navy)', marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>📋 Vazifa qismlari ({editItems.length} ta):</span>
                  <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Qismlarni o'chirish/qo'shish taqiqlangan, faqat izohni o'zgartirish mumkin</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {editItems.map((it, idx) => (
                    <div key={it.id} style={{
                      background: '#F8FAFC',
                      border: '1px solid var(--sky-border)',
                      borderRadius: '14px',
                      padding: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: '#DBEAFE',
                            color: '#1D4ED8',
                            fontSize: '12px',
                            fontWeight: 900,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            {idx + 1}
                          </span>
                          <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)' }}>
                            {it.title}
                          </span>
                        </div>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', background: '#E2E8F0', padding: '2px 8px', borderRadius: '6px' }}>
                          {it.itemType === 'Vocabulary' ? "📖 Lug'at" : it.itemType === 'MediaSubmission' ? "🎙️ Audio/Video" : "📌 Matn"}
                        </span>
                      </div>

                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                          Izoh / Ko'rsatma:
                        </label>
                        <textarea
                          rows={2}
                          value={it.instructions}
                          onChange={e => {
                            const copy = [...editItems];
                            copy[idx].instructions = e.target.value;
                            setEditItems(copy);
                          }}
                          placeholder="Ushbu topshiriq uchun o'quvchilarga ko'rsatma yoki izoh..."
                          style={{
                            width: '100%',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--sky-border)',
                            fontSize: '13px',
                            color: 'var(--text-navy)',
                            background: '#fff',
                            resize: 'vertical'
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '16px 24px',
              borderTop: '1.5px solid var(--sky-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '10px',
              background: '#F8FAFC'
            }}>
              <button
                type="button"
                onClick={() => setEditingAssignment(null)}
                style={{
                  padding: '10px 18px',
                  borderRadius: '12px',
                  border: '1px solid #CBD5E1',
                  background: '#fff',
                  color: '#64748B',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Bekor qilish
              </button>

              <button
                type="button"
                onClick={handleSaveEditAssignment}
                disabled={isSavingEdit}
                className="btn-big-blue"
                style={{
                  minHeight: '40px',
                  padding: '0 22px',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                {isSavingEdit ? (
                  <>
                    <RefreshCw className="animate-spin" size={14} />
                    <span>Saqlanmoqda...</span>
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    <span>O'zgarishlarni saqlash</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 8. FULL-SCREEN REPORT & REVIEW ("Hisobot va tekshirish")   */}
      {/* ======================================================== */}
      {showReportModal && selectedReport && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: '#F8FAFC',
          zIndex: 100,
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
          paddingBottom: 'calc(40px + var(--safe-area-bottom, env(safe-area-inset-bottom, 0px)))'
        }}>
          {/* Top Sticky Bar */}
          <div style={{
            position: 'sticky',
            top: 0,
            zIndex: 30,
            background: 'var(--pure-white)',
            borderBottom: '1.5px solid var(--sky-border)',
            paddingTop: 'calc(14px + var(--safe-area-top, env(safe-area-inset-top, 0px)))',
            paddingBottom: '14px',
            paddingLeft: 'calc(16px + var(--safe-area-left, env(safe-area-inset-left, 0px)))',
            paddingRight: 'calc(16px + var(--safe-area-right, env(safe-area-inset-right, 0px)))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            boxShadow: 'var(--shadow-subtle)'
          }}>
            <button
              onClick={() => {
                setShowReportModal(false);
                setDetailReviewStudent(null);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: 'var(--ice-blue-bg)',
                border: '1.5px solid var(--sky-border)',
                color: 'var(--primary-blue)',
                padding: '8px 16px',
                borderRadius: 'var(--radius-pill)',
                fontWeight: 800,
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              <ArrowLeft size={18} />
              <span>Ortga</span>
            </button>

            <div style={{ textAlign: 'center', flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '16px', fontWeight: 900, color: 'var(--text-navy)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                📋 {selectedReport.title}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {selectedReport.groupTitle} • Jami {selectedReport.totalMembersCount} o'quvchi
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              <button
                onClick={() => handleDeleteAssignment(selectedReport.assignmentId, selectedReport.title)}
                disabled={deletingAssignmentId === selectedReport.assignmentId}
                title="Vazifani o'chirish"
                style={{
                  background: '#FEE2E2',
                  color: '#DC2626',
                  border: '1.5px solid #FECACA',
                  padding: '8px 14px',
                  borderRadius: 'var(--radius-pill)',
                  fontWeight: 800,
                  fontSize: '12px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Trash2 size={14} />
                <span>O'chirish</span>
              </button>

              {selectedReport.missingCount > 0 && (
                <button
                  onClick={handleRemindMissing}
                  disabled={isReminding}
                  style={{
                    background: '#DC2626',
                    color: '#fff',
                    border: 'none',
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-pill)',
                    fontWeight: 700,
                    fontSize: '12px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Send size={14} />
                  <span>Eslatma ({selectedReport.missingCount})</span>
                </button>
              )}
            </div>
          </div>

          {/* Body Content */}
          {(() => {
            const allStudents = [
              ...(selectedReport.submittedStudents || []),
              ...(selectedReport.missingStudents || [])
            ];

            const fullCount = allStudents.filter(s => s.status === 1).length;
            const punishmentCount = allStudents.filter(s => s.status === 0 || s.items?.some(i => i.mySubmissionStatus === 0)).length;
            const punishedCount = allStudents.filter(s => s.status === 2).length;
            const pendingCount = allStudents.filter(s => s.status !== 1 && s.status !== 0 && s.status !== 2).length;

            const filteredStudents = allStudents.filter(s => {
              if (reportFilter === 'full_done') return s.status === 1;
              if (reportFilter === 'punishment') return s.status === 0 || s.items?.some(i => i.mySubmissionStatus === 0);
              if (reportFilter === 'punished') return s.status === 2;
              if (reportFilter === 'pending') return s.status !== 1 && s.status !== 0 && s.status !== 2;
              return true; // 'all'
            });

            return (
              <div style={{ maxWidth: '1240px', width: '100%', margin: '0 auto', padding: '20px 16px 80px 16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* 4 Core Status Filters */}
                <div style={{
                  display: 'flex',
                  gap: '8px',
                  overflowX: 'auto',
                  paddingBottom: '4px',
                  scrollbarWidth: 'none'
                }}>
                  {[
                    { key: 'all', label: `Barchasi (${allStudents.length})`, bg: '#F1F5F9', activeBg: 'var(--primary-blue)', color: 'var(--text-navy)', activeColor: '#fff' },
                    { key: 'full_done', label: `✅ Full done (${fullCount})`, bg: '#DCFCE7', activeBg: '#16A34A', color: '#15803D', activeColor: '#fff' },
                    { key: 'punishment', label: `❌ Punishment (${punishmentCount})`, bg: '#FEE2E2', activeBg: '#DC2626', color: '#B91C1C', activeColor: '#fff' },
                    { key: 'punished', label: `⚠️ Punished (${punishedCount})`, bg: '#FEF3C7', activeBg: '#D97706', color: '#B45309', activeColor: '#fff' },
                    { key: 'pending', label: `⏳ Kutilmoqda (${pendingCount})`, bg: '#E0F2FE', activeBg: '#0284C7', color: '#0369A1', activeColor: '#fff' },
                  ].map(t => {
                    const isActive = reportFilter === t.key;
                    return (
                      <button
                        key={t.key}
                        onClick={() => setReportFilter(t.key as any)}
                        style={{
                          padding: '8px 16px',
                          borderRadius: 'var(--radius-pill)',
                          border: 'none',
                          background: isActive ? t.activeBg : t.bg,
                          color: isActive ? t.activeColor : t.color,
                          fontWeight: 800,
                          fontSize: '13px',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                {remindSuccess && (
                  <div style={{ background: '#DCFCE7', color: '#15803D', padding: '10px 16px', borderRadius: '12px', fontWeight: 700, fontSize: '13px', textAlign: 'center' }}>
                    ✅ {remindSuccess}
                  </div>
                )}

                {/* Overall Summary Stats Cards (ONLY on 'all' tab before student cards) */}
                {reportFilter === 'all' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {/* Stat Cards Grid */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                      gap: '12px'
                    }}>
                      {/* Card 1: Jami o'quvchilar */}
                      <div style={{
                        background: '#FFFFFF',
                        borderRadius: '16px',
                        padding: '16px',
                        border: '1.5px solid var(--sky-border)',
                        boxShadow: 'var(--shadow-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                      }}>
                        <div style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '12px',
                          background: '#EFF6FF',
                          color: 'var(--primary-blue)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <Users size={22} />
                        </div>
                        <div>
                          <div style={{ fontSize: '22px', fontWeight: 900, color: 'var(--text-navy)', lineHeight: 1.1 }}>
                            {allStudents.length}
                          </div>
                          <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', marginTop: '3px' }}>
                            Jami o'quvchilar
                          </div>
                        </div>
                      </div>

                      {/* Card 2: To'liq bajardi (Full done) */}
                      <div style={{
                        background: '#FFFFFF',
                        borderRadius: '16px',
                        padding: '16px',
                        border: '1.5px solid #BBF7D0',
                        boxShadow: '0 2px 8px rgba(22, 163, 74, 0.05)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                      }}>
                        <div style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '12px',
                          background: '#DCFCE7',
                          color: '#16A34A',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <CheckCircle2 size={22} />
                        </div>
                        <div>
                          <div style={{ fontSize: '22px', fontWeight: 900, color: '#15803D', lineHeight: 1.1 }}>
                            {fullCount}
                          </div>
                          <div style={{ fontSize: '11px', fontWeight: 800, color: '#16A34A', marginTop: '3px' }}>
                            To'liq bajardi
                          </div>
                        </div>
                      </div>

                      {/* Card 3: Jarima (Punishment) */}
                      <div style={{
                        background: '#FFFFFF',
                        borderRadius: '16px',
                        padding: '16px',
                        border: '1.5px solid #FECACA',
                        boxShadow: '0 2px 8px rgba(220, 38, 38, 0.05)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                      }}>
                        <div style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '12px',
                          background: '#FEE2E2',
                          color: '#DC2626',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <XCircle size={22} />
                        </div>
                        <div>
                          <div style={{ fontSize: '22px', fontWeight: 900, color: '#B91C1C', lineHeight: 1.1 }}>
                            {punishmentCount}
                          </div>
                          <div style={{ fontSize: '11px', fontWeight: 800, color: '#DC2626', marginTop: '3px' }}>
                            Jarima qo'llandi
                          </div>
                        </div>
                      </div>

                      {/* Card 4: Jarima bajarildi (Punished) */}
                      <div style={{
                        background: '#FFFFFF',
                        borderRadius: '16px',
                        padding: '16px',
                        border: '1.5px solid #FDE68A',
                        boxShadow: '0 2px 8px rgba(217, 119, 6, 0.05)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                      }}>
                        <div style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '12px',
                          background: '#FEF3C7',
                          color: '#D97706',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <AlertTriangle size={22} />
                        </div>
                        <div>
                          <div style={{ fontSize: '22px', fontWeight: 900, color: '#B45309', lineHeight: 1.1 }}>
                            {punishedCount}
                          </div>
                          <div style={{ fontSize: '11px', fontWeight: 800, color: '#D97706', marginTop: '3px' }}>
                            Jarima bajarildi
                          </div>
                        </div>
                      </div>

                      {/* Card 5: Kutilmoqda (Pending) */}
                      <div style={{
                        background: '#FFFFFF',
                        borderRadius: '16px',
                        padding: '16px',
                        border: '1.5px solid #BAE6FD',
                        boxShadow: '0 2px 8px rgba(2, 132, 199, 0.05)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                      }}>
                        <div style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '12px',
                          background: '#E0F2FE',
                          color: '#0284C7',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <Clock size={22} />
                        </div>
                        <div>
                          <div style={{ fontSize: '22px', fontWeight: 900, color: '#0369A1', lineHeight: 1.1 }}>
                            {pendingCount}
                          </div>
                          <div style={{ fontSize: '11px', fontWeight: 800, color: '#0284C7', marginTop: '3px' }}>
                            Kutilmoqda
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Progress Percentage Banner */}
                    <div style={{
                      background: '#FFFFFF',
                      borderRadius: '14px',
                      padding: '12px 16px',
                      border: '1.5px solid var(--sky-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '10px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-navy)' }}>
                          📊 Topshirish ko'rsatkichi:
                        </span>
                        <span style={{
                          fontSize: '13px',
                          fontWeight: 900,
                          color: fullCount === allStudents.length ? '#16A34A' : 'var(--primary-blue)',
                          background: fullCount === allStudents.length ? '#DCFCE7' : 'var(--ice-blue-bg)',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)'
                        }}>
                          {allStudents.length > 0 ? Math.round((fullCount / allStudents.length) * 100) : 0}%
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
                        {fullCount} / {allStudents.length} o'quvchi to'liq yakunladi
                      </div>
                    </div>
                  </div>
                )}

                {/* Cards List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {filteredStudents.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 20px', background: '#fff', borderRadius: '16px', border: '1.5px dashed var(--sky-border)', color: 'var(--text-muted)' }}>
                      Ushbu filtr bo'yicha talabalar mavjud emas.
                    </div>
                  ) : (
                    filteredStudents.map(st => {
                      const isPunished = st.status === 2;
                      const isPunishment = st.status === 0 || st.items?.some(i => i.mySubmissionStatus === 0);
                      const isFullDone = st.status === 1;

                      return (
                        <div
                          key={st.studentId}
                          style={{
                            background: '#fff',
                            borderRadius: '16px',
                            border: isPunishment ? '2px solid #FCA5A5' : isFullDone ? '2px solid #86EFAC' : isPunished ? '2px solid #FCD34D' : '1.5px solid var(--sky-border)',
                            padding: '16px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '12px',
                            boxShadow: 'var(--shadow-subtle)'
                          }}
                        >
                          {/* Student Header */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <img
                                src={st.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80"}
                                alt={st.fullName}
                                style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--sky-border)' }}
                              />
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-navy)' }}>
                                  {st.fullName}
                                </div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  {st.username && <span>@{st.username}</span>}
                                  {st.submittedAt && (
                                    <span>• {new Date(st.submittedAt).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div>
                              {isPunishment ? (
                                <span style={{ background: '#FEE2E2', color: '#B91C1C', padding: '6px 12px', borderRadius: 'var(--radius-pill)', fontSize: '12px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                  <XCircle size={14} /> Punishment (Jarima)
                                </span>
                              ) : isPunished ? (
                                <span style={{ background: '#FEF3C7', color: '#B45309', padding: '6px 12px', borderRadius: 'var(--radius-pill)', fontSize: '12px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                  <AlertTriangle size={14} /> Punished (Jarima bajardi)
                                </span>
                              ) : isFullDone ? (
                                <span style={{ background: '#DCFCE7', color: '#15803D', padding: '6px 12px', borderRadius: 'var(--radius-pill)', fontSize: '12px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                  <CheckCircle2 size={14} /> Full done
                                </span>
                              ) : (
                                <span style={{ background: '#E0F2FE', color: '#0369A1', padding: '6px 12px', borderRadius: 'var(--radius-pill)', fontSize: '12px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                  <Clock size={14} /> Kutilmoqda
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Punishment explanation alert if any */}
                          {st.comment && isPunishment && (
                            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', color: '#991B1B' }}>
                              🚨 <b>Jazo izohi:</b> "{st.comment}"
                            </div>
                          )}

                          {/* Items Rows (Clean rows, item title + status + individual actions) */}
                          {st.items && st.items.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: '#F8FAFC', borderRadius: '12px', padding: '10px', border: '1px solid var(--sky-border)' }}>
                              {st.items.map((item: any) => (
                                <div
                                  key={item.id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    fontSize: '13px',
                                    padding: '6px 10px',
                                    borderRadius: '10px',
                                    background: item.mySubmissionStatus === 0 ? '#FEF2F2' : item.mySubmissionStatus === 1 ? '#F0FDF4' : item.mySubmissionStatus === 2 ? '#FFFBEB' : '#fff',
                                    border: item.mySubmissionStatus === 0 ? '1px solid #FECACA' : item.mySubmissionStatus === 1 ? '1px solid #BBF7D0' : item.mySubmissionStatus === 2 ? '1px solid #FDE68A' : '1px solid var(--sky-border)',
                                    flexWrap: 'wrap',
                                    gap: '8px'
                                  }}
                                >
                                  <span style={{ fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span>{item.itemType === 'video' || item.itemType === 'MediaSubmission' ? '🎬' : item.itemType === 'audio' ? '🎙️' : item.itemType === 'vocab' || item.itemType === 'Vocabulary' ? '📚' : item.itemType === 'test' ? '📝' : '📄'}</span>
                                    <span>{item.title}</span>
                                  </span>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <span>
                                      {item.mySubmissionStatus === 1 ? (
                                        <span style={{ color: '#15803D', fontWeight: 800, fontSize: '11px', background: '#DCFCE7', padding: '3px 8px', borderRadius: '6px' }}>✅ Bajarildi</span>
                                      ) : item.mySubmissionStatus === 0 ? (
                                        <span style={{ color: '#B91C1C', fontWeight: 800, fontSize: '11px', background: '#FEE2E2', padding: '3px 8px', borderRadius: '6px' }}>❌ Jarima</span>
                                      ) : item.mySubmissionStatus === 2 ? (
                                        <span style={{ color: '#B45309', fontWeight: 800, fontSize: '11px', background: '#FEF3C7', padding: '3px 8px', borderRadius: '6px' }}>⚠️ Jarima bajardi</span>
                                      ) : item.attachments?.length ? (
                                        <span style={{ color: '#0369A1', fontWeight: 800, fontSize: '11px', background: '#E0F2FE', padding: '3px 8px', borderRadius: '6px' }}>⏳ Tekshirilmoqda</span>
                                      ) : (
                                        <span style={{ color: '#94A3B8', fontWeight: 600, fontSize: '11px' }}>— Topshirilmagan</span>
                                      )}
                                    </span>

                                    {/* Quick Item Action Buttons */}
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                      <button
                                        title="Bajarildi deb belgilash"
                                        onClick={() => handleSetItemStatus(selectedReport.assignmentId, item.id, st.studentId, 1, item.title, st.fullName)}
                                        style={{
                                          border: item.mySubmissionStatus === 1 ? '1.5px solid #16A34A' : '1px solid #BBF7D0',
                                          background: item.mySubmissionStatus === 1 ? '#16A34A' : '#DCFCE7',
                                          color: item.mySubmissionStatus === 1 ? '#fff' : '#15803D',
                                          borderRadius: '6px',
                                          padding: '3px 7px',
                                          fontSize: '11px',
                                          fontWeight: 800,
                                          cursor: 'pointer'
                                        }}
                                      >
                                        ✓
                                      </button>
                                      <button
                                        title="Jarima qo'llash"
                                        onClick={() => handleSetItemStatus(selectedReport.assignmentId, item.id, st.studentId, 0, item.title, st.fullName)}
                                        style={{
                                          border: item.mySubmissionStatus === 0 ? '1.5px solid #DC2626' : '1px solid #FECACA',
                                          background: item.mySubmissionStatus === 0 ? '#DC2626' : '#FEE2E2',
                                          color: item.mySubmissionStatus === 0 ? '#fff' : '#B91C1C',
                                          borderRadius: '6px',
                                          padding: '3px 7px',
                                          fontSize: '11px',
                                          fontWeight: 800,
                                          cursor: 'pointer'
                                        }}
                                      >
                                        ✕
                                      </button>
                                      {item.mySubmissionStatus !== null && item.mySubmissionStatus !== undefined && (
                                        <button
                                          title="Bekor qilish"
                                          onClick={() => handleSetItemStatus(selectedReport.assignmentId, item.id, st.studentId, -1, item.title, st.fullName)}
                                          style={{
                                            border: '1px solid #CBD5E1',
                                            background: '#fff',
                                            color: '#64748B',
                                            borderRadius: '6px',
                                            padding: '3px 6px',
                                            fontSize: '11px',
                                            cursor: 'pointer'
                                          }}
                                        >
                                          ↺
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Actions Row */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingTop: '4px' }}>
                            <button
                              onClick={() => setDetailReviewStudent(st)}
                              style={{
                                background: 'var(--ice-blue-bg)',
                                border: '1.5px solid var(--sky-border)',
                                color: 'var(--primary-blue)',
                                padding: '8px 16px',
                                borderRadius: '10px',
                                fontWeight: 800,
                                fontSize: '13px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px'
                              }}
                            >
                              <Eye size={15} />
                              <span>Ko'rish & Tekshirish</span>
                            </button>

                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              <button
                                onClick={() => handleSetStudentStatus(selectedReport.assignmentId, st.studentId, 1)}
                                style={{
                                  padding: '7px 14px',
                                  borderRadius: '8px',
                                  border: isFullDone ? '2px solid #16A34A' : '1px solid #BBF7D0',
                                  background: isFullDone ? '#16A34A' : '#DCFCE7',
                                  color: isFullDone ? '#fff' : '#15803D',
                                  fontSize: '12px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px'
                                }}
                              >
                                <Check size={14} />
                                <span>Bajarildi</span>
                              </button>

                              {isPunishment && (
                                <button
                                  onClick={() => setResolvePenaltyStudent(st)}
                                  style={{
                                    padding: '7px 14px',
                                    borderRadius: '8px',
                                    border: '1.5px solid #F59E0B',
                                    background: '#FEF3C7',
                                    color: '#B45309',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    boxShadow: '0 2px 8px rgba(245, 158, 11, 0.15)'
                                  }}
                                >
                                  <AlertTriangle size={14} />
                                  <span>Jarimalar bajarildi</span>
                                </button>
                              )}

                              {st.status !== null && (
                                <button
                                  onClick={() => handleSetStudentStatus(selectedReport.assignmentId, st.studentId, -1)}
                                  style={{
                                    padding: '7px 10px',
                                    borderRadius: '8px',
                                    border: '1px solid var(--sky-border)',
                                    background: '#fff',
                                    color: 'var(--text-muted)',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  ↺ Bekor
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ======================================================== */}
      {/* 8.1. DETAIL REVIEW MODAL ("Ko'rish & Tekshirish" - Large Media) */}
      {/* ======================================================== */}
      {detailReviewStudent && selectedReport && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 110,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '24px',
            maxWidth: '680px',
            width: '100%',
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-modal)',
            border: '2px solid var(--sky-border)'
          }}>
            {/* Header */}
            <div style={{ padding: '16px 20px', borderBottom: '1.5px solid var(--sky-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--ice-blue-bg)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src={detailReviewStudent.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80"}
                  alt={detailReviewStudent.fullName}
                  style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <div>
                  <div style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-navy)' }}>
                    {detailReviewStudent.fullName}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {selectedReport.title}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setDetailReviewStudent(null)}
                style={{ background: 'none', border: 'none', fontSize: '20px', fontWeight: 800, cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            </div>

            {/* Scrollable Items with Large Media */}
            <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {detailReviewStudent.items && detailReviewStudent.items.length > 0 ? (
                detailReviewStudent.items.map((item: any, idx: number) => (
                  <div
                    key={item.id || idx}
                    style={{
                      background: 'var(--ice-blue-bg)',
                      border: '1.5px solid var(--sky-border)',
                      borderRadius: '16px',
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-navy)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{item.itemType === 'video' || item.itemType === 'MediaSubmission' ? '🎬' : item.itemType === 'audio' ? '🎙️' : item.itemType === 'vocab' || item.itemType === 'Vocabulary' ? '📚' : item.itemType === 'test' ? '📝' : '📄'}</span>
                        <span>{item.title}</span>
                      </div>
                      <div>
                        {item.mySubmissionStatus === 1 ? (
                          <span style={{ background: '#DCFCE7', color: '#15803D', padding: '4px 10px', borderRadius: 'var(--radius-pill)', fontSize: '12px', fontWeight: 800 }}>
                            ✅ Bajarildi
                          </span>
                        ) : item.mySubmissionStatus === 0 ? (
                          <span style={{ background: '#FEE2E2', color: '#B91C1C', padding: '4px 10px', borderRadius: 'var(--radius-pill)', fontSize: '12px', fontWeight: 800 }}>
                            ❌ Jarima
                          </span>
                        ) : item.mySubmissionStatus === 2 ? (
                          <span style={{ background: '#FEF3C7', color: '#B45309', padding: '4px 10px', borderRadius: 'var(--radius-pill)', fontSize: '12px', fontWeight: 800 }}>
                            ⚠️ Jarima bajardi
                          </span>
                        ) : (
                          <span style={{ background: '#E0F2FE', color: '#0369A1', padding: '4px 10px', borderRadius: 'var(--radius-pill)', fontSize: '12px', fontWeight: 800 }}>
                            {item.attachments?.length ? '⏳ Tekshirilmoqda' : '— Topshirilmagan'}
                          </span>
                        )}
                      </div>
                    </div>

                    {item.instructions && (
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                        {item.instructions}
                      </div>
                    )}

                    {item.mySubmissionComment && (
                      <div style={{ background: '#fff', padding: '8px 12px', borderRadius: '10px', border: '1px solid var(--sky-border)', fontSize: '13px', color: 'var(--text-navy)', fontStyle: 'italic' }}>
                        💬 Talaba izohi: "{item.mySubmissionComment}"
                      </div>
                    )}

                    {/* Large Media Previews */}
                    {item.attachments && item.attachments.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
                        {item.attachments.map((att: any) => (
                          <div key={att.id} style={{ background: '#fff', borderRadius: '12px', padding: '12px', border: '1.5px solid var(--sky-border)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
                                Biriktirilgan fayl ({att.fileType})
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteAttachmentByTeacher(att.id)}
                                title="Talabaning ushbu faylini o'chirish"
                                style={{
                                  background: '#FEE2E2',
                                  border: '1px solid #FECACA',
                                  color: '#DC2626',
                                  borderRadius: '8px',
                                  padding: '4px 10px',
                                  fontSize: '11px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                              >
                                <Trash2 size={12} />
                                <span>Faylni o'chirish</span>
                              </button>
                            </div>
                            {att.fileType === 'photo' ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <img
                                  src={att.streamUrl}
                                  alt="Submission"
                                  style={{ width: '100%', maxHeight: '420px', objectFit: 'contain', borderRadius: '8px', background: '#F8FAFC' }}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSendAttachmentToBot(att.id)}
                                  disabled={sendingAttId === att.id}
                                  style={{
                                    background: 'var(--ice-blue-bg)',
                                    border: '1px solid var(--sky-border)',
                                    borderRadius: '8px',
                                    padding: '8px 12px',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    color: 'var(--primary-blue)',
                                    cursor: sendingAttId === att.id ? 'wait' : 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px'
                                  }}
                                >
                                  {sendingAttId === att.id ? (
                                    <>
                                      <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} />
                                      <span>Botga yuborilmoqda...</span>
                                    </>
                                  ) : (
                                    <>
                                      <ExternalLink size={13} />
                                      <span>🖼️ Rasmni Telegram botda ko'rish</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            ) : att.fileType === 'audio' || att.fileType === 'voice' ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-navy)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <Volume2 size={16} color="var(--primary-blue)" />
                                  <span>Ovozli xabar / Audio</span>
                                </div>
                                <audio controls src={att.streamUrl} style={{ width: '100%' }} />
                                <button
                                  type="button"
                                  onClick={() => handleSendAttachmentToBot(att.id)}
                                  disabled={sendingAttId === att.id}
                                  style={{
                                    background: 'var(--ice-blue-bg)',
                                    border: '1px solid var(--sky-border)',
                                    borderRadius: '8px',
                                    padding: '8px 12px',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    color: 'var(--primary-blue)',
                                    cursor: sendingAttId === att.id ? 'wait' : 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px'
                                  }}
                                >
                                  {sendingAttId === att.id ? (
                                    <>
                                      <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} />
                                      <span>Botga yuborilmoqda...</span>
                                    </>
                                  ) : (
                                    <>
                                      <ExternalLink size={13} />
                                      <span>🎙️ Ovozni Telegram botda eshitish</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <video
                                  controls
                                  playsInline
                                  src={att.streamUrl}
                                  style={{ width: '100%', maxHeight: '380px', borderRadius: '8px', background: '#000' }}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSendAttachmentToBot(att.id)}
                                  disabled={sendingAttId === att.id}
                                  style={{
                                    background: 'var(--ice-blue-bg)',
                                    border: '1px solid var(--sky-border)',
                                    borderRadius: '8px',
                                    padding: '8px 12px',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    color: 'var(--primary-blue)',
                                    cursor: sendingAttId === att.id ? 'wait' : 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px'
                                  }}
                                >
                                  {sendingAttId === att.id ? (
                                    <>
                                      <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} />
                                      <span>Botga yuborilmoqda...</span>
                                    </>
                                  ) : (
                                    <>
                                      <ExternalLink size={13} />
                                      <span>🎬 Videoni Telegram botda ko'rish</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Individual Item Status Control in Modal */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '8px',
                      paddingTop: '10px',
                      borderTop: '1px solid rgba(226, 232, 240, 0.8)',
                      marginTop: '6px'
                    }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
                        Qism statusini belgilash:
                      </span>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => handleSetItemStatus(selectedReport.assignmentId, item.id, detailReviewStudent.studentId, 1, item.title, detailReviewStudent.fullName)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: item.mySubmissionStatus === 1 ? '2px solid #16A34A' : '1px solid #BBF7D0',
                            background: item.mySubmissionStatus === 1 ? '#16A34A' : '#DCFCE7',
                            color: item.mySubmissionStatus === 1 ? '#fff' : '#15803D',
                            fontSize: '11px',
                            fontWeight: 800,
                            cursor: 'pointer'
                          }}
                        >
                          ✅ Bajarildi
                        </button>
                        <button
                          onClick={() => handleSetItemStatus(selectedReport.assignmentId, item.id, detailReviewStudent.studentId, 0, item.title, detailReviewStudent.fullName)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: item.mySubmissionStatus === 0 ? '2px solid #DC2626' : '1px solid #FECACA',
                            background: item.mySubmissionStatus === 0 ? '#DC2626' : '#FEE2E2',
                            color: item.mySubmissionStatus === 0 ? '#fff' : '#B91C1C',
                            fontSize: '11px',
                            fontWeight: 800,
                            cursor: 'pointer'
                          }}
                        >
                          ❌ Jarima
                        </button>
                        {item.mySubmissionStatus !== null && item.mySubmissionStatus !== undefined && (
                          <button
                            onClick={() => handleSetItemStatus(selectedReport.assignmentId, item.id, detailReviewStudent.studentId, -1, item.title, detailReviewStudent.fullName)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--sky-border)',
                              background: '#fff',
                              color: 'var(--text-muted)',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            ↺ Bekor
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                  Vazifa qismlari topilmadi
                </div>
              )}
            </div>

            {/* Bottom Status Buttons */}
            <div style={{ padding: '16px 20px', borderTop: '1.5px solid var(--sky-border)', display: 'flex', gap: '8px', flexWrap: 'wrap', background: '#F8FAFC' }}>
              <button
                onClick={() => handleSetStudentStatus(selectedReport.assignmentId, detailReviewStudent.studentId, 1)}
                style={{
                  flex: 1,
                  minWidth: '130px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#16A34A',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 8px rgba(22, 163, 74, 0.2)'
                }}
              >
                <CheckCircle2 size={16} />
                <span>Bajarildi (Full done)</span>
              </button>

              {(detailReviewStudent.items?.some((i: any) => i.mySubmissionStatus === 0) || detailReviewStudent.status === 0) && (
                <button
                  onClick={() => setResolvePenaltyStudent(detailReviewStudent)}
                  style={{
                    flex: 1,
                    minWidth: '150px',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #F59E0B',
                    background: '#FEF3C7',
                    color: '#B45309',
                    fontWeight: 800,
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    boxShadow: '0 2px 8px rgba(245, 158, 11, 0.15)'
                  }}
                >
                  <AlertTriangle size={16} />
                  <span>Jarimalar bajarildi</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 8.2. MANDATORY PUNISHMENT COMMENT MODAL                  */}
      {/* ======================================================== */}
      {penaltyModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.8)',
          backdropFilter: 'blur(6px)',
          zIndex: 120,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '24px',
            maxWidth: '500px',
            width: '100%',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            boxShadow: 'var(--shadow-modal)',
            border: '2px solid #FCA5A5'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#DC2626', fontWeight: 900, fontSize: '18px' }}>
                <AlertTriangle size={22} />
                <span>Jazo (Punishment) qo'llash</span>
              </div>
              <button
                onClick={() => setPenaltyModal(null)}
                style={{ background: 'none', border: 'none', fontSize: '18px', fontWeight: 800, cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: '14px', color: '#334155', lineHeight: 1.5 }}>
              Talaba: <b>{penaltyModal.studentName}</b>
              {penaltyModal.itemTitle && (
                <>
                  <br />
                  Qism: <b style={{ color: 'var(--primary-blue)' }}>{penaltyModal.itemTitle}</b>
                </>
              )}
              <br />
              Iltimos, ushbu o'quvchiga qo'llaniladigan jazo va vazifani batafsil yozing:
            </div>

            <textarea
              rows={4}
              value={penaltyComment}
              onChange={e => {
                setPenaltyComment(e.target.value);
                if (penaltyError) setPenaltyError(null);
              }}
              placeholder="Masalan: 50 ta yangi so'z yozish va ovozli o'qib berish, yoki mavzuni qaytadan gapirib berish..."
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '12px',
                border: '2px solid #EF4444',
                fontSize: '14px',
                outline: 'none',
                resize: 'vertical',
                boxSizing: 'border-box'
              }}
            />

            {penaltyError && (
              <div style={{ color: '#DC2626', fontSize: '13px', fontWeight: 700 }}>
                ⚠️ {penaltyError}
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setPenaltyModal(null)}
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  border: '1.5px solid var(--sky-border)',
                  background: '#fff',
                  color: 'var(--text-navy)',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Bekor qilish
              </button>

              <button
                onClick={handleConfirmPenalty}
                disabled={isSubmittingPenalty || !penaltyComment.trim()}
                style={{
                  padding: '10px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#DC2626',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: penaltyComment.trim() ? 'pointer' : 'not-allowed',
                  opacity: penaltyComment.trim() ? 1 : 0.6
                }}
              >
                {isSubmittingPenalty ? 'Saqlanmoqda...' : '🚨 Jarima qo\'llash'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 8.3. JARIMALAR BAJARILDI / RESOLVE PENALTIES MODAL       */}
      {/* ======================================================== */}
      {resolvePenaltyStudent && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.8)',
          backdropFilter: 'blur(6px)',
          zIndex: 130,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '24px',
            maxWidth: '560px',
            width: '100%',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: 'var(--shadow-modal)',
            border: '2px solid #FDE68A',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{
              padding: '18px 24px',
              borderBottom: '1.5px solid var(--sky-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#FFFBEB'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#B45309', fontWeight: 900, fontSize: '17px' }}>
                <AlertTriangle size={22} color="#D97706" />
                <span>Jarimalarni ko'rib chiqish va bajarilgan deb belgilash</span>
              </div>
              <button
                onClick={() => setResolvePenaltyStudent(null)}
                style={{ background: 'none', border: 'none', fontSize: '20px', fontWeight: 800, cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                ✕
              </button>
            </div>

            {/* Student Info */}
            <div style={{ padding: '16px 24px 10px 24px', display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid #F1F5F9' }}>
              <img
                src={resolvePenaltyStudent.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80"}
                alt={resolvePenaltyStudent.fullName}
                style={{ width: '46px', height: '46px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #FDE68A' }}
              />
              <div>
                <div style={{ fontWeight: 800, fontSize: '16px', color: 'var(--text-navy)' }}>
                  {resolvePenaltyStudent.fullName}
                </div>
                <div style={{ fontSize: '12px', color: '#B45309', fontWeight: 700 }}>
                  ⚠️ Quyidagi topshiriqlar bo'yicha jarima qo'llanilgan:
                </div>
              </div>
            </div>

            {/* Penalized Items List */}
            <div style={{ padding: '16px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
              {(() => {
                const penalizedItems = (resolvePenaltyStudent.items || []).filter((i: any) => i.mySubmissionStatus === 0);
                if (penalizedItems.length === 0) {
                  return (
                    <div style={{ background: '#FEF2F2', border: '1.5px solid #FECACA', borderRadius: '14px', padding: '14px', color: '#991B1B', fontSize: '13px' }}>
                      <div style={{ fontWeight: 800, marginBottom: '4px' }}>Umumiy topshiriq jarimasi:</div>
                      <div>💬 "{resolvePenaltyStudent.comment || 'Jazo qo\'llanilgan'}"</div>
                    </div>
                  );
                }

                return penalizedItems.map((item: any) => (
                  <div
                    key={item.id}
                    style={{
                      background: '#FFFBEB',
                      border: '1.5px solid #FDE68A',
                      borderRadius: '16px',
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-navy)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{item.itemType === 'video' || item.itemType === 'MediaSubmission' ? '🎬' : item.itemType === 'audio' ? '🎙️' : item.itemType === 'vocab' || item.itemType === 'Vocabulary' ? '📚' : '📝'}</span>
                        <span>{item.title}</span>
                      </div>
                      <span style={{ background: '#FEE2E2', color: '#DC2626', fontSize: '11px', fontWeight: 800, padding: '3px 8px', borderRadius: '6px' }}>
                        ❌ Jarima
                      </span>
                    </div>

                    <div style={{ background: '#fff', border: '1px solid #FECACA', borderRadius: '10px', padding: '10px 12px', fontSize: '13px', color: '#991B1B' }}>
                      🚨 <b>Jazo izohi:</b> "{item.mySubmissionComment || resolvePenaltyStudent.comment || 'Jazo izohi kiritilmagan'}"
                    </div>

                    {/* Media Attachments if available */}
                    {item.attachments && item.attachments.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                        {item.attachments.map((att: any) => (
                          <div key={att.id} style={{ background: '#fff', padding: '8px 12px', borderRadius: '10px', border: '1px solid var(--sky-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
                              📎 {att.fileType}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleSendAttachmentToBot(att.id)}
                              disabled={sendingAttId === att.id}
                              style={{
                                background: 'var(--ice-blue-bg)',
                                border: '1px solid var(--sky-border)',
                                borderRadius: '6px',
                                padding: '4px 10px',
                                fontSize: '11px',
                                fontWeight: 700,
                                color: 'var(--primary-blue)',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <ExternalLink size={12} />
                              <span>Botda ochish</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ));
              })()}
            </div>

            {/* Footer with Actions */}
            <div style={{
              padding: '16px 24px',
              borderTop: '1.5px solid var(--sky-border)',
              display: 'flex',
              gap: '10px',
              justifyContent: 'flex-end',
              background: '#F8FAFC'
            }}>
              <button
                type="button"
                onClick={() => setResolvePenaltyStudent(null)}
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  border: '1.5px solid var(--sky-border)',
                  background: '#fff',
                  color: 'var(--text-navy)',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Bekor qilish
              </button>

              <button
                type="button"
                onClick={() => handleResolveStudentPenalties(resolvePenaltyStudent)}
                disabled={isResolvingPenalties}
                style={{
                  padding: '10px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#16A34A',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: isResolvingPenalties ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)'
                }}
              >
                <CheckCircle2 size={16} />
                <span>{isResolvingPenalties ? 'Saqlanmoqda...' : 'Jarimalarni bajarilgan deb hisoblash'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 9. STUDENT TIMELINE MODAL (CHAT-STYLE HISTORY)           */}
      {/* ======================================================== */}
      {showTimelineModal && selectedStudent && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--pure-white)',
            borderRadius: '24px',
            maxWidth: '680px',
            width: '100%',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-modal)',
            border: '2px solid var(--sky-border)'
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1.5px solid var(--sky-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--ice-blue-bg)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img src={selectedStudent.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80"} alt={selectedStudent.fullName} style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover' }} />
                <div>
                  <div style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-navy)' }}>{selectedStudent.fullName}</div>
                  <div style={{ fontSize: '12px', color: 'var(--primary-blue)', fontWeight: 700 }}>Topshiriqlar Tarixi (Timeline)</div>
                </div>
              </div>
              <button onClick={() => setShowTimelineModal(false)} style={{ background: 'none', border: 'none', fontSize: '18px', fontWeight: 800, cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {isLoadingTimeline ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Tarix yuklanmoqda...</div>
              ) : studentTimeline.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Topshiriqlar tarixi topilmadi.</div>
              ) : (
                studentTimeline.map(tl => (
                  <div key={tl.assignmentId} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {/* Chat-style Date Chip */}
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <span style={{ background: 'var(--sky-border)', color: 'var(--text-navy)', padding: '4px 14px', borderRadius: 'var(--radius-pill)', fontSize: '12px', fontWeight: 800 }}>
                        📅 {new Date(tl.createdAt).toLocaleDateString('uz-UZ', { month: 'long', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>

                    <div style={{ background: 'var(--ice-blue-bg)', borderRadius: '16px', padding: '14px', border: '1px solid var(--sky-border)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-navy)' }}>
                        {tl.title}
                      </div>

                      {/* Sections with Status */}
                      {tl.items.map(it => (
                        <div key={it.id} style={{ background: '#fff', borderRadius: '10px', padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px', border: '1px solid var(--sky-border)' }}>
                          <span style={{ fontWeight: 700, color: 'var(--text-navy)' }}>{it.title}</span>
                          <div>
                            {it.mySubmissionStatus === 1 ? (
                              <span style={{ color: '#15803D', fontWeight: 800 }}>✅ 1 Bajarildi</span>
                            ) : it.mySubmissionStatus === 0 ? (
                              <span style={{ color: '#B91C1C', fontWeight: 800 }}>❌ 0 Jarima</span>
                            ) : it.mySubmissionStatus === 2 ? (
                              <span style={{ color: '#B45309', fontWeight: 800 }}>⚠️ 2 Jarima</span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>⏳ Topshirilmagan</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* GROUP SELECTION BOTTOM SHEET / DRAWER                     */}
      {/* ======================================================== */}
      {showGroupDrawer && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 80,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center'
        }}
        onClick={() => setShowGroupDrawer(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: 'var(--pure-white)',
              width: '100%',
              maxWidth: '640px',
              borderTopLeftRadius: 'var(--radius-modal)',
              borderTopRightRadius: 'var(--radius-modal)',
              paddingTop: '24px',
              paddingLeft: 'calc(20px + var(--safe-area-left, env(safe-area-inset-left, 0px)))',
              paddingRight: 'calc(20px + var(--safe-area-right, env(safe-area-inset-right, 0px)))',
              paddingBottom: 'calc(28px + var(--safe-area-bottom, env(safe-area-inset-bottom, 0px)))',
              boxShadow: 'var(--shadow-modal)',
              maxHeight: '80vh',
              overflowY: 'auto'
            }}
          >
            <div style={{
              width: '44px',
              height: '5px',
              borderRadius: '9999px',
              background: 'var(--sky-border)',
              margin: '0 auto 20px'
            }} />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--text-navy)' }}>
                Mening Guruhlarim
              </div>
              <button
                onClick={() => setShowGroupDrawer(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                <X size={22} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {isLoadingGroups ? (
                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>Yuklanmoqda...</div>
              ) : groups.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '32px', marginBottom: '8px' }}>👥</div>
                  <div style={{ fontWeight: 800, color: 'var(--text-navy)', marginBottom: '4px', fontSize: '16px' }}>
                    Guruhlar topilmadi
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-navy-secondary)', lineHeight: 1.5, marginBottom: '20px' }}>
                    O'quvchilaringiz mavjud bo'lgan Telegram guruhingizga <b>@lanswitchbot</b> ni qo'shing va administrator qiling.
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setShowGroupDrawer(false);
                        handleAddGroupClick();
                      }}
                      className="btn-big-blue"
                      style={{ width: '100%', minHeight: '44px', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                    >
                      <Send size={16} />
                      <span>➕ Botni guruhga qo'shish</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setShowGroupDrawer(false);
                        try {
                          await setRole('Student');
                        } catch (e) {
                          console.warn(e);
                        }
                        localStorage.setItem('lanswitch_last_route', '/student');
                        const search = window.location.search || '';
                        navigate(`/student${search}`);
                      }}
                      className="btn-big-white"
                      style={{ width: '100%', minHeight: '42px', fontSize: '13px' }}
                    >
                      <span>🎓 Talaba rejimiga o'tish</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {groups.map(g => {
                    const isSelected = selectedGroup?.id === g.id;
                    return (
                      <div
                        key={g.id}
                        onClick={() => {
                          handleSelectGroup(g);
                          setShowGroupDrawer(false);
                        }}
                        style={{
                          padding: '16px 20px',
                          borderRadius: 'var(--radius-card-sm)',
                          border: (g.isGroupLimitExceeded || g.isSubscriptionExpired)
                            ? '1.5px solid #FCA5A5'
                            : isSelected
                            ? '2px solid var(--primary-blue)'
                            : '1.5px solid var(--sky-border)',
                          background: (g.isGroupLimitExceeded || g.isSubscriptionExpired)
                            ? '#FEF2F2'
                            : isSelected
                            ? 'var(--ice-blue-bg)'
                            : 'var(--pure-white)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          {g.isGroupLimitExceeded ? (
                            <div style={{
                              fontSize: '11px',
                              fontWeight: 800,
                              color: '#DC2626',
                              background: '#FEE2E2',
                              border: '1px solid #FECACA',
                              borderRadius: '6px',
                              padding: '2px 8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              marginBottom: '6px'
                            }}>
                              <AlertTriangle size={12} color="#DC2626" />
                              <span>Limit oshib ketgan ({g.currentGroupCount}/{g.groupLimit}) - Guruh ishlamaydi</span>
                            </div>
                          ) : (!isTeacherSubActive || g.isSubscriptionExpired) && (
                            <div style={{
                              fontSize: '11px',
                              fontWeight: 800,
                              color: '#DC2626',
                              background: '#FEE2E2',
                              border: '1px solid #FECACA',
                              borderRadius: '6px',
                              padding: '2px 8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              marginBottom: '6px'
                            }}>
                              <AlertTriangle size={12} color="#DC2626" />
                              <span>{subscription?.targetRole === 'Student' ? "🔒 Boshqaruv cheklangan (Student Premium)" : "Tarif muddati tugagan (Topshiriqlar ko'rinmaydi)"}</span>
                            </div>
                          )}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-navy)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {g.title}
                            </div>
                            <button
                              type="button"
                              onClick={async (e) => {
                                e.stopPropagation();
                                const newLangId = g.languageId === 3 ? 2 : 3;
                                const ok = await api.updateGroupLanguage(g.id, newLangId, user?.id);
                                if (ok) {
                                  setGroups(prev => prev.map(item => item.id === g.id ? { ...item, languageId: newLangId } : item));
                                  if (selectedGroup?.id === g.id) {
                                    setSelectedGroup(prev => prev ? { ...prev, languageId: newLangId } : null);
                                  }
                                }
                              }}
                              title="Guruh tilini o'zgartirish (Ingliz / Rus)"
                              style={{
                                fontSize: '11px',
                                fontWeight: 800,
                                padding: '3px 8px',
                                borderRadius: '6px',
                                background: g.languageId === 3 ? '#EFF6FF' : '#F0FDF4',
                                color: g.languageId === 3 ? '#1D4ED8' : '#15803D',
                                border: g.languageId === 3 ? '1px solid #BFDBFE' : '1px solid #BBF7D0',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <span>{g.languageId === 3 ? '🇷🇺 Rus tili' : '🇬🇧 Ingliz tili'}</span>
                              <span style={{ fontSize: '10px', opacity: 0.7 }}>🔄</span>
                            </button>
                          </div>
                          <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            {g.memberCount} ta a'zo • Telegram ID: {g.telegramChatId}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                          {g.isOwner && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setGroupToDelete(g);
                              }}
                              title="Guruhni o'chirish"
                              style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '10px',
                                background: '#FEE2E2',
                                color: '#DC2626',
                                border: '1px solid #FECACA',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <Trash2 size={16} />
                            </button>
                          )}

                          {isSelected && (
                            <div style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '9999px',
                              background: 'var(--primary-blue)',
                              color: 'var(--pure-white)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}>
                              <Check size={18} strokeWidth={3} />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setShowGroupDrawer(false);
                      handleAddGroupClick();
                    }}
                    className="btn-big-blue"
                    style={{
                      width: '100%',
                      minHeight: '44px',
                      fontSize: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      marginTop: '6px'
                    }}
                  >
                    <PlusCircle size={16} />
                    <span>➕ Yangi guruh ulash</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* GROUP DELETION CONFIRMATION MODAL */}
      {groupToDelete && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          zIndex: 10000,
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            background: 'var(--pure-white)',
            borderRadius: '24px',
            maxWidth: '480px',
            width: '100%',
            padding: '28px',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
            border: '1.5px solid #FCA5A5'
          }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: '#FEE2E2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              color: '#DC2626'
            }}>
              <AlertTriangle size={32} />
            </div>

            <h3 style={{
              fontSize: '20px',
              fontWeight: 900,
              color: '#B91C1C',
              textAlign: 'center',
              margin: '0 0 10px 0'
            }}>
              Guruhni o'chirishni tasdiqlaysizmi?
            </h3>

            <p style={{
              fontSize: '14px',
              color: 'var(--text-navy)',
              lineHeight: 1.6,
              textAlign: 'center',
              margin: '0 0 16px 0'
            }}>
              Haqiqatan ham <strong>"{groupToDelete.title}"</strong> guruhini o'chirmoqchimisiz?
            </p>

            <div style={{
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: '12px',
              padding: '14px',
              color: '#991B1B',
              fontSize: '13px',
              lineHeight: 1.5,
              marginBottom: '24px'
            }}>
              ⚠️ <strong>DIQQAT:</strong> Ushbu guruh o'chirilganda unga tegishli barcha ma'lumotlar (vazifalar, o'quvchilar topshirgan ishlar va hisobotlar) o'chib ketadi!
              <br /><br />
              <span style={{ fontSize: '12px', color: '#B91C1C' }}>
                ℹ️ <i>Xavfsizlik maqsadida barcha ma'lumotlar alohida arxiv bazasiga to'liq nusxalanadi va saqlanadi.</i>
              </span>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="button"
                onClick={() => setGroupToDelete(null)}
                disabled={isDeletingGroup}
                className="btn-big-white"
                style={{ flex: 1, minHeight: '44px', fontSize: '14px', fontWeight: 800 }}
              >
                Bekor qilish
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteGroup}
                disabled={isDeletingGroup}
                style={{
                  flex: 1,
                  minHeight: '44px',
                  background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: 900,
                  fontSize: '14px',
                  cursor: isDeletingGroup ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 14px rgba(220, 38, 38, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <Trash2 size={16} />
                <span>{isDeletingGroup ? "O'chirilmoqda..." : "Ha, o'chirilsin"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FIXED BOTTOM NAVIGATION BAR                              */}
      {/* ======================================================== */}
      {viewMode !== 'create_assignment' && (
        <BottomNav
          role="teacher"
          activeTab={
            mainTab === 'movies'
              ? 'movies'
              : mainTab === 'vocabulary'
              ? 'vocabulary'
              : viewMode === 'students'
              ? 'students'
              : 'assignments'
          }
          onChangeTab={(tabId) => {
            if (tabId === 'movies') {
              setMainTab('movies');
              loadMovies();
            } else if (tabId === 'vocabulary') {
              setMainTab('vocabulary');
              loadVocabBooks();
            } else {
              setMainTab('classroom');
              setViewMode(tabId as 'assignments' | 'students');
            }
          }}
          badgeCount={0}
        />
      )}

      <SubscriptionPlansModal
        isOpen={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        onSubscriptionUpdated={() => {
          checkSubscription();
          loadGroups();
        }}
      />
    </div>
  );
}
