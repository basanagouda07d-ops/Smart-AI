import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedCounter, modalOverlayVariant, modalContentVariant } from '../components/MotionPrimitives';
import {
  LayoutDashboard,
  Users,
  History,
  BarChart2,
  Cpu,
  MessageSquare,
  Settings,
  LogOut,
  Menu,
  Bell,
  ChevronDown,
  Scan,
  Bug,
  Sprout,
  Leaf,
  Eye,
  Download,
  Trash2,
  ArrowRight,
  Search,
  Database,
  CheckCircle2,
  RefreshCw,
  Mail,
  MapPin,
  TrendingUp,
  X,
  ExternalLink,
  Shield,
  FileSpreadsheet,
  HelpCircle,
  Check,
  Clock,
  PhoneCall,
  Star,
  FileDown
} from 'lucide-react';
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import {
  getScanHistory,
  deleteScan,
  getAdminUsers,
  getAdminSupportRequests,
  updateSupportRequestStatus,
  deleteSupportRequest,
  getFeedbacks,
  deleteAdminFeedback,
  resolveBackendAssetUrl
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { diseasesData } from '../data/diseasesData';
import { generateFieldReportPdf } from '../utils/generateFieldReportPdf';
import { useLanguage } from '../context/LanguageContext';

// Sidebar menu hierarchy for directional sliding transitions
const ADMIN_MENU_RANK = {
  dashboard: 1,
  users: 2,
  history: 3,
  analytics: 4,
  model: 5,
  feedback: 6,
  help: 7,
  settings: 8
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, loading: authLoading, logout } = useAuth();
  const { language } = useLanguage();

  // Active Sidebar Menu
  const [activeMenu, setActiveMenu] = useState('dashboard'); // 'dashboard' | 'users' | 'history' | 'analytics' | 'model' | 'feedback' | 'settings'
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  // Directional slide calculation on activeMenu switch
  const prevMenuRef = useRef(activeMenu);
  const adminSlideDirRef = useRef('right');

  if (prevMenuRef.current !== activeMenu) {
    const prevRank = ADMIN_MENU_RANK[prevMenuRef.current] || 1;
    const currentRank = ADMIN_MENU_RANK[activeMenu] || 1;
    adminSlideDirRef.current = currentRank < prevRank ? 'left' : 'right';
    prevMenuRef.current = activeMenu;
  }

  const adminSlideClass = adminSlideDirRef.current === 'left' ? 'cinematic-slide-left' : 'cinematic-slide-right';

  // Data states
  const [historyList, setHistoryList] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(false);
  const [viewDetailModal, setViewDetailModal] = useState(null);
  const [timeRange, setTimeRange] = useState('7d');

  // Search states
  const [historySearchTerm, setHistorySearchTerm] = useState('');
  const [userSearchTerm, setUserSearchTerm] = useState('');

  // Agronomy Support inquiries states
  const [supportRequests, setSupportRequests] = useState([]);
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportFilter, setSupportFilter] = useState('all'); // 'all' | 'pending' | 'resolved'
  const [supportSearchTerm, setSupportSearchTerm] = useState('');

  // Grower reviews & feedback states
  const [feedbacksList, setFeedbacksList] = useState([]);
  const [feedbackStats, setFeedbackStats] = useState({ total: 0, averageRating: 0 });
  const [feedbacksLoading, setFeedbacksLoading] = useState(false);
  const [feedbackFilter, setFeedbackFilter] = useState('all'); // 'all' | '5' | '4' | 'recent'

  // 1. Redirect if not authenticated as Admin
  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isAdmin)) {
      navigate('/admin/login', { replace: true });
    }
  }, [authLoading, isAuthenticated, isAdmin, navigate]);

  // Load live scans
  const loadScans = async () => {
    setLoading(true);
    try {
      const scans = await getScanHistory();
      if (Array.isArray(scans) && scans.length > 0) {
        const formatted = scans.map((s, idx) => ({
          idx: idx + 1,
          id: s.id,
          date: s.timestamp || s.date || 'Nov 23, 2026 • 09:45 PM',
          diseaseName: s.diseaseName || s.name || 'Unknown',
          diseaseId: s.diseaseId || 'unknown',
          confidence: s.confidence || 95.5,
          severity: s.severity || 'Moderate',
          location: s.location || 'Field Sector A',
          image: resolveBackendAssetUrl(s.image, '/images/hero-onion.jpg'),
          treatmentStatus: s.diseaseId === 'healthy' ? 'Optimal Vigor' : 'Action Required',
          foliarCoverage: s.foliarCoverage,
          lesionArea: s.lesionArea,
          chlorophyllIndex: s.chlorophyllIndex,
          diagnosticBasis: s.diagnosticBasis,
          userEmail: s.user_email || s.userEmail
        }));
        setHistoryList(formatted);
      } else {
        setHistoryList([]);
      }
    } catch (e) {
      console.error('Error loading scans:', e);
    } finally {
      setLoading(false);
    }
  };

  // Load live users from MongoDB Atlas
  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await getAdminUsers();
      if (res && res.users) {
        setUsersList(res.users);
      }
    } catch (err) {
      console.error('Error loading admin users:', err);
    } finally {
      setUsersLoading(false);
    }
  };

  // Load agronomy and engineering support requests
  const loadSupportRequests = async () => {
    setSupportLoading(true);
    try {
      const res = await getAdminSupportRequests();
      if (res && res.requests) {
        setSupportRequests(res.requests);
      }
    } catch (err) {
      console.error('Error loading support requests:', err);
    } finally {
      setSupportLoading(false);
    }
  };

  // Load grower reviews and feedback
  const loadFeedbacks = async () => {
    setFeedbacksLoading(true);
    try {
      const res = await getFeedbacks();
      if (res && Array.isArray(res.feedbacks)) {
        setFeedbacksList(res.feedbacks);
        setFeedbackStats({ total: Number(res.total || 0), averageRating: Number(res.averageRating || 0) });
      }
    } catch (err) {
      console.error('Error loading feedbacks:', err);
    } finally {
      setFeedbacksLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadScans();
      loadUsers();
      loadSupportRequests();
      loadFeedbacks();

      // Live polling every 5 seconds so new feedbacks and support inquiries appear automatically
      const pollTimer = setInterval(() => {
        loadFeedbacks();
        loadSupportRequests();
      }, 5000);

      return () => clearInterval(pollTimer);
    }
  }, [isAdmin]);

  const handleDeleteFeedback = async (id) => {
    if (!window.confirm('Delete this user review? This cannot be undone.')) return;
    try {
      await deleteAdminFeedback(id);
      setFeedbacksList(prev => prev.filter(f => f.id !== id));
      loadFeedbacks();
    } catch (err) {
      console.error('Error deleting feedback:', err);
      alert('Failed to delete review.');
    }
  };

  const handleToggleSupportStatus = async (reqId, currentStatus) => {
    const nextStatus = currentStatus === 'pending' ? 'resolved' : 'pending';
    try {
      await updateSupportRequestStatus(reqId, nextStatus);
      setSupportRequests(prev =>
        prev.map(r => r.id === reqId ? { ...r, status: nextStatus } : r)
      );
    } catch (err) {
      console.error('Error updating support inquiry status:', err);
      alert('Failed to update inquiry status. Please try again.');
    }
  };

  const handleDeleteSupport = async (reqId) => {
    if (!window.confirm('Delete this support inquiry?')) return;
    try {
      await deleteSupportRequest(reqId);
      setSupportRequests(prev => prev.filter(r => r.id !== reqId));
    } catch (err) {
      console.error('Error deleting support inquiry:', err);
      alert('Failed to delete support inquiry.');
    }
  };

  const handleDeleteScan = async (scanId, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`Delete scan ${scanId}? This will remove it from the backend and storage.`)) {
      return;
    }
    await deleteScan(scanId);
    setHistoryList(prev => prev.filter(item => item.id !== scanId));
    if (viewDetailModal?.id === scanId) {
      setViewDetailModal(null);
    }
  };

  const handleDownloadScan = (row, e) => {
    if (e) e.stopPropagation();
    const link = document.createElement('a');
    link.href = row.image;
    link.download = `${row.id}-${row.diseaseName.replace(/\s+/g, '_')}.jpg`;
    link.target = '_blank';
    link.click();
  };

  // Helper to parse dates from various formats (ISO strings, Bullet formatted strings, Timestamps)
  const parseScanDate = (rawDate) => {
    if (!rawDate) return null;
    if (rawDate instanceof Date) return isNaN(rawDate.getTime()) ? null : rawDate;
    const cleanStr = String(rawDate).replace(/[•·]/g, ' ').replace(/\s+/g, ' ').trim();
    const d = new Date(cleanStr);
    if (!isNaN(d.getTime())) return d;
    const isoMatch = cleanStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) return new Date(parseInt(isoMatch[1], 10), parseInt(isoMatch[2], 10) - 1, parseInt(isoMatch[3], 10));
    const mdyMatch = cleanStr.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
    if (mdyMatch) {
      const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
      const monthIndex = monthNames.findIndex(m => mdyMatch[1].toLowerCase().startsWith(m));
      if (monthIndex !== -1) return new Date(parseInt(mdyMatch[3], 10), monthIndex, parseInt(mdyMatch[2], 10));
    }
    return null;
  };

  const getDateKey = (d) => {
    if (!d) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const isHealthyScan = (item) => {
    const dId = String(item.diseaseId || '').toLowerCase().trim();
    const dName = String(item.diseaseName || '').toLowerCase().trim();
    return dId === 'healthy' || dName === 'healthy' || dName.includes('healthy');
  };

  // Metrics Calculation strictly from real database data (zero baseline when empty)
  const totalUsersCount = usersList.length;
  const totalPredictionsCount = historyList.length;
  const healthyCount = historyList.filter(item => isHealthyScan(item)).length;
  const diseasedCount = totalPredictionsCount - healthyCount;
  const healthyDisplay = healthyCount;
  const diseasedDisplay = diseasedCount;

  // Donut chart disease distribution strictly from real scans
  const diseaseCountMap = {};
  historyList.forEach(item => {
    const name = item.diseaseName || 'Other';
    diseaseCountMap[name] = (diseaseCountMap[name] || 0) + 1;
  });

  const donutColors = {
    'Purple Blotch': '#a855f7',
    'Downy Mildew': '#f59e0b',
    'Healthy': '#10b981',
    'Healthy Onion Crop': '#10b981',
    'Early Blight': '#ef4444',
    'Stemphylium Leaf Blight': '#06b6d4',
    'Iris Yellow Spot Virus (IYSV)': '#8b5cf6',
    'Fusarium Rot': '#e11d48'
  };

  const distributionData = Object.keys(diseaseCountMap).length > 0
    ? Object.keys(diseaseCountMap).map(k => ({
      name: k.replace(' Onion Crop', ''),
      value: diseaseCountMap[k],
      percentage: ((diseaseCountMap[k] / (historyList.length || 1)) * 100).toFixed(1),
      color: donutColors[k] || '#10b981'
    }))
    : [
      { name: 'No Detections Yet', value: 1, percentage: '0.0', color: '#cbd5e1' }
    ];

  // Dynamic Detection Trends calculated directly from real scan history
  const trendData = useMemo(() => {
    const sourceList = historyList;
    const now = new Date();

    if (timeRange === '7d') {
      const buckets = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        buckets.push({
          key: getDateKey(d),
          day: d.toLocaleDateString('en-US', { weekday: 'short' }),
          fullDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          total: 0,
          diseased: 0,
          healthy: 0
        });
      }

      sourceList.forEach(item => {
        const p = parseScanDate(item.date || item.timestamp || item.created_at);
        if (!p) return;
        const k = getDateKey(p);
        const b = buckets.find(x => x.key === k);
        if (b) {
          if (isHealthyScan(item)) {
            b.healthy += 1;
          } else {
            b.diseased += 1;
          }
          b.total += 1;
        }
      });

      return buckets;
    }

    if (timeRange === '30d') {
      const buckets = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        buckets.push({
          key: getDateKey(d),
          day: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          fullDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          total: 0,
          diseased: 0,
          healthy: 0
        });
      }

      sourceList.forEach(item => {
        const p = parseScanDate(item.date || item.timestamp || item.created_at);
        if (!p) return;
        const k = getDateKey(p);
        const b = buckets.find(x => x.key === k);
        if (b) {
          if (isHealthyScan(item)) {
            b.healthy += 1;
          } else {
            b.diseased += 1;
          }
          b.total += 1;
        }
      });

      return buckets;
    }

    if (timeRange === 'all') {
      const parsedScans = sourceList
        .map(item => ({ item, parsed: parseScanDate(item.date || item.timestamp || item.created_at) }))
        .filter(x => x.parsed !== null);

      if (parsedScans.length === 0) {
        const buckets = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
          buckets.push({
            key: getDateKey(d),
            day: d.toLocaleDateString('en-US', { weekday: 'short' }),
            fullDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            total: 0,
            diseased: 0,
            healthy: 0
          });
        }
        return buckets;
      }

      const timestamps = parsedScans.map(x => x.parsed.getTime());
      const minDate = new Date(Math.min(...timestamps));
      const maxDate = new Date(Math.max(...timestamps, now.getTime()));

      const start = new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate() - 2);
      const end = new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate() + 1);

      const diffDays = Math.max(7, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
      const buckets = [];

      for (let i = 0; i < diffDays; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        if (d > end) break;
        buckets.push({
          key: getDateKey(d),
          day: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          fullDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          total: 0,
          diseased: 0,
          healthy: 0
        });
      }

      parsedScans.forEach(({ item, parsed }) => {
        const k = getDateKey(parsed);
        const b = buckets.find(x => x.key === k);
        if (b) {
          if (isHealthyScan(item)) {
            b.healthy += 1;
          } else {
            b.diseased += 1;
          }
          b.total += 1;
        }
      });

      return buckets;
    }

    return [];
  }, [historyList, timeRange]);

  // Recent detections slice strictly from real database history
  const recentDetections = historyList.slice(0, 6);

  // Filtered users list
  const filteredUsers = usersList.filter(u => {
    const q = userSearchTerm.toLowerCase();
    return (
      (u.fullName || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.farmName || '').toLowerCase().includes(q) ||
      (u.region || '').toLowerCase().includes(q)
    );
  });

  // Filtered history list
  const filteredHistory = historyList.filter(h => {
    const q = historySearchTerm.toLowerCase();
    return (
      (h.diseaseName || '').toLowerCase().includes(q) ||
      (h.id || '').toLowerCase().includes(q) ||
      (h.location || '').toLowerCase().includes(q)
    );
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f3f7f4] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-gray-500 font-semibold">Verifying Administrator Access...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#e8f1ea] text-gray-800 flex flex-col font-sans selection:bg-emerald-500 selection:text-black">

      {/* Top Main Container (Sidebar + Content) */}
      <div className="flex-grow flex flex-col lg:flex-row relative">

        {/* =====================================================================
            LEFT SIDEBAR (Mockup dark green #0d381e theme)
        ===================================================================== */}
        <aside
          className={`${sidebarOpen ? 'w-64' : 'w-20'
            } bg-[#0d381e] text-white flex-shrink-0 transition-all duration-300 flex flex-col justify-between z-30 shadow-xl`}
        >
          {/* Top Brand Header */}
          <div>
            <div className="p-5 flex items-center gap-3 border-b border-emerald-900/50">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center text-white shadow-md flex-shrink-0">
                <Sprout className="w-6 h-6 stroke-[2.2]" />
              </div>
              {sidebarOpen && (
                <div className="overflow-hidden">
                  <h2 className="font-extrabold text-sm tracking-tight text-white leading-tight">
                    Onion Disease
                  </h2>
                  <div className="text-[11px] text-emerald-300 font-medium">Detector</div>
                </div>
              )}
            </div>

            {/* Menu Navigation List */}
            <nav className="p-3 space-y-1.5 text-sm font-medium">
              {[
                { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
                { id: 'users', name: 'Users', icon: Users, badge: usersList.length || null },
                { id: 'history', name: 'Detection History', icon: History, badge: historyList.length || null },
                { id: 'analytics', name: 'Disease Analytics', icon: BarChart2 },
                { id: 'model', name: 'Model Information', icon: Cpu },
                { id: 'feedback', name: 'Feedback & Reviews', icon: MessageSquare, badge: feedbacksList.length || null },
                { id: 'help', name: 'Agronomy Support & Help', icon: HelpCircle, badge: supportRequests.filter(r => r.status === 'pending').length || null },
                { id: 'settings', name: 'Settings', icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                const isActive = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveMenu(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${isActive
                      ? 'bg-[#1cb052] text-white font-bold shadow-md'
                      : 'text-emerald-100/80 hover:bg-emerald-900/40 hover:text-white'
                      }`}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0 stroke-[2]" />
                    {sidebarOpen && (
                      <span className="flex-grow text-left text-xs tracking-wide">
                        {item.name}
                      </span>
                    )}
                    {sidebarOpen && item.badge !== null && item.badge !== undefined && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/25 text-white">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Logout Option */}
              <div className="pt-2 border-t border-emerald-900/50 mt-2">
                <button
                  onClick={() => {
                    logout();
                    navigate('/admin/login');
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-red-300 hover:bg-red-500/15 hover:text-red-200 transition-colors text-xs font-semibold cursor-pointer"
                >
                  <LogOut className="w-5 h-5 flex-shrink-0" />
                  {sidebarOpen && <span>Logout</span>}
                </button>
              </div>
            </nav>
          </div>

          {/* Bottom Sidebar Tagline */}
          {sidebarOpen && (
            <div className="p-4 text-center border-t border-emerald-900/50">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center mx-auto mb-1.5">
                <Leaf className="w-4 h-4" />
              </div>
              <div className="text-[11px] font-bold text-emerald-200">Healthy Crops</div>
              <div className="text-[10px] text-emerald-400/80">Healthy Future</div>
            </div>
          )}
        </aside>

        {/* =====================================================================
            MAIN CONTENT AREA
        ===================================================================== */}
        <div className="flex-grow flex flex-col min-w-0 bg-[#eef5f0] overflow-y-auto">

          {/* Top Bar matching mockup */}
          <header className="bg-white/80 backdrop-blur-md border-b border-emerald-900/10 px-6 py-4 flex items-center justify-between sticky top-0 z-20 shadow-xs">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-700 transition-colors cursor-pointer"
                title="Toggle Sidebar"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="border-l border-gray-300 pl-3">
                <h1 className="text-xl font-black text-gray-900 leading-tight">
                  Admin Dashboard
                </h1>
                <p className="text-xs text-gray-500 font-medium">Monitor. Analyze. Improve.</p>
              </div>
            </div>

            {/* Right Header: Notification + Admin Profile */}
            <div className="flex items-center gap-3 sm:gap-4">
              {/* Feedback Reviews Pill Button */}
              <button
                onClick={() => setActiveMenu('feedback')}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-300/80 text-amber-900 text-xs font-bold transition-all cursor-pointer shadow-xs"
                title="View Grower Reviews on Admin Page"
              >
                <Star className={`w-3.5 h-3.5 ${feedbacksList.length > 0 ? 'fill-amber-400 text-amber-500' : 'text-amber-500'}`} />
                <span>{feedbacksList.length} {feedbacksList.length === 1 ? 'Review' : 'Reviews'}</span>
                {feedbacksList.length > 0 && (
                  <span className="text-[10px] bg-amber-200/80 px-1.5 py-0.2 rounded-full font-mono text-amber-950 font-bold">
                    {Number(feedbackStats?.averageRating || 0).toFixed(1)}★
                  </span>
                )}
              </button>

              {/* Notification Bell */}
              <button
                onClick={() => setActiveMenu('help')}
                className="relative p-2 rounded-xl text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer group"
                title="Agronomy Support Notifications (Click to open Help)"
              >
                <Bell className="w-5 h-5 text-gray-700 group-hover:text-emerald-700 transition-colors" />
                {supportRequests.filter(r => r.status === 'pending').length > 0 && (
                  <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white font-bold text-[10px] flex items-center justify-center animate-pulse shadow-sm">
                    {supportRequests.filter(r => r.status === 'pending').length}
                  </span>
                )}
              </button>

              {/* Admin Profile Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full hover:bg-gray-100 border border-gray-200 transition-colors cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-[#0d381e] text-white font-bold text-xs flex items-center justify-center shadow-sm">
                    A
                  </div>
                  <span className="text-xs font-bold text-gray-800">Admin</span>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-200 p-2 space-y-1 text-xs z-50 animate-fadeIn">
                    <div className="px-3 py-2 border-b border-gray-100">
                      <div className="font-bold text-gray-900">System Administrator</div>
                      <div className="text-[11px] text-gray-500 truncate">{user?.email || 'admin@gmail.com'}</div>
                    </div>
                    <button
                      onClick={() => {
                        setActiveMenu('settings');
                        setUserDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-gray-700 hover:bg-gray-100 text-left"
                    >
                      <Settings className="w-4 h-4 text-emerald-600" />
                      <span>Security Settings</span>
                    </button>
                    <button
                      onClick={() => {
                        logout();
                        navigate('/admin/login');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 text-left font-semibold"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout Admin</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Glowing Top Progress Beam on Admin Menu Switch */}
          <div className="relative w-full h-[2.5px] bg-transparent overflow-hidden pointer-events-none">
            <div
              key={activeMenu}
              className="h-full bg-gradient-to-r from-emerald-500 via-green-400 to-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.9)]"
              style={{
                animation: 'adminBeamSweep 0.38s cubic-bezier(0.16, 1, 0.3, 1) forwards'
              }}
            />
          </div>

          {/* Body Content Switcher based on Active Sidebar Menu with Cinematic Zoom & Slide */}
          <main className="p-6 sm:p-8 flex-grow cinematic-transition-container overflow-x-hidden">
            <div
              key={activeMenu}
              className={`flex-grow flex flex-col space-y-7 ${adminSlideClass}`}
            >

              {/* VIEW 1: DASHBOARD OVERVIEW (Matching the exact uploaded mockup) */}
              {activeMenu === 'dashboard' && (
                <div className="space-y-7">

                  {/* 4 STAT METRIC CARDS (Matching mockup colors & icons) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

                    {/* Card 1: Total Users (Light green pastel) */}
                    <motion.div whileHover={{ y: -3 }} className="bg-[#e8f7ee] border border-emerald-200/80 rounded-2xl p-5 shadow-xs flex items-center justify-between transition-shadow hover:shadow-md">
                      <div>
                        <span className="text-xs font-bold text-gray-600">Total Users</span>
                        <div className="text-2xl sm:text-3xl font-black text-gray-900 mt-1">
                          <AnimatedCounter value={totalUsersCount} />
                        </div>
                        <div className="text-xs font-bold text-emerald-600 flex items-center gap-1 mt-1">
                          <span>{totalUsersCount > 0 ? `↑ ${totalUsersCount} registered` : '0 registered'}</span>
                        </div>
                      </div>
                      <div className="w-13 h-13 rounded-2xl bg-[#22c55e] text-white flex items-center justify-center shadow-md">
                        <Users className="w-7 h-7" />
                      </div>
                    </motion.div>

                    {/* Card 2: Total Predictions (Light blue pastel) */}
                    <motion.div whileHover={{ y: -3 }} className="bg-[#ebf4fc] border border-blue-200/80 rounded-2xl p-5 shadow-xs flex items-center justify-between transition-shadow hover:shadow-md">
                      <div>
                        <span className="text-xs font-bold text-gray-600">Total Predictions</span>
                        <div className="text-2xl sm:text-3xl font-black text-gray-900 mt-1">
                          <AnimatedCounter value={totalPredictionsCount} />
                        </div>
                        <div className="text-xs font-bold text-blue-600 flex items-center gap-1 mt-1">
                          <span>{totalPredictionsCount > 0 ? `↑ ${totalPredictionsCount} scans` : '0%'}</span>
                        </div>
                      </div>
                      <div className="w-13 h-13 rounded-2xl bg-[#0284c7] text-white flex items-center justify-center shadow-md">
                        <Scan className="w-7 h-7" />
                      </div>
                    </motion.div>

                    {/* Card 3: Diseased Plants (Light orange pastel) */}
                    <motion.div whileHover={{ y: -3 }} className="bg-[#fef4ea] border border-orange-200/80 rounded-2xl p-5 shadow-xs flex items-center justify-between transition-shadow hover:shadow-md">
                      <div>
                        <span className="text-xs font-bold text-gray-600">Diseased Plants</span>
                        <div className="text-2xl sm:text-3xl font-black text-gray-900 mt-1">
                          <AnimatedCounter value={diseasedDisplay} />
                        </div>
                        <div className="text-xs font-bold text-orange-600 flex items-center gap-1 mt-1">
                          <span>{diseasedDisplay > 0 ? `↑ ${diseasedDisplay} (${((diseasedDisplay / (totalPredictionsCount || 1)) * 100).toFixed(0)}%)` : '0%'}</span>
                        </div>
                      </div>
                      <div className="w-13 h-13 rounded-2xl bg-[#ea580c] text-white flex items-center justify-center shadow-md">
                        <Bug className="w-7 h-7" />
                      </div>
                    </motion.div>

                    {/* Card 4: Healthy Plants (Light green pastel) */}
                    <motion.div whileHover={{ y: -3 }} className="bg-[#e8f7ee] border border-emerald-200/80 rounded-2xl p-5 shadow-xs flex items-center justify-between transition-shadow hover:shadow-md">
                      <div>
                        <span className="text-xs font-bold text-gray-600">Healthy Plants</span>
                        <div className="text-2xl sm:text-3xl font-black text-gray-900 mt-1">
                          <AnimatedCounter value={healthyDisplay} />
                        </div>
                        <div className="text-xs font-bold text-emerald-600 flex items-center gap-1 mt-1">
                          <span>{healthyDisplay > 0 ? `↑ ${healthyDisplay} (${((healthyDisplay / (totalPredictionsCount || 1)) * 100).toFixed(0)}%)` : '0%'}</span>
                        </div>
                      </div>
                      <div className="w-13 h-13 rounded-2xl bg-[#16a34a] text-white flex items-center justify-center shadow-md">
                        <Leaf className="w-7 h-7" />
                      </div>
                    </motion.div>

                  </div>

                  {/* MIDDLE TWO CARDS (Disease Distribution & Detection Trends) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                    {/* Left: Disease Distribution (5 Cols) */}
                    <div className="lg:col-span-5 bg-white rounded-2xl p-6 shadow-xs border border-gray-200/70">
                      <div className="flex items-center gap-2 mb-4">
                        <Leaf className="w-5 h-5 text-emerald-600" />
                        <h3 className="text-base font-extrabold text-gray-900">Disease Distribution</h3>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        {/* Donut Chart with total in center */}
                        <div className="relative w-48 h-48 flex items-center justify-center flex-shrink-0">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={distributionData}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={55}
                                outerRadius={80}
                                paddingAngle={historyList.length > 0 ? 3 : 0}
                              >
                                {distributionData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                              </Pie>
                              {historyList.length > 0 && (
                                <Tooltip formatter={(value) => `${value} samples`} />
                              )}
                            </PieChart>
                          </ResponsiveContainer>
                          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-xl font-black text-gray-900 leading-tight">
                              {totalPredictionsCount.toLocaleString()}
                            </span>
                            <span className="text-[11px] font-bold text-gray-400">Total</span>
                          </div>
                        </div>

                        {/* Legend List on Right */}
                        <div className="space-y-2.5 text-xs font-medium w-full sm:w-auto">
                          {historyList.length === 0 ? (
                            <div className="text-xs text-gray-400 py-2">
                              0 detections recorded yet.
                            </div>
                          ) : (
                            distributionData.map((item, idx) => (
                              <div key={idx} className="flex items-center justify-between sm:justify-start gap-3">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="w-3 h-3 rounded-full flex-shrink-0"
                                    style={{ backgroundColor: item.color }}
                                  />
                                  <span className="text-gray-700">{item.name}</span>
                                </div>
                                <span className="font-bold text-gray-900">{item.percentage}%</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Detection Trends (7 Cols) */}
                    <div className="lg:col-span-7 bg-white rounded-2xl p-6 shadow-xs border border-gray-200/70">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <BarChart2 className="w-5 h-5 text-emerald-600" />
                          <div>
                            <h3 className="text-base font-extrabold text-gray-900 leading-tight">Detection Trends</h3>
                            <span className="text-[11px] text-gray-400 font-medium">Real-time scan pathology volume</span>
                          </div>
                        </div>
                        <select
                          value={timeRange}
                          onChange={(e) => setTimeRange(e.target.value)}
                          className="text-xs font-bold text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 outline-none cursor-pointer hover:border-emerald-500 transition-colors"
                        >
                          <option value="7d">Last 7 Days</option>
                          <option value="30d">Last 30 Days</option>
                          <option value="all">All Time</option>
                        </select>
                      </div>

                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                            <XAxis
                              dataKey="day"
                              tick={{ fontSize: 11, fill: '#666' }}
                              minTickGap={12}
                            />
                            <YAxis
                              tick={{ fontSize: 11, fill: '#666' }}
                              allowDecimals={false}
                              domain={[0, (dataMax) => Math.max(dataMax || 0, 4)]}
                              tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#ffffff',
                                borderRadius: '12px',
                                border: '1px solid #e5e7eb',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                                fontSize: '12px',
                                fontWeight: '600'
                              }}
                              labelFormatter={(label, payload) => {
                                if (payload && payload[0] && payload[0].payload && payload[0].payload.fullDate) {
                                  return `${label} (${payload[0].payload.fullDate})`;
                                }
                                return label;
                              }}
                            />
                            <Legend verticalAlign="top" align="right" height={30} iconType="circle" />
                            <Line
                              type="monotone"
                              dataKey="total"
                              name="Total"
                              stroke="#0f766e"
                              strokeWidth={2.5}
                              dot={{ r: 3.5, fill: '#0f766e' }}
                              activeDot={{ r: 6 }}
                            />
                            <Line
                              type="monotone"
                              dataKey="diseased"
                              name="Diseased"
                              stroke="#f97316"
                              strokeWidth={2.5}
                              dot={{ r: 3.5, fill: '#f97316' }}
                              activeDot={{ r: 6 }}
                            />
                            <Line
                              type="monotone"
                              dataKey="healthy"
                              name="Healthy"
                              stroke="#22c55e"
                              strokeWidth={2.5}
                              dot={{ r: 3.5, fill: '#22c55e' }}
                              activeDot={{ r: 6 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                  </div>

                  {/* BOTTOM SECTION: RECENT DETECTIONS TABLE (Matching Mockup) */}
                  <div className="bg-white rounded-2xl p-6 shadow-xs border border-gray-200/70 space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                      <div className="flex items-center gap-2">
                        <History className="w-5 h-5 text-emerald-600" />
                        <h3 className="text-base font-extrabold text-gray-900">Recent Detections</h3>
                      </div>
                      <button
                        onClick={() => setActiveMenu('history')}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                      >
                        <span>View All</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-gray-100 text-gray-500 font-bold uppercase tracking-wider">
                            <th className="py-3 px-3">#</th>
                            <th className="py-3 px-3">Image</th>
                            <th className="py-3 px-3">Disease</th>
                            <th className="py-3 px-3">Confidence</th>
                            <th className="py-3 px-3">Date &amp; Time</th>
                            <th className="py-3 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {recentDetections.length === 0 ? (
                            <tr>
                              <td colSpan="6" className="py-8 text-center text-gray-400 font-medium">
                                No detections recorded yet. Upload a leaf photo on the Detect page to begin scanning.
                              </td>
                            </tr>
                          ) : recentDetections.map((row, index) => (
                            <tr key={row.id || index} className="hover:bg-gray-50/80 transition-colors">
                              <td className="py-3 px-3 font-bold text-gray-600">{index + 1}</td>
                              <td className="py-3 px-3">
                                <img
                                  src={row.image}
                                  alt={row.diseaseName}
                                  className="w-12 h-10 object-cover rounded-lg border border-gray-200 shadow-xs"
                                  onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = '/images/hero-onion.jpg';
                                  }}
                                />
                              </td>
                              <td className="py-3 px-3 font-bold text-gray-900">{row.diseaseName}</td>
                              <td className="py-3 px-3">
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-extrabold text-[11px] border border-emerald-200">
                                  {typeof row.confidence === 'number' ? `${row.confidence}%` : row.confidence}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-gray-500 font-medium">{row.date}</td>
                              <td className="py-3 px-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    onClick={() => setViewDetailModal(row)}
                                    className="w-7 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center transition-colors shadow-xs"
                                    title="View Details"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={(e) => handleDownloadScan(row, e)}
                                    className="w-7 h-7 rounded-lg bg-sky-600 hover:bg-sky-700 text-white flex items-center justify-center transition-colors shadow-xs"
                                    title="Download Image"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={(e) => handleDeleteScan(row.id, e)}
                                    className="w-7 h-7 rounded-lg bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-colors shadow-xs"
                                    title="Delete Record"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* OVERVIEW SECTION: RECENT GROWER REVIEWS & FEEDBACK (shown once users submit reviews) */}
                  {feedbacksList.length > 0 && (
                    <div className="bg-white rounded-2xl p-6 shadow-xs border border-gray-200/70 space-y-4">
                      <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="w-5 h-5 text-amber-500" />
                          <h3 className="text-base font-extrabold text-gray-900">Recent Grower Reviews &amp; Feedback</h3>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                            {feedbacksList.length} Total
                          </span>
                        </div>
                        <button
                          onClick={() => setActiveMenu('feedback')}
                          className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                        >
                          <span>Manage All Reviews</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {feedbacksList.slice(0, 3).map((fb) => (
                          <div
                            key={fb.id}
                            className="p-4 rounded-xl bg-gray-50/80 border border-gray-200/70 flex flex-col justify-between space-y-3 hover:border-emerald-500/30 transition-colors"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-0.5 text-amber-400">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      className={`w-3.5 h-3.5 ${s <= fb.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                                    />
                                  ))}
                                </div>
                                <span className="text-[10px] font-mono text-emerald-700 font-bold px-1.5 py-0.2 rounded-full bg-emerald-50 border border-emerald-200">
                                  {fb.source === 'detection_result' ? 'Scan Diagnostic' : 'Home Review'}
                                </span>
                              </div>

                              <p className="text-xs text-gray-700 leading-relaxed italic line-clamp-3">
                                "{fb.comment}"
                              </p>
                            </div>

                            <div className="pt-2 border-t border-gray-200/60 flex items-center justify-between text-[11px] text-gray-500">
                              <span className="font-bold text-gray-800 truncate">{fb.userName}</span>
                              <span className="text-gray-400 font-mono text-[10px] shrink-0">{fb.createdAt?.split(' ')[0]}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* VIEW 2: USERS DIRECTORY (Full MongoDB Atlas Management) */}
              {activeMenu === 'users' && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-white rounded-2xl p-6 shadow-xs border border-gray-200/70 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
                      <div>
                        <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
                          <Users className="w-5 h-5 text-emerald-600" />
                          <span>Registered Users Directory</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                            {usersList.length} total
                          </span>
                        </h2>
                        <p className="text-xs text-gray-500">
                          Live accounts synchronized directly with MongoDB Atlas cluster.
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input
                            type="text"
                            placeholder="Search users..."
                            value={userSearchTerm}
                            onChange={(e) => setUserSearchTerm(e.target.value)}
                            className="pl-9 pr-4 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:bg-white outline-none w-56"
                          />
                        </div>
                        <button
                          onClick={loadUsers}
                          disabled={usersLoading}
                          className="px-3 py-2 bg-[#0d381e] hover:bg-[#072412] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${usersLoading ? 'animate-spin' : ''}`} />
                          <span>Refresh</span>
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-gray-100 text-gray-500 uppercase font-bold">
                            <th className="py-3 px-3">User</th>
                            <th className="py-3 px-3">Email Address</th>
                            <th className="py-3 px-3">Farm &amp; Acreage</th>
                            <th className="py-3 px-3">Region</th>
                            <th className="py-3 px-3">Role</th>
                            <th className="py-3 px-3">Registered Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {filteredUsers.map((u, i) => (
                            <tr key={u.id || i} className="hover:bg-gray-50/80 transition-colors">
                              <td className="py-3 px-3 font-bold text-gray-900 flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center">
                                  {u.fullName?.charAt(0) || 'U'}
                                </div>
                                <span>{u.fullName || 'Grower'}</span>
                              </td>
                              <td className="py-3 px-3 text-gray-600 font-mono">{u.email}</td>
                              <td className="py-3 px-3">
                                <div className="font-semibold text-gray-800">{u.farmName || 'Grower Farm'}</div>
                                <div className="text-[11px] text-gray-400">{u.acreage || '1 Acre'}</div>
                              </td>
                              <td className="py-3 px-3 text-gray-600">{u.region || 'Cultivation Zone'}</td>
                              <td className="py-3 px-3">
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                                  {u.role || 'Grower'}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-gray-500 font-mono">{u.createdAt || 'Recent'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW 3: DETECTION HISTORY */}
              {activeMenu === 'history' && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-white rounded-2xl p-6 shadow-xs border border-gray-200/70 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
                      <div>
                        <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
                          <History className="w-5 h-5 text-emerald-600" />
                          <span>All Diagnostic Scans</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold">
                            {historyList.length} total
                          </span>
                        </h2>
                      </div>

                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Search pathology or scan ID..."
                          value={historySearchTerm}
                          onChange={(e) => setHistorySearchTerm(e.target.value)}
                          className="pl-9 pr-4 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:bg-white outline-none w-64"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-gray-100 text-gray-500 uppercase font-bold">
                            <th className="py-3 px-3">Scan ID</th>
                            <th className="py-3 px-3">Thumbnail</th>
                            <th className="py-3 px-3">Disease Pathology</th>
                            <th className="py-3 px-3">Accuracy</th>
                            <th className="py-3 px-3">Severity</th>
                            <th className="py-3 px-3">Logged Date</th>
                            <th className="py-3 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {filteredHistory.length === 0 ? (
                            <tr>
                              <td colSpan="7" className="py-8 text-center text-gray-400 font-medium">
                                No detection records found in database.
                              </td>
                            </tr>
                          ) : filteredHistory.map((s, i) => (
                            <tr key={s.id || i} className="hover:bg-gray-50 transition-colors">
                              <td className="py-3 px-3 font-mono font-bold text-emerald-800">{s.id}</td>
                              <td className="py-3 px-3">
                                <img src={s.image} alt={s.diseaseName} className="w-12 h-10 object-cover rounded-lg border border-gray-200" />
                              </td>
                              <td className="py-3 px-3 font-bold text-gray-900">{s.diseaseName}</td>
                              <td className="py-3 px-3">
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                                  {s.confidence}%
                                </span>
                              </td>
                              <td className="py-3 px-3 font-semibold text-gray-700">{s.severity}</td>
                              <td className="py-3 px-3 text-gray-500 font-mono">{s.date}</td>
                              <td className="py-3 px-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    onClick={() => setViewDetailModal(s)}
                                    className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={(e) => handleDeleteScan(s.id, e)}
                                    className="p-1.5 rounded-lg bg-red-500 text-white hover:bg-red-600"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW 4: MODEL INFORMATION */}
              {activeMenu === 'model' && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-white rounded-2xl p-6 shadow-xs border border-gray-200/70 space-y-4">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                      <Cpu className="w-5 h-5 text-emerald-600" />
                      <h2 className="text-lg font-black text-gray-900">Neural Network Model Architecture</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200">
                        <div className="text-xs text-gray-600 font-bold">Architecture</div>
                        <div className="text-base font-black text-emerald-900 mt-1">MobileNetV2-CNN</div>
                        <div className="text-[11px] text-gray-500 mt-0.5">Transfer-Learned 6-Class Pathology + ImageNet Gatekeeper</div>
                      </div>
                      <div className="p-4 bg-blue-50/60 rounded-xl border border-blue-200">
                        <div className="text-xs text-gray-600 font-bold">Input Resolution</div>
                        <div className="text-base font-black text-blue-900 mt-1">224 &times; 224 &times; 3 RGB</div>
                        <div className="text-[11px] text-gray-500 mt-0.5">Foliar Normalization 1./255 + OpenCV Clarity Check</div>
                      </div>
                      <div className="p-4 bg-amber-50/60 rounded-xl border border-amber-200">
                        <div className="text-xs text-gray-600 font-bold">Model File &amp; Classes</div>
                        <div className="text-base font-black text-amber-900 mt-1">onion_disease_model.keras</div>
                        <div className="text-[11px] text-gray-500 mt-0.5">6 Trained Onion Pathologies (91.41% Val Acc)</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW 5: SETTINGS */}
              {activeMenu === 'settings' && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-white rounded-2xl p-6 shadow-xs border border-gray-200/70 space-y-4">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                      <Settings className="w-5 h-5 text-emerald-600" />
                      <h2 className="text-lg font-black text-gray-900">Administrator Credentials &amp; Security</h2>
                    </div>
                    <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2 text-xs">
                      <div className="font-bold text-gray-800">Active Administrator Credentials File:</div>
                      <code className="block bg-gray-900 text-emerald-400 p-3 rounded-lg font-mono">
                        backend/admin.txt &bull; active administrator = {user?.email || 'agriai456@gmail.com'}
                      </code>
                      <p className="text-gray-500">
                        You can edit the password or email in <code className="text-gray-800 font-bold">backend/admin.txt</code> directly at any time.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW: AGRONOMY SUPPORT & HELP */}
              {activeMenu === 'help' && (
                <div className="space-y-6 animate-fadeIn">
                  {/* Header Card */}
                  <div className="bg-white rounded-2xl p-6 shadow-xs border border-gray-200/70">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                          <HelpCircle className="w-6 h-6 stroke-[2.2]" />
                        </div>
                        <div>
                          <h2 className="text-xl font-black text-gray-900">
                            Agronomy Support &amp; Engineering Help Desk
                          </h2>
                          <p className="text-xs text-gray-500">
                            Incoming pathology queries and support requests submitted via the About &amp; Contact portal.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={loadSupportRequests}
                          disabled={supportLoading}
                          className="px-3.5 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Refresh inquiries"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${supportLoading ? 'animate-spin' : ''}`} />
                          <span>Refresh</span>
                        </button>
                      </div>
                    </div>

                    {/* Summary Metric Counters */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
                      <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80">
                        <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Inquiries</div>
                        <div className="text-2xl font-black text-gray-900 mt-1">{supportRequests.length}</div>
                        <div className="text-[11px] text-gray-400 mt-0.5">All received agronomy submissions</div>
                      </div>

                      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                        <div className="text-xs font-bold text-amber-700 uppercase tracking-wider flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" /> Pending Response
                        </div>
                        <div className="text-2xl font-black text-amber-900 mt-1">
                          {supportRequests.filter(r => r.status === 'pending').length}
                        </div>
                        <div className="text-[11px] text-amber-700/80 mt-0.5">Awaiting agronomist review</div>
                      </div>

                      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                        <div className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                        </div>
                        <div className="text-2xl font-black text-emerald-900 mt-1">
                          {supportRequests.filter(r => r.status === 'resolved').length}
                        </div>
                        <div className="text-[11px] text-emerald-700/80 mt-0.5">Successfully addressed</div>
                      </div>
                    </div>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="bg-white rounded-2xl p-4 shadow-xs border border-gray-200/70 flex flex-col sm:flex-row items-center justify-between gap-4">
                    {/* Status Filter Tabs */}
                    <div className="flex items-center gap-1.5 p-1 rounded-xl bg-gray-100 text-xs font-bold w-full sm:w-auto">
                      {[
                        { key: 'all', label: 'All Requests', count: supportRequests.length },
                        { key: 'pending', label: 'Pending', count: supportRequests.filter(r => r.status === 'pending').length },
                        { key: 'resolved', label: 'Resolved', count: supportRequests.filter(r => r.status === 'resolved').length },
                      ].map(tab => (
                        <button
                          key={tab.key}
                          onClick={() => setSupportFilter(tab.key)}
                          className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${supportFilter === tab.key
                            ? 'bg-white text-gray-900 shadow-xs'
                            : 'text-gray-500 hover:text-gray-900'
                            }`}
                        >
                          <span>{tab.label}</span>
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${supportFilter === tab.key ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'}`}>
                            {tab.count}
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* Search Input */}
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search requester, email, or query..."
                        value={supportSearchTerm}
                        onChange={(e) => setSupportSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Inquiries Cards List */}
                  <div className="space-y-4">
                    {(() => {
                      const filtered = supportRequests
                        .filter(r => {
                          if (supportFilter === 'pending') return r.status === 'pending';
                          if (supportFilter === 'resolved') return r.status === 'resolved';
                          return true;
                        })
                        .filter(r => {
                          if (!supportSearchTerm) return true;
                          const term = supportSearchTerm.toLowerCase();
                          return (
                            (r.fullName && r.fullName.toLowerCase().includes(term)) ||
                            (r.email && r.email.toLowerCase().includes(term)) ||
                            (r.phone && r.phone.toLowerCase().includes(term)) ||
                            (r.farmAcreage && r.farmAcreage.toLowerCase().includes(term)) ||
                            (r.message && r.message.toLowerCase().includes(term))
                          );
                        });

                      if (filtered.length === 0) {
                        return (
                          <div className="bg-white rounded-2xl p-12 text-center border border-gray-200/70 space-y-3">
                            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                              <CheckCircle2 className="w-7 h-7" />
                            </div>
                            <h3 className="text-base font-bold text-gray-800">No Support Requests Found</h3>
                            <p className="text-xs text-gray-500 max-w-sm mx-auto">
                              {supportSearchTerm
                                ? 'No inquiries match your current search query. Try clearing the search filter.'
                                : 'There are currently no inquiries in this category.'}
                            </p>
                          </div>
                        );
                      }

                      return filtered.map((req) => {
                        const isPending = req.status === 'pending';
                        return (
                          <div
                            key={req.id}
                            className={`bg-white rounded-2xl p-6 shadow-xs border transition-all ${isPending ? 'border-amber-300/80 bg-gradient-to-r from-amber-50/20 to-white' : 'border-gray-200'
                              }`}
                          >
                            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-gray-100">
                              {/* Left: Requester Info */}
                              <div className="flex items-start gap-3.5">
                                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${isPending
                                  ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                  : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  }`}>
                                  {(req.fullName || 'G').charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="text-base font-black text-gray-900">{req.fullName}</h3>
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${isPending
                                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                        : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                        }`}
                                    >
                                      {isPending ? (
                                        <>
                                          <Clock className="w-3 h-3" />
                                          <span>Pending Review</span>
                                        </>
                                      ) : (
                                        <>
                                          <CheckCircle2 className="w-3 h-3" />
                                          <span>Resolved</span>
                                        </>
                                      )}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-4 text-xs text-gray-500 mt-1 flex-wrap">
                                    <a
                                      href={`mailto:${req.email}`}
                                      className="flex items-center gap-1 text-emerald-700 hover:underline font-semibold"
                                    >
                                      <Mail className="w-3.5 h-3.5" />
                                      <span>{req.email}</span>
                                    </a>
                                    {req.phone && (
                                      <a
                                        href={`tel:${req.phone}`}
                                        className="flex items-center gap-1 text-gray-700 hover:underline"
                                      >
                                        <PhoneCall className="w-3.5 h-3.5 text-gray-400" />
                                        <span>{req.phone}</span>
                                      </a>
                                    )}
                                    {req.farmAcreage && (
                                      <span className="flex items-center gap-1 text-gray-600">
                                        <Leaf className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>{req.farmAcreage}</span>
                                      </span>
                                    )}
                                    <span className="text-gray-400 text-[11px]">
                                      Submitted {req.createdAt}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Right: Action Buttons */}
                              <div className="flex items-center gap-2 self-end md:self-auto flex-wrap">
                                <a
                                  href={`mailto:${req.email}?subject=Re: AlliumAI Agronomy Support Inquiry`}
                                  className="px-3 py-1.5 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 text-xs font-bold flex items-center gap-1.5 transition-colors"
                                >
                                  <Mail className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Reply Email</span>
                                </a>

                                <button
                                  onClick={() => handleToggleSupportStatus(req.id, req.status)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${isPending
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                                    }`}
                                >
                                  {isPending ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Mark Resolved</span>
                                    </>
                                  ) : (
                                    <>
                                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                                      <span>Reopen</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  onClick={() => handleDeleteSupport(req.id)}
                                  className="p-1.5 rounded-xl hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors cursor-pointer"
                                  title="Delete inquiry"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Message Query Content */}
                            <div className="mt-4 pt-1">
                              <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                                Field Query / Description
                              </div>
                              <div className="p-4 rounded-xl bg-gray-50/80 border border-gray-200 text-xs text-gray-800 leading-relaxed whitespace-pre-wrap font-sans">
                                {req.message}
                              </div>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}

              {/* VIEW: GROWER REVIEWS & FEEDBACK */}
              {activeMenu === 'feedback' && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-white rounded-2xl p-6 shadow-xs border border-gray-200/70">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                          <MessageSquare className="w-6 h-6 stroke-[2.2]" />
                        </div>
                        <div>
                          <h2 className="text-xl font-black text-gray-900">
                            Grower Feedback &amp; Diagnostic Reviews
                          </h2>
                          <p className="text-xs text-gray-500">
                            Field reviews submitted by farmers from the Home page and post-detection results.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={loadFeedbacks}
                          disabled={feedbacksLoading}
                          className="px-3.5 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Refresh Reviews"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${feedbacksLoading ? 'animate-spin' : ''}`} />
                          <span>Refresh</span>
                        </button>
                      </div>
                    </div>

                    {/* Rating Summary Metrics */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
                      <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80">
                        <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Average Rating</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-2xl font-black text-gray-900">{Number(feedbackStats?.averageRating || 0).toFixed(1)}</span>
                          <div className="flex items-center gap-0.5 text-amber-400">
                            {[1, 2, 3, 4, 5].map(s => (
                              <Star
                                key={s}
                                className={`w-4 h-4 ${s <= Math.round(Number(feedbackStats?.averageRating || 0)) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                              />
                            ))}
                          </div>
                        </div>
                        <div className="text-[11px] text-gray-400 mt-0.5">Overall grower satisfaction score</div>
                      </div>

                      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                        <div className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Total Reviews</div>
                        <div className="text-2xl font-black text-emerald-900 mt-1">{feedbacksList.length}</div>
                        <div className="text-[11px] text-emerald-700/80 mt-0.5">Verified platform testimonials</div>
                      </div>

                      <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                        <div className="text-xs font-bold text-blue-700 uppercase tracking-wider">5-Star Ratings</div>
                        <div className="text-2xl font-black text-blue-900 mt-1">
                          {feedbacksList.filter(f => f.rating === 5).length}
                        </div>
                        <div className="text-[11px] text-blue-700/80 mt-0.5">Top-tier diagnostic approvals</div>
                      </div>
                    </div>
                  </div>

                  {/* Reviews List */}
                  <div className="space-y-4">
                    {feedbacksList.length === 0 ? (
                      <div className="bg-white rounded-2xl p-12 text-center border border-gray-200/70 space-y-3">
                        <MessageSquare className="w-12 h-12 text-gray-400 mx-auto" />
                        <h3 className="text-base font-bold text-gray-800">No Reviews Recorded Yet</h3>
                        <p className="text-xs text-gray-500 max-w-sm mx-auto">
                          User reviews submitted on the Home page or after foliar scans will appear here.
                        </p>
                      </div>
                    ) : (
                      feedbacksList.map(fb => (
                        <div
                          key={fb.id}
                          className="bg-white rounded-2xl p-6 shadow-xs border border-gray-200/80 hover:border-emerald-500/40 transition-colors"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-3 border-b border-gray-100">
                            <div className="flex items-start gap-3.5">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-700 text-white font-bold text-sm flex items-center justify-center shrink-0">
                                {(fb.userName || 'G').charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="text-base font-black text-gray-900">{fb.userName}</h3>
                                  <div className="flex items-center gap-0.5 text-amber-400">
                                    {[1, 2, 3, 4, 5].map(s => (
                                      <Star
                                        key={s}
                                        className={`w-3.5 h-3.5 ${s <= fb.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                                      />
                                    ))}
                                  </div>
                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                                    {fb.source === 'detection_result' ? 'Scan Diagnostic' : 'Home Review'}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-3">
                                  <span>{fb.roleOrFarm || 'Verified Grower'}</span>
                                  {fb.userEmail && <span>&bull; {fb.userEmail}</span>}
                                  <span className="text-gray-400 text-[11px]">&bull; {fb.createdAt}</span>
                                </div>
                              </div>
                            </div>

                            <button
                              onClick={() => handleDeleteFeedback(fb.id)}
                              className="p-1.5 rounded-xl hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors self-end sm:self-auto cursor-pointer"
                              title="Delete review"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <p className="mt-3 text-xs sm:text-sm text-gray-700 leading-relaxed italic">
                            "{fb.comment}"
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* VIEW: ANALYTICS FALLBACK */}
              {activeMenu === 'analytics' && (
                <div className="bg-white rounded-2xl p-6 shadow-xs border border-gray-200/70 text-center py-12 space-y-3">
                  <BarChart2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h3 className="text-lg font-black text-gray-900">
                    Foliar Pathology Analytics
                  </h3>
                  <p className="text-xs text-gray-500 max-w-md mx-auto">
                    Aggregated telemetry from field detections. All diagnostic scans are continuously processed and synced to MongoDB Atlas.
                  </p>
                  <button
                    onClick={() => setActiveMenu('dashboard')}
                    className="px-4 py-2 bg-[#0d381e] text-white rounded-xl text-xs font-bold"
                  >
                    Return to Dashboard
                  </button>
                </div>
              )}

            </div>
          </main>

        </div>

      </div>

      {/* =====================================================================
          VERY BOTTOM STATUS FOOTER (Matching Mockup exactly)
      ===================================================================== */}
      <footer className="bg-white border-t border-gray-200/80 px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600 z-20">
        {/* Left: Leaf Logo + Version */}
        <div className="flex items-center gap-2">
          <Leaf className="w-4 h-4 text-emerald-600" />
          <span className="font-bold text-gray-800">Onion Disease Detector</span>
          <span className="text-gray-400">|</span>
          <span className="text-gray-500 font-mono text-[11px]">v1.0.0</span>
        </div>

        {/* Center: System Online | MongoDB Connected */}
        <div className="flex items-center gap-4 text-xs font-medium">
          <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>System Online</span>
          </div>
          <span className="text-gray-300">|</span>
          <div className="flex items-center gap-1.5 text-gray-700">
            <Database className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-semibold">MongoDB Connected</span>
          </div>
        </div>

        {/* Right: Smart Agriculture Tagline */}
        <div className="flex items-center gap-1.5 text-gray-500 text-[11px]">
          <Leaf className="w-3.5 h-3.5 text-emerald-600" />
          <span>Smart Agriculture for a Better Tomorrow</span>
        </div>
      </footer>
      
      {/* Detail Modal */}
      <AnimatePresence>
        {viewDetailModal && (
          <motion.div
            variants={modalOverlayVariant}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          >
            <motion.div
              variants={modalContentVariant}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-gray-200"
            >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <span className="text-xs font-mono text-emerald-700 font-bold">{viewDetailModal.id}</span>
                <h3 className="text-lg font-black text-gray-900">{viewDetailModal.diseaseName}</h3>
              </div>
              <button
                onClick={() => setViewDetailModal(null)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 text-gray-500 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-black">
              <img
                src={viewDetailModal.image}
                alt={viewDetailModal.diseaseName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/images/hero-onion.jpg';
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                <span className="text-gray-500">Confidence Score:</span>
                <div className="font-black text-emerald-700 text-sm mt-0.5">{viewDetailModal.confidence}%</div>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                <span className="text-gray-500">Logged Timestamp:</span>
                <div className="font-bold text-gray-800 text-xs mt-0.5">{viewDetailModal.date}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setViewDetailModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={(e) => handleDownloadScan(viewDetailModal, e)}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition-colors cursor-pointer"
              >
                Download Image
              </button>
              <button
                onClick={() => generateFieldReportPdf(viewDetailModal, { farmerName: viewDetailModal.farmerName || viewDetailModal.userName || 'Verified Grower', language })}
                className="px-4 py-2 rounded-xl bg-[#0d381e] text-white text-xs font-bold hover:bg-[#072412] flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                title="Download full printable A4 Field Diagnostic Report (PDF) with spray schedule in active language"
              >
                <FileDown className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Download Field Report (PDF)</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
