import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import {
  Download,
  FileText,
  ArrowLeft,
  BookOpen,
  Sparkles,
  Search,
  GraduationCap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './DocumentationPage.css';

const DocumentationPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Active manual: 'teacher' or 'student'
  const roleParam = searchParams.get('role');
  const [activeTab, setActiveTab] = useState<'teacher' | 'student'>(() => {
    if (roleParam === 'student') return 'student';
    if (roleParam === 'teacher') return 'teacher';
    if (user?.role === 'Student') return 'student';
    return 'teacher';
  });

  const [mdContent, setMdContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Update query param when tab changes
  const handleTabChange = (tab: 'teacher' | 'student') => {
    setActiveTab(tab);
    setSearchParams({ role: tab });
  };

  // Fetch corresponding markdown file from /docs
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    const docPath = activeTab === 'teacher' ? '/manuals/teacher_manual.md' : '/manuals/student_manual.md';

    fetch(docPath)
      .then((res) => {
        if (!res.ok) throw new Error('Qo‘llanma topilmadi');
        return res.text();
      })
      .then((text) => {
        if (isMounted) {
          setMdContent(text);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error(err);
          setMdContent('# Hujjatni yuklab bo‘lmadi\nIltimos, internet aloqasini tekshiring yoki PDF faylni yuklab oling.');
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [activeTab]);

  const [activeSection, setActiveSection] = useState<string>('');

  // Table of Contents for quick navigation
  const teacherSections = [
    { title: '1. Tizim arxitekturasi va kirish', anchor: '#1-tizim-arxitekturasi-va-kirish' },
    { title: '2. Telegram guruhni tizimga ulash', anchor: '#2-telegram-guruhni-tizimga-ulash-va-sinxronlash' },
    { title: '3. Sinf xonasi va guruh monitoringi', anchor: '#3-sinf-xonasi-classroom-va-guruh-monitoringi' },
    { title: '4. O‘quvchilar ro‘yxati va nazorat', anchor: '#4-oquvchilar-royxati-va-individual-nazorat' },
    { title: '5. Vazifa tuzish va AI buyruq paneli', anchor: '#5-yangi-topshiriq-uyga-vazifa-tuzish-va-ai-buyruq-paneli' },
    { title: '6. Javoblarni tekshirish (Submissions)', anchor: '#6-oquvchilar-javoblarini-tekshirish-submissions-review' },
    { title: '7. Lug‘atlar va AI Vocab Generator', anchor: '#7-lugatlar-markazi-va-ai-vocab-generator' },
    { title: '8. Kinolar va seriallar markazi', anchor: '#8-kinolar-va-seriallar-markazi-cine-experience-hub' }
  ];

  const studentSections = [
    { title: '1. Ilovaga kirish va boshqaruv', anchor: '#1-ilovaga-kirish-va-boshqaruv' },
    { title: '2. Uyga vazifalar (Topshiriqlar)', anchor: '#2-uyga-vazifalar-topshiriqlar-paneli' },
    { title: '3. Vazifalarni topshirish bosqichlari', anchor: '#3-vazifalarni-topshirish-bosqichlari' },
    { title: '4. Lug‘atlar va Flashcardlar', anchor: '#4-lugatlar-bolimi-darsliklar-va-flashcardlar' },
    { title: '5. Kinolar va seriallar katalogi', anchor: '#5-kinolar-va-seriallar-katalogi' },
    { title: '6. Aqlli Player va Subtitrlar tahlili', anchor: '#6-aqlli-video-player-va-jonli-subtitrlar-tahlili' },
    { title: '7. Mobil telefonda foydalanish', anchor: '#7-mobil-telefonda-foydalanish-telegram-mini-app' },
    { title: '8. Jarimalar tizimi va qoidalar', anchor: '#8-jarimalar-tizimi-va-tartib-qoidalar' }
  ];

  const currentSections = activeTab === 'teacher' ? teacherSections : studentSections;
  const filteredSections = searchQuery
    ? currentSections.filter((s) => s.title.toLowerCase().includes(searchQuery.toLowerCase()))
    : currentSections;

  const scrollToSection = (anchor: string) => {
    const rawId = anchor.replace('#', '');
    const prefix = rawId.split('-')[0];
    const normalizedId = rawId.replace(/--+/g, '-');

    const el =
      document.getElementById(rawId) ||
      document.getElementById(normalizedId) ||
      Array.from(document.querySelectorAll<HTMLHeadingElement>('h2')).find((h) => {
        const text = h.textContent?.trim() || '';
        return (
          h.id === rawId ||
          h.id === normalizedId ||
          text.startsWith(`${prefix}.`) ||
          text.startsWith(prefix)
        );
      });

    if (el) {
      const yOffset = -90;
      const y = el.getBoundingClientRect().top + window.scrollY + yOffset;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      setActiveSection(el.id || rawId);
      window.history.replaceState(null, '', `#${el.id || rawId}`);
    }
  };

  // ScrollSpy: highlight active TOC item as user scrolls
  useEffect(() => {
    if (isLoading) return;

    const handleScroll = () => {
      const headings = Array.from(document.querySelectorAll<HTMLHeadingElement>('h2[id]'));
      if (headings.length === 0) return;

      const scrollPosition = window.scrollY + 140;
      let currentActive = '';

      for (const h of headings) {
        if (h.offsetTop <= scrollPosition) {
          currentActive = h.id;
        } else {
          break;
        }
      }

      if (currentActive) {
        setActiveSection(currentActive);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLoading, mdContent]);

  const pdfUrl = activeTab === 'teacher' ? '/manuals/teacher_manual.pdf' : '/manuals/student_manual.pdf';
  const mdUrl = activeTab === 'teacher' ? '/manuals/teacher_manual.md' : '/manuals/student_manual.md';
  const pdfDownloadName = activeTab === 'teacher' ? 'Lanswitch_Oqituvchi_Qollanmasi.pdf' : 'Lanswitch_Oquvchi_Qollanmasi.pdf';
  const mdDownloadName = activeTab === 'teacher' ? 'Lanswitch_Oqituvchi_Qollanmasi.md' : 'Lanswitch_Oquvchi_Qollanmasi.md';

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else if (user?.role === 'Teacher') {
      navigate('/teacher');
    } else if (user?.role === 'Student') {
      navigate('/student');
    } else {
      navigate('/');
    }
  };

  return (
    <div className="doc-page-root">
      {/* ---------------- TOPBAR ---------------- */}
      <header className="doc-topbar">
        <div className="doc-topbar-left">
          <button type="button" onClick={handleBack} className="btn-doc-back">
            <ArrowLeft size={16} />
            <span>Ortga</span>
          </button>

          <Link to="/" className="doc-brand-title">
            <span>Lan<span style={{ color: 'var(--doc-cyan)' }}>switch</span></span>
            <span className="doc-brand-badge">Qo‘llanma</span>
          </Link>
        </div>

        <div className="doc-topbar-right">
          <a
            href={pdfUrl}
            download={pdfDownloadName}
            className="btn-doc-download-pdf"
            title="A4 formatdagi to'liq rasmli qo'llanmani PDF qilib yuklab olish"
          >
            <Download size={16} />
            <span>PDF Yuklab Olish</span>
            <span style={{ fontSize: '11px', opacity: 0.85, fontWeight: 700 }}>
              ({activeTab === 'teacher' ? '3.9 MB' : '4.6 MB'})
            </span>
          </a>

          <a
            href={mdUrl}
            download={mdDownloadName}
            className="btn-doc-download-md"
            title="Markdown faylni yuklab olish"
          >
            <FileText size={15} />
            <span>.MD</span>
          </a>
        </div>
      </header>

      {/* ---------------- ROLE SWITCHER & SEARCH ---------------- */}
      <div className="doc-role-bar">
        <div className="doc-role-tabs">
          <button
            type="button"
            className={`doc-role-tab ${activeTab === 'teacher' ? 'active' : ''}`}
            onClick={() => handleTabChange('teacher')}
          >
            <BookOpen size={16} />
            <span>👨‍🏫 O‘qituvchilar uchun</span>
          </button>

          <button
            type="button"
            className={`doc-role-tab ${activeTab === 'student' ? 'active' : ''}`}
            onClick={() => handleTabChange('student')}
          >
            <GraduationCap size={16} />
            <span>🎓 O‘quvchilar uchun</span>
          </button>
        </div>

        <div className="doc-search-box">
          <Search size={15} color="var(--doc-text-muted)" />
          <input
            type="text"
            className="doc-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Bo‘limlarni qidirish..."
          />
        </div>
      </div>

      {/* ---------------- MAIN LAYOUT: SIDEBAR + CONTENT ---------------- */}
      <div className="doc-main-layout">
        {/* Sidebar TOC */}
        <aside className="doc-sidebar">
          <div className="doc-toc-title">
            <Sparkles size={14} />
            <span>Mundarija ({filteredSections.length})</span>
          </div>

          <ul className="doc-toc-list">
            {filteredSections.map((sec, idx) => {
              const secId = sec.anchor.replace('#', '');
              const secIdNormalized = secId.replace(/--+/g, '-');
              const isActive = activeSection === secId || activeSection === secIdNormalized;

              return (
                <li key={idx}>
                  <a
                    href={sec.anchor}
                    className={`doc-toc-link ${isActive ? 'active' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(sec.anchor);
                    }}
                  >
                    {sec.title}
                  </a>
                </li>
              );
            })}
          </ul>

          <div style={{ marginTop: '28px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '14px', border: '1px solid var(--doc-border)' }}>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#FFFFFF', marginBottom: '6px' }}>
              📥 Ofline foydalanish
            </div>
            <p style={{ fontSize: '12px', color: 'var(--doc-text-muted)', lineHeight: 1.4, margin: '0 0 10px' }}>
              Qo‘llanmani telefon yoki kompyuteringizga saqlab oling.
            </p>
            <a
              href={pdfUrl}
              download={pdfDownloadName}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '8px',
                background: 'rgba(37,99,235,0.2)',
                color: 'var(--doc-cyan)',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 800,
                textDecoration: 'none',
                border: '1px solid rgba(56,189,248,0.3)'
              }}
            >
              <Download size={14} />
              <span>PDF ni yuklash</span>
            </a>
          </div>
        </aside>

        {/* Content Area */}
        <main className="doc-content-area">
          <div className="doc-header-banner">
            <div className="doc-header-info">
              <h1>
                {activeTab === 'teacher'
                  ? '📚 Lanswitch — O‘qituvchilar uchun To‘liq Yo‘riqnoma'
                  : '🎓 Lanswitch — O‘quvchilar (Talabalar) uchun To‘liq Yo‘riqnoma'}
              </h1>
              <p>
                {activeTab === 'teacher'
                  ? 'Telegram guruhni botga ulash, AI yordamida topshiriqlar tuzish, so‘zlar jamlanmasi va o‘quvchilar javoblarini tekshirish bo‘yicha qo‘llanma.'
                  : 'Uyga vazifalarni bajarish, audio topshiriqlar jo‘natish, flashcardlar bilan so‘z yodlash va kinolarni subtitr tahlili bilan ko‘rish bo‘yicha qo‘llanma.'}
              </p>
            </div>

            <a
              href={pdfUrl}
              download={pdfDownloadName}
              className="btn-doc-download-pdf"
            >
              <Download size={16} />
              <span>PDF Yuklab Olish</span>
            </a>
          </div>

          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--doc-text-muted)' }}>
              Qo‘llanma yuklanmoqda...
            </div>
          ) : (
            <article className="doc-markdown-body">
              <ReactMarkdown
                components={{
                  h2: ({ children, ...props }) => {
                    const text = React.Children.toArray(children).join('');
                    const slug = text
                      .toLowerCase()
                      .replace(/['‘’ʻ`]/g, '')
                      .replace(/[^\w\s-]/g, '')
                      .trim()
                      .replace(/\s+/g, '-');
                    return (
                      <h2 id={slug} style={{ scrollMarginTop: '110px' }} {...props}>
                        {children}
                      </h2>
                    );
                  },
                  a: ({ href, children, ...props }) => {
                    if (href && href.startsWith('#')) {
                      return (
                        <a
                          href={href}
                          onClick={(e) => {
                            e.preventDefault();
                            scrollToSection(href);
                          }}
                          {...props}
                        >
                          {children}
                        </a>
                      );
                    }
                    return (
                      <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
                        {children}
                      </a>
                    );
                  },
                  img: ({ src, alt, ...props }) => {
                    let finalSrc = src || '';
                    if (finalSrc.startsWith('/') || finalSrc.includes('/screenshots/')) {
                      const filename = finalSrc.split('/').pop();
                      finalSrc = `/screenshots/${filename}`;
                    }
                    return (
                      <figure style={{ margin: '24px 0', textAlign: 'center' }}>
                        <img
                          src={finalSrc}
                          alt={alt || 'Qo‘llanma rasmi'}
                          style={{
                            maxWidth: '100%',
                            borderRadius: '14px',
                            border: '1.5px solid rgba(255,255,255,0.15)',
                            boxShadow: '0 8px 30px rgba(0,0,0,0.5)'
                          }}
                          {...props}
                        />
                        {alt && (
                          <figcaption style={{ fontSize: '13px', color: 'var(--doc-text-muted)', marginTop: '8px', fontStyle: 'italic' }}>
                            {alt}
                          </figcaption>
                        )}
                      </figure>
                    );
                  },
                  blockquote: ({ children }) => {
                    const text = children?.toString() || '';
                    if (text.includes('[!NOTE]')) {
                      return <div style={{ background: 'rgba(37,99,235,0.12)', borderLeft: '4px solid #3B82F6', padding: '12px 18px', borderRadius: '0 10px 10px 0', margin: '18px 0' }}>{children}</div>;
                    }
                    if (text.includes('[!TIP]')) {
                      return <div style={{ background: 'rgba(16,185,129,0.12)', borderLeft: '4px solid #10B981', padding: '12px 18px', borderRadius: '0 10px 10px 0', margin: '18px 0' }}>{children}</div>;
                    }
                    if (text.includes('[!IMPORTANT]')) {
                      return <div style={{ background: 'rgba(245,158,11,0.12)', borderLeft: '4px solid #F59E0B', padding: '12px 18px', borderRadius: '0 10px 10px 0', margin: '18px 0' }}>{children}</div>;
                    }
                    if (text.includes('[!WARNING]')) {
                      return <div style={{ background: 'rgba(239,68,68,0.12)', borderLeft: '4px solid #EF4444', padding: '12px 18px', borderRadius: '0 10px 10px 0', margin: '18px 0' }}>{children}</div>;
                    }
                    return <blockquote>{children}</blockquote>;
                  }
                }}
              >
                {mdContent}
              </ReactMarkdown>
            </article>
          )}
        </main>
      </div>
    </div>
  );
};

export default DocumentationPage;
