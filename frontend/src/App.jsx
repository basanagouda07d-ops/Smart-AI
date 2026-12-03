import React, { useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import RouteProgressBar from './components/RouteProgressBar';
import Home from './pages/Home';
import DiseaseDetection from './pages/DiseaseDetection';
import Dashboard from './pages/Dashboard';
import DiseaseInfo from './pages/DiseaseInfo';
import AboutContact from './pages/AboutContact';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminLogin from './pages/AdminLogin';

// Route hierarchy for directional sliding
const ROUTE_RANK = {
  '/': 1,
  '/detect': 2,
  '/diseases': 3,
  '/about': 4,
  '/contact': 5,
  '/login': 6,
  '/register': 7,
  '/admin/login': 8,
  '/admin': 8,
  '/dashboard': 9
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
    location.pathname === '/admin';
  const isDashboard = location.pathname === '/dashboard';
  const isCustomLayout = isAuthPage || isDashboard;

  // While authenticating session from stored JWT, render a subtle loader
  if (loading) {
    return (
      <div className="min-h-screen bg-[#030e07] flex items-center justify-center">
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
    <div className="min-h-screen flex flex-col bg-[#030e07] text-gray-100 font-sans relative selection:bg-emerald-500 selection:text-black">
      <ScrollToTop />
      <RouteProgressBar />

      {/* Navigation Header - Custom pages (Auth & Admin Dashboard) use their own dedicated layout */}
      {!isCustomLayout && <Navbar />}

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
      {!isCustomLayout && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </AuthProvider>
  );
}
