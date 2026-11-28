import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Bot,
  Zap,
  Play,
  BookOpen,
  Users,
  CheckCircle,
  ShieldCheck,
  ChevronDown,
  ArrowRight,
  Film,
  Send,
  Volume2,
  Award,
  Check,
  Smartphone,
  Clock,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import settings from '../settings.json';
import './LandingPage.css';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  // Navigation & Role states
  const [roleMode, setRoleMode] = useState<'teacher' | 'student'>('teacher');
  const [activeAiTab, setActiveAiTab] = useState<'assignment' | 'subtitles' | 'vocab'>('assignment');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [isLoggingInDemo, setIsLoggingInDemo] = useState<boolean>(false);

  // AI Assignment Builder Simulator State
  const [aiPromptInput, setAiPromptInput] = useState<string>(
    "Essential Unit 4 ni qo'sh, 1 daqiqalik speaking audio topshir va muddatni ertaga 21:00 qil"
  );
  const [isSimulatingAi, setIsSimulatingAi] = useState<boolean>(false);
  const [simulatedAssignment, setSimulatedAssignment] = useState<{
    title: string;
    deadline: string;
    items: Array<{ type: string; title: string; desc: string; badge: string }>;
  }>({
    title: "23.10 Darsi: Unit 4 Vocabulary & Speaking",
    deadline: "Ertaga, 21:00",
    items: [
      {
        type: "vocab",
        title: "📚 4000 Essential English Words 1 (Unit 4)",
        desc: "20 ta so'z yodlash va 4 xil variantli quiz testini 80%+ topshirish",
        badge: "Avtomatik tekshiruv"
      },
      {
        type: "audio",
        title: "🎙️ 1 daqiqalik Speaking Ovozli Xabar",
        desc: "Yangi so'zlardan kamida 5 tasini ishlatib audio yozib Telegram botga jo'natish",
        badge: "Telegram Bot integratsiyasi"
      },
      {
        type: "reading",
        title: "📖 Kitobdan 12-sahifadagi matnni o'qish",
        desc: "Reading comprehension savollariga javob tayyorlash",
        badge: "Eslatma topshiriq"
      }
    ]
  });

  // Subtitle Word Breakdown Simulator State
  const [selectedWord, setSelectedWord] = useState<{
    word: string;
    trans: string;
    phonetic: string;
    pos: string;
    contextMeaning: string;
  }>({
    word: "shinobi",
    trans: "ninja, maxfiy jangchi",
    phonetic: "/ʃɪˈnoʊ.bi/",
    pos: "ot (noun)",
    contextMeaning: "Yapon an'anaviy maxfiy san'ati va jangovar usullarni egallagan jangchi."
  });

  const subtitleSentence = [
    { text: "Long", word: "long", trans: "uzoq, davomiy", phonetic: "/lɔːŋ/", pos: "sifat", contextMeaning: "Vaqt jihatidan ancha oldingi davrni ifodalaydi." },
    { text: "ago,", word: "ago", trans: "avval, oldin", phonetic: "/əˈɡoʊ/", pos: "ravish", contextMeaning: "O'tgan zamondagi ma'lum bir nuqtani bildiradi." },
    { text: "before", word: "before", trans: "ilgari, paydo bo'lishidan oldin", phonetic: "/bɪˈfɔːr/", pos: "bog'lovchi", contextMeaning: "Boshqa bir hodisadan avval yuz bergan holat." },
    { text: "the", word: "the", trans: "aniq artikl", phonetic: "/ðiː/", pos: "artikl", contextMeaning: "Aniq ma'lum bo'lgan tushunchaga ishora qiladi." },
    { text: "concept", word: "concept", trans: "tushuncha, g'oya", phonetic: "/ˈkɑːn.sept/", pos: "ot", contextMeaning: "Fikr, tushuncha yoki umumiy nazariya." },
    { text: "of", word: "of", trans: "ning (qarashlilik)", phonetic: "/əv/", pos: "predlog", contextMeaning: "Bog'lovchi vosita." },
    { text: "shinobi", word: "shinobi", trans: "ninja, maxfiy jangchi", phonetic: "/ʃɪˈnoʊ.bi/", pos: "ot", contextMeaning: "Yapon an'anaviy maxfiy san'ati va jangovar usullarni egallagan jangchi." },
    { text: "existed...", word: "exist", trans: "mavjud bo'lmoq", phonetic: "/ɪɡˈzɪst/", pos: "fe'l", contextMeaning: "Haqiqatda bor bo'lmoq, yashamoq." }
  ];

  // Preset prompts for AI Simulator
  const presetPrompts = [
    "Essential Unit 4 + 1 min audio vazifa qo'sh",
    "Destination B1: Present Perfect grammatikasi va 10 ta test",
    "Kino epizodidan yangi so'zlarni ajrat va ertaga 20:00 gacha muddat qo'y"
  ];

  const handleRunAiSimulator = (promptText: string) => {
    setIsSimulatingAi(true);
    setAiPromptInput(promptText);
    setTimeout(() => {
      setIsSimulatingAi(false);
      if (promptText.includes("Destination")) {
        setSimulatedAssignment({
          title: "Destination B1: Present Perfect & Irregular Verbs",
          deadline: "Ertaga, 20:00",
          items: [
            {
              type: "vocab",
              title: "📚 Irregular Verbs Top 30",
              desc: "Noto'g'ri fe'llarning 3 ta shaklini yodlash va interaktiv test",
              badge: "Avtomatik tekshiruv"
            },
            {
              type: "audio",
              title: "🎙️ 3 ta gap ovozli xabarda",
              desc: "O'tgan zamon va Present Perfect o'rtasidagi farqqa 3 ta misol yozib jo'natish",
              badge: "Telegram Bot integratsiyasi"
            }
          ]
        });
      } else {
        setSimulatedAssignment({
          title: "23.10 Darsi: Unit 4 Vocabulary & Speaking",
          deadline: "Ertaga, 21:00",
          items: [
            {
              type: "vocab",
              title: "📚 4000 Essential English Words 1 (Unit 4)",
              desc: "20 ta so'z yodlash va 4 xil variantli quiz testini 80%+ topshirish",
              badge: "Avtomatik tekshiruv"
            },
            {
              type: "audio",
              title: "🎙️ 1 daqiqalik Speaking Ovozli Xabar",
              desc: "Yangi so'zlardan kamida 5 tasini ishlatib audio yozib Telegram botga jo'natish",
              badge: "Telegram Bot integratsiyasi"
            }
          ]
        });
      }
    }, 600);
  };

  // Direct login via Telegram or Demo
  const handleOpenTelegramBot = () => {
    const botUser = settings.botUsername || 'lanswitchbot';
    window.open(`https://t.me/${botUser}?start=login`, '_blank');
  };

  const handleDemoLogin = async (role: 'Teacher' | 'Student') => {
    try {
      setIsLoggingInDemo(true);
      const userId = role === 'Teacher' ? 19 : 3;
      const res = await fetch('/api/auth/telegram-auto-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role })
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('lanswitch_token', data.accessToken);
        localStorage.setItem('token', data.accessToken);
        localStorage.setItem('lanswitch_user', JSON.stringify(data.user));
        localStorage.setItem('lanswitch_learning_lang', 'en');
        if (role === 'Teacher') {
          localStorage.setItem('lanswitch_last_route', '/teacher');
          navigate('/teacher');
        } else {
          localStorage.setItem('lanswitch_last_route', '/student');
          navigate('/student');
        }
      } else {
        alert("Demo tizimga ulanishda xatolik yuz berdi.");
      }
    } catch {
      alert("Aloqa xatosi. Iltimos qayta urinib ko'ring.");
    } finally {
      setIsLoggingInDemo(false);
      setShowLoginModal(false);
    }
  };

  return (
    <div className="landing-root">
      {/* Ambient background glows */}
      <div className="landing-ambient-glow ambient-top-left"></div>
      <div className="landing-ambient-glow ambient-top-right"></div>
      <div className="landing-ambient-glow ambient-center"></div>

      {/* ---------------- NAVIGATION ---------------- */}
      <header className="lp-nav">
        <Link to="/" className="lp-nav-brand">
          <img src="/favicon.svg" alt="Lanswitch" className="lp-brand-logo" />
          <div className="lp-brand-text">
            Lan<span>switch</span>
          </div>
          <span className="lp-nav-badge">
            <Sparkles size={12} />
            <span>AI Platform</span>
          </span>
        </Link>

        <nav className="lp-nav-menu">
          <a href="#ai-engine" className="lp-nav-link">AI Imkoniyatlari</a>
          <a href="#teachers" className="lp-nav-link">Ustozlarga</a>
          <a href="#students" className="lp-nav-link">O'quvchilarga</a>
          <a href="#pricing" className="lp-nav-link">Tariflar</a>
          <Link to="/docs" className="lp-nav-link">Qo'llanma</Link>
          <a href="#faq" className="lp-nav-link">Savol-Javob</a>
        </nav>

        <div className="lp-nav-actions">
          {isAuthenticated && user ? (
            <Link
              to={user.role === 'Teacher' ? '/teacher' : '/student'}
              className="btn-lp-primary"
            >
              <span>Kabinetga o'tish</span>
              <ArrowRight size={16} />
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="btn-lp-glass"
                style={{ padding: '10px 18px', fontSize: '14px' }}
              >
                Sinab ko'rish
              </button>
              <button
                type="button"
                onClick={handleOpenTelegramBot}
                className="btn-lp-telegram"
              >
                <Send size={16} />
                <span>Telegram orqali kirish</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* ---------------- HERO SECTION ---------------- */}
      <section className="lp-hero">
        <div className="lp-hero-eyebrow">
          <Sparkles size={16} />
          <span>TILLARNI SUN'IY INTELLEKT VA KINOLAR BILAN O'RGANING</span>
        </div>

        <h1 className="lp-hero-title">
          Darslarni <span className="lp-gradient-ai-text">Telegramda</span> avtomatlashtiring, Tillarni esa <span className="lp-gradient-text">kinolar bilan</span> yashang.
        </h1>

        <p className="lp-hero-subtitle">
          O‘qituvchilar uchun 1 ta oddiy jumla bilan to‘liq dars topshiriqlarini tuzuvchi sun’iy intellekt, 
          o‘quvchilar uchun esa sevimli film va seriallar orqali so‘z va grammatikani o‘rgatuvchi zamonaviy interaktiv platforma.
        </p>

        <div className="lp-hero-ctas">
          <button
            type="button"
            onClick={() => setShowLoginModal(true)}
            className="btn-lp-telegram"
            style={{ padding: '15px 32px', fontSize: '16.5px' }}
          >
            <Send size={20} />
            <span>Telegram orqali boshlash</span>
          </button>

          <a href="#ai-engine" className="btn-lp-glass" style={{ padding: '15px 28px', fontSize: '16px' }}>
            <Play size={18} fill="#38BDF8" color="#38BDF8" />
            <span>Jonli AI Demoni ko'rish</span>
          </a>
        </div>

        {/* Real-time trust metrics */}
        <div className="lp-metrics-bar">
          <div className="lp-metric-item">
            <span className="lp-metric-val">100%</span>
            <span className="lp-metric-label">Telegram Integratsiyasi</span>
          </div>
          <div className="lp-metric-item">
            <span className="lp-metric-val">10x</span>
            <span className="lp-metric-label">Vaqtni Tejash</span>
          </div>
          <div className="lp-metric-item">
            <span className="lp-metric-val">1,200+</span>
            <span className="lp-metric-label">Tahlil Qilingan Kinolar & Subtitrlar</span>
          </div>
          <div className="lp-metric-item">
            <span className="lp-metric-val">24/7</span>
            <span className="lp-metric-label">Shaxsiy AI Repetitor</span>
          </div>
        </div>
      </section>

      {/* ---------------- AI ENGINE PLAYGROUND (THE WOW SHOWCASE) ---------------- */}
      <section id="ai-engine" className="lp-section">
        <div className="lp-section-header">
          <div className="lp-section-tag">
            <Bot size={15} />
            <span>AI Qobiliyatlari Markazi</span>
          </div>
          <h2 className="lp-section-title">
            Barchasini <span className="lp-gradient-ai-text">Sun'iy Intellekt</span> hal qiladi.
          </h2>
          <p className="lp-section-desc">
            Zerikarli shakllarni to'ldirish yoki so'zlarni bittalab qidirish davri o'tdi. Lanswitch AI o'qituvchining vaqtini asraydi va o'quvchiga cheksiz interaktivlik taqdim etadi.
          </p>
        </div>

        <div className="ai-playground-container">
          {/* Tab buttons */}
          <div className="ai-playground-tabs">
            <button
              type="button"
              className={`ai-playground-tab ${activeAiTab === 'assignment' ? 'active' : ''}`}
              onClick={() => setActiveAiTab('assignment')}
            >
              <Zap size={18} />
              <span>1. AI bilan 5 soniyada vazifa tuzish</span>
            </button>
            <button
              type="button"
              className={`ai-playground-tab ${activeAiTab === 'subtitles' ? 'active' : ''}`}
              onClick={() => setActiveAiTab('subtitles')}
            >
              <Film size={18} />
              <span>2. Kinolarda Jonli Subtitr & So'z Tahlili</span>
            </button>
            <button
              type="button"
              className={`ai-playground-tab ${activeAiTab === 'vocab' ? 'active' : ''}`}
              onClick={() => setActiveAiTab('vocab')}
            >
              <BookOpen size={18} />
              <span>3. Matndan bir zumda Lug'at Ajratish</span>
            </button>
          </div>

          <div className="ai-playground-body">
            {/* 1. ASSIGNMENT SIMULATOR */}
            {activeAiTab === 'assignment' && (
              <div>
                <div style={{ marginBottom: '14px', fontSize: '14px', fontWeight: 700, color: 'var(--lp-cyan)' }}>
                  ✨ O'qituvchi buyrug'ini sinab ko'ring:
                </div>
                <div className="sim-command-bar">
                  <Bot size={22} color="var(--lp-cyan)" />
                  <input
                    type="text"
                    className="sim-input"
                    value={aiPromptInput}
                    onChange={(e) => setAiPromptInput(e.target.value)}
                    placeholder="Masalan: 'Essential Unit 4 ni qo'sh, muddatni ertaga 21:00 qil'..."
                  />
                  <button
                    type="button"
                    onClick={() => handleRunAiSimulator(aiPromptInput)}
                    className="sim-btn-run"
                    disabled={isSimulatingAi}
                  >
                    <Sparkles size={16} />
                    <span>{isSimulatingAi ? 'Tahlil qilinmoqda...' : 'AI Generatsiya'}</span>
                  </button>
                </div>

                <div className="sim-presets-row">
                  <span style={{ fontSize: '13px', color: 'var(--lp-text-muted)', fontWeight: 600 }}>Tayyor misollar:</span>
                  {presetPrompts.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="sim-preset-pill"
                      onClick={() => handleRunAiSimulator(p)}
                    >
                      + {p}
                    </button>
                  ))}
                </div>

                {/* Simulated Result Card */}
                <div className="sim-result-card">
                  <div className="sim-result-header">
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--lp-emerald)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        ✓ AI tomonidan yaratildi
                      </div>
                      <div style={{ fontSize: '18px', fontWeight: 900, color: '#FFFFFF' }}>
                        {simulatedAssignment.title}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.06)', padding: '6px 14px', borderRadius: '12px', fontSize: '13px', fontWeight: 700 }}>
                      <Clock size={15} color="var(--lp-amber)" />
                      <span>Muddati: {simulatedAssignment.deadline}</span>
                    </div>
                  </div>

                  <div className="sim-module-list">
                    {simulatedAssignment.items.map((it, i) => (
                      <div key={i} className="sim-module-item">
                        <div className="sim-module-icon">
                          <CheckCircle size={20} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                            <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#FFFFFF' }}>{it.title}</div>
                          </div>
                          <div style={{ fontSize: '13px', color: 'var(--lp-text-secondary)', lineHeight: 1.4, marginBottom: '8px' }}>
                            {it.desc}
                          </div>
                          <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--lp-cyan)', background: 'rgba(56,189,248,0.1)', padding: '3px 8px', borderRadius: '6px' }}>
                            {it.badge}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 2. SUBTITLES & WORD BREAKDOWN SIMULATOR */}
            {activeAiTab === 'subtitles' && (
              <div>
                <div className="sub-scene-box">
                  <div className="sub-video-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 800 }}>
                      <Film size={16} color="var(--lp-cyan)" />
                      <span>The Last: Naruto the Movie (Inglizcha dublyaj)</span>
                    </div>
                    <span style={{ fontSize: '12px', color: 'var(--lp-emerald)', fontWeight: 800 }}>● Jonli sinxron</span>
                  </div>

                  <div className="sub-interactive-display">
                    <div style={{ fontSize: '13px', color: 'var(--lp-text-muted)', fontWeight: 600 }}>
                      👇 Subtitrdagi istalgan so'zni bosib tarjimasini ko'ring:
                    </div>

                    <div className="sub-tokens-sentence">
                      {subtitleSentence.map((t, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className={`sub-token-btn ${selectedWord.word === t.word ? 'selected' : ''}`}
                          onClick={() => setSelectedWord({
                            word: t.word,
                            trans: t.trans,
                            phonetic: t.phonetic,
                            pos: t.pos,
                            contextMeaning: t.contextMeaning
                          })}
                        >
                          {t.text}
                        </button>
                      ))}
                    </div>

                    {/* Word Meaning Popup Card */}
                    <div className="sub-ai-meaning-box">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '20px', fontWeight: 900, color: '#FFFFFF' }}>{selectedWord.word}</span>
                          <span style={{ fontSize: '13px', color: 'var(--lp-cyan)', fontWeight: 700 }}>{selectedWord.phonetic}</span>
                          <span style={{ fontSize: '11px', background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px', color: 'var(--lp-text-secondary)' }}>
                            {selectedWord.pos}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              const utter = new SpeechSynthesisUtterance(selectedWord.word);
                              utter.lang = 'en-US';
                              window.speechSynthesis.speak(utter);
                            } catch {}
                          }}
                          style={{ background: 'transparent', border: 'none', color: 'var(--lp-cyan)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', fontWeight: 700 }}
                        >
                          <Volume2 size={16} />
                          <span>Talaffuz</span>
                        </button>
                      </div>

                      <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--lp-emerald)', marginBottom: '6px' }}>
                        Tarjima: {selectedWord.trans}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--lp-text-secondary)', lineHeight: 1.5 }}>
                        💡 <strong>Kontekstual ma'nosi:</strong> {selectedWord.contextMeaning}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3. VOCABULARY GENERATOR SIMULATOR */}
            {activeAiTab === 'vocab' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                <div style={{ background: 'rgba(7,11,20,0.6)', border: '1px solid var(--lp-border)', borderRadius: '18px', padding: '22px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--lp-cyan)', marginBottom: '10px' }}>
                    1. Istalgan inglizcha maqola / matnni kiritasiz:
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--lp-text-secondary)', background: 'rgba(0,0,0,0.3)', padding: '14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', lineHeight: 1.6, fontStyle: 'italic' }}>
                    "Artificial intelligence is transforming language acquisition by offering hyper-personalized feedback, immediate pronunciation analysis, and contextual grammar explanation..."
                  </div>
                </div>

                <div style={{ background: 'rgba(7,11,20,0.6)', border: '1px solid var(--lp-border)', borderRadius: '18px', padding: '22px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--lp-emerald)', marginBottom: '10px' }}>
                    2. AI bir necha soniyada to'liq lug'at qilib beradi:
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ background: 'rgba(255,255,255,0.04)', padding: '10px 14px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: '#FFFFFF' }}>acquisition /ˌæk.wəˈzɪʃ.ən/</span>
                      <span style={{ color: 'var(--lp-cyan)', fontWeight: 700, fontSize: '13px' }}>egallash, o'rganish</span>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.04)', padding: '10px 14px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: '#FFFFFF' }}>feedback /ˈfiːd.bæk/</span>
                      <span style={{ color: 'var(--lp-cyan)', fontWeight: 700, fontSize: '13px' }}>fikr-mulohaza</span>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.04)', padding: '10px 14px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: '#FFFFFF' }}>immediate /ɪˈmiː.di.ət/</span>
                      <span style={{ color: 'var(--lp-cyan)', fontWeight: 700, fontSize: '13px' }}>zudlik bilan</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------------- TEACHER VS STUDENT ROLE EXPERIENCE ---------------- */}
      <section id="teachers" className="lp-section">
        <div className="lp-section-header">
          <div className="lp-section-tag">
            <Users size={15} />
            <span>Har bir foydalanuvchi uchun maxsus</span>
          </div>
          <h2 className="lp-section-title">
            O'qituvchi va O'quvchi uchun <span className="lp-gradient-hero">mukammal tajriba</span>
          </h2>
          <p className="lp-section-desc">
            Qaysi rolda foydalanishingizga qarab platformaning barcha qulayliklari o'zgaradi.
          </p>
        </div>

        {/* Toggle Switch */}
        <div className="lp-role-toggle-bar">
          <button
            type="button"
            className={`lp-role-btn ${roleMode === 'teacher' ? 'active' : ''}`}
            onClick={() => setRoleMode('teacher')}
          >
            <span>👨‍🏫 Ustozlar uchun</span>
          </button>
          <button
            type="button"
            className={`lp-role-btn ${roleMode === 'student' ? 'active' : ''}`}
            onClick={() => setRoleMode('student')}
          >
            <span>🎓 O'quvchilar uchun</span>
          </button>
        </div>

        {/* Dual Mode Display */}
        {roleMode === 'teacher' ? (
          <div className="lp-showcase-grid">
            <div className="lp-features-list">
              <div className="lp-feature-card">
                <div className="lp-feature-icon-wrapper">
                  <Send size={24} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF', marginBottom: '6px' }}>
                    100% Telegram Guruh Integratsiyasi
                  </h3>
                  <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.5 }}>
                    <code>@lanswitchbot</code> ni guruhga qo'shasiz, tamom. O'quvchilarni alohida ro'yxatdan o'tkazish shart emas — bot guruh a'zolarini avtomatik taniydi.
                  </p>
                </div>
              </div>

              <div className="lp-feature-card">
                <div className="lp-feature-icon-wrapper">
                  <Bot size={24} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF', marginBottom: '6px' }}>
                    AI Buyruq Qatori bilan Dars Rejalashtirish
                  </h3>
                  <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.5 }}>
                    "Unit 4 ni qo'sh, muddatni ertaga qil" deb yozing — sun'iy intellekt darslik, so'zlar, audio talab va muddatni bir soniyada shakllantirib guruhga e'lon qiladi.
                  </p>
                </div>
              </div>

              <div className="lp-feature-card">
                <div className="lp-feature-icon-wrapper">
                  <CheckCircle size={24} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF', marginBottom: '6px' }}>
                    Audio & Video Javoblarni Bitta Joyda Tekshirish
                  </h3>
                  <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.5 }}>
                    O'quvchilar botga yuborgan barcha ovozli xabarlarni bitta paneldan tezkor eshiting, baholang va izoh yozing. Telegram chatdagi tartibsizliklarni unuting.
                  </p>
                </div>
              </div>

              <div className="lp-feature-card">
                <div className="lp-feature-icon-wrapper">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF', marginBottom: '6px' }}>
                    Avtomatlashtirilgan Jarimalar va Eslatmalar
                  </h3>
                  <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.5 }}>
                    Muddat o'tib ketganda bot o'zi talabaga eslatma yuboradi va adolatli jarima hisoblaydi. Bu dars intizomini keskin oshiradi.
                  </p>
                </div>
              </div>
            </div>

            <div className="lp-showcase-visual">
              <img
                src="/showcase/teacher_ai_assignment.png"
                alt="Ustoz paneli va AI topshiriq tuzuvchi"
                className="lp-showcase-img"
              />
              <div className="lp-floating-badge lp-floating-top-right">
                <Sparkles size={18} color="var(--lp-cyan)" />
                <span style={{ fontSize: '13px', fontWeight: 800 }}>AI vazifalar konstruktori</span>
              </div>
              <div className="lp-floating-badge lp-floating-bottom-left">
                <Send size={18} color="#0088CC" />
                <span style={{ fontSize: '13px', fontWeight: 800 }}>Guruhga bir zumda e'lon</span>
              </div>
            </div>
          </div>
        ) : (
          <div id="students" className="lp-showcase-grid">
            <div className="lp-features-list">
              <div className="lp-feature-card">
                <div className="lp-feature-icon-wrapper">
                  <Smartphone size={24} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF', marginBottom: '6px' }}>
                    Parolsiz, Telegram Mini App'da Ishlash
                  </h3>
                  <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.5 }}>
                    Istalgan joyda, smartfoningizdagi Telegram orqali bitta tegish bilan barcha uyga vazifalar, so'zlar va testlaringizga ega bo'lasiz.
                  </p>
                </div>
              </div>

              <div className="lp-feature-card">
                <div className="lp-feature-icon-wrapper">
                  <Film size={24} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF', marginBottom: '6px' }}>
                    Kinolarni Aqlli Subtitrlar Bilan Ko'rish
                  </h3>
                  <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.5 }}>
                    Sevimli filmlaringizni tomosha qiling. Tushunmagan so'zingizni ustiga bossangiz, uning ma'nosi, ovozli talaffuzi va gapdagi tahlili ko'rinadi.
                  </p>
                </div>
              </div>

              <div className="lp-feature-card">
                <div className="lp-feature-icon-wrapper">
                  <BookOpen size={24} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF', marginBottom: '6px' }}>
                    Flashcardlar va Interaktiv Quiz Testlar
                  </h3>
                  <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.5 }}>
                    4000 Essential va Destination kitoblari so'zlarini oraliq takrorlash (Spaced Repetition) orqali xotirangizga muhrlaysiz.
                  </p>
                </div>
              </div>

              <div className="lp-feature-card">
                <div className="lp-feature-icon-wrapper">
                  <Bot size={24} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF', marginBottom: '6px' }}>
                    24/7 AI Ustoz bilan Muloqot
                  </h3>
                  <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.5 }}>
                    Video ichida xohlagan daqiqangizda AI ga savol bering: "Bu gapdagi qaysi zamon?", "Nega bu yerda 'have been' ishlatildi?" — bir zumda javob oling.
                  </p>
                </div>
              </div>
            </div>

            <div className="lp-showcase-visual">
              <img
                src="/showcase/player_analysis.png"
                alt="O'quvchi video player va jonli subtitrlar tahlili"
                className="lp-showcase-img"
              />
              <div className="lp-floating-badge lp-floating-top-right">
                <Film size={18} color="var(--lp-cyan)" />
                <span style={{ fontSize: '13px', fontWeight: 800 }}>Jonli so'z tahlili</span>
              </div>
              <div className="lp-floating-badge lp-floating-bottom-left">
                <Bot size={18} color="var(--lp-emerald)" />
                <span style={{ fontSize: '13px', fontWeight: 800 }}>AI Repetitor yoningizda</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ---------------- 4 CORE PILLARS ---------------- */}
      <section className="lp-section">
        <div className="lp-section-header">
          <div className="lp-section-tag">
            <Award size={15} />
            <span>Nega Aynan Lanswitch?</span>
          </div>
          <h2 className="lp-section-title">
            Ta'limni tubdan o'zgartiruvchi <span className="lp-gradient-ai-text">4 ta ustun</span>
          </h2>
        </div>

        <div className="lp-pillars-grid">
          <div className="lp-pillar-card">
            <div className="lp-pillar-icon" style={{ background: 'rgba(56,189,248,0.15)', color: 'var(--lp-cyan)' }}>
              ⚡
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#FFFFFF' }}>10x Vaqt Tejamkorligi</h3>
            <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.6 }}>
              O'qituvchilar dars topshiriqlarini tuzish, guruhga yuborish va ovozli javoblarni tekshirishga sarflaydigan 2-3 soatlik vaqtlarini 10 daqiqaga tushirishadi.
            </p>
          </div>

          <div className="lp-pillar-card">
            <div className="lp-pillar-icon" style={{ background: 'rgba(139,92,246,0.15)', color: 'var(--lp-violet)' }}>
              🎬
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#FFFFFF' }}>100% Qiziqarli & Tabiiy</h3>
            <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.6 }}>
              Zerikarli darsliklarni yodlash o'rniga haqiqiy filmlar, real nutq, jonli kontekst va dialoglar bilan tilni o'zining tabiiy muhitida o'rganishadi.
            </p>
          </div>

          <div className="lp-pillar-card">
            <div className="lp-pillar-icon" style={{ background: 'rgba(16,185,129,0.15)', color: 'var(--lp-emerald)' }}>
              🤖
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#FFFFFF' }}>AI Hamrohingiz</h3>
            <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.6 }}>
              Grammatik tushunmovchiliklar, so'z tarjimalari va talaffuz savollariga har qanday vaqtda javob bera oladigan shaxsiy intellekt doim yoningizda.
            </p>
          </div>

          <div className="lp-pillar-card">
            <div className="lp-pillar-icon" style={{ background: 'rgba(0,136,204,0.15)', color: '#0088CC' }}>
              ✈️
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#FFFFFF' }}>Telegram Qulayligi</h3>
            <p style={{ fontSize: '14.5px', color: 'var(--lp-text-secondary)', lineHeight: 1.6 }}>
              Ortiqcha ilovalar o'rnatish shart emas. Har qanday telefon va kompyuterda Telegram orqali bitta tugma bilan ishga tushadi.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- PRICING SECTION ---------------- */}
      <section id="pricing" className="lp-section">
        <div className="lp-section-header">
          <div className="lp-section-tag">
            <Award size={15} />
            <span>Shaffof va Qulay</span>
          </div>
          <h2 className="lp-section-title">
            Oddiy va Adolatli <span className="lp-gradient-hero">Tariflar</span>
          </h2>
          <p className="lp-section-desc">
            Har bir yangi foydalanuvchiga <strong>25,000 so'm bepul boshlang'ich bonus</strong> beriladi. Balansingiz real vaqtda sarflanadi.
          </p>
        </div>

        <div className="lp-pricing-grid">
          {/* Student Plan */}
          <div className="lp-plan-card">
            <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#FFFFFF' }}>🎒 Talaba Rejimi</h3>
            <p style={{ fontSize: '13.5px', color: 'var(--lp-text-muted)' }}>O'quvchilar dars va lug'atlardan bepul foydalanishadi</p>

            <div className="lp-plan-price">
              50,000 <span>so'm / oy</span>
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--lp-cyan)', fontWeight: 700 }}>
              Kino & AI imkoniyatlari uchun
            </div>

            <ul className="lp-plan-features">
              <li><Check size={18} color="var(--lp-emerald)" /> Kinolarni cheksiz ko'rish va subtitr tahlili</li>
              <li><Check size={18} color="var(--lp-emerald)" /> AI Ustoz bilan cheksiz muloqot</li>
              <li><Check size={18} color="var(--lp-emerald)" /> Darslik kitoblar va flashcardlar</li>
              <li><Check size={18} color="var(--lp-emerald)" /> Uyga vazifalarni bot orqali topshirish</li>
            </ul>

            <button
              type="button"
              onClick={() => handleDemoLogin('Student')}
              className="btn-lp-glass"
              style={{ width: '100%', marginTop: 'auto' }}
            >
              Talaba sifatida sinash
            </button>
          </div>

          {/* Teacher Standart Plan */}
          <div className="lp-plan-card featured">
            <div className="lp-plan-badge">TAVSIYA ETILADI</div>
            <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#FFFFFF' }}>👨‍🏫 Ustoz — Standart</h3>
            <p style={{ fontSize: '13.5px', color: 'var(--lp-text-muted)' }}>Mustaqil repetitorlar va o'qituvchilar uchun</p>

            <div className="lp-plan-price">
              99,000 <span>so'm / oy</span>
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--lp-emerald)', fontWeight: 700 }}>
              🎁 25,000 so'm bonus bilan boshlang
            </div>

            <ul className="lp-plan-features">
              <li><Check size={18} color="var(--lp-emerald)" /> 3 tagacha Telegram guruhni to'liq boshqarish</li>
              <li><Check size={18} color="var(--lp-emerald)" /> AI bilan bir soniyada topshiriq tuzish</li>
              <li><Check size={18} color="var(--lp-emerald)" /> O'quvchilar audio yozuvlarini tekshirish</li>
              <li><Check size={18} color="var(--lp-emerald)" /> Avtomatik jarima va eslatmalar</li>
              <li><Check size={18} color="var(--lp-emerald)" /> Shaxsiy lug'atlar to'plamini yaratish</li>
            </ul>

            <button
              type="button"
              onClick={() => handleDemoLogin('Teacher')}
              className="btn-lp-primary"
              style={{ width: '100%', marginTop: 'auto' }}
            >
              Ustoz sifatida sinash
            </button>
          </div>

          {/* Teacher Pro Plan */}
          <div className="lp-plan-card">
            <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#FFFFFF' }}>🚀 Ustoz — Pro</h3>
            <p style={{ fontSize: '13.5px', color: 'var(--lp-text-muted)' }}>O'quv markazlari va ko'p guruhli ustozlar uchun</p>

            <div className="lp-plan-price">
              189,000 <span>so'm / oy</span>
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--lp-cyan)', fontWeight: 700 }}>
              10 tagacha guruh boshqaruvi
            </div>

            <ul className="lp-plan-features">
              <li><Check size={18} color="var(--lp-emerald)" /> 10 tagacha guruh va cheksiz talabalar</li>
              <li><Check size={18} color="var(--lp-emerald)" /> Kengaytirilgan o'quvchi statistikasi</li>
              <li><Check size={18} color="var(--lp-emerald)" /> AI orqali avtomatik lug'at yig'ish</li>
              <li><Check size={18} color="var(--lp-emerald)" /> Prioritetli texnik qo'llab-quvvatlash</li>
            </ul>

            <button
              type="button"
              onClick={handleOpenTelegramBot}
              className="btn-lp-glass"
              style={{ width: '100%', marginTop: 'auto' }}
            >
              Bog'lanish va boshlash
            </button>
          </div>

          {/* Teacher Max Plan */}
          <div className="lp-plan-card max">
            <div className="lp-plan-badge max">MAKSIMAL</div>
            <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#FFFFFF' }}>👑 Ustoz — Max</h3>
            <p style={{ fontSize: '13.5px', color: 'var(--lp-text-muted)' }}>Yirik o'quv markazlari va maktablar uchun</p>

            <div className="lp-plan-price">
              249,000 <span>so'm / oy</span>
            </div>
            <div style={{ fontSize: '12.5px', color: '#FBBF24', fontWeight: 700 }}>
              20 tagacha guruh boshqaruvi
            </div>

            <ul className="lp-plan-features">
              <li><Check size={18} color="var(--lp-emerald)" /> 20 tagacha guruh va cheksiz talabalar</li>
              <li><Check size={18} color="var(--lp-emerald)" /> To'liq avtomatlashtirilgan vazifa va baholash</li>
              <li><Check size={18} color="var(--lp-emerald)" /> Pro tarifidagi barcha imkoniyatlar</li>
              <li><Check size={18} color="var(--lp-emerald)" /> Prioritetli texnik qo'llab-quvvatlash</li>
            </ul>

            <button
              type="button"
              onClick={handleOpenTelegramBot}
              className="btn-lp-glass"
              style={{ width: '100%', marginTop: 'auto' }}
            >
              Bog'lanish va boshlash
            </button>
          </div>
        </div>
      </section>

      {/* ---------------- FAQ ACCORDION ---------------- */}
      <section id="faq" className="lp-section">
        <div className="lp-section-header">
          <div className="lp-section-tag">
            <BookOpen size={15} />
            <span>Ko'p Beriladigan Savollar</span>
          </div>
          <h2 className="lp-section-title">
            Tez-tez beriladigan <span className="lp-gradient-hero">savollar</span>
          </h2>
        </div>

        <div className="lp-faq-container">
          {[
            {
              q: "Telegram guruhimni Lanswitch'ga qanday qilib ulayman?",
              a: "Juda oddiy! Telegram guruhingizga @lanswitchbot ni qo'shasiz va unga admin huquqini berasiz. Shundan so'ng ustoz panelingizda yangi guruhingiz avtomatik paydo bo'ladi."
            },
            {
              q: "O'quvchilar platformadan foydalanish uchun pul to'laydimi?",
              a: "O'quvchilar ustoz bergan dars topshiriqlarini bajarish, lug'atlarni yodlash va test topshirish uchun hech qanday pul to'lamaydilar (to'liq bepul). Faqat kinolar va AI yordamchisidan cheksiz foydalanish uchun ixtiyoriy Student Premium olishlari mumkin."
            },
            {
              q: "AI qanday qilib topshiriqlarni tuzadi?",
              a: "O'qituvchi oddiy so'zlashuv tilida buyruq yozadi (masalan: 'Essential Unit 4 ni qo'sh, 1 daqiqalik video topshiriq ber va muddatni juma 18:00 qil'). AI buyruqni tahlil qilib, darslikdan kerakli so'zlarni oladi, muddatni hisoblaydi va guruhga chiroyli xabar qilib jo'natadi."
            },
            {
              q: "O'quvchilar ovozli (speaking) vazifalarini qanday topshiradi?",
              a: "O'quvchilar shunchaki Telegram botga ovozli xabar (voice note) yoki video yozib yuborishadi. O'qituvchi o'z panelida har bir o'quvchining audiosini bitta joyda eshitib baholaydi."
            },
            {
              q: "Boshlang'ich bonusni qanday olish mumkin?",
              a: "Har bir yangi ro'yxatdan o'tgan o'qituvchi yoki talabaga avtomatik tarzda 25,000 so'm hisob balansi bonus sifatida taqdim etiladi."
            }
          ].map((faq, index) => (
            <div key={index} className="lp-faq-item">
              <button
                type="button"
                className="lp-faq-question"
                onClick={() => setOpenFaq(openFaq === index ? null : index)}
              >
                <span>{faq.q}</span>
                <ChevronDown
                  size={20}
                  style={{
                    transform: openFaq === index ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s ease',
                    color: openFaq === index ? 'var(--lp-cyan)' : 'var(--lp-text-muted)'
                  }}
                />
              </button>
              {openFaq === index && (
                <div className="lp-faq-answer">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- BOTTOM CTA SECTION ---------------- */}
      <section className="lp-section">
        <div className="lp-bottom-cta">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 16px', background: 'rgba(56,189,248,0.15)', borderRadius: '20px', color: 'var(--lp-cyan)', fontSize: '13px', fontWeight: 800, marginBottom: '20px' }}>
            <Sparkles size={16} />
            <span>Darslaringizni Yangi Bosqichga Olib Chiqing</span>
          </div>
          <h2 style={{ fontSize: 'clamp(32px, 4.5vw, 48px)', fontWeight: 900, color: '#FFFFFF', marginBottom: '20px', letterSpacing: '-1px' }}>
            Hoziroq Lanswitch bilan <span className="lp-gradient-hero">boshlang!</span>
          </h2>
          <p style={{ fontSize: '17px', color: 'var(--lp-text-secondary)', maxWidth: '640px', margin: '0 auto 36px', lineHeight: 1.6 }}>
            Telegram guruhlaringizdagi darslarni avtomatlashtiring, o'quvchilaringizning natijadorligini kinolar va AI kuchi bilan 3 barobar oshiring.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleOpenTelegramBot}
              className="btn-lp-telegram"
              style={{ padding: '16px 36px', fontSize: '17px' }}
            >
              <Send size={20} />
              <span>Telegram orqali ulanish</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLoginModal(true)}
              className="btn-lp-glass"
              style={{ padding: '16px 32px', fontSize: '16px' }}
            >
              <span>Demo sinov</span>
              <ExternalLink size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* ---------------- FOOTER ---------------- */}
      <footer className="lp-footer">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '16px' }}>
          <img src="/favicon.svg" alt="Lanswitch" className="lp-brand-logo" style={{ width: '30px', height: '30px' }} />
          <span style={{ fontSize: '18px', fontWeight: 900, color: '#FFFFFF' }}>
            Lan<span style={{ color: 'var(--lp-cyan)' }}>switch</span>
          </span>
        </div>
        <p style={{ marginBottom: '12px' }}>
          © {new Date().getFullYear()} Lanswitch Platformasi. Barcha huquqlar himoyalangan.
        </p>
        <p style={{ fontSize: '12.5px', color: 'var(--lp-text-muted)' }}>
          Sun'iy Intellekt va Telegram bilan kuchaytirilgan zamonaviy ta'lim ekotizimi.
        </p>
      </footer>

      {/* ---------------- QUICK LOGIN / DEMO MODAL ---------------- */}
      {showLoginModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(10px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
          onClick={() => setShowLoginModal(false)}
        >
          <div
            style={{
              background: '#0F172A',
              border: '1.5px solid rgba(56, 189, 248, 0.3)',
              borderRadius: '24px',
              padding: '36px 30px',
              maxWidth: '460px',
              width: '100%',
              boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
              position: 'relative'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowLoginModal(false)}
              style={{
                position: 'absolute',
                top: '18px',
                right: '18px',
                background: 'rgba(255,255,255,0.06)',
                border: 'none',
                color: 'var(--lp-text-secondary)',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                cursor: 'pointer',
                fontSize: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              ✕
            </button>

            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '18px', background: 'var(--lp-gradient-telegram)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: '#FFFFFF' }}>
                <Send size={28} />
              </div>
              <h3 style={{ fontSize: '22px', fontWeight: 900, color: '#FFFFFF', marginBottom: '8px' }}>
                Lanswitch'ga Kirish
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--lp-text-secondary)', lineHeight: 1.5 }}>
                Telegram botimiz orqali kiring yoki to'liq imkoniyatlarni ko'rish uchun sinov profilini tanlang.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
              <button
                type="button"
                onClick={handleOpenTelegramBot}
                className="btn-lp-telegram"
                style={{ width: '100%', padding: '14px' }}
              >
                <Send size={18} />
                <span>Telegram Bot orqali kirish</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '8px 0' }}>
                <div style={{ flex: 1, height: '1px', background: 'var(--lp-border)' }}></div>
                <span style={{ fontSize: '12px', color: 'var(--lp-text-muted)', fontWeight: 700 }}>YOKI DEMO SINASH</span>
                <div style={{ flex: 1, height: '1px', background: 'var(--lp-border)' }}></div>
              </div>

              <button
                type="button"
                onClick={() => handleDemoLogin('Teacher')}
                disabled={isLoggingInDemo}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  background: 'rgba(37, 99, 235, 0.15)',
                  border: '1px solid rgba(37, 99, 235, 0.35)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '14.5px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px'
                }}
              >
                <span>👨‍🏫 O'qituvchi sifatida kirish (Demo)</span>
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('Student')}
                disabled={isLoggingInDemo}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '14.5px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px'
                }}
              >
                <span>🎓 O'quvchi sifatida kirish (Demo)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
