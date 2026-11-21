import { Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LanswitchPortalPage from './pages/LanswitchPortalPage';
import TeacherDashboardPage from './pages/TeacherDashboardPage';
import StudentMiniAppPage from './pages/StudentMiniAppPage';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import MoviesPage from './pages/MoviesPage';
import VocabularyPage from './pages/VocabularyPage';
import GrammarPage from './pages/GrammarPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import SettingsPage from './pages/SettingsPage';
import MainLayout from './layouts/MainLayout';
import MagicLoginPage from './pages/MagicLoginPage';
import AuthModal from './components/AuthModal';
import PlayerPage from './pages/PlayerPage';
import VerifyReceiptPage from './pages/VerifyReceiptPage';
import DocumentationPage from './pages/DocumentationPage';
import ProtectedRoute from './components/ProtectedRoute';

function SmartRoleRoute() {
  const { user, isAuthenticated, isAuthLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const search = searchParams.toString() ? `?${searchParams.toString()}` : '';

  // 1. Agar avtorizatsiya tekshirilayotgan bo'lsa (Telegram Mini App yoki token)
  if (isAuthLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#090d16',
        color: '#38bdf8'
      }}>
        <div style={{
          width: '38px',
          height: '38px',
          border: '3px solid rgba(56, 189, 248, 0.2)',
          borderTopColor: '#38bdf8',
          borderRadius: '50%',
          animation: 'lanswitch-spin 0.8s linear infinite'
        }} />
        <style>{`
          @keyframes lanswitch-spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // 2. FOYDALANUVCHI LOGIN QILMAGAN BO'LSA:
  // Har qanday holatda ham (hatto URL da ?role=teacher yoki ?role=student bo'lsa ham)
  // hech qanday /teacher yoki /student ochilmasin! Birdan asosiy LandingPage ochiladi!
  if (!isAuthenticated || !user) {
    return <LandingPage />;
  }

  // 3. FOYDALANUVCHI TIZIMGA KIRGAN BO'LSA:
  const roleParam = searchParams.get('role')?.toLowerCase() || searchParams.get('branch')?.toLowerCase();
  const hasAssignment = searchParams.has('assignment_id') || searchParams.has('assignmentId') || searchParams.has('group_id');
  if (hasAssignment || roleParam === 'student') {
    return <Navigate to={`/student${search}`} replace />;
  }
  if (roleParam === 'teacher') {
    return <Navigate to={`/teacher${search}`} replace />;
  }

  // Foydalanuvchining o'z roli bo'yicha yo'naltirish
  if (user.role === 'Teacher') {
    return <Navigate to={`/teacher${search}`} replace />;
  }
  if (user.role === 'Student') {
    return <Navigate to={`/student${search}`} replace />;
  }

  // Saqlangan oxirgi marshrut bo'yicha
  const savedRoute = localStorage.getItem('lanswitch_last_route');
  if (savedRoute && savedRoute.startsWith('/teacher')) {
    return <Navigate to={`/teacher${search}`} replace />;
  }
  if (savedRoute && savedRoute.startsWith('/student')) {
    return <Navigate to={`/student${search}`} replace />;
  }

  // Standart holatda student ga yo'naltirish
  return <Navigate to={`/student${search}`} replace />;
}

function App() {
  return (
    <div className="app-container">
      <Routes>
        {/* Lanswitch New Platform Routes */}
        <Route path="/" element={<SmartRoleRoute />} />
        <Route path="/tma" element={<SmartRoleRoute />} />
        <Route
          path="/portal"
          element={
            <ProtectedRoute>
              <LanswitchPortalPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher"
          element={
            <ProtectedRoute>
              <TeacherDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student"
          element={
            <ProtectedRoute>
              <StudentMiniAppPage />
            </ProtectedRoute>
          }
        />

        {/* Movie Player Routes (Standalone, no legacy Sidebar/Header) */}
        <Route path="/player/:mediaId" element={<PlayerPage />} />
        <Route path="/legacy/player/:mediaId" element={<PlayerPage />} />

        {/* Standalone Admin Panel & Verification */}
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/verify-receipt/:id" element={<VerifyReceiptPage />} />

        {/* Documentation Portal */}
        <Route path="/docs" element={<DocumentationPage />} />
        <Route path="/documentation" element={<DocumentationPage />} />

        {/* Landing and Auth Routes */}
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/auth/login" element={<MagicLoginPage />} />
        <Route
          path="/legacy"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="movies" element={<MoviesPage />} />
          <Route path="vocabulary" element={<VocabularyPage />} />
          <Route path="grammar" element={<GrammarPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="admin" element={<AdminPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>

      <AuthModal />
    </div>
  );
}

export default App;
