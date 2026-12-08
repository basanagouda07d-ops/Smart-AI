import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Mail,
  MapPin,
  Sprout,
  ShieldCheck,
  Scan,
  FileText,
  FileDown,
  Download,
  Trash2,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Eye,
  X,
  Activity,
  Leaf,
  FlaskConical,
  Calendar,
  Cpu,
  Printer
} from 'lucide-react';
import { useAuth, extractApiError } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getMyScanHistory, deleteScan, resolveBackendAssetUrl } from '../services/api';
import { diseasesData } from '../data/diseasesData';
import { getLocalizedDisease, t } from '../data/translations';
import { generateFieldReportPdf } from '../utils/generateFieldReportPdf';
import {
  AnimatedCounter,
  StaggerGrid,
  StaggerCard,
  modalOverlayVariant,
  modalContentVariant
} from '../components/MotionPrimitives';

function isHealthyScan(scan) {
  const id = String(scan?.diseaseId || '').toLowerCase();
  const name = String(scan?.diseaseName || scan?.name || '').toLowerCase();
  return id === 'healthy' || name.includes('healthy');
}

function getSeverityBadgeClasses(severity, healthy) {
  if (healthy) {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
  }
  const s = String(severity || '').toLowerCase();
  if (s === 'severe') return 'bg-red-500/15 text-red-300 border-red-500/35';
  if (s === 'high') return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
  return 'bg-yellow-500/15 text-yellow-300 border-yellow-500/35';
}

function resolveDiseaseDetails(scan, language) {
  const diseaseId = scan?.diseaseId || scan?.id || '';
  const diseaseName = String(scan?.diseaseName || scan?.name || '').toLowerCase();
  const rawMatch =
    diseasesData.find((d) => d.id === diseaseId || d.name?.toLowerCase() === diseaseName) ||
    diseasesData[0];
  return getLocalizedDisease(rawMatch, language) || rawMatch;
}

export default function Profile() {
  const { user, isAuthenticated } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();

  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'healthy' | 'infected'
  const [selectedReport, setSelectedReport] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadMyScans = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const items = await getMyScanHistory();
      const normalized = (Array.isArray(items) ? items : []).map((s) => ({
        ...s,
        diseaseName: s.diseaseName || s.name || 'Unknown Pathology',
        timestamp: s.timestamp || s.date || 'Recorded Scan',
        location: s.location || (user?.farmName ? `${user.farmName} - Primary Plot` : 'Field Sector A'),
        imageUrl: resolveBackendAssetUrl(s.image || s.imageUrl, '/images/hero-onion.jpg'),
        confidence: typeof s.confidence === 'number' ? s.confidence : Number(s.confidence || 0),
        severity: s.severity || (isHealthyScan(s) ? 'None' : 'Moderate'),
      }));
      setScans(normalized);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Could not load your stored scans right now.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadMyScans();
    }
  }, [isAuthenticated]);

  const stats = useMemo(() => {
    const total = scans.length;
    const healthy = scans.filter(isHealthyScan).length;
    const infected = total - healthy;
    const avgConfidence =
      total > 0
        ? (scans.reduce((acc, item) => acc + (Number(item.confidence) || 0), 0) / total).toFixed(1)
        : '0.0';
    return { total, healthy, infected, avgConfidence };
  }, [scans]);

  const filteredScans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scans.filter((scan) => {
      const healthy = isHealthyScan(scan);
      if (filterType === 'healthy' && !healthy) return false;
      if (filterType === 'infected' && healthy) return false;
      if (!q) return true;
      return (
        String(scan.id || '').toLowerCase().includes(q) ||
        String(scan.diseaseName || '').toLowerCase().includes(q) ||
        String(scan.scientificName || '').toLowerCase().includes(q) ||
        String(scan.location || '').toLowerCase().includes(q) ||
        String(scan.timestamp || '').toLowerCase().includes(q)
      );
    });
  }, [scans, searchQuery, filterType]);

  const handleDeleteScan = async (scanId) => {
    if (!scanId) return;
    const confirmed = window.confirm(`Delete scan ${scanId} and its stored report permanently?`);
    if (!confirmed) return;

    setDeletingId(scanId);
    const ok = await deleteScan(scanId);
    setDeletingId(null);

    if (ok) {
      setScans((prev) => prev.filter((item) => item.id !== scanId));
      if (selectedReport?.id === scanId) {
        setSelectedReport(null);
      }
    } else {
      setErrorMsg(`Could not delete scan ${scanId}. Please try again.`);
    }
  };

  const handleDownloadImage = async (scan) => {
    const url = scan?.imageUrl;
    if (!url) return;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${scan.id || 'agriai_scan'}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const openPdfReport = (scan) => {
    const diseaseMeta = resolveDiseaseDetails(scan, language);
    generateFieldReportPdf(
      {
        ...diseaseMeta,
        ...scan,
        id: scan.diseaseId || diseaseMeta?.id,
        scanId: scan.id,
        name: scan.diseaseName || diseaseMeta?.name,
        imageUrl: scan.imageUrl,
        language
      },
      {
        farmerName: user?.fullName || user?.farmName || 'Verified Onion Grower',
        farmLocation: scan.location || user?.region || user?.farmName,
        language
      }
    );
  };

  const reportDiseaseMeta = useMemo(
    () => (selectedReport ? resolveDiseaseDetails(selectedReport, language) : null),
    [selectedReport, language]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">

      {/* Breadcrumb + Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <span className="hover:underline cursor-pointer" onClick={() => navigate('/')}>Home</span>
            <span>/</span>
            <span className="text-gray-300">My Profile & Reports</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Grower Profile & Detection Archive
          </h1>
          <p className="text-xs sm:text-sm text-gray-400">
            Review your past onion foliage scans, full pathology detection reports, and downloadable PDF prescriptions.
          </p>
        </div>

        <Link
          to="/detect"
          className="glow-btn inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold text-[#03150b] shadow-[0_0_20px_rgba(74,222,128,0.3)] transition-transform hover:scale-105 shrink-0"
        >
          <Scan className="w-4 h-4 stroke-[2.5]" />
          <span>Run New Scan</span>
        </Link>
      </div>

      {/* User Account Summary Card + Scan KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 border border-emerald-500/25 flex flex-col justify-between space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/30 to-green-700/30 border border-emerald-400/40 flex items-center justify-center text-2xl font-black text-emerald-300 shrink-0">
              {user?.fullName?.charAt(0)?.toUpperCase() || <User className="w-7 h-7" />}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-white truncate">
                  {user?.fullName || 'Verified Grower'}
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {user?.role || 'Grower'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray-300 truncate">
                <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate font-mono">{user?.email || '-'}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-emerald-500/15 text-xs">
            <div className="p-3 rounded-2xl bg-[#04150b] border border-emerald-500/15">
              <div className="text-[10px] uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <Sprout className="w-3 h-3 text-emerald-400" />
                <span>Farm</span>
              </div>
              <div className="font-bold text-white mt-1 truncate">{user?.farmName || 'Grower Farm'}</div>
            </div>
            <div className="p-3 rounded-2xl bg-[#04150b] border border-emerald-500/15">
              <div className="text-[10px] uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-emerald-400" />
                <span>Sector</span>
              </div>
              <div className="font-bold text-white mt-1 truncate">{user?.region || 'Onion Sector'}</div>
            </div>
            <div className="p-3 rounded-2xl bg-[#04150b] border border-emerald-500/15">
              <div className="text-[10px] uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                <span>Acreage</span>
              </div>
              <div className="font-bold text-white mt-1 truncate">{user?.acreage || '1 Acre'}</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <motion.div whileHover={{ y: -3 }} className="glass-panel rounded-3xl p-5 border border-emerald-500/20 flex flex-col justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <FileText className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <div className="text-3xl font-black text-white"><AnimatedCounter value={stats.total} /></div>
              <div className="text-xs text-gray-400 mt-0.5">Total Saved Scans</div>
            </div>
          </motion.div>

          <motion.div whileHover={{ y: -3 }} className="glass-panel rounded-3xl p-5 border border-emerald-500/20 flex flex-col justify-between">
            <div className="w-10 h-10 rounded-xl bg-green-500/15 border border-green-500/30 flex items-center justify-center text-green-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <div className="text-3xl font-black text-emerald-300"><AnimatedCounter value={stats.healthy} /></div>
              <div className="text-xs text-gray-400 mt-0.5">Healthy Diagnoses</div>
            </div>
          </motion.div>

          <motion.div whileHover={{ y: -3 }} className="glass-panel rounded-3xl p-5 border border-amber-500/20 flex flex-col justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <div className="text-3xl font-black text-amber-300"><AnimatedCounter value={stats.infected} /></div>
              <div className="text-xs text-gray-400 mt-0.5">Disease Alerts</div>
            </div>
          </motion.div>

          <motion.div whileHover={{ y: -3 }} className="glass-panel rounded-3xl p-5 border border-cyan-500/20 flex flex-col justify-between">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Activity className="w-5 h-5" />
            </div>
            <div className="mt-4">
              <div className="text-3xl font-black text-cyan-300">
                <AnimatedCounter value={Number(stats.avgConfidence) || 0} decimals={1} suffix="%" />
              </div>
              <div className="text-xs text-gray-400 mt-0.5">Avg AI Confidence</div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scans & Detection Reports Archive */}
      <div className="glass-panel rounded-3xl p-6 border border-emerald-500/25 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-400" />
              <span>Saved Scans & Detection Reports</span>
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Every verified onion scan performed while logged in is preserved here for future agronomy review.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Scan ID, disease, plot..."
                className="pl-9 pr-3 py-2 rounded-xl bg-[#04150b] border border-emerald-500/25 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-400 w-56"
              />
            </div>

            <div className="inline-flex rounded-xl bg-[#04150b] border border-emerald-500/20 p-1 text-xs">
              {[
                { key: 'all', label: 'All' },
                { key: 'healthy', label: 'Healthy' },
                { key: 'infected', label: 'Diseased' }
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterType(tab.key)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                    filterType === tab.key
                      ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={loadMyScans}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#04150b] border border-emerald-500/25 hover:border-emerald-400 text-xs font-semibold text-emerald-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[0, 1, 2].map((skeletonIdx) => (
              <div
                key={skeletonIdx}
                className="rounded-2xl bg-[#04150b]/80 border border-emerald-500/15 overflow-hidden animate-pulse"
              >
                <div className="h-44 bg-emerald-950/50" />
                <div className="p-4 space-y-3">
                  <div className="h-4 w-2/3 rounded bg-emerald-900/40" />
                  <div className="h-3 w-1/2 rounded bg-emerald-900/30" />
                  <div className="h-9 rounded-xl bg-emerald-900/30 mt-3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredScans.length === 0 ? (
          <div className="py-14 px-4 text-center rounded-2xl bg-[#04150b]/70 border border-emerald-500/15 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
              <Scan className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-white">
              {scans.length === 0 ? 'No crop scans recorded yet' : 'No scans match your search filter'}
            </h4>
            <p className="text-xs text-gray-400 max-w-md mx-auto">
              {scans.length === 0
                ? 'Upload an onion leaf image in the Disease Diagnostic Lab while signed in to build your personal diagnostic history and downloadable reports.'
                : 'Try clearing your search text or switching the status filter above.'}
            </p>
            {scans.length === 0 && (
              <Link
                to="/detect"
                className="glow-btn inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-black mt-2"
              >
                <Scan className="w-3.5 h-3.5" />
                <span>Start First Foliage Scan</span>
              </Link>
            )}
          </div>
        ) : (
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredScans.map((scan) => {
              const healthy = isHealthyScan(scan);
              return (
                <StaggerCard
                  key={scan.id}
                  className="rounded-2xl bg-[#04150b]/90 border border-emerald-500/20 hover:border-emerald-400/50 hover:shadow-[0_12px_30px_rgba(16,185,129,0.16)] transition-all overflow-hidden flex flex-col"
                >
                  <div className="relative h-44 bg-black">
                    <img
                      src={scan.imageUrl}
                      alt={scan.diseaseName}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/hero-onion.jpg';
                      }}
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-sm border border-emerald-500/30 text-[10px] font-mono font-bold text-emerald-300">
                      {scan.id}
                    </div>
                    <div
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-full border backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider ${getSeverityBadgeClasses(scan.severity, healthy)}`}
                    >
                      {healthy ? 'Healthy' : `${scan.severity} Severity`}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-base font-extrabold text-white leading-snug">
                          {scan.diseaseName}
                        </h4>
                        <span className="text-xs font-black text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-lg border border-emerald-500/30 shrink-0">
                          {scan.confidence}%
                        </span>
                      </div>
                      {scan.scientificName && (
                        <p className="text-[11px] italic text-emerald-400/80 font-mono">
                          {scan.scientificName}
                        </p>
                      )}
                      <div className="pt-1 space-y-1 text-[11px] text-gray-400">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{scan.timestamp}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="truncate">{scan.location}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-[10px] py-2 border-y border-emerald-500/15">
                      <div>
                        <div className="text-gray-400">Foliar</div>
                        <div className="font-bold text-white mt-0.5">{scan.foliarCoverage ?? '-'}%</div>
                      </div>
                      <div>
                        <div className="text-gray-400">Lesion Area</div>
                        <div className="font-bold text-amber-300 mt-0.5">{scan.lesionArea ?? '-'}%</div>
                      </div>
                      <div>
                        <div className="text-gray-400">Chlorophyll</div>
                        <div className="font-bold text-emerald-300 mt-0.5">{scan.chlorophyllIndex ?? '-'}%</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedReport(scan)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Report</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openPdfReport(scan)}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#03150b] text-xs font-bold transition-colors cursor-pointer"
                        title="Download Printable A4 Detection Report (PDF)"
                      >
                        <FileDown className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteScan(scan.id)}
                        disabled={deletingId === scan.id}
                        className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/25 border border-red-500/30 text-red-300 transition-colors cursor-pointer disabled:opacity-50"
                        title="Delete Scan Record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </StaggerCard>
              );
            })}
          </StaggerGrid>
        )}
      </div>

      {/* Full Detection Report Modal for Future Viewing & Prescription Reference */}
      <AnimatePresence>
        {selectedReport && reportDiseaseMeta && (
          <motion.div
            variants={modalOverlayVariant}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          >
            <motion.div
              variants={modalContentVariant}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-[#05170d] border border-emerald-500/40 rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl relative"
            >

            {/* Sticky Modal Header */}
            <div className="sticky top-0 z-10 bg-[#05170d]/95 backdrop-blur-md border-b border-emerald-500/20 px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-300 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400">
                    <span>{selectedReport.id}</span>
                    <span>&bull;</span>
                    <span>{selectedReport.timestamp}</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-white truncate">
                    Detection Report: {selectedReport.diseaseName}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white cursor-pointer"
                title="Close Report"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Top Diagnostic Overview */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                <div className="md:col-span-5 rounded-2xl overflow-hidden bg-black border border-emerald-500/30 aspect-[4/3]">
                  <img
                    src={selectedReport.imageUrl}
                    alt={selectedReport.diseaseName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = '/images/hero-onion.jpg';
                    }}
                  />
                </div>

                <div className="md:col-span-7 space-y-3">
                  <div className="p-4 rounded-2xl bg-[#031309] border border-emerald-500/20 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-gray-400">Pathology Diagnosis</div>
                        <div className="text-xl font-black text-white">{selectedReport.diseaseName}</div>
                        <div className="text-xs italic text-emerald-300 font-mono">
                          {selectedReport.scientificName || reportDiseaseMeta.scientificName}
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full border text-xs font-bold uppercase ${getSeverityBadgeClasses(selectedReport.severity, isHealthyScan(selectedReport))}`}
                      >
                        {isHealthyScan(selectedReport) ? 'Healthy Crop' : `${selectedReport.severity} Severity`}
                      </span>
                    </div>
                    {reportDiseaseMeta.summary && (
                      <p className="text-xs text-gray-300 leading-relaxed pt-1">
                        {reportDiseaseMeta.summary}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-[#031309] border border-emerald-500/20">
                      <div className="text-[10px] text-gray-400">AI Confidence</div>
                      <div className="text-base font-black text-emerald-300 mt-0.5">{selectedReport.confidence}%</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#031309] border border-emerald-500/20">
                      <div className="text-[10px] text-gray-400">Foliar Coverage</div>
                      <div className="text-base font-black text-white mt-0.5">{selectedReport.foliarCoverage ?? '-'}%</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#031309] border border-emerald-500/20">
                      <div className="text-[10px] text-gray-400">Lesion Area</div>
                      <div className="text-base font-black text-amber-300 mt-0.5">{selectedReport.lesionArea ?? '-'}%</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#031309] border border-emerald-500/20">
                      <div className="text-[10px] text-gray-400">Chlorophyll</div>
                      <div className="text-base font-black text-cyan-300 mt-0.5">{selectedReport.chlorophyllIndex ?? '-'}%</div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#031309] border border-emerald-500/20 text-xs text-gray-300 space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                      <Cpu className="w-3.5 h-3.5" />
                      <span>Diagnostic Engine & Field Metadata</span>
                    </div>
                    <div><strong>Location:</strong> {selectedReport.location}</div>
                    <div><strong>Model:</strong> {selectedReport.source || 'Deep Learning CNN Model'} ({selectedReport.inferenceTimeMs || 65} ms)</div>
                    {selectedReport.diagnosticBasis && (
                      <div className="text-[11px] text-gray-400">{selectedReport.diagnosticBasis}</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Simple Agro / Fertilizer Shopkeeper Slip (Fertilizers & Manures) */}
              {reportDiseaseMeta.shopkeeperGuide && (
                <div className="p-5 rounded-2xl bg-gradient-to-br from-[#062312] to-[#03150b] border-2 border-emerald-400/50 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/20 pb-3">
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                        {t('presentToDealer', language)}
                      </div>
                      <h4 className="text-base sm:text-lg font-black text-white">
                        {t('shopSlipTitle', language)}
                      </h4>
                      <p className="text-xs text-emerald-300 font-semibold mt-0.5">
                        Crop Problem: {reportDiseaseMeta.shopkeeperGuide.simpleProblem}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* Fertilizers to Give */}
                    <div className="p-3.5 rounded-xl bg-[#04140a] border border-emerald-500/25 space-y-2.5">
                      <div className="font-extrabold text-emerald-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                        <FlaskConical className="w-3.5 h-3.5" />
                        <span>{t('fertilizersHeader', language)}</span>
                      </div>
                      {reportDiseaseMeta.shopkeeperGuide.fertilizers?.map((fert, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-[#072112] border border-emerald-500/15 space-y-1">
                          <div className="font-bold text-white text-sm">{fert.name}</div>
                          <div className="text-emerald-300 font-bold">Give: {fert.quantity}</div>
                          <div className="text-gray-300 text-[11px]">{fert.purpose}</div>
                        </div>
                      ))}
                    </div>

                    {/* Organic Manures to Give */}
                    <div className="p-3.5 rounded-xl bg-[#04140a] border border-emerald-500/25 space-y-2.5">
                      <div className="font-extrabold text-green-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                        <Sprout className="w-3.5 h-3.5" />
                        <span>{t('manuresHeader', language)}</span>
                      </div>
                      {reportDiseaseMeta.shopkeeperGuide.manures?.map((manure, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-[#072112] border border-emerald-500/15 space-y-1">
                          <div className="font-bold text-white text-sm">{manure.name}</div>
                          <div className="text-green-300 font-bold">Give: {manure.quantity}</div>
                          <div className="text-gray-300 text-[11px]">{manure.purpose}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {reportDiseaseMeta.shopkeeperGuide.avoid && (
                    <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-red-300 uppercase">{t('avoidHeader', language)}:</strong>{' '}
                        <span>{reportDiseaseMeta.shopkeeperGuide.avoid}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Class Probability Breakdown */}
              {Array.isArray(selectedReport.probabilities) && selectedReport.probabilities.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#031309] border border-emerald-500/20 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    CNN Class Confidence Distribution
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedReport.probabilities.map((p, idx) => (
                      <div key={p.id || p.name || idx} className="space-y-1 text-xs">
                        <div className="flex justify-between text-gray-200 font-medium">
                          <span>{p.name}</span>
                          <span className="font-mono font-bold text-emerald-300">{p.probability}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-emerald-950 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400"
                            style={{ width: `${Math.min(100, Math.max(0, Number(p.probability) || 0))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Symptoms & Spread Conditions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {Array.isArray(reportDiseaseMeta.symptoms) && reportDiseaseMeta.symptoms.length > 0 && (
                  <div className="p-4 rounded-2xl bg-[#031309] border border-emerald-500/20 space-y-2">
                    <h4 className="font-bold text-emerald-300 uppercase tracking-wider text-[11px]">
                      Observed Field Symptoms
                    </h4>
                    <ul className="space-y-1.5 text-gray-300 list-disc pl-4">
                      {reportDiseaseMeta.symptoms.map((sym, i) => (
                        <li key={i}>{sym}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {reportDiseaseMeta.spreadConditions && (
                  <div className="p-4 rounded-2xl bg-[#031309] border border-emerald-500/20 space-y-2">
                    <h4 className="font-bold text-emerald-300 uppercase tracking-wider text-[11px]">
                      Pathogen Spread & Field Risk
                    </h4>
                    <div className="space-y-1.5 text-gray-300">
                      <div><strong>Temperature:</strong> {reportDiseaseMeta.spreadConditions.temperature}</div>
                      <div><strong>Humidity:</strong> {reportDiseaseMeta.spreadConditions.humidity}</div>
                      <div><strong>Vectors:</strong> {reportDiseaseMeta.spreadConditions.vectors}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Treatment Prescriptions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {Array.isArray(reportDiseaseMeta.organicTreatments) && reportDiseaseMeta.organicTreatments.length > 0 && (
                  <div className="p-4 rounded-2xl bg-[#031309] border border-emerald-500/20 space-y-2.5">
                    <h4 className="font-bold text-emerald-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <Leaf className="w-3.5 h-3.5" />
                      <span>Organic / Bio-Control Prescription</span>
                    </h4>
                    <div className="space-y-2.5">
                      {reportDiseaseMeta.organicTreatments.map((item, i) => (
                        <div key={i} className="p-2.5 rounded-xl bg-[#061c10] border border-emerald-500/15 space-y-0.5">
                          <div className="font-bold text-white">{item.title || item.name}</div>
                          <div className="text-emerald-300 font-semibold">Dosage: {item.dosage}</div>
                          {item.notes && <div className="text-gray-400 text-[11px]">{item.notes}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(reportDiseaseMeta.chemicalTreatments) && reportDiseaseMeta.chemicalTreatments.length > 0 && (
                  <div className="p-4 rounded-2xl bg-[#031309] border border-emerald-500/20 space-y-2.5">
                    <h4 className="font-bold text-amber-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>Chemical Treatment Schedule</span>
                    </h4>
                    <div className="space-y-2.5">
                      {reportDiseaseMeta.chemicalTreatments.map((item, i) => (
                        <div key={i} className="p-2.5 rounded-xl bg-[#061c10] border border-amber-500/15 space-y-0.5">
                          <div className="font-bold text-white">{item.name || item.title}</div>
                          <div className="text-amber-300 font-semibold">Dosage: {item.dosage}</div>
                          {item.stage && <div className="text-gray-300 text-[11px]">Stage: {item.stage}</div>}
                          {item.interval && <div className="text-gray-400 text-[11px]">{item.interval}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Preventive Agronomy Guidelines */}
              {Array.isArray(reportDiseaseMeta.prevention) && reportDiseaseMeta.prevention.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#031309] border border-emerald-500/20 space-y-2 text-xs">
                  <h4 className="font-bold text-emerald-300 uppercase tracking-wider text-[11px]">
                    Future Prevention & Plot Management
                  </h4>
                  <ul className="space-y-1 text-gray-300 list-disc pl-4">
                    {reportDiseaseMeta.prevention.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Sticky Footer Actions */}
            <div className="sticky bottom-0 z-10 bg-[#05170d]/95 backdrop-blur-md border-t border-emerald-500/20 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleDownloadImage(selectedReport)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#082214] hover:bg-[#0c2d1b] border border-emerald-500/30 text-xs font-semibold text-gray-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Leaf Image</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-200 text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print View</span>
                </button>
                <button
                  type="button"
                  onClick={() => openPdfReport(selectedReport)}
                  className="glow-btn inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-black cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Download Full Field Report (PDF)</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
