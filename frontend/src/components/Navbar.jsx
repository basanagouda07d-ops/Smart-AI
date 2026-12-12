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

export default function Navbar({ lightTheme = false }) {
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
        lightTheme
          ? isScrolled
            ? 'backdrop-blur-xl bg-white/90 border-b border-emerald-100 shadow-[0_6px_26px_rgba(16,185,129,0.08)]'
            : 'bg-white/70 backdrop-blur-md border-b border-emerald-100/70'
          : isScrolled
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
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform duration-300 ${
                lightTheme
                  ? 'bg-gradient-to-br from-emerald-500 to-green-600 shadow-[0_6px_16px_rgba(22,163,74,0.25)]'
                  : 'bg-gradient-to-br from-emerald-400 to-green-600 shadow-[0_0_20px_rgba(34,197,94,0.4)]'
              }`}>
                <Sprout className={`w-7 h-7 stroke-[2.2] ${lightTheme ? 'text-white' : 'text-black'}`} />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className={`text-2xl font-extrabold tracking-tight font-sans ${lightTheme ? 'text-slate-900' : 'text-white'}`}>
                    Allium<span className={lightTheme ? 'text-emerald-700' : 'text-emerald-400'}>AI</span>
                  </span>
                  <span className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${
                    lightTheme
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  }`}>
                    v2.0
                  </span>
                </div>
                <span className={`text-[11px] font-medium tracking-wide ${lightTheme ? 'text-emerald-700/80' : 'text-emerald-400/80'}`}>
                  Smart Farming. Better Tomorrow.
                </span>
              </div>
            </Link>
          </motion.div>

          {/* Center Navigation Links (Desktop) */}
          <nav className={`hidden md:flex items-center gap-1 rounded-full px-3 py-1.5 backdrop-blur-md ${
            lightTheme
              ? 'bg-emerald-50/70 border border-emerald-200/70 shadow-xs'
              : 'bg-[#071d11]/70 border border-emerald-500/20 shadow-inner'
          }`}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `relative group flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-transform duration-200 hover:scale-[1.03] ${
                      lightTheme
                        ? isActive
                          ? 'text-emerald-900 font-semibold'
                          : 'text-slate-600 hover:text-emerald-800'
                        : isActive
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
                          className={`absolute inset-0 rounded-full -z-0 ${
                            lightTheme
                              ? 'bg-emerald-100/90 border border-emerald-300/80 shadow-xs'
                              : 'bg-emerald-700/40 border border-emerald-400/35 shadow-[0_0_15px_rgba(34,197,94,0.25)]'
                          }`}
                        />
                      )}
                      <Icon className="w-4 h-4 stroke-[2] relative z-10" />
                      <span className="relative z-10">{item.name}</span>
                      {!isActive && (
                        <span className={`absolute bottom-1 left-4 right-4 h-[1.5px] scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left rounded-full ${
                          lightTheme ? 'bg-emerald-600/80' : 'bg-emerald-400/80'
                        }`} />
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
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer shadow-xs ${
                  lightTheme
                    ? 'bg-white border-emerald-200 hover:border-emerald-400 text-slate-700'
                    : 'bg-[#071d11]/90 border-emerald-500/25 hover:border-emerald-400 text-gray-200'
                }`}
                title="Regional languages for onion growers"
              >
                <Globe className={`w-3.5 h-3.5 ${lightTheme ? 'text-emerald-600' : 'text-emerald-400'}`} />
                <span>{currentLanguageInfo.flag}</span>
                <span>{currentLanguageInfo.nativeName}</span>
                <ChevronDown className="w-3 h-3 text-gray-400 ml-0.5" />
              </button>

              {langDropdownOpen && (
                <div className={`absolute right-0 mt-2 w-64 rounded-2xl border p-2 shadow-2xl space-y-1 animate-fadeIn z-50 ${
                  lightTheme
                    ? 'bg-white border-emerald-200 text-slate-800'
                    : 'bg-[#06180e] border-emerald-500/30'
                }`}>
                  <div className={`px-2.5 py-1 text-[10px] uppercase font-bold tracking-wider border-b ${
                    lightTheme ? 'text-emerald-700 border-emerald-100' : 'text-emerald-400 border-emerald-500/15'
                  }`}>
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
                        lightTheme
                          ? language === l.code
                            ? 'bg-emerald-50 text-emerald-900 font-bold border border-emerald-200'
                            : 'text-slate-700 hover:bg-emerald-50/70'
                          : language === l.code
                            ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40'
                            : 'text-gray-300 hover:bg-emerald-900/40 hover:text-white'
                      }`}
                    >
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span>{l.flag}</span>
                          <span className="font-bold">{l.nativeName}</span>
                          <span className={`text-[10px] ${lightTheme ? 'text-slate-500' : 'text-gray-400'}`}>({l.name})</span>
                        </div>
                        <span className={`text-[9.5px] font-mono mt-0.5 pl-5 ${lightTheme ? 'text-emerald-700/80' : 'text-emerald-400/80'}`}>
                          {l.belt.split('(')[0]}
                        </span>
                      </div>
                      {language === l.code && <Check className={`w-3.5 h-3.5 stroke-[3] shrink-0 ${lightTheme ? 'text-emerald-600' : 'text-emerald-400'}`} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className={`flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border transition-all text-left ${
                    lightTheme
                      ? 'bg-white border-emerald-200 hover:border-emerald-400 shadow-xs'
                      : 'bg-[#082214] border-emerald-500/30 hover:border-emerald-400'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full border flex items-center justify-center font-bold text-xs ${
                    lightTheme
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                      : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  }`}>
                    {user?.fullName?.charAt(0) || 'U'}
                  </div>
                  <div className="flex flex-col pr-1">
                    <span className={`text-xs font-bold leading-tight ${lightTheme ? 'text-slate-900' : 'text-white'}`}>
                      {user?.fullName || 'Grower'}
                    </span>
                    <span className={`text-[10px] font-medium ${lightTheme ? 'text-emerald-700' : 'text-emerald-400'}`}>
                      {user?.role || 'Farmer'}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <div className={`absolute right-0 mt-2 w-56 rounded-2xl border p-2 shadow-2xl space-y-1 animate-fadeIn z-50 ${
                    lightTheme ? 'bg-white border-emerald-200' : 'bg-[#06180e] border-emerald-500/30'
                  }`}>
                    <div className={`px-3 py-2 border-b ${lightTheme ? 'border-emerald-100' : 'border-emerald-500/15'}`}>
                      <div className={`text-xs font-bold ${lightTheme ? 'text-slate-900' : 'text-white'}`}>{user?.farmName}</div>
                      <div className={`text-[11px] truncate ${lightTheme ? 'text-slate-500' : 'text-gray-400'}`}>{user?.email}</div>
                    </div>

                    {isAdmin && (
                      <Link
                        to="/dashboard"
                        onClick={() => setUserDropdownOpen(false)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                          lightTheme ? 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900' : 'text-gray-200 hover:bg-emerald-900/40 hover:text-white'
                        }`}
                      >
                        <BarChart3 className={`w-4 h-4 ${lightTheme ? 'text-emerald-600' : 'text-emerald-400'}`} />
                        <span>Admin Dashboard</span>
                      </Link>
                    )}

                    <Link
                      to="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                        lightTheme ? 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900' : 'text-gray-200 hover:bg-emerald-900/40 hover:text-white'
                      }`}
                    >
                      <User className={`w-4 h-4 ${lightTheme ? 'text-emerald-600' : 'text-emerald-400'}`} />
                      <span>My Profile & Reports</span>
                    </Link>

                    <Link
                      to="/detect"
                      onClick={() => setUserDropdownOpen(false)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                        lightTheme ? 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900' : 'text-gray-200 hover:bg-emerald-900/40 hover:text-white'
                      }`}
                    >
                      <Scan className={`w-4 h-4 ${lightTheme ? 'text-emerald-600' : 'text-emerald-400'}`} />
                      <span>Disease Diagnostic Lab</span>
                    </Link>

                    <button
                      onClick={handleLogout}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors text-left ${
                        lightTheme ? 'text-red-600 hover:bg-red-50' : 'text-red-400 hover:bg-red-500/15'
                      }`}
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
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border transition-all shadow-sm ${
                    lightTheme
                      ? 'text-emerald-800 bg-white border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50'
                      : 'text-emerald-300 bg-emerald-950/70 border-emerald-500/40 hover:bg-emerald-900/80 hover:text-white'
                  }`}
                >
                  <LogIn className={`w-3.5 h-3.5 ${lightTheme ? 'text-emerald-700' : 'text-emerald-400'}`} />
                  <span>Login</span>
                </Link>

                <button
                  onClick={() => navigate('/login')}
                  className={`flex items-center gap-1.5 px-5 py-2 rounded-full font-bold text-xs transition-all transform hover:scale-105 ${
                    lightTheme
                      ? 'light-glow-btn text-white'
                      : 'glow-btn text-[#03150b] shadow-[0_0_20px_rgba(74,222,128,0.4)]'
                  }`}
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
              className={`p-2 rounded-lg border focus:outline-none ${
                lightTheme
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-emerald-950/60 text-emerald-400 border-emerald-500/30 hover:bg-emerald-900/60'
              }`}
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
            className={`md:hidden backdrop-blur-xl border-b px-4 pt-3 pb-6 space-y-2 ${
              lightTheme ? 'bg-white/95 border-emerald-100' : 'bg-[#05170d]/95 border-emerald-500/20'
            }`}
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
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                    lightTheme
                      ? isActive
                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold'
                        : 'text-slate-700 hover:bg-emerald-50/70'
                      : isActive
                        ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-400/30 font-semibold'
                        : 'text-gray-300 hover:bg-emerald-900/40 hover:text-white'
                  }`
                }
              >
                <Icon className={`w-5 h-5 ${lightTheme ? 'text-emerald-600' : 'text-emerald-400'}`} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}

          {/* Mobile Regional Language Selector */}
          <div className={`pt-2 pb-1 border-t ${lightTheme ? 'border-emerald-100' : 'border-emerald-500/15'}`}>
            <div className={`text-[10px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5 ${lightTheme ? 'text-emerald-700' : 'text-emerald-400'}`}>
              <Globe className="w-3.5 h-3.5" />
              <span>Language / भाषा / ಭಾಷೆ (Onion Belts)</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {languages.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLanguage(l.code)}
                  className={`flex items-center gap-2 p-2 rounded-xl text-xs font-semibold text-left transition-all border ${
                    lightTheme
                      ? language === l.code
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-300 font-bold'
                        : 'bg-slate-50 text-slate-700 border-emerald-100'
                      : language === l.code
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold'
                        : 'bg-[#061c10] text-gray-300 border-emerald-500/15'
                  }`}
                >
                  <span>{l.flag}</span>
                  <span>{l.nativeName}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={`pt-3 border-t space-y-2 ${lightTheme ? 'border-emerald-100' : 'border-emerald-500/20'}`}>
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 text-xs rounded-xl border flex items-center justify-between transition-colors ${
                    lightTheme
                      ? 'text-slate-700 bg-emerald-50/60 border-emerald-200 hover:border-emerald-400'
                      : 'text-gray-300 bg-[#071e11] border-emerald-500/20 hover:border-emerald-400/50'
                  }`}
                >
                  <div>
                    <div className={`font-bold ${lightTheme ? 'text-slate-900' : 'text-white'}`}>{user?.fullName}</div>
                    <div className={`text-[11px] ${lightTheme ? 'text-emerald-700' : 'text-emerald-400'}`}>{user?.farmName}</div>
                  </div>
                  <span className={`text-[11px] font-bold ${lightTheme ? 'text-emerald-700' : 'text-emerald-300'}`}>View Reports →</span>
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold ${
                    lightTheme ? 'bg-red-50 text-red-600' : 'bg-red-500/20 text-red-300'
                  }`}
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
                    className={`py-2.5 rounded-xl text-center text-xs font-bold flex items-center justify-center gap-1.5 ${
                      lightTheme ? 'light-glow-btn text-white' : 'glow-btn text-black'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Get Started</span>
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`py-2.5 rounded-xl text-center text-xs font-bold border ${
                      lightTheme
                        ? 'text-emerald-800 bg-white border-emerald-200'
                        : 'text-emerald-300 bg-emerald-950/60 border-emerald-500/30'
                    }`}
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
