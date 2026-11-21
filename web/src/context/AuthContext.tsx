import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { isTelegramWebApp } from '../utils/telegram';

interface User {
  id: number;
  telegramId: string;
  fullName: string;
  profileImage?: string;
  nativeLanguageId: number;
  role?: 'Student' | 'Teacher' | 'Admin' | string;
  isAdmin: boolean;
  createdAt: string;
  balance?: number;
  hasReceivedInitialBonus?: boolean;
  isBlocked?: boolean;
  blockReason?: string;
  blockedAt?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  hasSubscription: boolean;
  hasPriorSubscription: boolean;
  subscription: any | null;
  canClaimBonus: boolean;
  bonusAmount: number;
  minAmount: number;
  claimBonus: (targetPlanId?: string) => Promise<boolean>;
  checkSubscription: () => Promise<void>;
  login: () => void;
  logout: () => void;
  setRole: (role: 'Student' | 'Teacher') => Promise<void>;
  showAuthModal: boolean;
  setShowAuthModal: (show: boolean) => void;
  requireAuth: (callback: () => void) => void;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('lanswitch_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(() => {
    // 1. Agar foydalanuvchi ma'lumotlari localStorage da mavjud bo'lsa, kutish shart emas
    try {
      const saved = localStorage.getItem('lanswitch_user');
      if (saved && JSON.parse(saved)?.id) {
        return false;
      }
    } catch {}

    // 2. Agar token bo'lsa, Telegram WebApp bo'lsa yoki telegram query parametrlari bo'lsa, tekshirish tugashini kutish kerak
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('lanswitch_token');
      const isTg = isTelegramWebApp();
      const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const hasTgParam = Boolean(params?.get('telegram_id') || params?.get('user_id'));
      if (token || isTg || hasTgParam) {
        return true;
      }
    } catch {}

    // 3. Mehmon foydalanuvchi uchun kutish yo'q — darhol false
    return false;
  });

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [subscription, setSubscription] = useState<any | null>(null);
  const [hasSubscription, setHasSubscription] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('lanswitch_user');
      if (saved) {
        const u = JSON.parse(saved);
        if (u?.isAdmin) return true;
      }
    } catch {}
    return false;
  });
  const [hasPriorSubscription, setHasPriorSubscription] = useState<boolean>(false);
  const [blockedState, setBlockedState] = useState<{ isBlocked: boolean; reason?: string } | null>(null);

  const [canClaimBonus, setCanClaimBonus] = useState<boolean>(false);
  const [bonusAmount, setBonusAmount] = useState<number>(25000);
  const [minAmount, setMinAmount] = useState<number>(15000);

  const checkSubscription = async () => {
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('lanswitch_token');
      const res = await fetch('/api/subscription/my', {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setSubscription(data.subscription || null);
        const isSubActive = Boolean(user?.isAdmin || (data.hasActiveSubscription && data.subscription?.isActive));
        setHasSubscription(isSubActive);
        setHasPriorSubscription(Boolean(data.hasPriorSubscription));
        setCanClaimBonus(Boolean(data.canClaimBonus));
        if (data.bonusAmount) setBonusAmount(Number(data.bonusAmount));
        if (data.minAmount) setMinAmount(Number(data.minAmount));
        if (data.user?.balance !== undefined && user) {
          if (user.balance !== data.user.balance || user.hasReceivedInitialBonus !== data.user.hasReceivedInitialBonus) {
            const updated = { 
              ...user, 
              balance: data.user.balance, 
              hasReceivedInitialBonus: data.user.hasReceivedInitialBonus 
            };
            setUser(updated);
            localStorage.setItem('lanswitch_user', JSON.stringify(updated));
          }
        }
      } else {
        setHasSubscription(Boolean(user?.isAdmin));
        setSubscription(null);
        setCanClaimBonus(false);
      }
    } catch {
      setHasSubscription(Boolean(user?.isAdmin));
      setSubscription(null);
      setCanClaimBonus(false);
    }
  };

  const claimBonus = async (targetPlanId?: string): Promise<boolean> => {
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('lanswitch_token');
      const res = await fetch('/api/subscription/claim-bonus', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ targetPlanId })
      });
      if (res.ok) {
        const data = await res.json();
        setCanClaimBonus(false);
        if (data.subscription) {
          setSubscription(data.subscription);
          setHasSubscription(true);
          setHasPriorSubscription(true);
        }
        if (user) {
          const updated = { 
            ...user, 
            balance: data.balance, 
            hasReceivedInitialBonus: true 
          };
          setUser(updated);
          localStorage.setItem('lanswitch_user', JSON.stringify(updated));
        }
        await checkSubscription();
        return true;
      }
      return false;
    } catch (e) {
      console.error('Claim bonus error:', e);
      return false;
    }
  };

  useEffect(() => {
    if (user) {
      if (user.isAdmin) {
        setHasSubscription(true);
      }
      checkSubscription();
    } else {
      setHasSubscription(false);
      setSubscription(null);
    }
  }, [user?.id, user?.isAdmin]);

  const checkAuth = async () => {
    try {
      // 1. Agar Telegram WebApp yoki URL parametrlari bo'lsa, avtomatik kirish
      const urlParams = new URLSearchParams(window.location.search);
      const tg = (window as any).Telegram?.WebApp;
      const tgUser = tg?.initDataUnsafe?.user;
      const queryTgId = urlParams.get('telegram_id') || tgUser?.id?.toString();
      const queryUserId = urlParams.get('user_id');

      const isTeacherRoute = window.location.pathname.startsWith('/teacher') || urlParams.get('role')?.toLowerCase() === 'teacher';
      const isStudentRoute = window.location.pathname.startsWith('/student') || urlParams.get('role')?.toLowerCase() === 'student';
      const requestedRole = isTeacherRoute ? 'Teacher' : (isStudentRoute ? 'Student' : undefined);

      if (tgUser || queryTgId || queryUserId) {
        try {
          const autoRes = await fetch('/api/auth/telegram-auto-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              telegramId: queryTgId || tgUser?.id?.toString(),
              userId: queryUserId ? parseInt(queryUserId, 10) : undefined,
              firstName: tgUser?.first_name,
              lastName: tgUser?.last_name,
              username: tgUser?.username,
              photoUrl: tgUser?.photo_url,
              initData: tg?.initData,
              role: requestedRole
            })
          });
          if (autoRes.ok) {
            const data = await autoRes.json();
            if (data.user?.isBlocked) {
              setBlockedState({ isBlocked: true, reason: data.user.blockReason || 'Hisobingiz bloklangan' });
              setUser(null);
              localStorage.removeItem('lanswitch_user');
              localStorage.removeItem('lanswitch_token');
              localStorage.removeItem('token');
              return;
            }
            if (data.user) {
              setUser(data.user);
              localStorage.setItem('lanswitch_user', JSON.stringify(data.user));
            }
            if (data.accessToken) {
              localStorage.setItem('lanswitch_token', data.accessToken);
              localStorage.setItem('token', data.accessToken);
            }
            return;
          } else if (autoRes.status === 403) {
            const errData = await autoRes.json().catch(() => ({}));
            if (errData.code === 'USER_BLOCKED') {
              setBlockedState({ isBlocked: true, reason: errData.reason || 'Hisobingiz bloklangan' });
              setUser(null);
              localStorage.removeItem('lanswitch_user');
              localStorage.removeItem('lanswitch_token');
              localStorage.removeItem('token');
              return;
            }
          }
        } catch (e) {
          console.warn('Auto login error:', e);
        }
      }

      // 2. Standart /api/users/me tekshirish
      const token = localStorage.getItem('token') || localStorage.getItem('lanswitch_token');
      if (token || user) {
        const response = await fetch('/api/users/me', {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        if (response.ok) {
          const userData = await response.json();
          if (userData.isBlocked) {
            setBlockedState({ isBlocked: true, reason: userData.blockReason || 'Hisobingiz bloklangan' });
            setUser(null);
            localStorage.removeItem('lanswitch_user');
            localStorage.removeItem('lanswitch_token');
            localStorage.removeItem('token');
            return;
          }
          setUser(userData);
          localStorage.setItem('lanswitch_user', JSON.stringify(userData));
        } else if (response.status === 403) {
          const errData = await response.json().catch(() => ({}));
          if (errData.code === 'USER_BLOCKED') {
            setBlockedState({ isBlocked: true, reason: errData.reason || 'Hisobingiz bloklangan' });
            setUser(null);
            localStorage.removeItem('lanswitch_user');
            localStorage.removeItem('lanswitch_token');
            localStorage.removeItem('token');
            return;
          }
        } else if (response.status === 401) {
          setUser(null);
          localStorage.removeItem('lanswitch_user');
          localStorage.removeItem('lanswitch_token');
          localStorage.removeItem('token');
        }
      }
    } catch (e) {
      console.error('Failed to fetch user', e);
    } finally {
      setIsAuthLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
    
    const handleAuthFailed = () => {
      setUser(null);
      setSubscription(null);
      setHasSubscription(false);
      localStorage.removeItem('lanswitch_user');
      localStorage.removeItem('lanswitch_token');
      localStorage.removeItem('token');
      localStorage.removeItem('lanswitch_last_route');
      setIsAuthLoading(false);
    };

    const handleUserBlocked = (e: any) => {
      setBlockedState({ isBlocked: true, reason: e.detail?.reason || 'Hisobingiz administrator tomonidan bloklangan' });
      setUser(null);
      setSubscription(null);
      setHasSubscription(false);
      localStorage.removeItem('lanswitch_user');
      localStorage.removeItem('lanswitch_token');
      localStorage.removeItem('token');
      localStorage.removeItem('lanswitch_last_route');
      setIsAuthLoading(false);
    };
    
    window.addEventListener('auth-failed', handleAuthFailed);
    window.addEventListener('user-blocked', handleUserBlocked);
    return () => {
      window.removeEventListener('auth-failed', handleAuthFailed);
      window.removeEventListener('user-blocked', handleUserBlocked);
    };
  }, []);

  const login = async () => {
    await checkAuth();
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      console.error(e);
    }
    setUser(null);
    setSubscription(null);
    setHasSubscription(false);
    localStorage.removeItem('lanswitch_user');
    localStorage.removeItem('lanswitch_token');
    localStorage.removeItem('token');
    localStorage.removeItem('lanswitch_last_route');
    setIsAuthLoading(false);
  };

  const setRole = async (newRole: 'Student' | 'Teacher') => {
    try {
      let uid = user?.id;
      if (!uid) {
        try {
          const saved = localStorage.getItem('lanswitch_user');
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed?.id) uid = parsed.id;
          }
        } catch {}
      }
      const res = await fetch('/api/users/role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole, userId: uid })
      });
      if (res.ok) {
        const data = await res.json();
        const updated = data.user || (user ? { ...user, role: newRole } : { id: uid, role: newRole });
        setUser(updated);
        localStorage.setItem('lanswitch_user', JSON.stringify(updated));
      } else if (user) {
        const updated = { ...user, role: newRole };
        setUser(updated);
        localStorage.setItem('lanswitch_user', JSON.stringify(updated));
      }
    } catch (e) {
      console.error('Failed to update role', e);
      if (user) {
        const updated = { ...user, role: newRole };
        setUser(updated);
        localStorage.setItem('lanswitch_user', JSON.stringify(updated));
      }
    }
  };

  const requireAuth = (callback: () => void) => {
    if (user) {
      callback();
    } else {
      setShowAuthModal(true);
    }
  };

  return (
    <AuthContext.Provider value={{
        user,
        isAuthenticated: !!user,
        isAuthLoading,
        hasSubscription,
        hasPriorSubscription,
        subscription,
        canClaimBonus,
        bonusAmount,
        minAmount,
        claimBonus,
        checkSubscription,
        login,
        logout,
        setRole,
        showAuthModal,
        setShowAuthModal,
        requireAuth,
        checkAuth
      }}>
      {children}

      {blockedState?.isBlocked && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(7, 11, 20, 0.96)',
          backdropFilter: 'blur(20px)',
          zIndex: 999999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'rgba(15, 23, 42, 0.95)',
            border: '1.5px solid rgba(239, 68, 68, 0.4)',
            borderRadius: '24px',
            maxWidth: '480px',
            width: '100%',
            padding: '36px 28px',
            textAlign: 'center',
            boxShadow: '0 25px 60px rgba(0,0,0,0.8), 0 0 40px rgba(239, 68, 68, 0.15)'
          }}>
            <div style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '2px solid rgba(239, 68, 68, 0.3)',
              color: '#ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '36px',
              margin: '0 auto 20px'
            }}>
              ⛔️
            </div>
            <h2 style={{ color: '#fff', fontSize: '22px', fontWeight: 800, margin: '0 0 10px' }}>
              Hisobingiz bloklangan
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: 1.6, margin: '0 0 20px' }}>
              Sizning profilingiz administrator tomonidan bloklangan bo'lib, platforma va Telegram bot xizmatlaridan foydalanish cheklangan.
            </p>
            {blockedState.reason && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: '14px',
                padding: '14px 16px',
                textAlign: 'left',
                marginBottom: '24px'
              }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#fca5a5', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Bloklash sababi:
                </span>
                <p style={{ color: '#fecaca', fontSize: '14px', margin: '4px 0 0', fontWeight: 600 }}>
                  "{blockedState.reason}"
                </p>
              </div>
            )}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="button"
                onClick={() => {
                  setBlockedState(null);
                  logout();
                  window.location.href = '/';
                }}
                style={{
                  flex: 1,
                  padding: '12px 20px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Chiqish
              </button>
              <a
                href="https://t.me/lanswitchbot"
                target="_blank"
                rel="noreferrer"
                style={{
                  flex: 1,
                  padding: '12px 20px',
                  borderRadius: '12px',
                  background: '#2563eb',
                  color: '#fff',
                  fontWeight: 700,
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                Admin bilan bog'lanish
              </a>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
