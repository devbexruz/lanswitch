import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { 
  Video, Image, Send, Megaphone, CheckCircle2, 
  AlertTriangle, Upload, Eye, RefreshCw, X, Sparkles,
  Bold, Italic, Check
} from 'lucide-react';

interface PublishMediaModalProps {
  media: any;
  onClose: () => void;
  onPublished: (updatedMedia: any) => void;
}

const PublishMediaModal: React.FC<PublishMediaModalProps> = ({ media, onClose, onPublished }) => {
  const isInitiallyPublished = media.isPublished !== false;
  
  // State for Advertising / Telegram Broadcast
  const [sendTelegramPromo, setSendTelegramPromo] = useState<boolean>(true);
  const [broadcastTarget, setBroadcastTarget] = useState<'all' | 'free' | 'students' | 'premium'>('all');
  const [broadcastStats, setBroadcastStats] = useState<any>(null);
  const [, setLoadingStats] = useState(false);

  // Media attachment type: 'video' (Trailer) or 'photo' (Thumbnail/Poster)
  const [mediaAttachmentType, setMediaAttachmentType] = useState<'video' | 'photo'>('video');
  const [trailerVideoUrl, setTrailerVideoUrl] = useState<string>('');
  const [posterPhotoUrl, setPosterPhotoUrl] = useState<string>(media.thumbnailUrl || '');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Message HTML template
  const defaultMessage = `🎬 <b>YANGI FILM: ${media.title.toUpperCase()}</b>

${media.description || "Ingliz tilidagi qiziqarli film va interaktiv subtitrlar bilan tanishing!"}

📌 <b>Daraja:</b> ${media.level || 'Barchaga mos'}
🎞 <b>Format:</b> ${media.isFilm ? 'To\'liq metrajli film' : 'Ko\'p qismli serial'}
${media.durationalMinutes ? `⏱ <b>Davomiyligi:</b> ${media.durationalMinutes} daqiqa\n` : ''}
<i>Hozir tomosha qiling, yangi so'zlarni interaktiv subtitrlar orqali o'rganing va AI tahlilidan foydalaning!</i>`;

  const [messageHtml, setMessageHtml] = useState<string>(defaultMessage);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Execution states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoadingStats(true);
    try {
      const res = await fetch('/api/notification/admin/broadcast/stats');
      if (res.ok) {
        setBroadcastStats(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStats(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 150 * 1024 * 1024) {
      alert("Video hajmi 150 MB dan oshmasligi kerak!");
      return;
    }

    setUploadingVideo(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload/video', {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        setTrailerVideoUrl(data.url);
        setMediaAttachmentType('video');
      } else {
        const errText = await res.text();
        alert(`Video yuklashda xatolik: ${errText || 'Fayl qabul qilinmadi'}`);
      }
    } catch (err) {
      console.error(err);
      alert("Tarmoq xatosi (Video yuklash)");
    } finally {
      setUploadingVideo(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload/image', {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        setPosterPhotoUrl(data.url);
        setMediaAttachmentType('photo');
      } else {
        alert("Rasm yuklashda xatolik yuz berdi");
      }
    } catch (err) {
      console.error(err);
      alert("Tarmoq xatosi (Rasm yuklash)");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const insertTag = (openTag: string, closeTag: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = messageHtml;
    const selected = text.substring(start, end);
    const replacement = `${openTag}${selected || 'matn'}${closeTag}`;
    const nextText = text.substring(0, start) + replacement + text.substring(end);
    setMessageHtml(nextText);
    setTimeout(() => {
      textarea.focus();
      const nextPos = selected ? start + replacement.length : start + openTag.length;
      textarea.setSelectionRange(nextPos, selected ? nextPos : nextPos + 4);
    }, 10);
  };

  const handleTestBroadcast = async () => {
    if (!messageHtml.trim()) {
      alert("Xabar matnini kiriting!");
      return;
    }

    setIsTesting(true);
    setTestResult(null);

    const payload = {
      messageHtml,
      photoUrl: mediaAttachmentType === 'photo' && posterPhotoUrl ? posterPhotoUrl : null,
      videoUrl: mediaAttachmentType === 'video' && trailerVideoUrl ? trailerVideoUrl : null,
      mediaId: media.id
    };

    try {
      const res = await fetch('/api/notification/admin/broadcast/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setTestResult({ success: true, message: data.message || "Test xabari Telegramingizga yuborildi!" });
      } else {
        setTestResult({ success: false, message: data.message || "Xatolik yuz berdi" });
      }
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || "Tarmoq xatosi" });
    } finally {
      setIsTesting(false);
    }
  };

  const handlePublishAndSubmit = async (publishOnly: boolean = false) => {
    setIsSubmitting(true);
    try {
      // 1. Publish media on the backend
      const pubRes = await fetch(`/api/media/${media.id}/publish`, {
        method: 'POST'
      });
      if (!pubRes.ok) {
        throw new Error("Kinoni tizimda e'lon qilishda xatolik yuz berdi!");
      }

      // 2. If promo is checked and not publishOnly, send Telegram broadcast
      if (sendTelegramPromo && !publishOnly) {
        const broadcastPayload = {
          target: broadcastTarget,
          messageHtml,
          photoUrl: mediaAttachmentType === 'photo' && posterPhotoUrl ? posterPhotoUrl : null,
          videoUrl: mediaAttachmentType === 'video' && trailerVideoUrl ? trailerVideoUrl : null,
          mediaId: media.id,
          alsoSendInApp: true,
          inAppTitle: `🎬 Yangi film: ${media.title}`
        };

        const promoRes = await fetch('/api/notification/admin/broadcast/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(broadcastPayload)
        });

        if (!promoRes.ok) {
          const promoErr = await promoRes.json();
          alert(`Kino tizimga yuklandi, biroq reklamani tarqatishda xatolik: ${promoErr.message || 'Noma\'lum xato'}`);
        } else {
          const promoData = await promoRes.json();
          alert(`🎉 Muvaffaqiyatli!\n\n1. Kino tizimga yuklandi va o'quvchilarga ko'rinadi.\n2. ${promoData.message || 'Telegram reklama muvaffaqiyatli tarqatildi!'}`);
        }
      } else {
        alert("✅ Kino muvaffaqiyatli tizimga yuklandi va o'quvchilarga ko'rinadigan bo'ldi!");
      }

      onPublished({ ...media, isPublished: true });
      onClose();
    } catch (err: any) {
      alert(`Xatolik: ${err.message || 'Kutilmagan xatolik'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUnpublish = async () => {
    if (!window.confirm("Rostdan ham ushbu kinoni tizimdan yashirmoqchimisiz (qoralama holatiga o'tkazish)?")) {
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/media/${media.id}/unpublish`, {
        method: 'POST'
      });
      if (res.ok) {
        alert("Kino tizimdan yashirildi (qoralama).");
        onPublished({ ...media, isPublished: false });
        onClose();
      } else {
        alert("Xatolik yuz berdi");
      }
    } catch (err) {
      console.error(err);
      alert("Tarmoq xatosi");
    } finally {
      setIsSubmitting(false);
    }
  };

  return ReactDOM.createPortal(
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 100000 }}>
      <div 
        className="modal-content animate-fade-in" 
        onClick={e => e.stopPropagation()} 
        style={{ 
          width: '840px', 
          maxWidth: '95vw', 
          maxHeight: '92vh', 
          display: 'flex', 
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
          background: 'linear-gradient(180deg, #0f172a 0%, #090d16 100%)',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
        }}
      >
        {/* Modal Header */}
        <div style={{
          padding: '18px 24px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'rgba(255, 255, 255, 0.02)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)'
            }}>
              <Megaphone size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#fff', fontWeight: 800 }}>
                🚀 Tizimga Yuklash & Reklama Qilish
              </h3>
              <p style={{ margin: '3px 0 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                Kinoni katalogda barchaga e'lon qiling va Telegram orqali reklama yuboring
              </p>
            </div>
          </div>
          <button 
            type="button"
            className="icon-btn" 
            onClick={onClose}
            style={{ color: '#94a3b8', padding: '8px' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
          {/* Media Info Strip */}
          <div style={{
            display: 'flex',
            gap: '16px',
            alignItems: 'center',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '14px',
            padding: '14px',
            marginBottom: '20px'
          }}>
            <img 
              src={media.thumbnailUrl || "https://ui-avatars.com/api/?name=Media"} 
              alt={media.title}
              style={{
                width: '70px',
                height: '95px',
                objectFit: 'cover',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.1)'
              }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: '#38bdf8', fontWeight: 700 }}>#{media.id}</span>
                <span className={`admin-media-type-badge ${media.isFilm ? 'badge-film' : 'badge-serial'}`} style={{ position: 'static' }}>
                  {media.isFilm ? '🎬 KINO' : '📺 SERIAL'}
                </span>
                <span style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: '6px', color: '#e2e8f0' }}>
                  {media.level || 'A1'}
                </span>
                {isInitiallyPublished ? (
                  <span style={{ fontSize: '0.75rem', background: 'rgba(34, 197, 94, 0.15)', color: '#4ade80', padding: '2px 8px', borderRadius: '6px', fontWeight: 700 }}>
                    🟢 Tizimda faol
                  </span>
                ) : (
                  <span style={{ fontSize: '0.75rem', background: 'rgba(234, 179, 8, 0.15)', color: '#facc15', padding: '2px 8px', borderRadius: '6px', fontWeight: 700 }}>
                    📝 Qoralama (Hozircha yashirin)
                  </span>
                )}
              </div>
              <h4 style={{ margin: '0 0 6px 0', fontSize: '1.1rem', color: '#fff' }}>
                {media.title}
              </h4>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.4, maxHeight: '38px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {media.description || "Tavsif mavjud emas"}
              </p>
            </div>
          </div>

          {/* Step 1: System Catalog Notice */}
          <div style={{
            background: 'rgba(56, 189, 248, 0.08)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '12px',
            padding: '12px 16px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <CheckCircle2 size={22} color="#38bdf8" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.85rem', color: '#bae6fd' }}>
              <strong>Tizimga yuklash kafolati:</strong> Ushbu amal tasdiqlangach, film platforma katalogida barcha talabalar uchun ko'rinadigan bo'ladi.
            </div>
          </div>

          {/* Step 2: Promotion Checkbox (Tick) */}
          <div style={{
            background: sendTelegramPromo ? 'rgba(37, 99, 235, 0.1)' : 'rgba(255, 255, 255, 0.02)',
            border: sendTelegramPromo ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '14px',
            padding: '16px',
            marginBottom: '20px',
            transition: 'all 0.2s ease'
          }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', margin: 0 }}>
              <input
                type="checkbox"
                checked={sendTelegramPromo}
                onChange={e => setSendTelegramPromo(e.target.checked)}
                style={{ width: '22px', height: '22px', accentColor: '#2563eb', cursor: 'pointer' }}
              />
              <div>
                <span style={{ fontSize: '1rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📢 Telegram orqali reklama / e'lon yuborish</span>
                  <span style={{ fontSize: '0.72rem', background: '#3b82f6', color: '#fff', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                    TAVSIYA ETILADI
                  </span>
                </span>
                <span style={{ fontSize: '0.82rem', color: '#94a3b8', display: 'block', marginTop: '2px' }}>
                  Telegram bot foydalanuvchilariga video treyler yoki poster bilan birga to'g'ridan-to'g'ri ko'rish tugmasini yuboradi
                </span>
              </div>
            </label>
          </div>

          {/* Promotional Settings - Only shown if checkbox is ticked */}
          {sendTelegramPromo && (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Audience Selector */}
              <div>
                <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 800, color: '#cbd5e1', marginBottom: '8px' }}>
                  🎯 Qaysi Auditoriyaga yuborilsin?
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                  <div
                    className={`audience-card ${broadcastTarget === 'all' ? 'active' : ''}`}
                    onClick={() => setBroadcastTarget('all')}
                    style={{ padding: '10px 12px' }}
                  >
                    <div className="audience-card-title" style={{ fontSize: '0.85rem' }}>
                      <span>👥 Barchaga</span>
                    </div>
                    <div className="audience-card-count" style={{ fontSize: '1.1rem' }}>
                      {broadcastStats?.telegramUsers ?? 0}
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '4px' }}>ta</span>
                    </div>
                  </div>

                  <div
                    className={`audience-card ${broadcastTarget === 'free' ? 'active' : ''}`}
                    onClick={() => setBroadcastTarget('free')}
                    style={{ padding: '10px 12px' }}
                  >
                    <div className="audience-card-title" style={{ fontSize: '0.85rem' }}>
                      <span>🎁 Obunasizlar (Bepul)</span>
                    </div>
                    <div className="audience-card-count" style={{ fontSize: '1.1rem' }}>
                      {broadcastStats?.freeUsers ?? 0}
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '4px' }}>ta</span>
                    </div>
                  </div>

                  <div
                    className={`audience-card ${broadcastTarget === 'students' ? 'active' : ''}`}
                    onClick={() => setBroadcastTarget('students')}
                    style={{ padding: '10px 12px' }}
                  >
                    <div className="audience-card-title" style={{ fontSize: '0.85rem' }}>
                      <span>🎓 Talabalar</span>
                    </div>
                    <div className="audience-card-count" style={{ fontSize: '1.1rem' }}>
                      {broadcastStats?.students ?? 0}
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '4px' }}>ta</span>
                    </div>
                  </div>

                  <div
                    className={`audience-card ${broadcastTarget === 'premium' ? 'active' : ''}`}
                    onClick={() => setBroadcastTarget('premium')}
                    style={{ padding: '10px 12px' }}
                  >
                    <div className="audience-card-title" style={{ fontSize: '0.85rem' }}>
                      <span>⭐ Faol Premium</span>
                    </div>
                    <div className="audience-card-count" style={{ fontSize: '1.1rem' }}>
                      {broadcastStats?.premiumUsers ?? 0}
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '4px' }}>ta</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Media Attachment Type: Video Trailer vs Poster */}
              <div style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '16px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                  <label style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>🎞️ Xabar Media Turi:</span>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 400 }}>
                      (Treyler video yoki rasm poster)
                    </span>
                  </label>

                  <div style={{ display: 'flex', gap: '6px', background: 'rgba(255, 255, 255, 0.05)', padding: '4px', borderRadius: '10px' }}>
                    <button
                      type="button"
                      className={`btn-filter-tab ${mediaAttachmentType === 'video' ? 'active' : ''}`}
                      onClick={() => setMediaAttachmentType('video')}
                      style={{
                        padding: '6px 14px',
                        fontSize: '12.5px',
                        borderRadius: '8px',
                        border: 'none',
                        cursor: 'pointer',
                        background: mediaAttachmentType === 'video' ? '#2563eb' : 'transparent',
                        color: '#fff',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Video size={14} />
                      <span>🎬 Video Treyler</span>
                    </button>
                    <button
                      type="button"
                      className={`btn-filter-tab ${mediaAttachmentType === 'photo' ? 'active' : ''}`}
                      onClick={() => setMediaAttachmentType('photo')}
                      style={{
                        padding: '6px 14px',
                        fontSize: '12.5px',
                        borderRadius: '8px',
                        border: 'none',
                        cursor: 'pointer',
                        background: mediaAttachmentType === 'photo' ? '#2563eb' : 'transparent',
                        color: '#fff',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Image size={14} />
                      <span>🖼️ Thumbnail Poster</span>
                    </button>
                  </div>
                </div>

                {/* Video Trailer Options */}
                {mediaAttachmentType === 'video' && (
                  <div className="animate-fade-in">
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap' }}>
                      <label 
                        className="btn btn-outline-light"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 16px',
                          fontSize: '13px',
                          fontWeight: 700,
                          cursor: uploadingVideo ? 'not-allowed' : 'pointer',
                          background: 'rgba(56, 189, 248, 0.1)',
                          borderColor: 'rgba(56, 189, 248, 0.3)',
                          color: '#38bdf8'
                        }}
                      >
                        {uploadingVideo ? (
                          <>
                            <RefreshCw size={15} className="animate-spin" />
                            <span>Treyler yuklanmoqda...</span>
                          </>
                        ) : (
                          <>
                            <Upload size={15} />
                            <span>📁 Qurilmadan Treyler Video Yuklash (.mp4)</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="video/mp4,video/quicktime,video/webm,video/x-matroska"
                          style={{ display: 'none' }}
                          disabled={uploadingVideo}
                          onChange={handleVideoUpload}
                        />
                      </label>

                      {trailerVideoUrl && (
                        <button
                          type="button"
                          className="btn btn-outline-light"
                          style={{ padding: '6px 12px', fontSize: '12px', color: '#f87171' }}
                          onClick={() => setTrailerVideoUrl('')}
                        >
                          ✕ Tozalash
                        </button>
                      )}
                    </div>

                    <div style={{ marginBottom: '10px' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Yoki video URL manzilini kiriting: https://.../trailer.mp4"
                        value={trailerVideoUrl}
                        onChange={e => setTrailerVideoUrl(e.target.value)}
                        style={{ fontSize: '13px' }}
                      />
                    </div>

                    {trailerVideoUrl ? (
                      <div style={{ marginTop: '10px', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.1)', maxHeight: '200px', background: '#000' }}>
                        <video 
                          src={trailerVideoUrl} 
                          controls 
                          style={{ width: '100%', maxHeight: '200px', display: 'block' }}
                        />
                      </div>
                    ) : (
                      <div style={{ fontSize: '11.5px', color: '#94a3b8' }}>
                        💡 Treyler video biriktirilsa, Telegramda foydalanuvchilar kinoning qiziqarli videolavhasini tomosha qilishadi va ostidagi tugmani bosib kinoni ochishadi.
                      </div>
                    )}
                  </div>
                )}

                {/* Thumbnail Poster Options */}
                {mediaAttachmentType === 'photo' && (
                  <div className="animate-fade-in">
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap' }}>
                      <label 
                        className="btn btn-outline-light"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 16px',
                          fontSize: '13px',
                          fontWeight: 700,
                          cursor: uploadingPhoto ? 'not-allowed' : 'pointer',
                          background: 'rgba(56, 189, 248, 0.1)',
                          borderColor: 'rgba(56, 189, 248, 0.3)',
                          color: '#38bdf8'
                        }}
                      >
                        {uploadingPhoto ? (
                          <>
                            <RefreshCw size={15} className="animate-spin" />
                            <span>Rasm yuklanmoqda...</span>
                          </>
                        ) : (
                          <>
                            <Upload size={15} />
                            <span>📁 Boshqa Rasm Yuklash</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          disabled={uploadingPhoto}
                          onChange={handlePhotoUpload}
                        />
                      </label>

                      {posterPhotoUrl && (
                        <button
                          type="button"
                          className="btn btn-outline-light"
                          style={{ padding: '6px 12px', fontSize: '12px', color: '#f87171' }}
                          onClick={() => setPosterPhotoUrl('')}
                        >
                          ✕ Tozalash
                        </button>
                      )}
                    </div>

                    <div style={{ marginBottom: '10px' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Rasm URL manzili: https://..."
                        value={posterPhotoUrl}
                        onChange={e => setPosterPhotoUrl(e.target.value)}
                        style={{ fontSize: '13px' }}
                      />
                    </div>

                    {posterPhotoUrl && (
                      <div style={{ marginTop: '10px', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.1)', maxHeight: '180px', width: 'fit-content' }}>
                        <img 
                          src={posterPhotoUrl} 
                          alt="Poster preview" 
                          style={{ height: '180px', objectFit: 'cover', display: 'block' }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Message Content & Formatting */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: '#e2e8f0' }}>
                    ✍️ Telegram Xabar Matni (Caption):
                  </label>
                  <span style={{ fontSize: '11.5px', color: messageHtml.length > 1024 ? '#ef4444' : '#94a3b8' }}>
                    {messageHtml.length} / 1024 belgi {messageHtml.length > 1024 ? '⚠️ (Max 1024 dan oshdi!)' : ''}
                  </span>
                </div>

                {/* Toolbar */}
                <div className="tg-toolbar-box" style={{ borderRadius: '10px 10px 0 0' }}>
                  <button type="button" className="tg-tool-btn" onClick={() => insertTag('<b>', '</b>')} title="Qalin">
                    <Bold size={13} /> <b>B</b>
                  </button>
                  <button type="button" className="tg-tool-btn" onClick={() => insertTag('<i>', '</i>')} title="Kursiv">
                    <Italic size={13} /> <i>I</i>
                  </button>
                  <button type="button" className="tg-tool-btn" onClick={() => insertTag('<u>', '</u>')} title="Tagchiziq">
                    <u>U</u>
                  </button>
                  <button type="button" className="tg-tool-btn" onClick={() => insertTag('<s>', '</s>')} title="O'chirilgan">
                    <s>S</s>
                  </button>
                  <button type="button" className="tg-tool-btn" onClick={() => insertTag('<tg-spoiler>', '</tg-spoiler>')} title="Spoiler">
                    <Eye size={13} /> Spoiler
                  </button>
                  <button 
                    type="button" 
                    className="tg-tool-btn" 
                    style={{ marginLeft: 'auto', color: '#38bdf8' }}
                    onClick={() => setMessageHtml(defaultMessage)}
                    title="Shablonni qayta tiklash"
                  >
                    <RefreshCw size={13} /> Qayta tiklash
                  </button>
                </div>

                <textarea
                  ref={textareaRef}
                  className="form-control"
                  rows={8}
                  value={messageHtml}
                  onChange={e => setMessageHtml(e.target.value)}
                  style={{
                    borderRadius: '0 0 10px 10px',
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    fontSize: '13.5px',
                    lineHeight: 1.5,
                    borderTop: 'none'
                  }}
                  placeholder="Xabar matnini kiriting..."
                />
              </div>

              {/* Dynamic Button Preview Box */}
              <div style={{
                background: 'rgba(2, 132, 199, 0.08)',
                border: '1px solid rgba(2, 132, 199, 0.25)',
                borderRadius: '14px',
                padding: '16px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <Sparkles size={18} color="#38bdf8" />
                  <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#38bdf8' }}>
                    Telegram Avtomatik Inline Ko'rish Tugmasi:
                  </span>
                </div>

                <p style={{ margin: '0 0 12px 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                  Xabar ostida har bir foydalanuvchining hisobiga qarab quyidagi tugma avtomatik chiqadi va filmni ochadi:
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
                  {/* Case 1: Active Subscriber */}
                  <div style={{
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '10px',
                    padding: '12px'
                  }}>
                    <div style={{ fontSize: '0.75rem', color: '#4ade80', fontWeight: 700, marginBottom: '6px' }}>
                      ⭐ Obunasi bor foydalanuvchilar ko'radi:
                    </div>
                    <div style={{
                      background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                      color: '#fff',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      textAlign: 'center',
                      fontWeight: 800,
                      fontSize: '14px',
                      boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                    }}>
                      🎬 Ko'rish
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '6px', textAlign: 'center' }}>
                      To'g'ridan-to'g'ri film pleeriga o'tadi
                    </div>
                  </div>

                  {/* Case 2: Free User (No subscription) */}
                  <div style={{
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '10px',
                    padding: '12px'
                  }}>
                    <div style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 700, marginBottom: '6px' }}>
                      🎁 Obunasi yo'q / Yangi foydalanuvchilar ko'radi:
                    </div>
                    <div style={{
                      background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                      color: '#fff',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      textAlign: 'center',
                      fontWeight: 800,
                      fontSize: '14px',
                      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                    }}>
                      🎁 Bepul ko'rish
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '6px', textAlign: 'center' }}>
                      Pleerda 25,000 so'm boshlang'ich bonus bilan ochiladi
                    </div>
                  </div>
                </div>
              </div>

              {/* Test Message Feedback Banner */}
              {testResult && (
                <div style={{
                  padding: '12px 16px',
                  borderRadius: '10px',
                  background: testResult.success ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  border: testResult.success ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
                  color: testResult.success ? '#4ade80' : '#f87171',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  {testResult.success ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
                  <span>{testResult.message}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div style={{
          padding: '16px 24px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          background: 'rgba(255, 255, 255, 0.02)',
          flexWrap: 'wrap'
        }}>
          <div>
            {isInitiallyPublished && (
              <button
                type="button"
                className="btn btn-outline-light"
                onClick={handleUnpublish}
                disabled={isSubmitting}
                style={{ color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.3)', fontSize: '13px' }}
                title="Kinoni katalogdan yashirish (qoralama)"
              >
                👁️ Tizimdan yashirish (Qoralama)
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline-light"
              onClick={onClose}
              disabled={isSubmitting}
              style={{ fontSize: '13px', padding: '10px 18px' }}
            >
              Bekor qilish
            </button>

            {sendTelegramPromo && (
              <button
                type="button"
                className="btn btn-outline-light"
                onClick={handleTestBroadcast}
                disabled={isTesting || isSubmitting || !messageHtml.trim()}
                style={{
                  fontSize: '13px',
                  padding: '10px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderColor: 'rgba(56, 189, 248, 0.4)',
                  color: '#38bdf8'
                }}
              >
                <Send size={15} />
                <span>{isTesting ? 'Yuborilmoqda...' : '🧪 Menga Test Yuborish'}</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handlePublishAndSubmit(false)}
              disabled={isSubmitting || (sendTelegramPromo && messageHtml.length > 1024)}
              style={{
                fontSize: '14px',
                fontWeight: 800,
                padding: '10px 22px',
                background: sendTelegramPromo 
                  ? 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)' 
                  : 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                boxShadow: '0 4px 16px rgba(37, 99, 235, 0.4)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {isSubmitting ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  <span>Bajarilmoqda...</span>
                </>
              ) : sendTelegramPromo ? (
                <>
                  <Megaphone size={16} />
                  <span>🚀 Tizimga Yuklash & Reklamani Tarqatish</span>
                </>
              ) : (
                <>
                  <Check size={16} />
                  <span>🚀 Faqat Tizimga Yuklash</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default PublishMediaModal;
