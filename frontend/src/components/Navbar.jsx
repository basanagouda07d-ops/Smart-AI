import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sprout,
  Scan,
  Info,
  BarChart3,
  Mail,
  ChevronRight,
  Menu,
  X,
  Home as HomeIcon,
  LogIn,
  User,
  LogOut,
  ChevronDown,
  Globe,
  Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { language, setLanguage, languages, currentLanguageInfo } = useLanguage();

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { name: 'Home', path: '/', icon: HomeIcon },
    { name: 'Disease Detection', path: '/detect', icon: Scan },
    ...(isAuthenticated && !isAdmin ? [{ name: 'My Profile', path: '/profile', icon: User }] : []),
    { name: 'About', path: '/about', icon: Info },
    ...(isAdmin ? [{ name: 'Admin Dashboard', path: '/dashboard', icon: BarChart3 }] : []),
    { name: 'Contact', path: '/contact', icon: Mail },
  ];

  const handleLogout = () => {
    logout();
    setUserDropdownOpen(false);
    navigate('/');
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'backdrop-blur-xl bg-[#072617]/90 border-b border-emerald-400/25 shadow-[0_8px_30px_rgba(2,20,10,0.45)]'
          : 'bg-[#092d1b]/35 backdrop-blur-sm border-b border-emerald-500/10'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">

          {/* Logo Section */}
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-[0_0_20px_rgba(34,197,94,0.4)] group-hover:scale-105 transition-transform duration-300">
                <Sprout className="w-7 h-7 text-black stroke-[2.2]" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-2xl font-extrabold tracking-tight text-white font-sans">
                    Agri<span className="text-emerald-400">AI</span>
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    v2.0
                  </span>
                </div>
                <span className="text-[11px] font-medium text-emerald-400/80 tracking-wide">
                  Smart Farming. Better Tomorrow.
                </span>
              </div>
            </Link>
          </motion.div>

          {/* Center Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-1 bg-[#071d11]/70 border border-emerald-500/20 rounded-full px-3 py-1.5 backdrop-blur-md shadow-inner">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `relative group flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-transform duration-200 hover:scale-[1.03] ${
                      isActive
                        ? 'text-emerald-300 font-semibold'
                        : 'text-gray-300 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="nav-active-pill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-emerald-700/40 border border-emerald-400/35 shadow-[0_0_15px_rgba(34,197,94,0.25)] -z-0"
                        />
                      )}
                      <Icon className="w-4 h-4 stroke-[2] relative z-10" />
                      <span className="relative z-10">{item.name}</span>
                      {!isActive && (
                        <span className="absolute bottom-1 left-4 right-4 h-[1.5px] bg-emerald-400/80 scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left rounded-full" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Right Action Section: Regional Language Toggle & User / Login */}
          <div className="hidden md:flex items-center gap-2.5">

            {/* Regional Onion Language Toggle */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#071d11]/90 border border-emerald-500/25 hover:border-emerald-400 text-xs font-semibold text-gray-200 transition-all cursor-pointer shadow-xs"
                title="Regional languages for onion growers"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                <span>{currentLanguageInfo.flag}</span>
                <span>{currentLanguageInfo.nativeName}</span>
                <ChevronDown className="w-3 h-3 text-gray-400 ml-0.5" />
              </button>

              {langDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#06180e] border border-emerald-500/30 p-2 shadow-2xl space-y-1 animate-fadeIn z-50">
                  <div className="px-2.5 py-1 text-[10px] uppercase font-bold text-emerald-400 tracking-wider border-b border-emerald-500/15">
                    Onion Belt Regional Languages
                  </div>
                  {languages.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => {
                        setLanguage(l.code);
                        setLangDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer text-left ${
                        language === l.code
                          ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40'
                          : 'text-gray-300 hover:bg-emerald-900/40 hover:text-white'
                      }`}
                    >
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span>{l.flag}</span>
                          <span className="font-bold">{l.nativeName}</span>
                          <span className="text-[10px] text-gray-400">({l.name})</span>
                        </div>
                        <span className="text-[9.5px] text-emerald-400/80 font-mono mt-0.5 pl-5">
                          {l.belt.split('(')[0]}
                        </span>
                      </div>
                      {language === l.code && <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3] shrink-0" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#082214] border border-emerald-500/30 hover:border-emerald-400 transition-all text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 font-bold text-xs">
                    {user?.fullName?.charAt(0) || 'U'}
                  </div>
                  <div className="flex flex-col pr-1">
                    <span className="text-xs font-bold text-white leading-tight">
                      {user?.fullName || 'Grower'}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-medium">
                      {user?.role || 'Farmer'}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#06180e] border border-emerald-500/30 p-2 shadow-2xl space-y-1 animate-fadeIn z-50">
                    <div className="px-3 py-2 border-b border-emerald-500/15">
                      <div className="text-xs font-bold text-white">{user?.farmName}</div>
                      <div className="text-[11px] text-gray-400 truncate">{user?.email}</div>
                    </div>

                    {isAdmin && (
                      <Link
                        to="/dashboard"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-gray-200 hover:bg-emerald-900/40 hover:text-white transition-colors"
                      >
                        <BarChart3 className="w-4 h-4 text-emerald-400" />
                        <span>Admin Dashboard</span>
                      </Link>
                    )}

                    <Link
                      to="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-gray-200 hover:bg-emerald-900/40 hover:text-white transition-colors"
                    >
                      <User className="w-4 h-4 text-emerald-400" />
                      <span>My Profile & Reports</span>
                    </Link>

                    <Link
                      to="/detect"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-gray-200 hover:bg-emerald-900/40 hover:text-white transition-colors"
                    >
                      <Scan className="w-4 h-4 text-emerald-400" />
                      <span>Disease Diagnostic Lab</span>
                    </Link>

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/15 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-emerald-300 bg-emerald-950/70 border border-emerald-500/40 hover:bg-emerald-900/80 hover:text-white transition-all shadow-sm"
                >
                  <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Login</span>
                </Link>

                <button
                  onClick={() => navigate('/login')}
                  className="glow-btn flex items-center gap-1.5 px-5 py-2 rounded-full font-bold text-xs text-[#03150b] shadow-[0_0_20px_rgba(74,222,128,0.4)] transition-all transform hover:scale-105"
                >
                  <span>Get Started</span>
                  <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Hamburger */}
          <div className="flex md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-emerald-950/60 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-900/60 focus:outline-none"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="md:hidden bg-[#05170d]/95 backdrop-blur-xl border-b border-emerald-500/20 px-4 pt-3 pb-6 space-y-2"
          >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-colors ${isActive
                    ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-400/30 font-semibold'
                    : 'text-gray-300 hover:bg-emerald-900/40 hover:text-white'
                  }`
                }
              >
                <Icon className="w-5 h-5 text-emerald-400" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}

          {/* Mobile Regional Language Selector */}
          <div className="pt-2 pb-1 border-t border-emerald-500/15">
            <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>Language / भाषा / ಭಾಷೆ (Onion Belts)</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {languages.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLanguage(l.code)}
                  className={`flex items-center gap-2 p-2 rounded-xl text-xs font-semibold text-left transition-all ${
                    language === l.code
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold'
                      : 'bg-[#061c10] text-gray-300 border border-emerald-500/15'
                  }`}
                >
                  <span>{l.flag}</span>
                  <span>{l.nativeName}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-emerald-500/20 space-y-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 text-xs text-gray-300 bg-[#071e11] rounded-xl border border-emerald-500/20 flex items-center justify-between hover:border-emerald-400/50 transition-colors"
                >
                  <div>
                    <div className="font-bold text-white">{user?.fullName}</div>
                    <div className="text-emerald-400 text-[11px]">{user?.farmName}</div>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-300">View Reports →</span>
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-red-500/20 text-red-300 text-xs font-bold"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="glow-btn py-2.5 rounded-xl text-center text-xs font-bold text-black flex items-center justify-center gap-1.5"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Get Started</span>
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 rounded-xl text-center text-xs font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-500/30"
                  >
                    Register
                  </Link>
                </div>
              </div>
            )}
          </div>
        </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
