import React, { useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import RouteProgressBar from './components/RouteProgressBar';
import { BotanicalAmbientBackdrop } from './components/MotionPrimitives';
import Home from './pages/Home';
import DiseaseDetection from './pages/DiseaseDetection';
import Dashboard from './pages/Dashboard';
import DiseaseInfo from './pages/DiseaseInfo';
import AboutContact from './pages/AboutContact';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminLogin from './pages/AdminLogin';
import Profile from './pages/Profile';

// Route hierarchy for directional sliding
const ROUTE_RANK = {
  '/': 1,
  '/detect': 2,
  '/diseases': 3,
  '/about': 4,
  '/contact': 5,
  '/profile': 6,
  '/login': 7,
  '/register': 8,
  '/admin/login': 9,
  '/admin': 9,
  '/dashboard': 10
};

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}

function AppContent() {
  const location = useLocation();
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const prevPathRef = React.useRef(location.pathname);
  const slideDirRef = React.useRef('right');

  // Compute slide direction synchronously on route change
  if (prevPathRef.current !== location.pathname) {
    const prevRank = ROUTE_RANK[prevPathRef.current] || 1;
    const currentRank = ROUTE_RANK[location.pathname] || 1;
    slideDirRef.current = currentRank < prevRank ? 'left' : 'right';
    prevPathRef.current = location.pathname;
  }

  const slideClass = slideDirRef.current === 'left' ? 'cinematic-slide-left' : 'cinematic-slide-right';

  const isAuthPage = location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/admin/login' ||
    location.pathname === '/admin-login' ||
    location.pathname === '/admin';
  const isDashboard = location.pathname === '/dashboard';
  const isAdminRoute = isDashboard ||
    location.pathname === '/admin/login' ||
    location.pathname === '/admin-login' ||
    location.pathname === '/admin';
  const isHome = location.pathname === '/';
  const isCustomLayout = isAuthPage || isDashboard;

  // While authenticating session from stored JWT, render a subtle loader
  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isAdminRoute ? 'bg-[#030e07]' : 'light-botanical-canvas'}`}>
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // =========================================================================
  // STRICT ADMIN ACCESS CONTROL:
  // When an admin is logged in, they can ONLY view the Admin Dashboard (/dashboard).
  // Any attempt to view regular user pages (Home, Detect, About, Diseases, Contact, Auth)
  // automatically redirects them back to /dashboard.
  // =========================================================================
  if (isAuthenticated && isAdmin && !isDashboard) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div
      className={`min-h-screen flex flex-col font-sans relative ${
        !isAdminRoute
          ? 'light-botanical-canvas text-slate-900 selection:bg-emerald-600 selection:text-white'
          : 'bg-gradient-to-b from-[#0b3420] via-[#082919] to-[#062114] text-gray-100 selection:bg-emerald-500 selection:text-black'
      }`}
    >
      <ScrollToTop />
      <RouteProgressBar />

      {/* Subtle Mint-White botanical backdrop for inner user pages (Home & Auth render their own) */}
      {!isAdminRoute && !isHome && !isAuthPage && (
        <BotanicalAmbientBackdrop theme="light" variant="subtle" />
      )}

      {/* Navigation Header - Custom pages (Auth & Admin Dashboard) use their own dedicated layout */}
      {!isCustomLayout && <Navbar lightTheme={!isAdminRoute} />}

      {/* Main Routed Content with Cinematic Zoom & Slide Transition (Dribbble NicheTech Style) */}
      <main className="flex-grow flex flex-col relative overflow-x-hidden cinematic-transition-container">
        <div key={location.pathname} className={`flex-grow flex flex-col ${slideClass}`}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/detect" element={<DiseaseDetection />} />
            <Route
              path="/dashboard"
              element={
                isAuthenticated && isAdmin ? (
                  <Dashboard />
                ) : (
                  <Navigate to="/admin/login" replace />
                )
              }
            />
            <Route path="/diseases" element={<DiseaseInfo />} />
            <Route path="/about" element={<AboutContact />} />
            <Route path="/contact" element={<AboutContact />} />
            <Route
              path="/profile"
              element={
                isAuthenticated ? (
                  <Profile />
                ) : (
                  <Navigate to="/login" state={{ from: location }} replace />
                )
              }
            />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin-login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminLogin />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </div>
      </main>

      {/* Persistent Footer */}
      {!isCustomLayout && <Footer lightTheme={!isAdminRoute} />}
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'An unexpected UI error occurred.' };
  }

  componentDidCatch(error, errorInfo) {
    console.error('AgriAI UI ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#030e07] text-gray-100 flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full rounded-3xl bg-[#06180e] border border-emerald-500/30 p-8 text-center space-y-4 shadow-2xl">
            <h2 className="text-xl font-black text-white">Something went wrong</h2>
            <p className="text-xs text-gray-400 leading-relaxed">
              {this.state.errorMessage || 'A temporary display issue occurred. Reloading usually resolves this right away.'}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => window.location.assign('/')}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition-colors cursor-pointer"
              >
                Return Home
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-gray-200 text-xs font-bold transition-colors cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AuthProvider>
          <LanguageProvider>
            <AppContent />
          </LanguageProvider>
        </AuthProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
