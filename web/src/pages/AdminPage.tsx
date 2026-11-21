import React, { useState, useEffect, useRef } from 'react';
import './AdminPage.css';
import { useAuth } from '../context/AuthContext';
import AdminMediaEditModal from './AdminMediaEditModal';
import CreateMediaModal from './CreateMediaModal';
import PublishMediaModal from './PublishMediaModal';
import ReactMarkdown from 'react-markdown';
import { 
  Send, Megaphone, Archive, Trash2, Bold, Italic, Underline, Strikethrough, 
  Code, Quote, Link2, Eye, RefreshCw, AlertTriangle, Sparkles, Plus, 
  ExternalLink, Copy, Search, Film, Users, CreditCard, FolderTree, BookOpen,
  Ban, AlertOctagon, ArrowRight, ShieldAlert, Unlock
} from 'lucide-react';

const AdminPage: React.FC = () => {
  const { user, logout, checkAuth } = useAuth();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [editingMedia, setEditingMedia] = useState<any>(null);
  const [isCreatingMedia, setIsCreatingMedia] = useState(false);
  const [activeTab, setActiveTab] = useState<'broadcast' | 'subscriptions' | 'media' | 'users' | 'grammar' | 'categories' | 'archives'>('broadcast');
  const [categories, setCategories] = useState<any[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);

  // Search & Filter state for Media & Users
  const [mediaSearchQuery, setMediaSearchQuery] = useState('');
  const [mediaTypeFilter, setMediaTypeFilter] = useState<'all' | 'film' | 'serial'>('all');
  const [userSearchQuery, setUserSearchQuery] = useState('');

  // Telegram Broadcast state
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [broadcastTarget, setBroadcastTarget] = useState<'all' | 'students' | 'teachers' | 'premium' | 'free'>('all');
  const [broadcastStats, setBroadcastStats] = useState<any>(null);
  const [loadingBroadcastStats, setLoadingBroadcastStats] = useState(false);
  const [broadcastMessageHtml, setBroadcastMessageHtml] = useState<string>(
`🔥 <b>LANSWITCH — ZAMONAVIY TIL O'RGANISH PLATFORMASI!</b>

Ingliz tilini tez va oson o'rganish uchun barcha qulayliklar bitta joyda:

🎬 <b>Interaktiv Kinolar & Seriallar:</b>
Subtitrlar ustiga bosib so'zlarni bir zumda tarjima qiling va lug'atingizga qo'shing.

🤖 <b>Sun'iy Intellekt (AI) Tahlili:</b>
Har bir gapning arxitekturasi va so'zma-so'z chuqur ma'nosi bilan tanishing.

📚 <b>Interaktiv Lug'atlar & Qiziqarli Testlar:</b>
O'rgangan so'zlaringizni mustahkamlang va lug'at boyligingizni oshiring.

👨‍🏫 <b>O'qituvchilar va Kurslar uchun:</b>
Telegram guruhlaringizni ulang, avtomatik vazifalar bering va talabalarni qulay tekshiring!

🎁 <b>START BONUS:</b> Hozir kiring va <b>25 000 so'm</b> bonusga ega bo'ling!

<i>Boshlash uchun quyidagi tugmani bosing 👇</i>`
  );
  const [broadcastPhotoUrl, setBroadcastPhotoUrl] = useState<string>('');
  const [broadcastVideoUrl, setBroadcastVideoUrl] = useState<string>('');
  const [broadcastMediaId, setBroadcastMediaId] = useState<number | null>(null);
  const [uploadingBroadcastVideo, setUploadingBroadcastVideo] = useState<boolean>(false);
  const [publishingMedia, setPublishingMedia] = useState<any>(null);
  const [broadcastButtons, setBroadcastButtons] = useState<Array<{ text: string; url: string }>>([
    { text: '📱 Platformaga kirish (Mini App)', url: 'https://lanswitch.developerlogic.uz/tma' },
    { text: '⭐ Imkoniyatlar va Tariflar', url: 'https://t.me/lanswitchbot?start=premium' }
  ]);
  const [broadcastAlsoInApp, setBroadcastAlsoInApp] = useState<boolean>(true);
  const [broadcastInAppTitle, setBroadcastInAppTitle] = useState<string>("🔥 Lanswitch Yangi Imkoniyatlari va 25,000 so'm Bonus!");
  const [isSendingBroadcast, setIsSendingBroadcast] = useState(false);
  const [isTestingBroadcast, setIsTestingBroadcast] = useState(false);
  const [showBroadcastConfirm, setShowBroadcastConfirm] = useState(false);
  const [broadcastProgress, setBroadcastProgress] = useState<string | null>(null);

  // Archives state
  const [archivesList, setArchivesList] = useState<any[]>([]);
  const [loadingArchives, setLoadingArchives] = useState(false);
  const [archiveEntityType, setArchiveEntityType] = useState<string>('all');
  const [selectedArchiveJson, setSelectedArchiveJson] = useState<any | null>(null);

  // Subscriptions management state
  const [subTab, setSubTab] = useState<'receipts' | 'plans_settings' | 'active_subs' | 'logs'>('receipts');
  const [subscriptionsList, setSubscriptionsList] = useState<any[]>([]);
  const [loadingSubscriptions, setLoadingSubscriptions] = useState(false);
  const [plansList, setPlansList] = useState<any[]>([]);
  const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);
  const [grantUserId, setGrantUserId] = useState<number | ''>('');
  const [grantPlanId, setGrantPlanId] = useState('student_monthly');
  const [grantDurationDays, setGrantDurationDays] = useState(30);
  const [grantIsTrial, setGrantIsTrial] = useState(false);
  const [grantNotes, setGrantNotes] = useState('');
  const [grantingSub, setGrantingSub] = useState(false);

  // Payment Requests state
  const [paymentRequests, setPaymentRequests] = useState<any[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [viewingReceiptUrl, setViewingReceiptUrl] = useState<string | null>(null);
  const [correctingRequest, setCorrectingRequest] = useState<any | null>(null);
  const [correctedAmount, setCorrectedAmount] = useState<number>(0);
  const [correctingNotes, setCorrectingNotes] = useState<string>('');
  const [actionLoading, setActionLoading] = useState(false);

  // Card settings state
  const [cardSettings, setCardSettings] = useState<any>({
    cardNumber: '9860 0000 0000 0000',
    cardHolder: 'ADMINISTRATOR',
    bankName: 'Humo / Uzcard',
    minAmount: 15000,
    initialBonusAmount: 25000,
    instructions: "Xohlagancha pul o'tkazing, minimum 15,000 so'm. Tarifingizga mos ravishda muddat soat va minutlarigacha hisoblab qo'shiladi.",
    isActive: true
  });
  const [savingCardSettings, setSavingCardSettings] = useState(false);

  // Editing plan state
  const [editingPlan, setEditingPlan] = useState<any | null>(null);
  const [savingPlan, setSavingPlan] = useState(false);

  // Logs & Stats state
  const [logsAndStats, setLogsAndStats] = useState<any | null>(null);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Grammar state
  const [grammarList, setGrammarList] = useState<any[]>([]);
  const [loadingGrammar, setLoadingGrammar] = useState(false);
  const [grammarModalOpen, setGrammarModalOpen] = useState(false);
  const [editingGrammar, setEditingGrammar] = useState<any>(null);
  const [grammarForm, setGrammarForm] = useState({
    languageId: 1,
    name: '',
    description: '',
    content: '',
    videoUrl: '',
  });
  const [savingGrammar, setSavingGrammar] = useState(false);
  const [grammarPreviewOpen, setGrammarPreviewOpen] = useState(false);
  const [previewGrammar, setPreviewGrammar] = useState<any>(null);

  // Notification Modal State
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);
  const [notifTargetUserId, setNotifTargetUserId] = useState<number | null>(null);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [sendingNotif, setSendingNotif] = useState(false);

  // User Filter & Action Modals State
  const [userFilterTab, setUserFilterTab] = useState<'all' | 'active' | 'blocked' | 'teachers' | 'students' | 'admins'>('all');

  // Block Modal
  const [blockingUser, setBlockingUser] = useState<any | null>(null);
  const [blockReason, setBlockReason] = useState<string>('');
  const [blockNotifyTelegram, setBlockNotifyTelegram] = useState<boolean>(true);
  const [submittingBlock, setSubmittingBlock] = useState<boolean>(false);

  // Unblock Confirmation Modal
  const [unblockingUser, setUnblockingUser] = useState<any | null>(null);
  const [submittingUnblock, setSubmittingUnblock] = useState<boolean>(false);

  // Two-Step Delete Modal
  const [deletingUser, setDeletingUser] = useState<any | null>(null);
  const [deleteStep, setDeleteStep] = useState<1 | 2>(1);
  const [deleteConfirmText, setDeleteConfirmText] = useState<string>('');
  const [submittingDelete, setSubmittingDelete] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    const init = async () => {
      if ((window as any).Telegram?.WebApp) {
        try {
          (window as any).Telegram.WebApp.ready();
          (window as any).Telegram.WebApp.expand();
        } catch {}
      }

      await checkAuth();
      if (isMounted) {
        setIsCheckingAuth(false);
      }
    };
    init();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (user?.isAdmin) {
      fetchMedia();
      fetchUsers();
      fetchCategories();
      fetchGrammar();
      fetchSubscriptions();
      fetchPlans();
      fetchPaymentRequests();
      fetchCardSettings();
      fetchLogsAndStats();
      fetchBroadcastStats();
      fetchArchives();
    }
  }, [user?.isAdmin]);

  const fetchBroadcastStats = async () => {
    setLoadingBroadcastStats(true);
    try {
      const res = await fetch('/api/notification/admin/broadcast/stats', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'X-User-Id': user?.id?.toString() || ''
        }
      });
      if (res.ok) {
        setBroadcastStats(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingBroadcastStats(false);
    }
  };

  const handleTestBroadcast = async () => {
    if (!broadcastMessageHtml.trim()) {
      alert("Xabar matnini kiriting!");
      return;
    }
    setIsTestingBroadcast(true);
    try {
      const res = await fetch('/api/notification/admin/broadcast/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'X-User-Id': user?.id?.toString() || ''
        },
        body: JSON.stringify({
          messageHtml: broadcastMessageHtml,
          photoUrl: broadcastPhotoUrl || null,
          videoUrl: broadcastVideoUrl || null,
          mediaId: broadcastMediaId || null,
          buttons: broadcastButtons.filter(b => b.text.trim() && b.url.trim())
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(data.message || "✅ Test xabari Telegramingizga muvaffaqiyatli yuborildi!");
      } else {
        alert(`❌ ${data.message || 'Xatolik yuz berdi'}`);
      }
    } catch (e: any) {
      alert("Tarmoq xatosi: " + (e?.message || e));
    } finally {
      setIsTestingBroadcast(false);
    }
  };

  const handleSendBroadcast = async () => {
    setShowBroadcastConfirm(false);
    setIsSendingBroadcast(true);
    setBroadcastProgress("Xabarlar auditoriyaga tarqatilmoqda, iltimos kuting...");
    try {
      const res = await fetch('/api/notification/admin/broadcast/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'X-User-Id': user?.id?.toString() || ''
        },
        body: JSON.stringify({
          target: broadcastTarget,
          messageHtml: broadcastMessageHtml,
          photoUrl: broadcastPhotoUrl || null,
          videoUrl: broadcastVideoUrl || null,
          mediaId: broadcastMediaId || null,
          buttons: broadcastButtons.filter(b => b.text.trim() && b.url.trim()),
          alsoSendInApp: broadcastAlsoInApp,
          inAppTitle: broadcastInAppTitle
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert(`🎉 Muvaffaqiyatli tarqatildi!\n\nJami auditoriya: ${data.totalRecipients} ta\n✅ Yetkazildi: ${data.sentCount} ta\n🚫 Botni bloklagan: ${data.blockedCount} ta\n❌ Xatolik: ${data.failedCount} ta`);
        fetchBroadcastStats();
      } else {
        alert(`❌ ${data.message || 'Xabar yuborishda xatolik yuz berdi'}`);
      }
    } catch (e: any) {
      alert("Xatolik: " + (e?.message || e));
    } finally {
      setIsSendingBroadcast(false);
      setBroadcastProgress(null);
    }
  };

  const handleLoadPromoTemplate = () => {
    setBroadcastMessageHtml(
`🔥 <b>LANSWITCH — ZAMONAVIY TIL O'RGANISH PLATFORMASI!</b>

Ingliz tilini tez va oson o'rganish uchun barcha qulayliklar bitta joyda:

🎬 <b>Interaktiv Kinolar & Seriallar:</b>
Subtitrlar ustiga bosib so'zlarni bir zumda tarjima qiling va lug'atingizga qo'shing.

🤖 <b>Sun'iy Intellekt (AI) Tahlili:</b>
Har bir gapning arxitekturasi va so'zma-so'z chuqur ma'nosi bilan tanishing.

📚 <b>Interaktiv Lug'atlar & Qiziqarli Testlar:</b>
O'rgangan so'zlaringizni mustahkamlang va lug'at boyligingizni oshiring.

👨‍🏫 <b>O'qituvchilar va Kurslar uchun:</b>
Telegram guruhlaringizni ulang, avtomatik vazifalar bering va talabalarni qulay tekshiring!

🎁 <b>START BONUS:</b> Hozir kiring va <b>25 000 so'm</b> bonusga ega bo'ling!

<i>Boshlash uchun quyidagi tugmani bosing 👇</i>`
    );
    setBroadcastButtons([
      { text: '🚀 Platformaga kirish (Mini App)', url: 'https://lanswitch.developerlogic.uz/tma' },
      { text: '⭐ Imkoniyatlar va Tariflar', url: 'https://t.me/lanswitchbot?start=premium' }
    ]);
    setBroadcastInAppTitle("🔥 Lanswitch Yangi Imkoniyatlari va 25,000 so'm Bonus!");
  };

  const insertTextAtCursor = (textToInsert: string) => {
    const el = textareaRef.current;
    if (!el) {
      setBroadcastMessageHtml(prev => prev + textToInsert);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const currentText = broadcastMessageHtml;
    const newText = currentText.substring(0, start) + textToInsert + currentText.substring(end);
    setBroadcastMessageHtml(newText);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + textToInsert.length, start + textToInsert.length);
    }, 10);
  };

  const insertTag = (openTag: string, closeTag: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const currentText = broadcastMessageHtml;
    const selected = currentText.substring(start, end);

    const replacement = `${openTag}${selected || 'matn'}${closeTag}`;
    const newText = currentText.substring(0, start) + replacement + currentText.substring(end);
    setBroadcastMessageHtml(newText);

    setTimeout(() => {
      el.focus();
      const newCursorPos = selected ? start + replacement.length : start + openTag.length;
      el.setSelectionRange(newCursorPos, selected ? newCursorPos : newCursorPos + 4);
    }, 10);
  };

  const handleInsertLink = () => {
    const el = textareaRef.current;
    const selected = el ? broadcastMessageHtml.substring(el.selectionStart, el.selectionEnd) : '';
    const url = prompt("Havola (URL) manzilini kiriting:", "https://");
    if (!url) return;
    const linkText = selected || prompt("Havola ko'rinadigan matnini kiriting:", "Batafsil ko'rish") || "havola";
    insertTextAtCursor(`<a href="${url}">${linkText}</a>`);
  };

  const handleSmartPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const htmlData = e.clipboardData.getData('text/html');
    const textData = e.clipboardData.getData('text/plain');

    if (htmlData) {
      try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlData, 'text/html');

        const convertNode = (node: Node): string => {
          if (node.nodeType === Node.TEXT_NODE) {
            return (node.textContent || '')
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;');
          }

          if (node.nodeType === Node.ELEMENT_NODE) {
            const el = node as HTMLElement;
            const tagName = el.tagName.toLowerCase();
            const childrenText = Array.from(el.childNodes).map(convertNode).join('');

            switch (tagName) {
              case 'b':
              case 'strong':
                return `<b>${childrenText}</b>`;
              case 'i':
              case 'em':
                return `<i>${childrenText}</i>`;
              case 'u':
              case 'ins':
                return `<u>${childrenText}</u>`;
              case 's':
              case 'strike':
              case 'del':
                return `<s>${childrenText}</s>`;
              case 'code':
                return `<code>${childrenText}</code>`;
              case 'pre':
                return `<pre>${childrenText}</pre>`;
              case 'blockquote':
                return `<blockquote>${childrenText}</blockquote>`;
              case 'tg-spoiler':
                return `<tg-spoiler>${childrenText}</tg-spoiler>`;
              case 'a':
                const href = el.getAttribute('href');
                return href ? `<a href="${href}">${childrenText}</a>` : childrenText;
              case 'p':
              case 'div':
                return `\n${childrenText}\n`;
              case 'br':
                return `\n`;
              case 'li':
                return `\n• ${childrenText}`;
              default:
                return childrenText;
            }
          }
          return '';
        };

        const converted = Array.from(doc.body.childNodes)
          .map(convertNode)
          .join('')
          .replace(/\n{3,}/g, '\n\n')
          .trim();

        if (converted && converted !== textData) {
          e.preventDefault();
          insertTextAtCursor(converted);
          return;
        }
      } catch (err) {
        console.warn('HTML paste parsing failed, falling back:', err);
      }
    }

    // Markdown paste auto-conversion (e.g. **bold**, *italic*, [text](url))
    if (textData && (/(\*\*|__|\*|_|\[.*?\]\(.*?\)|`)/.test(textData))) {
      let mdConverted = textData
        .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
        .replace(/__(.*?)__/g, '<b>$1</b>')
        .replace(/(?<!\w)\*(.*?)\*(?!\w)/g, '<i>$1</i>')
        .replace(/(?<!\w)_(.*?)_(?!\w)/g, '<i>$1</i>')
        .replace(/\[(.*?)\]\((https?:\/\/.*?)\)/g, '<a href="$2">$1</a>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/```([\s\S]*?)```/g, '<pre>$1</pre>');

      if (mdConverted !== textData) {
        e.preventDefault();
        insertTextAtCursor(mdConverted);
        return;
      }
    }
  };

  const fetchArchives = async () => {
    setLoadingArchives(true);
    try {
      const url = archiveEntityType !== 'all' 
        ? `/api/v1/groups/archives?entityType=${archiveEntityType}`
        : '/api/v1/groups/archives';
      const res = await fetch(url);
      if (res.ok) setArchivesList(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingArchives(false);
    }
  };

  const handleCleanupArchives = async () => {
    const daysStr = prompt("Necha kundan eski arxiv yozuvlarini tozalamoqchisiz?", "30");
    if (!daysStr) return;
    const days = parseInt(daysStr, 10);
    if (isNaN(days) || days < 0) return;
    try {
      const res = await fetch(`/api/v1/groups/archives/cleanup?olderThanDays=${days}`, { method: 'POST' });
      const data = await res.json();
      alert(data.message || "Arxiv muvaffaqiyatli tozalandi");
      fetchArchives();
    } catch (e) {
      alert("Xatolik yuz berdi");
    }
  };

  const fetchSubscriptions = async () => {
    setLoadingSubscriptions(true);
    try {
      const res = await fetch('/api/subscription/admin/all', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        setSubscriptionsList(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSubscriptions(false);
    }
  };

  const fetchPlans = async () => {
    try {
      const res = await fetch('/api/subscription/plans');
      if (res.ok) setPlansList(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchPaymentRequests = async () => {
    setLoadingRequests(true);
    try {
      const res = await fetch('/api/subscription/admin/payment-requests', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) setPaymentRequests(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingRequests(false);
    }
  };

  const fetchCardSettings = async () => {
    try {
      const res = await fetch('/api/subscription/card-settings');
      if (res.ok) setCardSettings(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveCardSettings = async () => {
    setSavingCardSettings(true);
    try {
      const res = await fetch('/api/subscription/admin/card-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(cardSettings)
      });
      if (res.ok) {
        alert("✅ Karta ma'lumotlari muvaffaqiyatli saqlandi!");
      } else {
        alert("Saqlashda xatolik yuz berdi");
      }
    } catch (e) {
      console.error(e);
      alert("Tarmoq xatosi");
    } finally {
      setSavingCardSettings(false);
    }
  };

  const handleSavePlan = async () => {
    if (!editingPlan) return;
    setSavingPlan(true);
    try {
      const planId = editingPlan.planId || editingPlan.id;
      const res = await fetch(`/api/subscription/admin/plans/${planId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(editingPlan)
      });
      if (res.ok) {
        alert("✅ Tarif muvaffaqiyatli saqlandi!");
        setEditingPlan(null);
        fetchPlans();
      } else {
        alert("Tarifni saqlashda xatolik");
      }
    } catch (e) {
      console.error(e);
      alert("Tarmoq xatosi");
    } finally {
      setSavingPlan(false);
    }
  };

  const handleApprovePayment = async (requestId: number, customAmount?: number, notes?: string) => {
    if (!customAmount && !window.confirm("Ushbu to'lovni tasdiqlamoqchimisiz? Foydalanuvchiga obuna qo'shiladi va botdan xabar boradi.")) return;
    setActionLoading(true);
    try {
      const res = await fetch('/api/subscription/admin/approve-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          requestId,
          correctedAmount: customAmount || null,
          adminNotes: notes || null
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "To'lov muvaffaqiyatli tasdiqlandi!");
        setCorrectingRequest(null);
        fetchPaymentRequests();
        fetchSubscriptions();
        fetchLogsAndStats();
      } else {
        alert(data.message || "Xatolik yuz berdi");
      }
    } catch (e) {
      console.error(e);
      alert("Tarmoq xatosi");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectPayment = async (requestId: number) => {
    const reason = window.prompt("To'lovni rad etish sababini kiriting (foydalanuvchiga botdan yuboriladi):", "Soxta chek yoki to'lov hisobga tushmagan");
    if (reason === null) return;
    setActionLoading(true);
    try {
      const res = await fetch('/api/subscription/admin/reject-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          requestId,
          reason
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "To'lov rad etildi!");
        fetchPaymentRequests();
      } else {
        alert(data.message || "Xatolik yuz berdi");
      }
    } catch (e) {
      console.error(e);
      alert("Tarmoq xatosi");
    } finally {
      setActionLoading(false);
    }
  };

  const fetchLogsAndStats = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch('/api/subscription/admin/logs', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) setLogsAndStats(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleGrantSubscription = async () => {
    if (!grantUserId) {
      alert("Foydalanuvchini tanlang");
      return;
    }
    setGrantingSub(true);
    try {
      const res = await fetch('/api/subscription/admin/grant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          userId: Number(grantUserId),
          planId: grantPlanId,
          durationDays: Number(grantDurationDays),
          isTrial: grantIsTrial,
          notes: grantNotes.trim() || null
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "Obuna muvaffaqiyatli berildi!");
        setIsGrantModalOpen(false);
        setGrantNotes('');
        fetchSubscriptions();
      } else {
        alert(data.message || data || "Xatolik yuz berdi");
      }
    } catch (e) {
      console.error(e);
      alert("Tarmoq xatosi");
    } finally {
      setGrantingSub(false);
    }
  };

  const handleCancelSubscription = async (id: number) => {
    if (!window.confirm("Ushbu obunani bekor qilishga ishonchingiz komilmi?")) return;
    try {
      const res = await fetch(`/api/subscription/admin/cancel/${id}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        fetchSubscriptions();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchMedia = async () => {
    try {
      const res = await fetch('/api/media');
      if (res.ok) {
        const data = await res.json();
        setMediaList(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/media/categories');
      if (res.ok) setCategories(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('lanswitch_token');
      const res = await fetch('/api/admin/users', {
        headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }
      });
      if (res.ok) {
        setUsersList(await res.json());
      } else {
        const fallback = await fetch('/api/users');
        if (fallback.ok) setUsersList(await fallback.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleBlockUser = async () => {
    if (!blockingUser) return;
    const reason = blockReason.trim();
    if (!reason || reason.length < 3) {
      alert("Iltimos, bloklash sababini yozing (kamida 3 ta belgi)!");
      return;
    }
    setSubmittingBlock(true);
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('lanswitch_token');
      const res = await fetch(`/api/admin/users/${blockingUser.id}/block`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ reason, notifyUser: blockNotifyTelegram })
      });
      const data = await res.json();
      if (res.ok) {
        alert("✅ Foydalanuvchi muvaffaqiyatli bloklandi!");
        setBlockingUser(null);
        setBlockReason('');
        fetchUsers();
      } else {
        alert("❌ Xatolik: " + (data.message || 'Bloklab bo\'lmadi'));
      }
    } catch (err) {
      console.error(err);
      alert("Server bilan aloqada xatolik yuz berdi.");
    } finally {
      setSubmittingBlock(false);
    }
  };

  const handleUnblockUser = async () => {
    if (!unblockingUser) return;
    setSubmittingUnblock(true);
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('lanswitch_token');
      const res = await fetch(`/api/admin/users/${unblockingUser.id}/unblock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      const data = await res.json();
      if (res.ok) {
        alert("✅ Foydalanuvchi muvaffaqiyatli blokdan chiqarildi!");
        setUnblockingUser(null);
        fetchUsers();
      } else {
        alert("❌ Xatolik: " + (data.message || 'Blokdan chiqarib bo\'lmadi'));
      }
    } catch (err) {
      console.error(err);
      alert("Server bilan aloqada xatolik yuz berdi.");
    } finally {
      setSubmittingUnblock(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    if (deleteConfirmText.trim() !== "O'CHIRISH") {
      alert("Tasdiqlash uchun bosh harflar bilan O'CHIRISH deb yozishingiz shart!");
      return;
    }
    setSubmittingDelete(true);
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('lanswitch_token');
      const res = await fetch(`/api/admin/users/${deletingUser.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ confirmText: "O'CHIRISH" })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "✅ Foydalanuvchi va unga tegishli barcha ma'lumotlar butunlay o'chirildi!");
        setDeletingUser(null);
        setDeleteStep(1);
        setDeleteConfirmText('');
        fetchUsers();
      } else {
        alert("❌ Xatolik: " + (data.message || "Foydalanuvchini o'chirib bo'lmadi"));
      }
    } catch (err) {
      console.error(err);
      alert("Server bilan aloqada xatolik yuz berdi.");
    } finally {
      setSubmittingDelete(false);
    }
  };

  const fetchGrammar = async () => {
    setLoadingGrammar(true);
    try {
      const res = await fetch('/api/grammar');
      if (res.ok) setGrammarList(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingGrammar(false);
    }
  };

  const openCreateGrammar = () => {
    setEditingGrammar(null);
    setGrammarForm({ languageId: 1, name: '', description: '', content: '', videoUrl: '' });
    setGrammarModalOpen(true);
  };

  const openEditGrammar = (g: any) => {
    setEditingGrammar(g);
    setGrammarForm({
      languageId: g.languageId,
      name: g.name,
      description: g.description,
      content: g.content,
      videoUrl: g.videoUrl || '',
    });
    setGrammarModalOpen(true);
  };

  const handleSaveGrammar = async () => {
    if (!grammarForm.name.trim() || !grammarForm.description.trim() || !grammarForm.content.trim()) return;
    setSavingGrammar(true);
    try {
      const body = {
        languageId: grammarForm.languageId,
        name: grammarForm.name.trim(),
        description: grammarForm.description.trim(),
        content: grammarForm.content.trim(),
        videoUrl: grammarForm.videoUrl.trim() || null,
      };

      let res;
      if (editingGrammar) {
        res = await fetch(`/api/grammar/${editingGrammar.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch('/api/grammar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        setGrammarModalOpen(false);
        fetchGrammar();
      } else {
        alert('Xatolik yuz berdi');
      }
    } catch (e) {
      console.error(e);
      alert('Tarmoq xatosi');
    } finally {
      setSavingGrammar(false);
    }
  };

  const handleDeleteGrammar = async (id: number) => {
    if (!window.confirm("Ushbu grammatik qoidani o'chirishga ishonchingiz komilmi?")) return;
    try {
      const res = await fetch(`/api/grammar/${id}`, { method: 'DELETE' });
      if (res.ok || res.status === 204) {
        setGrammarList(prev => prev.filter(g => g.id !== id));
      } else {
        alert("O'chirishda xatolik yuz berdi.");
      }
    } catch (e) {
      console.error(e);
      alert('Tarmoq xatosi');
    }
  };

  const handleSendNotification = async () => {
    if (!notifTitle.trim() || !notifMessage.trim()) return;
    setSendingNotif(true);
    try {
      const res = await fetch('/api/notification/admin/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          userId: notifTargetUserId,
          title: notifTitle,
          message: notifMessage
        })
      });

      if (res.ok) {
        alert("Xabar muvaffaqiyatli yuborildi!");
        setIsNotifModalOpen(false);
        setNotifTitle('');
        setNotifMessage('');
      } else {
        alert("Xatolik yuz berdi");
      }
    } catch (e) {
      console.error(e);
      alert("Tarmoq xatosi");
    } finally {
      setSendingNotif(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Rostdan ham ushbu media faylni tizimdan o'chirib tashlamoqchimisiz?")) return;

    try {
      const res = await fetch(`/api/media/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setMediaList(prev => prev.filter(m => m.id !== id));
      } else {
        alert("O'chirishda xatolik yuz berdi. Balki ruxsatingiz yo'qdir.");
      }
    } catch (err) {
      console.error(err);
      alert("Tizim bilan aloqada xatolik.");
    }
  };

  // Filtered Media List
  const filteredMediaList = mediaList.filter((m) => {
    const query = mediaSearchQuery.trim().toLowerCase();
    const matchesSearch = !query || 
      (m.title && m.title.toLowerCase().includes(query)) ||
      (m.description && m.description.toLowerCase().includes(query));
    const matchesType = mediaTypeFilter === 'all' ? true : mediaTypeFilter === 'film' ? m.isFilm : !m.isFilm;
    return matchesSearch && matchesType;
  });

  // Filtered Users List
  const filteredUsersList = usersList.filter((u) => {
    // 1. Tab filter
    if (userFilterTab === 'active' && u.isBlocked) return false;
    if (userFilterTab === 'blocked' && !u.isBlocked) return false;
    if (userFilterTab === 'teachers' && u.role !== 'Teacher') return false;
    if (userFilterTab === 'students' && u.role !== 'Student') return false;
    if (userFilterTab === 'admins' && !u.isAdmin) return false;

    // 2. Search query filter
    if (!userSearchQuery.trim()) return true;
    const q = userSearchQuery.trim().toLowerCase();
    const nameMatch = (u.fullName || '').toLowerCase().includes(q);
    const tgMatch = (u.telegramId?.toString() || '').includes(q);
    const usernameMatch = (u.username || '').toLowerCase().includes(q);
    const reasonMatch = (u.blockReason || '').toLowerCase().includes(q);
    const idMatch = (u.id?.toString() || '') === q || (u.id?.toString() || '').includes(q);
    return nameMatch || tgMatch || usernameMatch || reasonMatch || idMatch;
  });

  if (isCheckingAuth) {
    return (
      <div className="admin-page flex-center" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="admin-auth-card animate-fade-in">
          <div className="admin-auth-spinner">🛡️</div>
          <h2>Lanswitch Console</h2>
          <p>Adminlik huquqi tekshirilmoqda...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    const botLoginUrl = "https://t.me/lanswitchbot?start=admin_login";
    return (
      <div className="admin-page flex-center" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="admin-auth-card animate-fade-in">
          <div className="admin-auth-icon">🛡️</div>
          <h2>Lanswitch Admin Console</h2>
          <p className="admin-auth-desc">
            Ushbu bo'lim faqat tizim ma'murlari uchun mo'ljallangan. Boshqaruv paneliga kirish uchun Telegram bot orqali tasdiqlang yoki havola orqali kiring.
          </p>
          <div className="admin-auth-actions">
            <a href={botLoginUrl} className="btn-admin-auth-telegram">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.75-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
              </svg>
              <span>Telegram orqali kirish</span>
            </a>
            <a href="/" className="btn-admin-auth-home">
              Bosh sahifaga qaytish
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!user.isAdmin) {
    return (
      <div className="admin-page flex-center" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="admin-auth-card animate-fade-in">
          <div className="admin-auth-icon error">⚠️</div>
          <h2>Kirish taqiqlangan!</h2>
          <p className="admin-auth-desc">
            Hurmatli <strong>{user.fullName}</strong>, ushbu sahifa faqat administratorlar uchun. Sizning hisobingizda admin huquqlari mavjud emas.
          </p>
          <div className="admin-auth-actions">
            <button className="btn-admin-auth-logout" onClick={() => logout()}>
              Hisobdan chiqish
            </button>
            <a href="/" className="btn-admin-auth-home">
              Bosh sahifaga qaytish
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page animate-fade-in">
      <div className="admin-header-wrap">
        <div className="admin-brand-block">
          <div className="admin-brand-left">
            <div className="admin-logo-badge">🛡️</div>
            <div>
              <h1 className="admin-title-text">
                Lanswitch Console
                <span className="admin-live-badge">● Jonli Tizim</span>
              </h1>
              <p className="admin-subtitle">Reklama tarqatish, tariflar, erkin to'lovlar, kvitansiyalar va tizim boshqaruvi</p>
            </div>
          </div>
          <div className="admin-brand-user-info">
            <span className="admin-user-pill">
              <span className="admin-user-dot"></span>
              {user.fullName}
              <span className="admin-role-badge">ADMIN</span>
            </span>
            <a href="https://t.me/lanswitchbot?start=admin_login" target="_blank" rel="noopener noreferrer" className="btn-admin-bot-link" title="Telegram Bot">
              🤖 Bot Konsoli
            </a>
            <button className="btn-admin-header-logout" onClick={() => logout()} title="Chiqish">
              Chiqish
            </button>
          </div>
        </div>

        {/* Quick Stat Cards Grid */}
        <div className="admin-stat-cards-grid">
          <div
            className="admin-stat-metric-card"
            onClick={() => { setActiveTab('users'); fetchUsers(); }}
            title="Foydalanuvchilar"
          >
            <div className="admin-metric-icon-wrap" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8' }}>
              <Users size={22} />
            </div>
            <div className="admin-metric-info">
              <span className="admin-metric-label">Foydalanuvchilar</span>
              <div className="admin-metric-value">{broadcastStats?.totalUsers ?? usersList.length}</div>
              <span className="admin-metric-hint">Jami ro'yxatdan o'tganlar</span>
            </div>
          </div>

          <div
            className="admin-stat-metric-card"
            onClick={() => { setActiveTab('subscriptions'); setSubTab('receipts'); fetchPaymentRequests(); }}
            title="To'lov cheklari"
          >
            <div
              className="admin-metric-icon-wrap"
              style={{
                background: paymentRequests.filter(r => r.status === 'Pending').length > 0 ? 'rgba(239, 68, 68, 0.18)' : 'rgba(16, 185, 129, 0.15)',
                color: paymentRequests.filter(r => r.status === 'Pending').length > 0 ? '#ef4444' : '#10b981'
              }}
            >
              <CreditCard size={22} />
            </div>
            <div className="admin-metric-info">
              <span className="admin-metric-label">To'lov Cheklari</span>
              <div
                className="admin-metric-value"
                style={{ color: paymentRequests.filter(r => r.status === 'Pending').length > 0 ? '#ef4444' : '#10b981' }}
              >
                {paymentRequests.filter(r => r.status === 'Pending').length} ta
              </div>
              <span className="admin-metric-hint">
                {paymentRequests.filter(r => r.status === 'Pending').length > 0 ? "Kutilayotgan tekshiruv" : "Barchasi ko'rib chiqilgan"}
              </span>
            </div>
          </div>

          <div
            className="admin-stat-metric-card"
            onClick={() => { setActiveTab('media'); fetchMedia(); }}
            title="Kinolar va seriallar"
          >
            <div className="admin-metric-icon-wrap" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc' }}>
              <Film size={22} />
            </div>
            <div className="admin-metric-info">
              <span className="admin-metric-label">Kinolar & Seriallar</span>
              <div className="admin-metric-value">{mediaList.length} ta</div>
              <span className="admin-metric-hint">
                {mediaList.filter(m => m.isFilm).length} film • {mediaList.filter(m => !m.isFilm).length} serial
              </span>
            </div>
          </div>

          <div
            className="admin-stat-metric-card"
            onClick={() => { setActiveTab('broadcast'); fetchBroadcastStats(); }}
            title="Telegram Bot Foydalanuvchilari"
          >
            <div className="admin-metric-icon-wrap" style={{ background: 'rgba(34, 197, 94, 0.15)', color: '#4ade80' }}>
              <Megaphone size={22} />
            </div>
            <div className="admin-metric-info">
              <span className="admin-metric-label">Telegram Bot</span>
              <div className="admin-metric-value" style={{ color: '#38bdf8' }}>
                {broadcastStats?.telegramUsers ?? 0} ta
              </div>
              <span className="admin-metric-hint">Aktiv bot obunachilar</span>
            </div>
          </div>
        </div>

        {/* Top Nav Tabs */}
        <div className="admin-nav-tabs">
          <button
            className={`admin-nav-btn broadcast-pill ${activeTab === 'broadcast' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('broadcast');
              fetchBroadcastStats();
            }}
          >
            <Megaphone size={16} />
            <span>Telegram Reklama</span>
            <span className="admin-tab-tag-ad">REKLAMA</span>
          </button>
          <button
            className={`admin-nav-btn ${activeTab === 'subscriptions' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('subscriptions');
              fetchSubscriptions();
              fetchPaymentRequests();
            }}
          >
            <CreditCard size={16} />
            <span>Tariflar & Cheklar</span>
            {paymentRequests.filter(r => r.status === 'Pending').length > 0 && (
              <span className="admin-tab-tag-count">
                {paymentRequests.filter(r => r.status === 'Pending').length}
              </span>
            )}
          </button>
          <button
            className={`admin-nav-btn ${activeTab === 'media' ? 'active' : ''}`}
            onClick={() => setActiveTab('media')}
          >
            <Film size={16} />
            <span>Kinolar & Seriallar</span>
            <span className="admin-tab-tag-muted">{mediaList.length}</span>
          </button>
          <button
            className={`admin-nav-btn ${activeTab === 'categories' ? 'active' : ''}`}
            onClick={() => setActiveTab('categories')}
          >
            <FolderTree size={16} />
            <span>Janrlar</span>
          </button>
          <button
            className={`admin-nav-btn ${activeTab === 'grammar' ? 'active' : ''}`}
            onClick={() => setActiveTab('grammar')}
          >
            <BookOpen size={16} />
            <span>Grammatika</span>
          </button>
          <button
            className={`admin-nav-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} />
            <span>Foydalanuvchilar</span>
          </button>
          <button
            className={`admin-nav-btn ${activeTab === 'archives' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('archives');
              fetchArchives();
            }}
          >
            <Archive size={16} />
            <span>Arxivlar</span>
          </button>
        </div>
      </div>

      <div className="admin-glass-container">
        {/* ========================================================== */}
        {/* 1. TELEGRAM REKLAMA & BROADCAST TAB                        */}
        {/* ========================================================== */}
        {activeTab === 'broadcast' && (
          <div className="broadcast-tab-wrapper animate-fade-in">
            {/* Header / Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap', gap: '14px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.35rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.5rem' }}>🚀</span>
                  <span>Telegram Ommaviy Reklama & Broadcast Markazi</span>
                </h3>
                <p style={{ margin: '5px 0 0 0', color: '#94a3b8', fontSize: '0.88rem' }}>
                  Barcha yoki maqsadli foydalanuvchilarga rasmli, boy formatlangan (bold, italic, link) va tugmali xabar tarqating.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <select
                    className="form-control"
                    value={broadcastMediaId || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        setBroadcastMediaId(null);
                        return;
                      }
                      const m = mediaList.find(x => x.id.toString() === val);
                      if (m) {
                        setBroadcastMediaId(m.id);
                        if (m.thumbnailUrl) setBroadcastPhotoUrl(m.thumbnailUrl);
                        setBroadcastMessageHtml(`🎬 <b>YANGI FILM: ${m.title.toUpperCase()}</b>\n\n${m.description || "Ingliz tilidagi ajoyib film va interaktiv subtitrlar!"}\n\n📌 <b>Daraja:</b> ${m.level || 'Barchaga mos'}\n🎞 <b>Format:</b> ${m.isFilm ? 'Film' : 'Serial'}\n\n<i>Hozir tomosha qiling, yangi so'zlarni interaktiv subtitrlar orqali o'rganing va AI tahlilidan foydalaning!</i>`);
                        setBroadcastInAppTitle(`🎬 Yangi film: ${m.title}`);
                      }
                    }}
                    style={{ fontSize: '13px', padding: '8px 12px', minWidth: '220px', borderRadius: '10px' }}
                  >
                    <option value="">🎬 Kinolardan birini tanlash...</option>
                    {mediaList.map(m => (
                      <option key={m.id} value={m.id}>
                        #{m.id} {m.title} ({m.isFilm ? 'Film' : 'Serial'})
                      </option>
                    ))}
                  </select>
                  {broadcastMediaId && (
                    <button
                      type="button"
                      className="btn btn-outline-light"
                      style={{ padding: '8px 12px', fontSize: '12px' }}
                      onClick={() => setBroadcastMediaId(null)}
                      title="Kinoni olib tashlash"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <button
                  className="btn btn-outline-light"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', padding: '8px 14px', borderRadius: '10px' }}
                  onClick={handleLoadPromoTemplate}
                  title="Platforma imkoniyatlari va 25,000 so'm bonus reklama matnini yuklash"
                >
                  <Sparkles size={16} color="#f59e0b" />
                  <span>🎁 Tayyor Reklama Shabloni</span>
                </button>
                <button
                  className="btn btn-outline-light"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', padding: '8px 14px', borderRadius: '10px' }}
                  onClick={fetchBroadcastStats}
                  disabled={loadingBroadcastStats}
                  title="Auditoriya sonlarini qayta sanash"
                >
                  <RefreshCw size={15} className={loadingBroadcastStats ? 'spin' : ''} />
                  <span>Auditoriyani Yangilash</span>
                </button>
              </div>
            </div>

            {/* Audience Segmentation Cards */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 800, color: '#cbd5e1', marginBottom: '10px' }}>
                🎯 Qaysi Auditoriyaga yuborilsin? (Kerakli toifani tanlang):
              </label>
              <div className="audience-grid">
                <div
                  className={`audience-card ${broadcastTarget === 'all' ? 'active' : ''}`}
                  onClick={() => setBroadcastTarget('all')}
                >
                  <div className="audience-card-title">
                    <span>🌐 Barchaga</span>
                  </div>
                  <div className="audience-card-count">
                    {broadcastStats?.telegramUsers ?? 0}
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', marginLeft: '4px' }}>ta</span>
                  </div>
                </div>

                <div
                  className={`audience-card ${broadcastTarget === 'free' ? 'active' : ''}`}
                  onClick={() => setBroadcastTarget('free')}
                  style={{ borderColor: broadcastTarget === 'free' ? '#f59e0b' : undefined }}
                >
                  <div className="audience-card-title" style={{ color: broadcastTarget === 'free' ? '#f59e0b' : undefined }}>
                    <span>🎁 Obunasiz (Bepul)</span>
                  </div>
                  <div className="audience-card-count" style={{ color: broadcastTarget === 'free' ? '#f59e0b' : undefined }}>
                    {broadcastStats?.freeUsers ?? 0}
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', marginLeft: '4px' }}>ta</span>
                  </div>
                </div>

                <div
                  className={`audience-card ${broadcastTarget === 'students' ? 'active' : ''}`}
                  onClick={() => setBroadcastTarget('students')}
                >
                  <div className="audience-card-title">
                    <span>🎓 Talabalar</span>
                  </div>
                  <div className="audience-card-count">
                    {broadcastStats?.students ?? 0}
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', marginLeft: '4px' }}>ta</span>
                  </div>
                </div>

                <div
                  className={`audience-card ${broadcastTarget === 'teachers' ? 'active' : ''}`}
                  onClick={() => setBroadcastTarget('teachers')}
                >
                  <div className="audience-card-title">
                    <span>👨‍🏫 O'qituvchilar</span>
                  </div>
                  <div className="audience-card-count">
                    {broadcastStats?.teachers ?? 0}
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', marginLeft: '4px' }}>ta</span>
                  </div>
                </div>

                <div
                  className={`audience-card ${broadcastTarget === 'premium' ? 'active' : ''}`}
                  onClick={() => setBroadcastTarget('premium')}
                >
                  <div className="audience-card-title">
                    <span>⭐ Faol Premium</span>
                  </div>
                  <div className="audience-card-count">
                    {broadcastStats?.premiumUsers ?? 0}
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', marginLeft: '4px' }}>ta</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2-Column Broadcast Builder & Preview */}
            <div className="broadcast-grid-layout">
              {/* Left Column: Editor & Builder */}
              <div>
                {/* Formatting Toolbar */}
                <div className="tg-toolbar-box">
                  <button
                    type="button"
                    className="tg-tool-btn"
                    onClick={() => insertTag('<b>', '</b>')}
                    title="Qalin matn (Bold)"
                  >
                    <Bold size={14} /> <b>B</b>
                  </button>
                  <button
                    type="button"
                    className="tg-tool-btn"
                    onClick={() => insertTag('<i>', '</i>')}
                    title="Kursiv matn (Italic)"
                  >
                    <Italic size={14} /> <i>I</i>
                  </button>
                  <button
                    type="button"
                    className="tg-tool-btn"
                    onClick={() => insertTag('<u>', '</u>')}
                    title="Tagchiziqli matn (Underline)"
                  >
                    <Underline size={14} /> <u>U</u>
                  </button>
                  <button
                    type="button"
                    className="tg-tool-btn"
                    onClick={() => insertTag('<s>', '</s>')}
                    title="O'chirilgan matn (Strikethrough)"
                  >
                    <Strikethrough size={14} /> <s>S</s>
                  </button>
                  <button
                    type="button"
                    className="tg-tool-btn"
                    onClick={() => insertTag('<tg-spoiler>', '</tg-spoiler>')}
                    title="Yashirin matn (Spoiler)"
                  >
                    <Eye size={14} /> Spoiler
                  </button>
                  <button
                    type="button"
                    className="tg-tool-btn"
                    onClick={handleInsertLink}
                    title="Havola qo'shish (Link)"
                  >
                    <Link2 size={14} /> Havola
                  </button>
                  <button
                    type="button"
                    className="tg-tool-btn"
                    onClick={() => insertTag('<code>', '</code>')}
                    title="Kod (Monospace)"
                  >
                    <Code size={14} /> Code
                  </button>
                  <button
                    type="button"
                    className="tg-tool-btn"
                    onClick={() => insertTag('<pre>', '</pre>')}
                    title="Kod bloki (Preformatted)"
                  >
                    Pre
                  </button>
                  <button
                    type="button"
                    className="tg-tool-btn"
                    onClick={() => insertTag('<blockquote>', '</blockquote>')}
                    title="Iqtibos (Quote)"
                  >
                    <Quote size={14} /> Quote
                  </button>
                  <button
                    type="button"
                    className="tg-tool-btn"
                    style={{ marginLeft: 'auto', color: '#f87171' }}
                    onClick={() => {
                      if (window.confirm("Xabar matnini tozalashga ishonchingiz komilmi?")) {
                        setBroadcastMessageHtml('');
                      }
                    }}
                    title="Tozalash"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {/* Auto-Paste Helper Banner */}
                <div style={{ background: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.2)', padding: '8px 12px', fontSize: '11.5px', color: '#7dd3fc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>⚡</span>
                  <span>
                    <b>Aqlli nusxalash:</b> Telegram yoki Word'dan nusxalab (Ctrl+V) tashlasangiz, <b>bold</b>, <i>italic</i> va havolalar avtomatik HTML teglarga aylanadi!
                  </span>
                </div>

                {/* Main Textarea */}
                <textarea
                  ref={textareaRef}
                  className="form-control tg-textarea-box"
                  value={broadcastMessageHtml}
                  onChange={e => setBroadcastMessageHtml(e.target.value)}
                  onPaste={handleSmartPaste}
                  placeholder="Telegram xabaringiz matnini bu yerga yozing yoki nusxalab tashlang..."
                  rows={13}
                  style={{ width: '100%', boxSizing: 'border-box' }}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '11.5px', color: '#64748b' }}>
                  <span>Belgilar: {broadcastMessageHtml.length} ta {broadcastPhotoUrl ? '(Rasm bilan max 1024)' : '(Matnli xabar max 4096)'}</span>
                  <span>HTML teglari qo'llab-quvvatlanadi</span>
                </div>

                {/* Media Attachment: Video Trailer & Photo */}
                <div style={{ marginTop: '16px', background: 'rgba(255, 255, 255, 0.02)', padding: '14px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.07)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <label style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: '#e2e8f0' }}>
                      🎞️ Treyler Video yoki Poster Rasmi (Ixtiyoriy)
                    </label>
                    <label 
                      className="btn btn-outline-light" 
                      style={{ padding: '4px 10px', fontSize: '12px', cursor: uploadingBroadcastVideo ? 'not-allowed' : 'pointer', margin: 0 }}
                    >
                      {uploadingBroadcastVideo ? 'Yuklanmoqda...' : '📁 Treyler Video Yuklash'}
                      <input
                        type="file"
                        accept="video/*"
                        style={{ display: 'none' }}
                        disabled={uploadingBroadcastVideo}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 150 * 1024 * 1024) {
                            alert("Video hajmi 150 MB dan oshmasligi kerak!");
                            return;
                          }
                          setUploadingBroadcastVideo(true);
                          const formData = new FormData();
                          formData.append('file', file);
                          try {
                            const res = await fetch('/api/upload/video', {
                              method: 'POST',
                              body: formData
                            });
                            if (res.ok) {
                              const d = await res.json();
                              setBroadcastVideoUrl(d.url);
                            } else {
                              alert("Video yuklashda xatolik yuz berdi");
                            }
                          } catch (err) {
                            alert("Tarmoq xatosi");
                          } finally {
                            setUploadingBroadcastVideo(false);
                          }
                        }}
                      />
                    </label>
                  </div>

                  {/* Video URL */}
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                    <input
                      type="text"
                      className="form-control"
                      value={broadcastVideoUrl}
                      onChange={e => setBroadcastVideoUrl(e.target.value)}
                      placeholder="🎬 Treyler Video URL manzili: https://...mp4"
                      style={{ fontSize: '13px' }}
                    />
                    {broadcastVideoUrl && (
                      <button
                        className="btn btn-outline-light"
                        onClick={() => setBroadcastVideoUrl('')}
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Photo URL */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="form-control"
                      value={broadcastPhotoUrl}
                      onChange={e => setBroadcastPhotoUrl(e.target.value)}
                      placeholder="🖼️ Yoki Banner Rasmi URL: https://..."
                      style={{ fontSize: '13px' }}
                    />
                    {broadcastPhotoUrl && (
                      <button
                        className="btn btn-outline-light"
                        onClick={() => setBroadcastPhotoUrl('')}
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <span style={{ fontSize: '11px', color: '#94a3b8', marginTop: '6px', display: 'block' }}>
                    💡 Agar video treyler kiritilsa, xabar Telegramda video (caption bilan) sifatida yuboriladi. Aks holda rasm kiritilgan bo'lsa, rasmli xabar bo'ladi.
                  </span>
                </div>

                {/* Movie Inline Button Notice */}
                {broadcastMediaId && (
                  <div style={{ marginTop: '16px', background: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.25)', padding: '12px 16px', borderRadius: '12px', fontSize: '12.5px', color: '#bae6fd' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <Sparkles size={16} color="#38bdf8" />
                      <strong>Kino ulandi (#{broadcastMediaId}) — Dinamik Inline Tugma:</strong>
                    </div>
                    <div>
                      Telegramda obunadorlarga: <b>[ 🎬 Ko'rish ]</b>, obunasi yo'q / yangi foydalanuvchilarga: <b>[ 🎁 Bepul ko'rish ]</b> tugmasi avtomatik chiqadi va filmni Mini App pleerida ochadi.
                    </div>
                  </div>
                )}

                {/* Inline Buttons Builder */}
                <div style={{ marginTop: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <label style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: '#cbd5e1' }}>
                      🔘 Telegram Havola Tugmalari (Inline Buttons):
                    </label>
                    {broadcastButtons.length < 5 && (
                      <button
                        type="button"
                        className="btn btn-outline-light"
                        style={{ padding: '4px 10px', fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '4px' }}
                        onClick={() => setBroadcastButtons([...broadcastButtons, { text: '', url: 'https://' }])}
                      >
                        <Plus size={13} /> Tugma qo'shish
                      </button>
                    )}
                  </div>

                  {broadcastButtons.map((btn, idx) => (
                    <div key={idx} className="tg-btn-builder-row">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Tugma matni (masalan: 🚀 Kirish)"
                        value={btn.text}
                        onChange={e => {
                          const updated = [...broadcastButtons];
                          updated[idx].text = e.target.value;
                          setBroadcastButtons(updated);
                        }}
                        style={{ flex: 1 }}
                      />
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Havola (URL: https://...)"
                        value={btn.url}
                        onChange={e => {
                          const updated = [...broadcastButtons];
                          updated[idx].url = e.target.value;
                          setBroadcastButtons(updated);
                        }}
                        style={{ flex: 1.4 }}
                      />
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ color: '#ef4444' }}
                        onClick={() => {
                          setBroadcastButtons(broadcastButtons.filter((_, i) => i !== idx));
                        }}
                        title="Tugmani o'chirish"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  {broadcastButtons.length === 0 && (
                    <div style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '10px', textAlign: 'center', color: '#64748b', fontSize: '12px' }}>
                      Tugmalar qo'shilmagan (ixtiyoriy)
                    </div>
                  )}
                </div>

                {/* Also Send In-App Option */}
                <div style={{ marginTop: '20px', background: 'rgba(255,255,255,0.03)', padding: '14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input
                      type="checkbox"
                      id="alsoInAppCheck"
                      checked={broadcastAlsoInApp}
                      onChange={e => setBroadcastAlsoInApp(e.target.checked)}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <label htmlFor="alsoInAppCheck" style={{ cursor: 'pointer', fontSize: '13px', fontWeight: 700, color: '#e2e8f0', margin: 0 }}>
                      📱 Shuningdek, veb-sayt ichida ham bildirishnoma sifatida yuborilsin
                    </label>
                  </div>
                  {broadcastAlsoInApp && (
                    <div style={{ marginTop: '10px' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Sayt ichidagi bildirishnoma sarlavhasi..."
                        value={broadcastInAppTitle}
                        onChange={e => setBroadcastInAppTitle(e.target.value)}
                        style={{ fontSize: '13px' }}
                      />
                    </div>
                  )}
                </div>

                {/* Actions: Test and Broadcast */}
                <div style={{ display: 'flex', gap: '12px', marginTop: '24px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-outline-light"
                    style={{ flex: 1, padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '14px', fontWeight: 700 }}
                    onClick={handleTestBroadcast}
                    disabled={isTestingBroadcast || isSendingBroadcast || !broadcastMessageHtml.trim()}
                  >
                    <Send size={16} />
                    <span>{isTestingBroadcast ? 'Yuborilmoqda...' : '🧪 Menga Test Yuborish'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1.4, padding: '12px 22px', background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '14px', fontWeight: 800, boxShadow: '0 6px 20px rgba(37, 99, 235, 0.4)' }}
                    onClick={() => {
                      if (!broadcastMessageHtml.trim()) {
                        alert("Xabar matnini kiriting!");
                        return;
                      }
                      setShowBroadcastConfirm(true);
                    }}
                    disabled={isSendingBroadcast || !broadcastMessageHtml.trim()}
                  >
                    <Megaphone size={18} />
                    <span>
                      🚀 Auditoriyaga Tarqatish (
                      {broadcastTarget === 'all'
                        ? (broadcastStats?.telegramUsers ?? 0)
                        : broadcastTarget === 'free'
                        ? (broadcastStats?.freeUsers ?? 0)
                        : broadcastTarget === 'students'
                        ? (broadcastStats?.students ?? 0)
                        : broadcastTarget === 'teachers'
                        ? (broadcastStats?.teachers ?? 0)
                        : (broadcastStats?.premiumUsers ?? 0)} ta)
                    </span>
                  </button>
                </div>
              </div>

              {/* Right Column: Live Telegram Device Mockup */}
              <div>
                <div style={{ position: 'sticky', top: '24px' }}>
                  <div style={{ marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      📱 Telegram Jonli Ko'rinishi (Preview)
                    </span>
                    <span style={{ fontSize: '11px', color: '#10b981', background: 'rgba(16, 185, 129, 0.1)', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                      ● Jonli render
                    </span>
                  </div>

                  <div className="tg-preview-container">
                    {/* Telegram Mockup Top Bar */}
                    <div className="tg-preview-header">
                      <div className="tg-bot-avatar">
                        🛡️
                      </div>
                      <div style={{ flex: 1 }}>
                        <div className="tg-bot-info-title">
                          <span>Lanswitch Bot</span>
                          <span className="tg-bot-badge">bot</span>
                        </div>
                        <div className="tg-bot-subtitle">
                          @lanswitchbot • Rasmiy Platforma Boti
                        </div>
                      </div>
                    </div>

                    {/* Telegram Chat Bubble Canvas */}
                    <div className="tg-chat-canvas">
                      <div className="tg-message-bubble">
                        {broadcastPhotoUrl && (
                          <img
                            src={broadcastPhotoUrl}
                            alt="Banner Preview"
                            className="tg-bubble-photo"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        )}

                        <div
                          className="tg-bubble-body"
                          dangerouslySetInnerHTML={{
                            __html: broadcastMessageHtml || '<span style="opacity:0.4">Xabar matnini kiriting...</span>'
                          }}
                        />

                        <div className="tg-bubble-meta">
                          <span>{new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}</span>
                          <span style={{ color: '#4ade80', fontSize: '12px' }}>✓✓</span>
                        </div>
                      </div>

                      {/* Mockup Inline Buttons */}
                      {broadcastButtons.filter(b => b.text.trim()).length > 0 && (
                        <div className="tg-inline-buttons-wrap">
                          {broadcastButtons.filter(b => b.text.trim()).map((btn, idx) => (
                            <div key={idx} className="tg-mockup-inline-btn">
                              <span>{btn.text}</span>
                              <ExternalLink size={13} style={{ opacity: 0.8 }} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Hints card */}
                  <div style={{ marginTop: '14px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '14px', padding: '12px 14px', fontSize: '11.5px', color: '#94a3b8', lineHeight: 1.6 }}>
                    <div style={{ fontWeight: 700, color: '#e2e8f0', marginBottom: '4px' }}>🛡️ Xavfsiz va Ishonchli Tarqatish:</div>
                    <div>• Telegram Bot API Flood-limitlariga to'liq rioya etiladi (har bir xabar orasida 35ms pauza).</div>
                    <div>• Botni bloklagan foydalanuvchilar hisobdan chiqariladi va hisobotda ko'rsatiladi.</div>
                    <div>• Reklama yuborishdan avval <b>"🧪 Menga Test Yuborish"</b> tugmasi orqali o'zingizda tekshirib olishingiz mumkin.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'media' && (
          <div className="animate-fade-in">
            {/* Section Header */}
            <div className="admin-section-header">
              <div className="admin-section-title-wrap">
                <div className="admin-section-icon" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc' }}>
                  <Film size={24} />
                </div>
                <div>
                  <h3 className="admin-section-title">Kinolar & Seriallar Boshqaruvi</h3>
                  <p className="admin-section-sub">
                    Barcha filmlar va seriallar ro'yxati, epizodlar, subtitrlar va video manbalarni tahrirlash ({mediaList.length} ta)
                  </p>
                </div>
              </div>

              <div className="admin-section-actions">
                <button
                  className="btn btn-admin-primary"
                  onClick={() => setIsCreatingMedia(true)}
                  style={{ minHeight: '46px', padding: '10px 20px', fontSize: '15px' }}
                >
                  <Plus size={18} />
                  <span>Yangi Media Qo'shish</span>
                </button>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="admin-filter-bar">
              <div className="admin-search-box">
                <Search size={18} className="admin-search-icon" />
                <input
                  type="text"
                  placeholder="Kino yoki serial nomini qidirish..."
                  value={mediaSearchQuery}
                  onChange={(e) => setMediaSearchQuery(e.target.value)}
                  className="admin-search-input"
                />
                {mediaSearchQuery && (
                  <button
                    type="button"
                    className="admin-clear-search-btn"
                    onClick={() => setMediaSearchQuery('')}
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="admin-type-filters">
                <button
                  type="button"
                  className={`admin-filter-pill ${mediaTypeFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setMediaTypeFilter('all')}
                >
                  Barchasi ({mediaList.length})
                </button>
                <button
                  type="button"
                  className={`admin-filter-pill ${mediaTypeFilter === 'film' ? 'active' : ''}`}
                  onClick={() => setMediaTypeFilter('film')}
                >
                  🎬 Kinolar ({mediaList.filter(m => m.isFilm).length})
                </button>
                <button
                  type="button"
                  className={`admin-filter-pill ${mediaTypeFilter === 'serial' ? 'active' : ''}`}
                  onClick={() => setMediaTypeFilter('serial')}
                >
                  📺 Seriallar ({mediaList.filter(m => !m.isFilm).length})
                </button>
              </div>
            </div>

            {/* Content: Grid or Empty or Loading */}
            {loading ? (
              <div className="flex-center" style={{ padding: '60px', flexDirection: 'column', gap: '12px' }}>
                <RefreshCw size={30} className="animate-spin" style={{ color: '#38bdf8' }} />
                <span style={{ color: '#94a3b8', fontSize: '15px' }}>Kinolar yuklanmoqda...</span>
              </div>
            ) : filteredMediaList.length === 0 ? (
              <div className="admin-empty-state">
                <Film size={48} style={{ opacity: 0.3, marginBottom: '12px' }} />
                <h4>Hech qanday media topilmadi</h4>
                <p>Qidiruv bo'yicha yoki ushbu filtrda hali media mavjud emas.</p>
                {mediaSearchQuery && (
                  <button
                    className="btn btn-outline-light"
                    onClick={() => { setMediaSearchQuery(''); setMediaTypeFilter('all'); }}
                    style={{ marginTop: '12px', padding: '8px 18px', borderRadius: '10px' }}
                  >
                    Qidiruvni tozalash
                  </button>
                )}
              </div>
            ) : (
              <div className="admin-media-grid">
                {filteredMediaList.map((media) => (
                  <div key={media.id} className="admin-media-card">
                    <div className="admin-media-card-poster-wrap">
                      <img
                        src={media.thumbnailUrl || "https://ui-avatars.com/api/?name=Media"}
                        alt={media.title}
                        className="admin-media-card-poster"
                        loading="lazy"
                      />
                      <span className={`admin-media-type-badge ${media.isFilm ? 'badge-film' : 'badge-serial'}`}>
                        {media.isFilm ? '🎬 KINO' : '📺 SERIAL'}
                      </span>
                      <span 
                        style={{
                          position: 'absolute',
                          bottom: '8px',
                          left: '8px',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          padding: '3px 8px',
                          borderRadius: '6px',
                          backdropFilter: 'blur(8px)',
                          background: media.isPublished !== false ? 'rgba(34, 197, 94, 0.85)' : 'rgba(234, 179, 8, 0.85)',
                          color: '#fff',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
                        }}
                      >
                        {media.isPublished !== false ? '🟢 Tizimda' : '📝 Qoralama'}
                      </span>
                    </div>

                    <div className="admin-media-card-body">
                      <div>
                        <div className="admin-media-card-header">
                          <span className="admin-media-id-tag">#{media.id}</span>
                          {media.categories && media.categories.length > 0 && (
                            <span className="admin-media-genre-tag">{media.categories[0].name}</span>
                          )}
                        </div>

                        <h4 className="admin-media-title" title={media.title}>
                          {media.title}
                        </h4>

                        <p className="admin-media-desc">
                          {media.description ? media.description : "Ushbu media uchun tavsif kiritilmagan."}
                        </p>
                      </div>

                      <div className="admin-media-card-actions" style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                        <button
                          type="button"
                          onClick={() => setPublishingMedia(media)}
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: 800,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            border: 'none',
                            cursor: 'pointer',
                            background: media.isPublished === false 
                              ? 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)' 
                              : 'rgba(56, 189, 248, 0.12)',
                            color: media.isPublished === false ? '#fff' : '#38bdf8',
                            boxShadow: media.isPublished === false ? '0 4px 12px rgba(37, 99, 235, 0.35)' : 'none'
                          }}
                        >
                          {media.isPublished === false ? (
                            <span>🚀 Tizimga yuklash & Reklama</span>
                          ) : (
                            <>
                              <Megaphone size={14} />
                              <span>📢 Reklama & E'lon</span>
                            </>
                          )}
                        </button>

                        <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                          <button
                            type="button"
                            className="btn-admin-action-edit"
                            style={{ flex: 1 }}
                            onClick={() => setEditingMedia(media)}
                          >
                            ✏️ Tahrirlash
                          </button>
                          <button
                            type="button"
                            className="btn-admin-action-delete"
                            onClick={() => handleDelete(media.id)}
                            title="O'chirish"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===== SUBSCRIPTIONS & PLANS TAB ===== */}
        {/* ===== SUBSCRIPTIONS & PLANS TAB ===== */}
        {activeTab === 'subscriptions' && (
          <div>
            {/* Sub-tabs Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.3rem', color: '#fff' }}>👑 Tariflar, To'lovlar va Obunalar Markazi</h3>
                <p style={{ margin: '4px 0 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  Cheklarni tasdiqlash, narxlarni o'zgartirish, erkin pro-rata to'lovlar va foydalanish tarixi
                </p>
              </div>

              {/* Sub-tab Pills */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', background: 'rgba(255,255,255,0.05)', padding: '4px', borderRadius: '12px' }}>
                <button
                  className={`btn ${subTab === 'receipts' ? 'btn-primary' : 'btn-outline-light'}`}
                  style={{ padding: '6px 14px', fontSize: '13px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={() => {
                    setSubTab('receipts');
                    fetchPaymentRequests();
                  }}
                >
                  <span>💳 To'lov Cheklari</span>
                  {paymentRequests.filter(r => r.status === 'Pending').length > 0 && (
                    <span style={{ background: '#ef4444', color: '#fff', fontSize: '11px', fontWeight: 900, padding: '2px 6px', borderRadius: '8px' }}>
                      {paymentRequests.filter(r => r.status === 'Pending').length}
                    </span>
                  )}
                </button>

                <button
                  className={`btn ${subTab === 'plans_settings' ? 'btn-primary' : 'btn-outline-light'}`}
                  style={{ padding: '6px 14px', fontSize: '13px', borderRadius: '10px' }}
                  onClick={() => {
                    setSubTab('plans_settings');
                    fetchPlans();
                    fetchCardSettings();
                  }}
                >
                  ⚙️ Tarif Narxlari & Karta
                </button>

                <button
                  className={`btn ${subTab === 'active_subs' ? 'btn-primary' : 'btn-outline-light'}`}
                  style={{ padding: '6px 14px', fontSize: '13px', borderRadius: '10px' }}
                  onClick={() => {
                    setSubTab('active_subs');
                    fetchSubscriptions();
                  }}
                >
                  👥 Aktiv Obunalar
                </button>

                <button
                  className={`btn ${subTab === 'logs' ? 'btn-primary' : 'btn-outline-light'}`}
                  style={{ padding: '6px 14px', fontSize: '13px', borderRadius: '10px' }}
                  onClick={() => {
                    setSubTab('logs');
                    fetchLogsAndStats();
                  }}
                >
                  📊 Tarix & Statistika
                </button>
              </div>
            </div>

            {/* 1. TO'LOV CHEKLARI (PAYMENT REQUESTS) SUB-TAB */}
            {subTab === 'receipts' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h4 style={{ margin: 0, fontSize: '1.1rem', color: '#38bdf8' }}>
                    📥 Foydalanuvchilar tomonidan yuborilgan to'lov cheklari
                  </h4>
                  <button className="btn btn-outline-light" style={{ padding: '4px 12px', fontSize: '12px' }} onClick={fetchPaymentRequests}>
                    🔄 Yangilash
                  </button>
                </div>

                {loadingRequests ? (
                  <div className="flex-center" style={{ padding: '40px' }}>Yuklanmoqda...</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {paymentRequests.map((req) => (
                      <div
                        key={req.id}
                        className={`admin-receipt-card ${req.status === 'Pending' ? 'is-pending' : req.status === 'Approved' ? 'is-approved' : 'is-rejected'}`}
                      >
                        {/* Chek Screenshot Thumbnail */}
                        <div
                          className="admin-receipt-thumb-box"
                          onClick={() => setViewingReceiptUrl(req.receiptImageUrl)}
                          title="Kvitansiyani to'liq ko'rish"
                        >
                          <img
                            src={req.receiptImageUrl}
                            alt="Receipt"
                            className="admin-receipt-thumb-img"
                          />
                          <div className="admin-receipt-thumb-overlay">
                            🔍 Ko'rish
                          </div>
                        </div>

                        {/* Ma'lumotlar */}
                        <div className="admin-receipt-body">
                          <div className="admin-receipt-user-header">
                            <strong className="admin-receipt-user-name">{req.userFullName}</strong>
                            {req.userUsername && <span className="admin-receipt-user-handle">@{req.userUsername}</span>}
                            <span className="admin-receipt-user-id">
                              ID: {req.userTelegramId || req.userId}
                            </span>
                          </div>

                          <div className="admin-receipt-metrics-row">
                            <div className="admin-receipt-metric">
                              <span className="metric-title">Tanlangan tarif:</span>
                              <strong className="metric-plan">{req.planName}</strong>
                            </div>
                            <div className="admin-receipt-metric">
                              <span className="metric-title">Kiritilgan summa:</span>
                              <strong className="metric-price">{Number(req.amount).toLocaleString('uz-UZ')} so'm</strong>
                            </div>
                            <div className="admin-receipt-metric">
                              <span className="metric-title">Hisoblangan muddat:</span>
                              <strong className="metric-duration">
                                {Math.floor(req.calculatedDurationHours / 24)} kun {Math.round(req.calculatedDurationHours % 24)} soat
                              </strong>
                            </div>
                          </div>

                          <div className="admin-receipt-meta-row">
                            <span>🕒 Yuborilgan: {new Date(req.createdAt).toLocaleString('uz-UZ')}</span>
                            {req.processedAt && <span> • Ko'rilgan: {new Date(req.processedAt).toLocaleString('uz-UZ')} ({req.processedBy})</span>}
                            {req.adminNotes && <span className="admin-receipt-note"> • Izoh: {req.adminNotes}</span>}
                          </div>
                        </div>

                        {/* Holat & Amallar */}
                        <div className="admin-receipt-actions-col">
                          {req.status === 'Pending' ? (
                            <div className="admin-receipt-btn-group">
                              <button
                                className="btn-admin-receipt-approve"
                                disabled={actionLoading}
                                onClick={() => handleApprovePayment(req.id)}
                              >
                                ✅ Tasdiqlash
                              </button>

                              <button
                                className="btn-admin-receipt-edit"
                                disabled={actionLoading}
                                onClick={() => {
                                  setCorrectingRequest(req);
                                  setCorrectedAmount(req.amount);
                                  setCorrectingNotes('');
                                }}
                              >
                                ✏️ Summani to'g'irlash
                              </button>

                              <button
                                className="btn-admin-receipt-reject"
                                disabled={actionLoading}
                                onClick={() => handleRejectPayment(req.id)}
                              >
                                ❌ Rad etish (Soxta)
                              </button>
                            </div>
                          ) : (
                            <div>
                              {req.status === 'Approved' ? (
                                <span className="admin-receipt-status-pill approved">
                                  ✓ Tasdiqlangan ({req.approvedAmount?.toLocaleString('uz-UZ')} so'm)
                                </span>
                              ) : (
                                <span className="admin-receipt-status-pill rejected">
                                  ✕ Rad etilgan
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}

                    {paymentRequests.length === 0 && (
                      <div style={{ textAlign: 'center', padding: '40px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', color: '#94a3b8' }}>
                        Hozircha hech qanday to'lov cheki yuborilmagan.
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 2. TARIF NARXLARI & KARTA SOZLAMALARI SUB-TAB */}
            {subTab === 'plans_settings' && (
              <div>
                {/* Admin Karta Rekvizitlari */}
                <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '18px', padding: '22px', marginBottom: '28px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1.15rem', color: '#fff' }}>💳 Admin Karta Rekvizitlari</h4>
                      <p style={{ margin: '4px 0 0 0', color: '#94a3b8', fontSize: '0.85rem' }}>
                        Foydalanuvchilar to'lov sahifasida ko'radigan karta raqami va yo'riqnomasi
                      </p>
                    </div>
                    <button
                      className="btn btn-primary"
                      onClick={handleSaveCardSettings}
                      disabled={savingCardSettings}
                    >
                      {savingCardSettings ? "Saqlanmoqda..." : "💾 Karta sozlamalarini saqlash"}
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>Karta Raqami</label>
                      <input
                        type="text"
                        className="form-control"
                        value={cardSettings?.cardNumber || ''}
                        onChange={e => setCardSettings({ ...cardSettings, cardNumber: e.target.value })}
                        placeholder="8600 0000 0000 0000"
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>Karta Egasi (Ism-Familiya)</label>
                      <input
                        type="text"
                        className="form-control"
                        value={cardSettings?.cardHolder || ''}
                        onChange={e => setCardSettings({ ...cardSettings, cardHolder: e.target.value })}
                        placeholder="ADMINISTRATOR"
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>Bank Nomi</label>
                      <input
                        type="text"
                        className="form-control"
                        value={cardSettings?.bankName || ''}
                        onChange={e => setCardSettings({ ...cardSettings, bankName: e.target.value })}
                        placeholder="Humo / Uzcard"
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>Minimal to'lov summasi (so'm)</label>
                      <input
                        type="number"
                        className="form-control"
                        value={cardSettings?.minAmount || 15000}
                        onChange={e => setCardSettings({ ...cardSettings, minAmount: Number(e.target.value) })}
                        min={1000}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>🎁 Boshlang'ich bonus miqdori (so'm)</label>
                      <input
                        type="number"
                        className="form-control"
                        value={cardSettings?.initialBonusAmount ?? 25000}
                        onChange={e => setCardSettings({ ...cardSettings, initialBonusAmount: Number(e.target.value) })}
                        min={0}
                        step={1000}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>To'lov Yo'riqnomasi va Izohi</label>
                    <textarea
                      className="form-control"
                      rows={2}
                      value={cardSettings?.instructions || ''}
                      onChange={e => setCardSettings({ ...cardSettings, instructions: e.target.value })}
                      placeholder="Xohlagancha pul o'tkazing..."
                    />
                  </div>
                </div>

                {/* 4 Ta Tarif Narxlari va Parametrlari */}
                <div>
                  <div style={{ marginBottom: '14px' }}>
                    <h4 style={{ margin: 0, fontSize: '1.15rem', color: '#fff' }}>👑 4 Ta Tarif Parametrlari & Narxlari</h4>
                    <p style={{ margin: '4px 0 0 0', color: '#94a3b8', fontSize: '0.85rem' }}>
                      Har bir tarifning 30 kunlik bazaviy narxi, guruhlar limiti va sinov muddati
                    </p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
                    {plansList.map(p => (
                      <div
                        key={p.planId || p.id}
                        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px', padding: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                      >
                        <div>
                          <div style={{ fontSize: '0.75rem', color: '#38bdf8', fontWeight: 800, textTransform: 'uppercase' }}>{p.badge}</div>
                          <h4 style={{ margin: '4px 0 6px 0', fontSize: '1.15rem', color: '#fff' }}>{p.name}</h4>
                          <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#f59e0b', marginBottom: '10px' }}>
                            {Number(p.monthlyPrice || p.price).toLocaleString('uz-UZ')} so'm <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>/ oy</span>
                          </div>

                          <div style={{ fontSize: '0.82rem', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '14px' }}>
                            <div>🎯 Roli: <strong>{p.targetRole === 'Student' ? '🎒 Talaba' : "👨‍🏫 O'qituvchi"}</strong></div>
                            <div>👥 Guruh limiti: <strong>{p.maxGroups > 0 ? `${p.maxGroups} tagacha` : 'Guruhsiz (Talaba)'}</strong></div>
                            <div>🎁 Sinov muddati: <strong>{p.hasTrial ? `${p.trialDays || 14} kun bepul` : "Mavjud emas"}</strong></div>
                          </div>
                        </div>

                        <button
                          className="btn btn-primary"
                          style={{ width: '100%', padding: '8px', fontSize: '13px' }}
                          onClick={() => setEditingPlan({ ...p })}
                        >
                          ✏️ Narx & Parametrlarni Tahrirlash
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. AKTIV OBUNALAR SUB-TAB */}
            {subTab === 'active_subs' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                  <h4 style={{ margin: 0, fontSize: '1.1rem', color: '#fff' }}>
                    👥 Foydalanuvchilarning faol obunalari ro'yxati
                  </h4>
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setGrantUserId('');
                      setGrantPlanId('student_monthly');
                      setGrantDurationDays(30);
                      setGrantIsTrial(false);
                      setGrantNotes('');
                      setIsGrantModalOpen(true);
                    }}
                  >
                    + Foydalanuvchiga Obuna Berish
                  </button>
                </div>

                {loadingSubscriptions ? (
                  <div className="flex-center" style={{ padding: '40px' }}>Yuklanmoqda...</div>
                ) : (
                  <div className="admin-table-responsive-wrapper">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Foydalanuvchi</th>
                          <th>Telegram ID</th>
                          <th>Tarif</th>
                          <th>Turi</th>
                          <th>Boshlanish — Tugash</th>
                          <th>Oxirgi Aktivatsiya</th>
                          <th>Holat</th>
                          <th>Amallar</th>
                        </tr>
                      </thead>
                      <tbody>
                        {subscriptionsList.map(sub => (
                          <tr key={sub.id}>
                            <td>{sub.id}</td>
                            <td>
                              <strong>{sub.userFullName}</strong>
                              {sub.userUsername && <div style={{ fontSize: '0.78rem', opacity: 0.7 }}>@{sub.userUsername}</div>}
                            </td>
                            <td>{sub.userTelegramId}</td>
                            <td>
                              <span style={{ fontWeight: 600, color: '#38bdf8' }}>{sub.planName}</span>
                            </td>
                            <td>
                              {sub.isTrial ? (
                                <span style={{ background: '#f59e0b', color: '#000', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
                                  Sinov
                                </span>
                              ) : (
                                <span style={{ background: '#10b981', color: '#fff', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
                                  Pullik
                                </span>
                              )}
                            </td>
                            <td style={{ fontSize: '0.82rem' }}>
                              {new Date(sub.startDate).toLocaleDateString('uz-UZ')} — {new Date(sub.endDate).toLocaleDateString('uz-UZ')}
                            </td>
                            <td style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                              {sub.lastActivatedAt ? new Date(sub.lastActivatedAt).toLocaleString('uz-UZ') : '—'}
                            </td>
                            <td>
                              {sub.isCurrentlyActive ? (
                                <span style={{ color: '#4ade80', fontWeight: 700 }}>● Faol</span>
                              ) : (
                                <span style={{ color: '#ef4444', fontWeight: 600 }}>● {sub.status === 'Cancelled' ? 'Bekor qilingan' : 'Tugagan'}</span>
                              )}
                            </td>
                            <td>
                              {sub.status === 'Active' && (
                                <button
                                  className="btn btn-danger"
                                  style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                                  onClick={() => handleCancelSubscription(sub.id)}
                                >
                                  Bekor qilish
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                        {subscriptionsList.length === 0 && (
                          <tr>
                            <td colSpan={9} style={{ textAlign: 'center', padding: '30px', opacity: 0.5 }}>
                              Hali obunalar mavjud emas
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 4. TARIX & STATISTIKA SUB-TAB */}
            {subTab === 'logs' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h4 style={{ margin: 0, fontSize: '1.1rem', color: '#38bdf8' }}>
                    📊 Har bir tarif bo'yicha jami vaqt va foydalanish statistikasi
                  </h4>
                  <button className="btn btn-outline-light" style={{ padding: '4px 12px', fontSize: '12px' }} onClick={fetchLogsAndStats}>
                    🔄 Yangilash
                  </button>
                </div>

                {loadingLogs ? (
                  <div className="flex-center" style={{ padding: '40px' }}>Yuklanmoqda...</div>
                ) : (
                  <div>
                    {/* STATS CARDS */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '24px' }}>
                      <div style={{ background: 'rgba(56, 189, 248, 0.1)', border: '1px solid #38bdf8', borderRadius: '16px', padding: '16px' }}>
                        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Jami Tushum</div>
                        <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#38bdf8', margin: '4px 0' }}>
                          {Number(logsAndStats?.totalRevenue || 0).toLocaleString('uz-UZ')} so'm
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          Jami obuna amallari: {logsAndStats?.totalSubscriptionsCount || 0} ta
                        </div>
                      </div>

                      {logsAndStats?.planStats?.map((ps: any) => (
                        <div key={ps.planId} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', padding: '16px' }}>
                          <div style={{ fontSize: '0.8rem', color: '#f59e0b', fontWeight: 700 }}>{ps.planName}</div>
                          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fff', margin: '4px 0' }}>
                            ⏳ {ps.formattedTotalDuration}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                            Tushum: {Number(ps.totalPaid).toLocaleString('uz-UZ')} so'm ({ps.count} ta to'lov)
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* DETAILED LOGS TABLE */}
                    <h5 style={{ margin: '0 0 12px 0', fontSize: '1rem', color: '#cbd5e1' }}>
                      📜 Foydalanuvchilarning obuna vaqtlari tarixi (Logs)
                    </h5>
                    <div className="admin-table-responsive-wrapper">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>ID</th>
                            <th>Foydalanuvchi</th>
                            <th>Tarif</th>
                            <th>Amal turi</th>
                            <th>To'langan summa</th>
                            <th>Qaysi paytdan — Qaysi paytgacha</th>
                            <th>Vaqt hajmi</th>
                            <th>Izohlar</th>
                          </tr>
                        </thead>
                        <tbody>
                          {logsAndStats?.recentLogs?.map((log: any) => (
                            <tr key={log.id}>
                              <td>{log.id}</td>
                              <td>
                                <strong>{log.userFullName}</strong>
                                {log.userTelegramId && <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>ID: {log.userTelegramId}</div>}
                              </td>
                              <td><strong style={{ color: '#38bdf8' }}>{log.planName}</strong></td>
                              <td>
                                <span style={{ fontSize: '0.78rem', background: 'rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: '6px' }}>
                                  {log.actionType}
                                </span>
                              </td>
                              <td>
                                {log.amountPaid > 0 ? (
                                  <strong style={{ color: '#f59e0b' }}>{Number(log.amountPaid).toLocaleString('uz-UZ')} so'm</strong>
                                ) : (
                                  <span style={{ opacity: 0.5 }}>0 so'm</span>
                                )}
                              </td>
                              <td style={{ fontSize: '0.82rem' }}>
                                {new Date(log.periodStart).toLocaleDateString('uz-UZ')} — {new Date(log.periodEnd).toLocaleDateString('uz-UZ')}
                              </td>
                              <td style={{ fontSize: '0.82rem', color: '#4ade80' }}>
                                {Math.floor(log.durationHours / 24)} kun {Math.round(log.durationHours % 24)} soat
                              </td>
                              <td style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                                {log.notes || '—'}
                              </td>
                            </tr>
                          ))}
                          {(!logsAndStats?.recentLogs || logsAndStats.recentLogs.length === 0) && (
                            <tr>
                              <td colSpan={8} style={{ textAlign: 'center', padding: '30px', opacity: 0.5 }}>
                                Hozircha obuna loglari mavjud emas
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="animate-fade-in admin-users-section">
            {/* Section Header */}
            <div className="admin-section-header">
              <div className="admin-section-title-wrap">
                <div className="admin-section-icon" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8' }}>
                  <Users size={24} />
                </div>
                <div>
                  <h3 className="admin-section-title">Foydalanuvchilar Boshqaruvi</h3>
                  <p className="admin-section-sub">
                    Platformada ro'yxatdan o'tgan barcha talabalar, o'qituvchilar va adminlar ({usersList.length} nafar)
                  </p>
                </div>
              </div>

              <div className="admin-section-actions">
                <button
                  type="button"
                  className="btn btn-outline-light"
                  onClick={() => fetchUsers()}
                  disabled={loadingUsers}
                  style={{ minHeight: '44px', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}
                  title="Ro'yxatni yangilash"
                >
                  <RefreshCw size={16} className={loadingUsers ? 'animate-spin' : ''} />
                  <span>Yangilash</span>
                </button>
                <button
                  type="button"
                  className="btn btn-admin-primary"
                  onClick={() => {
                    setNotifTargetUserId(null);
                    setIsNotifModalOpen(true);
                  }}
                  style={{ minHeight: '44px', padding: '8px 18px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <Megaphone size={16} />
                  <span>Barchaga Xabar</span>
                </button>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="admin-user-filter-pills">
              <button
                type="button"
                className={`admin-user-pill-btn ${userFilterTab === 'all' ? 'active' : ''}`}
                onClick={() => setUserFilterTab('all')}
              >
                <span>Barchasi</span>
                <span className="pill-count">{usersList.length}</span>
              </button>
              <button
                type="button"
                className={`admin-user-pill-btn active-filter ${userFilterTab === 'active' ? 'active' : ''}`}
                onClick={() => setUserFilterTab('active')}
              >
                <span className="status-dot green"></span>
                <span>Faol</span>
                <span className="pill-count">{usersList.filter(u => !u.isBlocked).length}</span>
              </button>
              <button
                type="button"
                className={`admin-user-pill-btn blocked-filter ${userFilterTab === 'blocked' ? 'active' : ''}`}
                onClick={() => setUserFilterTab('blocked')}
              >
                <span className="status-dot red"></span>
                <span>Bloklangan</span>
                <span className="pill-count">{usersList.filter(u => u.isBlocked).length}</span>
              </button>
              <button
                type="button"
                className={`admin-user-pill-btn ${userFilterTab === 'teachers' ? 'active' : ''}`}
                onClick={() => setUserFilterTab('teachers')}
              >
                <span>👨‍🏫 Ustozlar</span>
                <span className="pill-count">{usersList.filter(u => u.role === 'Teacher').length}</span>
              </button>
              <button
                type="button"
                className={`admin-user-pill-btn ${userFilterTab === 'students' ? 'active' : ''}`}
                onClick={() => setUserFilterTab('students')}
              >
                <span>🎓 Talabalar</span>
                <span className="pill-count">{usersList.filter(u => u.role === 'Student').length}</span>
              </button>
              <button
                type="button"
                className={`admin-user-pill-btn ${userFilterTab === 'admins' ? 'active' : ''}`}
                onClick={() => setUserFilterTab('admins')}
              >
                <span>🛡️ Adminlar</span>
                <span className="pill-count">{usersList.filter(u => u.isAdmin).length}</span>
              </button>
            </div>

            {/* Search Bar */}
            <div className="admin-filter-bar">
              <div className="admin-search-box" style={{ maxWidth: '520px' }}>
                <Search size={18} className="admin-search-icon" />
                <input
                  type="text"
                  placeholder="Ism, familiya, Telegram ID yoki sabab bo'yicha qidirish..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  className="admin-search-input"
                />
                {userSearchQuery && (
                  <button
                    type="button"
                    className="admin-clear-search-btn"
                    onClick={() => setUserSearchQuery('')}
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="admin-count-indicator">
                Ko'rsatilmoqda: <strong>{filteredUsersList.length}</strong> / {usersList.length}
              </div>
            </div>

            {/* Users List Cards */}
            {loadingUsers ? (
              <div className="flex-center" style={{ padding: '60px', flexDirection: 'column', gap: '12px' }}>
                <RefreshCw size={30} className="animate-spin" style={{ color: '#38bdf8' }} />
                <span style={{ color: '#94a3b8', fontSize: '15px' }}>Foydalanuvchilar yuklanmoqda...</span>
              </div>
            ) : filteredUsersList.length === 0 ? (
              <div className="admin-empty-state">
                <Users size={48} style={{ opacity: 0.3, marginBottom: '12px' }} />
                <h4>Foydalanuvchi topilmadi</h4>
                <p>Tanlangan toifa yoki "{userSearchQuery}" qidiruviga mos keladigan foydalanuvchi yo'q.</p>
                {(userSearchQuery || userFilterTab !== 'all') && (
                  <button
                    type="button"
                    className="btn btn-outline-light"
                    onClick={() => {
                      setUserSearchQuery('');
                      setUserFilterTab('all');
                    }}
                    style={{ marginTop: '12px', padding: '8px 18px', borderRadius: '10px' }}
                  >
                    Filtrlarni tozalash
                  </button>
                )}
              </div>
            ) : (
              <div className="admin-users-grid modern">
                {filteredUsersList.map((u) => {
                  const initials = (u.fullName || 'User')
                    .trim()
                    .split(' ')
                    .filter(Boolean)
                    .map((n: string) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2) || 'U';

                  const isCurrentUser = user?.id === u.id;
                  const isBlocked = !!u.isBlocked;

                  return (
                    <div
                      key={u.id}
                      className={`admin-user-card modern ${isBlocked ? 'is-blocked-card' : ''} ${u.isAdmin ? 'is-admin-card' : ''}`}
                    >
                      {/* Top Header of Card */}
                      <div className="admin-user-card-head">
                        <div className="admin-user-avatar-wrap">
                          <div className={`admin-user-avatar modern ${isBlocked ? 'avatar-blocked' : ''}`}>
                            {initials}
                          </div>
                          <span
                            className={`avatar-status-dot ${isBlocked ? 'status-blocked' : 'status-active'}`}
                            title={isBlocked ? 'Bloklangan' : 'Faol'}
                          />
                        </div>

                        <div className="admin-user-identity">
                          <div className="admin-user-name-row">
                            <strong className="admin-user-name" title={u.fullName}>
                              {u.fullName || 'Nomsiz a\'zo'}
                            </strong>
                            {isCurrentUser && (
                              <span className="admin-self-pill">Siz</span>
                            )}
                          </div>

                          <div className="admin-user-badges-row">
                            {u.isAdmin ? (
                              <span className="admin-role-badge admin-role-admin">🛡️ Administrator</span>
                            ) : u.role === 'Teacher' ? (
                              <span className="admin-role-badge admin-role-teacher">👨‍🏫 O'qituvchi</span>
                            ) : (
                              <span className="admin-role-badge admin-role-student">🎓 O'quvchi</span>
                            )}

                            {isBlocked ? (
                              <span className="admin-status-badge badge-blocked">
                                <Ban size={12} /> Bloklangan
                              </span>
                            ) : (
                              <span className="admin-status-badge badge-active">
                                ● Faol
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* If user is blocked, show reason banner */}
                      {isBlocked && (
                        <div className="admin-user-block-banner">
                          <div className="block-banner-header">
                            <Ban size={13} />
                            <span>Bloklash sababi:</span>
                          </div>
                          <p className="block-banner-reason">"{u.blockReason || 'Sabab ko\'rsatilmagan'}"</p>
                          <div className="block-banner-footer">
                            <span>{u.blockedBy || 'Admin'} tomonidan</span>
                            {u.blockedAt && (
                              <span>• {new Date(u.blockedAt).toLocaleDateString('uz-UZ')}</span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Meta Information Tags */}
                      <div className="admin-user-meta-chips">
                        <span className="admin-meta-chip">
                          <strong>ID:</strong> #{u.id}
                        </span>
                        {u.telegramId ? (
                          <span className="admin-meta-chip tg">
                            <strong>TG:</strong> {u.telegramId}
                          </span>
                        ) : (
                          <span className="admin-meta-chip muted">TG yo'q</span>
                        )}
                        {u.username && (
                          <span className="admin-meta-chip username">
                            @{u.username}
                          </span>
                        )}
                        <span className="admin-meta-chip balance">
                          <strong>Balans:</strong> {(u.balance || 0).toLocaleString('uz-UZ')} so'm
                        </span>
                        {u.ownedGroupsCount !== undefined && u.ownedGroupsCount > 0 && (
                          <span className="admin-meta-chip groups">
                            <strong>Guruhlar:</strong> {u.ownedGroupsCount} ta
                          </span>
                        )}
                      </div>

                      {/* Card Action Buttons */}
                      <div className="admin-user-actions-row">
                        <button
                          type="button"
                          className="btn-user-action btn-action-msg"
                          onClick={() => {
                            setNotifTargetUserId(u.id);
                            setIsNotifModalOpen(true);
                          }}
                          title="Foydalanuvchiga shaxsiy xabar yuborish"
                        >
                          <Megaphone size={14} />
                          <span>Xabar</span>
                        </button>

                        {!u.isAdmin && !isCurrentUser && (
                          <>
                            {isBlocked ? (
                              <button
                                type="button"
                                className="btn-user-action btn-action-unblock"
                                onClick={() => setUnblockingUser(u)}
                                title="Blokdan chiqarish"
                              >
                                <Unlock size={14} />
                                <span>Blokdan chiqarish</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn-user-action btn-action-block"
                                onClick={() => {
                                  setBlockingUser(u);
                                  setBlockReason('');
                                  setBlockNotifyTelegram(true);
                                }}
                                title="Foydalanuvchini bloklash"
                              >
                                <Ban size={14} />
                                <span>Bloklash</span>
                              </button>
                            )}

                            <button
                              type="button"
                              className="btn-user-action btn-action-delete"
                              onClick={() => {
                                setDeletingUser(u);
                                setDeleteStep(1);
                                setDeleteConfirmText('');
                              }}
                              title="Foydalanuvchini tizimdan mutlaq o'chirish"
                            >
                              <Trash2 size={14} />
                              <span>O'chirish</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="admin-categories-tab animate-fade-in">
            {/* Section Header */}
            <div className="admin-section-header">
              <div className="admin-section-title-wrap">
                <div className="admin-section-icon" style={{ background: 'rgba(234, 179, 8, 0.15)', color: '#eab308' }}>
                  <FolderTree size={24} />
                </div>
                <div>
                  <h3 className="admin-section-title">Janrlar va Kategoriyalar Boshqaruvi</h3>
                  <p className="admin-section-sub">
                    Kinolar va seriallarni tasniflash uchun janrlar ro'yxati ({categories.length} ta mavjud)
                  </p>
                </div>
              </div>
            </div>

            <div className="admin-categories-box">
              {/* Add new row */}
              <div className="admin-category-add-row">
                <input
                  type="text"
                  className="form-control admin-cat-input"
                  placeholder="Yangi janr nomi (masalan: Fantastika, Detektiv, Drama)..."
                  value={newCategoryName}
                  onChange={e => setNewCategoryName(e.target.value)}
                  onKeyDown={async e => {
                    if (e.key === 'Enter' && newCategoryName.trim() && !savingCategory) {
                      setSavingCategory(true);
                      await fetch('/api/media/categories', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify({ name: newCategoryName.trim() })
                      });
                      setNewCategoryName('');
                      fetchCategories();
                      setSavingCategory(false);
                    }
                  }}
                />
                <button
                  className="btn btn-admin-primary"
                  disabled={!newCategoryName.trim() || savingCategory}
                  onClick={async () => {
                    if (!newCategoryName.trim()) return;
                    setSavingCategory(true);
                    await fetch('/api/media/categories', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ name: newCategoryName.trim() })
                    });
                    setNewCategoryName('');
                    fetchCategories();
                    setSavingCategory(false);
                  }}
                  style={{ minHeight: '48px', padding: '10px 22px', fontSize: '15px' }}
                >
                  <Plus size={18} />
                  <span>{savingCategory ? "Qo'shilmoqda..." : "Janr Qo'shish"}</span>
                </button>
              </div>

              {/* Grid */}
              <div className="admin-categories-grid">
                {categories.length === 0 ? (
                  <p className="admin-empty-sub">Hozircha hech qanday janr mavjud emas.</p>
                ) : (
                  categories.map(cat => (
                    <div key={cat.id} className="admin-category-card">
                      <div className="admin-category-card-info">
                        <span className="admin-category-id">#{cat.id}</span>
                        <strong className="admin-category-name">{cat.name}</strong>
                      </div>
                      <button
                        className="btn-admin-action-delete"
                        onClick={async () => {
                          if (!window.confirm(`"${cat.name}" janrini o'chirishga ishonchingiz komilmi?`)) return;
                          await fetch(`/api/media/categories/${cat.id}`, { method: 'DELETE' });
                          fetchCategories();
                        }}
                      >
                        🗑️ O'chirish
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== GRAMMAR TAB ===== */}
        {activeTab === 'grammar' && (
          <div className="animate-fade-in">
            <div className="admin-section-header">
              <div className="admin-section-title-wrap">
                <div className="admin-section-icon" style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#818cf8' }}>
                  <BookOpen size={24} />
                </div>
                <div>
                  <h3 className="admin-section-title">Grammatik Qoidalar Boshqaruvi</h3>
                  <p className="admin-section-sub">
                    Ingliz va Rus tillari grammatika qoidalari, formulalari va tahlillari ({grammarList.length} ta)
                  </p>
                </div>
              </div>

              <div className="admin-section-actions">
                <button
                  className="btn btn-admin-primary"
                  onClick={openCreateGrammar}
                  style={{ minHeight: '46px', padding: '10px 20px', fontSize: '15px' }}
                >
                  <Plus size={18} />
                  <span>Yangi Qoida Qo'shish</span>
                </button>
              </div>
            </div>

            {loadingGrammar ? (
              <div className="flex-center" style={{ padding: '40px' }}>Yuklanmoqda...</div>
            ) : (
              <div className="admin-table-responsive-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Nomi (Formula)</th>
                      <th>Tavsif</th>
                      <th>Til ID</th>
                      <th>Amallar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grammarList.map(g => (
                      <tr key={g.id}>
                        <td style={{ width: '60px' }}>{g.id}</td>
                        <td>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{g.name}</span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '300px' }}>
                          <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {g.description}
                          </span>
                        </td>
                        <td>
                          <span className="grammar-lang-badge">{g.languageId === 1 ? '🇬🇧 EN' : g.languageId === 2 ? '🇷🇺 RU' : `ID:${g.languageId}`}</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              className="btn btn-outline-light"
                              style={{ padding: '5px 10px', fontSize: '0.82rem' }}
                              onClick={() => { setPreviewGrammar(g); setGrammarPreviewOpen(true); }}
                            >
                              👁 Ko'rish
                            </button>
                            <button
                              className="btn btn-primary"
                              style={{ padding: '5px 10px', fontSize: '0.82rem' }}
                              onClick={() => openEditGrammar(g)}
                            >
                              ✏️ Tahrirlash
                            </button>
                            <button
                              className="btn btn-danger"
                              style={{ padding: '5px 10px', fontSize: '0.82rem' }}
                              onClick={() => handleDeleteGrammar(g.id)}
                            >
                              O'chirish
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {grammarList.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '30px', opacity: 0.5 }}>
                          Hali grammatik qoidalar yo'q
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ========================================================== */}
        {/* ARCHIVES (DELETED DATA SNAPSHOTS) TAB                      */}
        {/* ========================================================== */}
        {activeTab === 'archives' && (
          <div className="animate-fade-in">
            <div className="admin-section-header">
              <div className="admin-section-title-wrap">
                <div className="admin-section-icon" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
                  <Archive size={24} />
                </div>
                <div>
                  <h3 className="admin-section-title">O'chirilgan Ma'lumotlar Arxiv Bazasi</h3>
                  <p className="admin-section-sub">
                    O'chirilgan guruhlar, topshiriqlar va materiallar alohida bazada to'liq JSON snapshot sifatida saqlanadi.
                  </p>
                </div>
              </div>

              <div className="admin-section-actions">
                <select
                  className="form-control"
                  value={archiveEntityType}
                  onChange={e => {
                    setArchiveEntityType(e.target.value);
                    setTimeout(fetchArchives, 10);
                  }}
                  style={{ width: 'auto', minHeight: '44px', fontSize: '14px', borderRadius: '12px' }}
                >
                  <option value="all">Barcha obyektlar</option>
                  <option value="group">Guruhlar</option>
                  <option value="assignment">Topshiriqlar</option>
                  <option value="material">Materiallar</option>
                </select>

                <button
                  className="btn btn-admin-danger"
                  onClick={handleCleanupArchives}
                  style={{ minHeight: '44px', padding: '8px 16px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Trash2 size={16} />
                  <span>Arxivni Tozalash</span>
                </button>

                <button
                  className="btn btn-admin-outline"
                  onClick={fetchArchives}
                  style={{ minHeight: '44px', padding: '8px 16px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <RefreshCw size={16} />
                  <span>Yangilash</span>
                </button>
              </div>
            </div>

            {loadingArchives ? (
              <div className="flex-center" style={{ padding: '50px' }}>Yuklanmoqda...</div>
            ) : (
              <div className="admin-table-responsive-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Turi</th>
                      <th>Asl ID</th>
                      <th>O'chirgan Foydalanuvchi</th>
                      <th>O'chirish Sababi</th>
                      <th>O'chirilgan Sana</th>
                      <th>Amallar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {archivesList.map((item) => (
                      <tr key={item.id}>
                        <td>{item.id}</td>
                        <td>
                          <span style={{
                            background: item.entityType === 'group' ? 'rgba(56, 189, 248, 0.15)' : 'rgba(168, 85, 247, 0.15)',
                            color: item.entityType === 'group' ? '#38bdf8' : '#c084fc',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 700,
                            textTransform: 'uppercase'
                          }}>
                            {item.entityType}
                          </span>
                        </td>
                        <td>#{item.originalEntityId}</td>
                        <td>
                          <strong>{item.deletedByUserName || 'Noma\'lum'}</strong>
                          <div style={{ fontSize: '11px', color: '#94a3b8' }}>ID: {item.deletedByUserId}</div>
                        </td>
                        <td style={{ maxWidth: '240px', fontSize: '12px', color: '#cbd5e1' }}>
                          {item.reason || 'Tarif limiti yoki foydalanuvchi so\'rovi'}
                        </td>
                        <td style={{ fontSize: '12px' }}>
                          {new Date(item.archivedAt).toLocaleString('uz-UZ')}
                        </td>
                        <td>
                          <button
                            className="btn btn-outline-light"
                            style={{ padding: '4px 10px', fontSize: '12px' }}
                            onClick={() => {
                              try {
                                setSelectedArchiveJson(JSON.parse(item.dataJson));
                              } catch {
                                setSelectedArchiveJson(item.dataJson);
                              }
                            }}
                          >
                            👁️ JSON Snapshot
                          </button>
                        </td>
                      </tr>
                    ))}
                    {archivesList.length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '40px', opacity: 0.5 }}>
                          Arxivda hozircha o'chirilgan ma'lumotlar mavjud emas
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {editingMedia && (
        <AdminMediaEditModal
          media={editingMedia}
          onClose={() => setEditingMedia(null)}
          onUpdate={() => {
            fetchMedia();
            setEditingMedia(null);
          }}
        />
      )}

      {publishingMedia && (
        <PublishMediaModal
          media={publishingMedia}
          onClose={() => setPublishingMedia(null)}
          onPublished={() => {
            fetchMedia();
            setPublishingMedia(null);
          }}
        />
      )}

      {isCreatingMedia && (
        <CreateMediaModal
          onClose={() => setIsCreatingMedia(false)}
          onCreated={(newMedia) => {
            fetchMedia();
            setIsCreatingMedia(false);
            setEditingMedia(newMedia); // Open edit modal immediately for adding episodes/video
          }}
        />
      )}

      {/* Notification Modal */}
      {isNotifModalOpen && (
        <div className="modal-overlay" onClick={() => setIsNotifModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: '500px', maxWidth: '90vw' }}>
            <div className="modal-header">
              <h2>{notifTargetUserId ? 'Foydalanuvchiga xabar yuborish' : 'Barchaga xabar yuborish'}</h2>
              <button className="icon-btn" onClick={() => setIsNotifModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body" style={{ marginTop: '20px' }}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Sarlavha (Mavzu)</label>
                <input
                  type="text"
                  className="form-control"
                  value={notifTitle}
                  onChange={e => setNotifTitle(e.target.value)}
                  placeholder="Masalan: Yangi Kino Qo'shildi!"
                />
              </div>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Xabar matni</label>
                <textarea
                  className="form-control"
                  value={notifMessage}
                  onChange={e => setNotifMessage(e.target.value)}
                  rows={4}
                  placeholder="Matnni kiriting..."
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button className="btn btn-outline-light" onClick={() => setIsNotifModalOpen(false)}>Bekor qilish</button>
                <button className="btn btn-primary" onClick={handleSendNotification} disabled={sendingNotif || !notifTitle || !notifMessage}>
                  {sendingNotif ? 'Yuborilmoqda...' : 'Yuborish'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Grammar Create/Edit Modal */}
      {grammarModalOpen && (
        <div className="modal-overlay" onClick={() => setGrammarModalOpen(false)}>
          <div
            className="modal-content animate-fade-in"
            onClick={e => e.stopPropagation()}
            style={{ width: '680px', maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto' }}
          >
            <div className="modal-header">
              <h2>{editingGrammar ? 'Grammatik qoidani tahrirlash' : "Yangi grammatik qoida qo'shish"}</h2>
              <button className="icon-btn" onClick={() => setGrammarModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body" style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: '12px' }}>
                <div className="grammar-form-group">
                  <label>Nomi / Formula <span style={{ color: '#ef4444' }}>*</span></label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Masalan: Present Perfect + just/already"
                    value={grammarForm.name}
                    onChange={e => setGrammarForm(f => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="grammar-form-group">
                  <label>Til</label>
                  <select
                    className="form-control"
                    value={grammarForm.languageId}
                    onChange={e => setGrammarForm(f => ({ ...f, languageId: Number(e.target.value) }))}
                  >
                    <option value={1}>🇬🇧 English</option>
                    <option value={2}>🇷🇺 Russian</option>
                  </select>
                </div>
              </div>

              <div className="grammar-form-group">
                <label>Qisqa tavsif <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Bu qoida haqida qisqa tushuntirish..."
                  value={grammarForm.description}
                  onChange={e => setGrammarForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>

              <div className="grammar-form-group">
                <label>
                  Batafsil tushuntirish (Markdown)
                  <span style={{ color: '#ef4444' }}> *</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginLeft: '8px' }}>
                    **qalin**, *kursiv*, `kod`, &gt; iqtibos, - ro'yxat
                  </span>
                </label>
                <textarea
                  className="form-control grammar-content-textarea"
                  placeholder={`### Tushuntirish\nBu qoida haqida batafsil ma'lumot...\n\n**Qanday yasaladi:**\n> Asosiy qoida...\n\n**Misollar:**\n- Birinchi misol\n- Ikkinchi misol`}
                  value={grammarForm.content}
                  onChange={e => setGrammarForm(f => ({ ...f, content: e.target.value }))}
                  rows={10}
                />
              </div>

              <div className="grammar-form-group">
                <label>Video URL (ixtiyoriy)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="https://youtube.com/..."
                  value={grammarForm.videoUrl}
                  onChange={e => setGrammarForm(f => ({ ...f, videoUrl: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
                <button className="btn btn-outline-light" onClick={() => setGrammarModalOpen(false)}>Bekor qilish</button>
                <button
                  className="btn btn-primary"
                  onClick={handleSaveGrammar}
                  disabled={savingGrammar || !grammarForm.name.trim() || !grammarForm.description.trim() || !grammarForm.content.trim()}
                >
                  {savingGrammar ? 'Saqlanmoqda...' : editingGrammar ? 'Saqlash' : "Qo'shish"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Grammar Markdown Preview Modal */}
      {grammarPreviewOpen && previewGrammar && (
        <div className="modal-overlay" onClick={() => setGrammarPreviewOpen(false)}>
          <div
            className="modal-content animate-fade-in"
            onClick={e => e.stopPropagation()}
            style={{ width: '660px', maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto' }}
          >
            <div className="modal-header">
              <div>
                <h2 style={{ margin: 0 }}>{previewGrammar.name}</h2>
                <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{previewGrammar.description}</p>
              </div>
              <button className="icon-btn" onClick={() => setGrammarPreviewOpen(false)}>✕</button>
            </div>
            <div className="modal-body markdown-body" style={{ marginTop: '20px', color: 'var(--text-primary)', lineHeight: '1.75' }}>
              <ReactMarkdown>{previewGrammar.content}</ReactMarkdown>
            </div>
          </div>
        </div>
      )}

      {/* Grant Subscription Modal */}
      {isGrantModalOpen && (
        <div className="modal-overlay" onClick={() => setIsGrantModalOpen(false)}>
          <div className="modal-content animate-fade-in" onClick={e => e.stopPropagation()} style={{ width: '560px', maxWidth: '92vw' }}>
            <div className="modal-header">
              <h2>👑 Foydalanuvchiga Obuna Berish</h2>
              <button className="icon-btn" onClick={() => setIsGrantModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body" style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '5px' }}>Foydalanuvchi tanlang <span style={{ color: '#ef4444' }}>*</span></label>
                <select
                  className="form-control"
                  value={grantUserId}
                  onChange={e => setGrantUserId(e.target.value ? Number(e.target.value) : '')}
                >
                  <option value="">-- Foydalanuvchini tanlang --</option>
                  {usersList.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} (ID: {u.id}{u.telegramId ? `, @${u.telegramId}` : ''})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '5px' }}>Tarif tanlang</label>
                <select
                  className="form-control"
                  value={grantPlanId}
                  onChange={e => setGrantPlanId(e.target.value)}
                >
                  {plansList.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.formattedPrice})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Muddat (kunlarda)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={grantDurationDays}
                    onChange={e => setGrantDurationDays(Number(e.target.value))}
                    min={1}
                    max={730}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '24px' }}>
                  <input
                    type="checkbox"
                    id="grantIsTrial"
                    checked={grantIsTrial}
                    onChange={e => setGrantIsTrial(e.target.checked)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                  <label htmlFor="grantIsTrial" style={{ cursor: 'pointer', fontWeight: 600 }}>
                    🎁 Bepul sinov statusi
                  </label>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '5px' }}>Izoh (ixtiyoriy)</label>
                <input
                  type="text"
                  className="form-control"
                  value={grantNotes}
                  onChange={e => setGrantNotes(e.target.value)}
                  placeholder="Masalan: Maxsus chegirma yoki sovg'a"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
                <button className="btn btn-outline-light" onClick={() => setIsGrantModalOpen(false)}>Bekor qilish</button>
                <button
                  className="btn btn-primary"
                  onClick={handleGrantSubscription}
                  disabled={grantingSub || !grantUserId}
                >
                  {grantingSub ? 'Faollashtirilmoqda...' : 'Obunani Faollashtirish'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Viewing Receipt Image Lightbox */}
      {viewingReceiptUrl && (
        <div className="modal-overlay" style={{ zIndex: 10000, background: 'rgba(0,0,0,0.85)' }} onClick={() => setViewingReceiptUrl(null)}>
          <div className="modal-content animate-fade-in" onClick={e => e.stopPropagation()} style={{ width: 'auto', maxWidth: '90vw', maxHeight: '90vh', background: 'transparent', border: 'none', padding: 0, textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
              <button className="icon-btn" style={{ background: '#ef4444', color: '#fff', borderRadius: '50%', width: '36px', height: '36px' }} onClick={() => setViewingReceiptUrl(null)}>✕</button>
            </div>
            <img
              src={viewingReceiptUrl}
              alt="Receipt full"
              style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: '14px', boxShadow: '0 20px 40px rgba(0,0,0,0.8)', border: '2px solid rgba(255,255,255,0.2)' }}
            />
          </div>
        </div>
      )}

      {/* Correct Amount & Approve Modal */}
      {correctingRequest && (
        <div className="modal-overlay" onClick={() => setCorrectingRequest(null)}>
          <div className="modal-content animate-fade-in" onClick={e => e.stopPropagation()} style={{ width: '520px', maxWidth: '92vw' }}>
            <div className="modal-header">
              <h2>✏️ Summani To'g'rilash va Tasdiqlash</h2>
              <button className="icon-btn" onClick={() => setCorrectingRequest(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ background: 'rgba(255,255,255,0.04)', padding: '12px 14px', borderRadius: '12px', fontSize: '13px' }}>
                <div>Foydalanuvchi: <strong>{correctingRequest.userFullName}</strong></div>
                <div>Tarif: <strong style={{ color: '#38bdf8' }}>{correctingRequest.planName}</strong></div>
                <div>Foydalanuvchi kiritgan summa: <strong style={{ color: '#f59e0b' }}>{Number(correctingRequest.amount).toLocaleString('uz-UZ')} so'm</strong></div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: '#e2e8f0', marginBottom: '6px' }}>
                  Chekdagi haqiqiy to'langan summa (so'm) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="number"
                  className="form-control"
                  value={correctedAmount}
                  onChange={e => setCorrectedAmount(Number(e.target.value))}
                  min={1000}
                  step={1000}
                />
                <span style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px', display: 'block' }}>
                  💡 Obuna muddati ushbu aniq summaga mutanosib ravishda minutlarigacha hisoblab qo'shiladi!
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px' }}>
                  Admin izohi (ixtiyoriy)
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={correctingNotes}
                  onChange={e => setCorrectingNotes(e.target.value)}
                  placeholder="Masalan: Chekda 40 000 so'm ko'ringanligi sababli to'g'irlandi"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
                <button className="btn btn-outline-light" onClick={() => setCorrectingRequest(null)}>Bekor qilish</button>
                <button
                  className="btn btn-primary"
                  style={{ background: '#10b981', borderColor: '#10b981' }}
                  disabled={actionLoading || !correctedAmount || correctedAmount < 1000}
                  onClick={() => handleApprovePayment(correctingRequest.id, correctedAmount, correctingNotes)}
                >
                  {actionLoading ? 'Tasdiqlanmoqda...' : '✅ To\'g\'irlab Tasdiqlash'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Plan Modal */}
      {editingPlan && (
        <div className="modal-overlay" onClick={() => setEditingPlan(null)}>
          <div className="modal-content animate-fade-in" onClick={e => e.stopPropagation()} style={{ width: '560px', maxWidth: '92vw' }}>
            <div className="modal-header">
              <h2>⚙️ Tarifni Tahrirlash: {editingPlan.name}</h2>
              <button className="icon-btn" onClick={() => setEditingPlan(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>Tarif Nomi</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingPlan.name}
                  onChange={e => setEditingPlan({ ...editingPlan, name: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>Oylik Narxi (so'm)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={editingPlan.monthlyPrice || editingPlan.price || 0}
                    onChange={e => setEditingPlan({ ...editingPlan, monthlyPrice: Number(e.target.value), price: Number(e.target.value) })}
                    min={0}
                    step={1000}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>Maksimal Guruhlar Soni</label>
                  <input
                    type="number"
                    className="form-control"
                    value={editingPlan.maxGroups || 0}
                    onChange={e => setEditingPlan({ ...editingPlan, maxGroups: Number(e.target.value) })}
                    min={0}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>Nishon (Badge)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editingPlan.badge || ''}
                    onChange={e => setEditingPlan({ ...editingPlan, badge: e.target.value })}
                    placeholder="Masalan: Tavsiya etiladi"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#cbd5e1', marginBottom: '4px' }}>Sinov muddati (kunlarda)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={editingPlan.trialDays || 0}
                    onChange={e => setEditingPlan({ ...editingPlan, trialDays: Number(e.target.value), hasTrial: Number(e.target.value) > 0 })}
                    min={0}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingTop: '8px' }}>
                <input
                  type="checkbox"
                  id="planHasTrial"
                  checked={editingPlan.hasTrial || false}
                  onChange={e => setEditingPlan({ ...editingPlan, hasTrial: e.target.checked })}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <label htmlFor="planHasTrial" style={{ cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
                  🎁 Ushbu tarifda bepul sinov muddati mavjud
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
                <button className="btn btn-outline-light" onClick={() => setEditingPlan(null)}>Bekor qilish</button>
                <button
                  className="btn btn-primary"
                  disabled={savingPlan}
                  onClick={handleSavePlan}
                >
                  {savingPlan ? 'Saqlanmoqda...' : '💾 Tarifni Saqlash'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Broadcast Confirmation Modal */}
      {showBroadcastConfirm && (
        <div className="modal-overlay" onClick={() => setShowBroadcastConfirm(false)}>
          <div className="modal-content animate-fade-in" onClick={e => e.stopPropagation()} style={{ width: '500px', maxWidth: '92vw' }}>
            <div className="modal-header">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle color="#f59e0b" size={24} />
                <span>Reklama Tarqatishni Tasdiqlash</span>
              </h2>
              <button className="icon-btn" onClick={() => setShowBroadcastConfirm(false)}>✕</button>
            </div>
            <div className="modal-body" style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: '12px', padding: '14px', fontSize: '13px', color: '#fcd34d', lineHeight: 1.5 }}>
                ⚠️ <b>Diqqat:</b> Ushbu xabar Telegram orqali tanlangan auditoriyadagi barcha foydalanuvchilarning shaxsiy xabarnomasiga (bot orqali) to'g'ridan-to'g'ri yuboriladi.
              </div>

              <div style={{ background: 'rgba(255,255,255,0.04)', padding: '12px 16px', borderRadius: '12px', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#94a3b8' }}>Tanlangan auditoriya:</span>
                  <strong style={{ color: '#38bdf8', textTransform: 'uppercase' }}>
                    {broadcastTarget === 'all'
                      ? '🌐 Barcha Telegram foydalanuvchilari'
                      : broadcastTarget === 'free'
                      ? '🎁 Obunasiz (Bepul)'
                      : broadcastTarget === 'students'
                      ? '🎓 Talabalar'
                      : broadcastTarget === 'teachers'
                      ? '👨‍🏫 O\'qituvchilar'
                      : '⭐ Faol Premium'}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#94a3b8' }}>Qabul qiluvchilar soni:</span>
                  <strong style={{ color: '#22c55e', fontSize: '1.1rem' }}>
                    {broadcastTarget === 'all'
                      ? (broadcastStats?.telegramUsers ?? 0)
                      : broadcastTarget === 'free'
                      ? (broadcastStats?.freeUsers ?? 0)
                      : broadcastTarget === 'students'
                      ? (broadcastStats?.students ?? 0)
                      : broadcastTarget === 'teachers'
                      ? (broadcastStats?.teachers ?? 0)
                      : (broadcastStats?.premiumUsers ?? 0)} ta foydalanuvchi
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Banner rasmi:</span>
                  <span>{broadcastPhotoUrl ? '✅ Mavjud' : '❌ Yo\'q (Faqat matn)'}</span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
                <button className="btn btn-outline-light" onClick={() => setShowBroadcastConfirm(false)}>
                  Bekor qilish
                </button>
                <button
                  className="btn btn-primary"
                  style={{ background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)', fontWeight: 800 }}
                  onClick={handleSendBroadcast}
                >
                  Ha, Tarqatishni Boshlash 🚀
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Broadcast In-Progress Overlay Modal */}
      {isSendingBroadcast && (
        <div className="modal-overlay" style={{ zIndex: 99999, background: 'rgba(0,0,0,0.85)' }}>
          <div className="modal-content animate-fade-in" style={{ width: '420px', textAlign: 'center', padding: '36px 24px' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🚀</div>
            <h3 style={{ margin: '0 0 10px 0', color: '#fff' }}>Xabarlar Tarqatilmoqda...</h3>
            <p style={{ color: '#94a3b8', fontSize: '13px', lineHeight: 1.5 }}>
              {broadcastProgress || 'Telegram API orqali foydalanuvchilarga xabarlar yetkazilmoqda. Iltimos sahifani yopmang.'}
            </p>
            <div style={{ marginTop: '20px' }}>
              <div style={{ height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: '100%', background: '#38bdf8', borderRadius: '2px', animation: 'fadeIn 1s infinite alternate' }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Archive JSON Viewer Modal */}
      {selectedArchiveJson && (
        <div className="modal-overlay" onClick={() => setSelectedArchiveJson(null)}>
          <div className="modal-content animate-fade-in" onClick={e => e.stopPropagation()} style={{ width: '700px', maxWidth: '94vw', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <h2>🗄️ Arxivlangan Ma'lumot Snapshot (JSON)</h2>
              <button className="icon-btn" onClick={() => setSelectedArchiveJson(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ marginTop: '16px', flex: 1, overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
                <button
                  className="btn btn-outline-light"
                  style={{ padding: '4px 10px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                  onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(selectedArchiveJson, null, 2));
                    alert("JSON nusxalandi!");
                  }}
                >
                  <Copy size={12} /> Nusxa olish
                </button>
              </div>
              <pre style={{
                background: '#090d16',
                color: '#38bdf8',
                padding: '16px',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.1)',
                fontSize: '12px',
                fontFamily: 'monospace',
                overflowX: 'auto',
                maxHeight: '480px',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxWidth: '100%',
                boxSizing: 'border-box'
              }}>
                {typeof selectedArchiveJson === 'string' ? selectedArchiveJson : JSON.stringify(selectedArchiveJson, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* 🛑 BLOCK USER MODAL                                        */}
      {/* ========================================================== */}
      {blockingUser && (
        <div className="modal-overlay" onClick={() => !submittingBlock && setBlockingUser(null)}>
          <div className="modal-content animate-fade-in admin-danger-modal" onClick={e => e.stopPropagation()} style={{ width: '520px', maxWidth: '92vw' }}>
            <div className="modal-header">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#f87171' }}>
                <Ban size={22} color="#ef4444" />
                <span>Foydalanuvchini Bloklash</span>
              </h2>
              <button className="icon-btn" disabled={submittingBlock} onClick={() => setBlockingUser(null)}>✕</button>
            </div>

            <div className="modal-body" style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="admin-target-user-summary">
                <div className="summary-avatar">
                  {(blockingUser.fullName || 'U').trim().slice(0, 2).toUpperCase()}
                </div>
                <div className="summary-info">
                  <strong>{blockingUser.fullName || 'Nomsiz a\'zo'}</strong>
                  <div className="summary-meta">
                    <span>ID: #{blockingUser.id}</span>
                    {blockingUser.telegramId && <span>TG: {blockingUser.telegramId}</span>}
                    {blockingUser.username && <span>@{blockingUser.username}</span>}
                    <span className="summary-role">{blockingUser.role === 'Teacher' ? '👨‍🏫 Ustoz' : '🎓 Talaba'}</span>
                  </div>
                </div>
              </div>

              <div className="admin-modal-callout warning">
                ⚠️ <b>Eslatma:</b> Foydalanuvchi bloklanganida tizimga kirish, topshiriq topshirish yoki Telegram botdan foydalanish huquqi darhol to'xtatiladi.
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: '#e2e8f0', marginBottom: '6px' }}>
                  Bloklash sababi <span style={{ color: '#ef4444' }}>* (majburiy)</span>
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Masalan: Tizim qoidalarini buzgani yoki noo'rin kontent yuborgani uchun..."
                  value={blockReason}
                  onChange={e => setBlockReason(e.target.value)}
                  disabled={submittingBlock}
                  style={{ width: '100%', resize: 'vertical' }}
                />
                <span style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px', display: 'block' }}>
                  Ushbu sabab foydalanuvchiga web ilovada va Telegram botda ko'rsatiladi.
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: '10px' }}>
                <input
                  type="checkbox"
                  id="notifyTelegramCheckbox"
                  checked={blockNotifyTelegram}
                  onChange={e => setBlockNotifyTelegram(e.target.checked)}
                  disabled={submittingBlock}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <label htmlFor="notifyTelegramCheckbox" style={{ fontSize: '13px', color: '#cbd5e1', cursor: 'pointer', margin: 0 }}>
                  Foydalanuvchiga Telegram bot orqali bloklanganligi haqida xabar yuborish
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn-outline-light"
                  disabled={submittingBlock}
                  onClick={() => setBlockingUser(null)}
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ background: '#dc2626', borderColor: '#b91c1c', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}
                  disabled={submittingBlock || !blockReason.trim() || blockReason.trim().length < 3}
                  onClick={handleBlockUser}
                >
                  {submittingBlock ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Bloklanmoqda...</span>
                    </>
                  ) : (
                    <>
                      <Ban size={16} />
                      <span>Foydalanuvchini Bloklash</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* 🔓 UNBLOCK USER MODAL                                      */}
      {/* ========================================================== */}
      {unblockingUser && (
        <div className="modal-overlay" onClick={() => !submittingUnblock && setUnblockingUser(null)}>
          <div className="modal-content animate-fade-in" onClick={e => e.stopPropagation()} style={{ width: '480px', maxWidth: '92vw' }}>
            <div className="modal-header">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#34d399' }}>
                <Unlock size={22} color="#10b981" />
                <span>Blokdan Chiqarish</span>
              </h2>
              <button className="icon-btn" disabled={submittingUnblock} onClick={() => setUnblockingUser(null)}>✕</button>
            </div>

            <div className="modal-body" style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="admin-target-user-summary">
                <div className="summary-avatar">
                  {(unblockingUser.fullName || 'U').trim().slice(0, 2).toUpperCase()}
                </div>
                <div className="summary-info">
                  <strong>{unblockingUser.fullName || 'Nomsiz a\'zo'}</strong>
                  <div className="summary-meta">
                    <span>ID: #{unblockingUser.id}</span>
                    {unblockingUser.telegramId && <span>TG: {unblockingUser.telegramId}</span>}
                  </div>
                </div>
              </div>

              {unblockingUser.blockReason && (
                <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '10px 14px', borderRadius: '10px', fontSize: '13px' }}>
                  <span style={{ color: '#fca5a5', fontWeight: 700 }}>Avvalgi blok sababi:</span>
                  <p style={{ color: '#fecaca', margin: '4px 0 0' }}>"{unblockingUser.blockReason}"</p>
                </div>
              )}

              <p style={{ fontSize: '13.5px', color: '#94a3b8', lineHeight: 1.6, margin: 0 }}>
                Foydalanuvchi blokdan chiqarilsa, u yana platforma va botdan to'liq foydalanishi mumkin bo'ladi.
              </p>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn-outline-light"
                  disabled={submittingUnblock}
                  onClick={() => setUnblockingUser(null)}
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ background: '#10b981', borderColor: '#059669', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}
                  disabled={submittingUnblock}
                  onClick={handleUnblockUser}
                >
                  {submittingUnblock ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Ochilmoqda...</span>
                    </>
                  ) : (
                    <>
                      <Unlock size={16} />
                      <span>Blokdan Chiqarish</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* 🗑 TWO-STEP PERMANENT DELETE MODAL                         */}
      {/* ========================================================== */}
      {deletingUser && (
        <div className="modal-overlay" onClick={() => !submittingDelete && setDeletingUser(null)}>
          <div className="modal-content animate-fade-in admin-extreme-danger-modal" onClick={e => e.stopPropagation()} style={{ width: '560px', maxWidth: '94vw' }}>
            {deleteStep === 1 ? (
              <>
                {/* STEP 1: WARNING AND OVERVIEW */}
                <div className="modal-header">
                  <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#f87171' }}>
                    <AlertTriangle size={24} color="#ef4444" />
                    <span>1-BOSQICH: Butunlay O'chirish Ogohlantirishi</span>
                  </h2>
                  <button className="icon-btn" disabled={submittingDelete} onClick={() => setDeletingUser(null)}>✕</button>
                </div>

                <div className="modal-body" style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="admin-target-user-summary danger">
                    <div className="summary-avatar danger">
                      {(deletingUser.fullName || 'U').trim().slice(0, 2).toUpperCase()}
                    </div>
                    <div className="summary-info">
                      <strong style={{ fontSize: '1.05rem', color: '#fff' }}>{deletingUser.fullName || 'Nomsiz a\'zo'}</strong>
                      <div className="summary-meta">
                        <span>ID: #{deletingUser.id}</span>
                        {deletingUser.telegramId && <span>TG: {deletingUser.telegramId}</span>}
                        <span className="summary-role danger">
                          {deletingUser.role === 'Teacher' ? "👨‍🏫 O'qituvchi" : "🎓 Talaba"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="admin-delete-alert-box step1">
                    <div className="alert-head">
                      <AlertOctagon size={20} />
                      <strong>DIQQAT! BU AMALNI ORTGA QAYTARIB BO'LMAYDI!</strong>
                    </div>
                    <p style={{ margin: '8px 0 10px', fontSize: '13px', lineHeight: 1.6 }}>
                      Ushbu foydalanuvchini o'chirganingizda unga tegishli barcha ma'lumotlar bazadan butunlay yo'q qilinadi:
                    </p>
                    <ul className="admin-delete-impact-list">
                      <li>Shaxsiy profili, Telegram ulanishi va hisob balansi</li>
                      {deletingUser.role === 'Teacher' && (
                        <>
                          <li>Ustozga tegishli barcha Telegram guruhlari va a'zoliklari</li>
                          <li>Tuzilgan barcha dars vazifalari va audio/video topshiriqlar</li>
                          <li>Shaxsiy maxsus lug'atlar to'plami va so'zlar bazasi</li>
                        </>
                      )}
                      <li>O'quvchilar yuborgan barcha audio, video va test javoblari</li>
                      <li>To'lov cheklari, obuna jurnallari va tizim xabarnomalari</li>
                    </ul>
                  </div>

                  <p style={{ color: '#cbd5e1', fontSize: '13.5px', margin: 0, fontWeight: 600 }}>
                    Haqiqatan ham ushbu foydalanuvchini o'chirish bo'yicha 2-bosqichga (yakuniy tasdiqqa) o'tmoqchimisiz?
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
                    <span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: 700 }}>
                      Bosqich 1 / 2
                    </span>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        className="btn btn-outline-light"
                        onClick={() => setDeletingUser(null)}
                      >
                        Bekor qilish
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ background: '#dc2626', borderColor: '#b91c1c', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}
                        onClick={() => {
                          setDeleteStep(2);
                          setDeleteConfirmText('');
                        }}
                      >
                        <span>Tushundim, 2-bosqichga o'tish</span>
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* STEP 2: STRICT FINAL CONFIRMATION */}
                <div className="modal-header">
                  <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#ef4444' }}>
                    <ShieldAlert size={24} color="#ef4444" />
                    <span>2-BOSQICH: Yakuniy Tasdiq (Mutlaq O'chirish)</span>
                  </h2>
                  <button className="icon-btn" disabled={submittingDelete} onClick={() => setDeletingUser(null)}>✕</button>
                </div>

                <div className="modal-body" style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="admin-delete-alert-box step2">
                    <div className="alert-head">
                      <Trash2 size={20} />
                      <strong>SO'NGGI OGOHLANTIRISH</strong>
                    </div>
                    <p style={{ margin: '6px 0 0', fontSize: '13px', lineHeight: 1.5 }}>
                      Siz <strong>"{deletingUser.fullName}"</strong> hisobini butunlay o'chirish arafasidasiz.
                      Tasodifiy o'chirib yuborishning oldini olish uchun pastdagi maydonga katta harflar bilan
                      <code style={{ background: 'rgba(0,0,0,0.4)', padding: '2px 8px', borderRadius: '4px', margin: '0 4px', color: '#fca5a5', fontWeight: 900 }}>O'CHIRISH</code>
                      deb yozishingiz shart.
                    </p>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: '#f87171', marginBottom: '8px' }}>
                      Tasdiqlash so'zini kiriting:
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="O'CHIRISH"
                      value={deleteConfirmText}
                      onChange={e => setDeleteConfirmText(e.target.value)}
                      disabled={submittingDelete}
                      autoFocus
                      style={{
                        fontSize: '16px',
                        fontWeight: 900,
                        letterSpacing: '1px',
                        borderColor: deleteConfirmText.trim() === "O'CHIRISH" ? '#ef4444' : 'rgba(255,255,255,0.2)',
                        background: deleteConfirmText.trim() === "O'CHIRISH" ? 'rgba(239, 68, 68, 0.1)' : undefined
                      }}
                    />
                    {deleteConfirmText.trim() !== "O'CHIRISH" && (
                      <span style={{ fontSize: '12px', color: '#f87171', marginTop: '6px', display: 'block' }}>
                        * "O'CHIRISH" so'zi to'liq va bosh harflarda kiritilmaguncha tugma faollashmaydi.
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
                    <button
                      type="button"
                      className="btn btn-outline-light"
                      disabled={submittingDelete}
                      onClick={() => setDeleteStep(1)}
                    >
                      ← 1-bosqichga qaytish
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{
                        background: deleteConfirmText.trim() === "O'CHIRISH" ? '#b91c1c' : '#4b5563',
                        borderColor: deleteConfirmText.trim() === "O'CHIRISH" ? '#991b1b' : '#374151',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontWeight: 900,
                        cursor: deleteConfirmText.trim() === "O'CHIRISH" ? 'pointer' : 'not-allowed',
                        boxShadow: deleteConfirmText.trim() === "O'CHIRISH" ? '0 0 20px rgba(239, 68, 68, 0.4)' : 'none'
                      }}
                      disabled={submittingDelete || deleteConfirmText.trim() !== "O'CHIRISH"}
                      onClick={handleDeleteUser}
                    >
                      {submittingDelete ? (
                        <>
                          <RefreshCw size={16} className="animate-spin" />
                          <span>Butunlay o'chirilmoqda...</span>
                        </>
                      ) : (
                        <>
                          <Trash2 size={16} />
                          <span>HA, BUTUNLAY O'CHIRILSIN</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* 🚀 FIXED BOTTOM NAVIGATION DOCKED BAR                      */}
      {/* ========================================================== */}
      <nav className="admin-bottom-nav">
        <div className="admin-bottom-nav-inner">
          <button
            type="button"
            className={`admin-bottom-nav-item ${activeTab === 'broadcast' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('broadcast');
              fetchBroadcastStats();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Telegram Reklama & Broadcast"
          >
            <div className="admin-nav-item-icon-wrap">
              <Megaphone size={20} />
              <span className="admin-nav-ad-pill">PROMO</span>
            </div>
            <span className="admin-nav-item-text">Reklama</span>
          </button>

          <button
            type="button"
            className={`admin-bottom-nav-item ${activeTab === 'subscriptions' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('subscriptions');
              fetchSubscriptions();
              fetchPaymentRequests();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Tariflar & To'lov Cheklari"
          >
            <div className="admin-nav-item-icon-wrap">
              <CreditCard size={20} />
              {paymentRequests.filter(r => r.status === 'Pending').length > 0 && (
                <span className="admin-nav-badge-count">
                  {paymentRequests.filter(r => r.status === 'Pending').length}
                </span>
              )}
            </div>
            <span className="admin-nav-item-text">Tariflar</span>
          </button>

          <button
            type="button"
            className={`admin-bottom-nav-item ${activeTab === 'media' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('media');
              fetchMedia();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Kinolar & Seriallar"
          >
            <div className="admin-nav-item-icon-wrap">
              <Film size={20} />
              <span className="admin-nav-stat-sub">{mediaList.length}</span>
            </div>
            <span className="admin-nav-item-text">Kinolar</span>
          </button>

          <button
            type="button"
            className={`admin-bottom-nav-item ${activeTab === 'categories' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('categories');
              fetchCategories();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Janrlar"
          >
            <div className="admin-nav-item-icon-wrap">
              <FolderTree size={20} />
            </div>
            <span className="admin-nav-item-text">Janrlar</span>
          </button>

          <button
            type="button"
            className={`admin-bottom-nav-item ${activeTab === 'grammar' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('grammar');
              fetchGrammar();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Grammatika"
          >
            <div className="admin-nav-item-icon-wrap">
              <BookOpen size={20} />
            </div>
            <span className="admin-nav-item-text">Grammatika</span>
          </button>

          <button
            type="button"
            className={`admin-bottom-nav-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('users');
              fetchUsers();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Foydalanuvchilar"
          >
            <div className="admin-nav-item-icon-wrap">
              <Users size={20} />
              <span className="admin-nav-stat-sub">{broadcastStats?.totalUsers ?? usersList.length}</span>
            </div>
            <span className="admin-nav-item-text">A'zolar</span>
          </button>

          <button
            type="button"
            className={`admin-bottom-nav-item ${activeTab === 'archives' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('archives');
              fetchArchives();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Arxivlar"
          >
            <div className="admin-nav-item-icon-wrap">
              <Archive size={20} />
            </div>
            <span className="admin-nav-item-text">Arxiv</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default AdminPage;
