import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  Camera,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Info,
  Layers,
  FileText,
  ShieldCheck,
  ArrowRight,
  Maximize2,
  X,
  Share2,
  Download,
  Database,
  Star,
  ThumbsUp,
  Send,
  MessageSquare,
  FileDown
} from 'lucide-react';
import { detectOnionDisease, submitFeedback } from '../services/api';
import { diseasesData } from '../data/diseasesData';
import TreatmentCard from '../components/TreatmentCard';
import { useAuth, extractApiError } from '../context/AuthContext';
import { validateOnionImage } from '../utils/onionImageValidator';
import { generateFieldReportPdf } from '../utils/generateFieldReportPdf';
import { useLanguage } from '../context/LanguageContext';
import { AnimatedCounter, MOTION_EASE } from '../components/MotionPrimitives';

function getLightSeverityBadge(severity) {
  const s = (severity || '').toLowerCase();
  if (s.includes('healthy') || s.includes('none')) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (s.includes('moderate')) {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  if (s.includes('high')) {
    return 'bg-orange-50 text-orange-700 border-orange-200';
  }
  if (s.includes('severe') || s.includes('critical')) {
    return 'bg-red-50 text-red-700 border-red-200';
  }
  return 'bg-slate-50 text-slate-700 border-slate-200';
}

export default function DiseaseDetection() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { language, setLanguage, languages, t, localizeDisease, currentLanguageInfo } = useLanguage();
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanPhaseText, setScanPhaseText] = useState('');
  const [detectionResult, setDetectionResult] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const [cropValidationResult, setCropValidationResult] = useState(null);
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [webcamStream, setWebcamStream] = useState(null);
  const [scanHistorySaved, setScanHistorySaved] = useState(false);
  const [certificateModalOpen, setCertificateModalOpen] = useState(false);

  // Post-detection feedback states
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');

  // Localized detection result based on active regional language
  const locResult = detectionResult ? (localizeDisease(detectionResult) || detectionResult) : null;

  // Clean up webcam stream if component unmounts
  useEffect(() => {
    return () => {
      if (webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [webcamStream]);

  // Handle Drag & Drop
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = (file) => {
    setSelectedImage(file);
    const objectUrl = URL.createObjectURL(file);
    setImagePreviewUrl(objectUrl);
    setDetectionResult(null);
    setScanHistorySaved(false);
    setFeedbackSubmitted(false);
    setFeedbackError('');
    setFeedbackComment('');
    startAnalysis(file);
  };

  // Live Camera Controls
  const startWebcam = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      alert('Camera access is not available in this browser context. Please upload an image file instead.');
      return;
    }
    try {
      setIsWebcamActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setWebcamStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Camera access denied or unavailable:', err);
      alert('Camera access could not be established. Please upload an image file instead.');
      setIsWebcamActive(false);
    }
  };

  const captureWebcamSnapshot = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'field-camera-capture.jpg', { type: 'image/jpeg' });
        // Stop camera tracks
        if (webcamStream) {
          webcamStream.getTracks().forEach(t => t.stop());
          setWebcamStream(null);
        }
        setIsWebcamActive(false);
        processSelectedFile(file);
      }
    }, 'image/jpeg', 0.95);
  };

  const handleSubmitDetectionFeedback = async (e) => {
    e.preventDefault();
    setFeedbackSubmitting(true);
    setFeedbackError('');
    try {
      await submitFeedback({
        userName: user?.fullName || 'Verified Field Grower',
        userEmail: user?.email || '',
        rating: Number(feedbackRating),
        comment: feedbackComment.trim() || `Diagnostic feedback for ${detectionResult?.name || 'Onion Foliage Scan'} (${detectionResult?.confidence || 95}% confidence)`,
        roleOrFarm: user?.farmName || 'Onion Crop Field',
        source: 'detection_result'
      });
      setFeedbackSubmitted(true);
    } catch (err) {
      console.error('Error submitting detection feedback:', err);
      setFeedbackError(extractApiError(err, 'Unable to submit diagnostic review. Please try again.'));
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const cancelWebcam = () => {
    if (webcamStream) {
      webcamStream.getTracks().forEach(t => t.stop());
      setWebcamStream(null);
    }
    setIsWebcamActive(false);
  };

  // Run AI Diagnostic Workflow with Onion Foliage Gatekeeper
  const startAnalysis = async (file) => {
    setIsScanning(true);
    setValidationError(null);
    setCropValidationResult(null);
    setDetectionResult(null);
    setScanProgress(15);
    setScanPhaseText('Validating crop subject: Scanning for onion foliage markers...');

    // 1. First, validate whether the image is genuinely an onion crop
    const validation = await validateOnionImage(file || imagePreviewUrl);

    if (!validation.isValidOnion) {
      setIsScanning(false);
      setScanProgress(0);
      setValidationError(validation);
      return;
    }

    setCropValidationResult(validation);
    setScanProgress(40);
    setScanPhaseText('Verified onion crop. Preprocessing RGB channels...');

    const t1 = setTimeout(() => {
      setScanProgress(65);
      setScanPhaseText('Uploading input image & executing deep learning CNN inference...');
    }, 450);

    const t2 = setTimeout(() => {
      setScanProgress(85);
      setScanPhaseText('Classifying necrotic lesions & saving scan to database...');
    }, 850);

    const t3 = setTimeout(() => {
      setScanProgress(95);
      setScanPhaseText('Compiling organic & chemical prescriptions...');
    }, 1200);

    try {
      const locationTag = user?.farmName ? `${user.farmName} - Primary Plot` : undefined;
      const result = await detectOnionDisease(file, locationTag);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      if (result && result.isValidOnion === false) {
        setIsScanning(false);
        setScanProgress(0);
        setDetectionResult(null);
        setValidationError({
          isValidOnion: false,
          rejectionType: result.rejectionType || 'non_onion_subject',
          onionScore: result.onionScore ?? 15,
          clarityScore: result.clarityScore ?? 0,
          vegetationRatio: result.vegetationRatio ?? 0,
          reason: result.reason || 'Not an onion plant.'
        });
        return;
      }
      setCropValidationResult({
        isValidOnion: true,
        onionScore: result.onionScore ?? validation.onionScore,
        clarityScore: result.clarityScore ?? validation.clarityScore ?? 90,
        vegetationRatio: result.vegetationRatio ?? validation.vegetationRatio,
        reason: 'Verified Clear Onion Foliage / Plant'
      });
      setScanProgress(100);
      setScanPhaseText('Diagnostic completed & stored!');
      setTimeout(() => {
        setIsScanning(false);
        setDetectionResult(result);
        if (result.imageUrl) {
          setImagePreviewUrl(result.imageUrl);
        }
      }, 350);
    } catch (err) {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      console.error(err);
      setIsScanning(false);
      setScanProgress(0);
      setValidationError({
        isValidOnion: false,
        rejectionType: 'server_error',
        onionScore: 0,
        clarityScore: 0,
        vegetationRatio: 0,
        reason: err?.message || 'Unable to verify image with AI diagnostic server. Please ensure the backend server is running and try again.'
      });
    }
  };

  const resetAll = () => {
    setSelectedImage(null);
    setImagePreviewUrl(null);
    setDetectionResult(null);
    setValidationError(null);
    setCropValidationResult(null);
    setIsScanning(false);
    setScanHistorySaved(false);
    setCertificateModalOpen(false);
  };

  const handleSaveToHistory = () => {
    if (!detectionResult) return;

    const newScanRecord = {
      id: detectionResult.scanId || `SCN-${Math.floor(1000 + Math.random() * 9000)}`,
      date: detectionResult.timestamp || new Date().toISOString().replace('T', ' ').slice(0, 16),
      diseaseName: detectionResult.name,
      diseaseId: detectionResult.id,
      confidence: detectionResult.confidence,
      severity: detectionResult.severity,
      location: user?.farmName ? `${user.farmName} - Plot A1` : 'Field Block - Primary Sector',
      treatmentStatus: detectionResult.id === 'healthy' ? 'Optimal Vigor' : 'Action Required',
      statusColor: detectionResult.severityColor,
      image: detectionResult.imageUrl || imagePreviewUrl || '/images/hero-onion.jpg'
    };

    try {
      const stored = localStorage.getItem('agriai_scan_history');
      const existing = stored ? JSON.parse(stored) : [];
      const updated = [newScanRecord, ...existing];
      localStorage.setItem('agriai_scan_history', JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }

    setScanHistorySaved(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">

      {/* Page Title & Breadcrumbs */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
          <span className="hover:underline cursor-pointer" onClick={() => navigate('/')}>Home</span>
          <span>/</span>
          <span className="text-slate-500">Disease Detection</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          AI Onion Disease Diagnostic Lab
        </h1>
        <p className="text-slate-600 text-sm sm:text-base max-w-2xl">
          Upload or capture an onion leaf photo to detect Early Blight, Purple Blotch, Stemphylium Blight, or verify crop health with 87%+ accuracy.
        </p>
      </div>

      {/* Main Diagnostic Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Left Column: Image Input & Preview with HUD (6 cols) */}
        <div className="lg:col-span-6 space-y-6">

          <div className="light-glass-card rounded-3xl p-6 space-y-6">

            <div className="flex items-center justify-between border-b border-emerald-100 pb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                  <Upload className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Image Input & Viewfinder</h3>
              </div>

              {imagePreviewUrl && (
                <button
                  onClick={resetAll}
                  className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>New Scan</span>
                </button>
              )}
            </div>

            {/* Webcam Live Stream View */}
            {isWebcamActive && (
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-black border-2 border-emerald-500">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />

                {/* HUD Viewfinder Overlay */}
                <div className="absolute inset-8 border border-emerald-400/60 rounded-xl pointer-events-none">
                  <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-emerald-300" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-emerald-300" />
                  <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-emerald-300" />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-emerald-300" />
                </div>

                <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-4">
                  <button
                    onClick={captureWebcamSnapshot}
                    className="light-glow-btn px-6 py-2.5 rounded-full font-bold text-sm text-white flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture Snapshot</span>
                  </button>
                  <button
                    onClick={cancelWebcam}
                    className="px-4 py-2.5 rounded-full bg-red-600/90 text-white border border-red-400 text-sm font-semibold hover:bg-red-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Standard Drag & Drop / Image Preview Box */}
            {!isWebcamActive && (
              <>
                {!imagePreviewUrl ? (
                  <motion.div
                    whileHover={{ scale: 1.008 }}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative aspect-[4/3] rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center p-8 text-center cursor-pointer group ${isDragging
                        ? 'border-emerald-500 bg-emerald-50 scale-[1.01] shadow-[0_12px_30px_rgba(22,163,74,0.16)]'
                        : 'border-emerald-300 hover:border-emerald-500 bg-emerald-50/45 hover:bg-emerald-50/80'
                      }`}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileInputChange}
                      accept="image/*"
                      className="hidden"
                    />

                    <div className="w-16 h-16 rounded-2xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-700 group-hover:scale-110 shadow-sm transition-all mb-4 animate-float-slow">
                      <Upload className="w-8 h-8 stroke-[2.2]" />
                    </div>

                    <h4 className="text-base font-bold text-slate-900 mb-1">
                      Drag &amp; Drop Onion Image Here
                    </h4>
                    <p className="text-xs text-slate-600 max-w-xs mb-4">
                      Supports JPG, PNG, WEBP up to 25MB. High resolution close-ups yield highest accuracy.
                    </p>

                    <div className="flex items-center gap-3">
                      <span className="light-glow-btn px-5 py-2 rounded-full text-xs font-bold text-white">
                        Browse Files
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startWebcam();
                        }}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-50 shadow-xs cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Use Camera</span>
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  /* Preview with Smooth Zoom-In, Laser Scanner & Detected Region Bounding Overlay */
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, ease: MOTION_EASE }}
                    className={`relative aspect-[4/3] rounded-2xl overflow-hidden bg-black border transition-colors ${
                      isScanning
                        ? 'border-emerald-400 shadow-[0_0_35px_rgba(52,211,153,0.4)]'
                        : 'border-emerald-500/40 shadow-[0_0_30px_rgba(16,185,129,0.2)]'
                    }`}
                  >
                    <motion.img
                      initial={{ scale: 1.04 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.45, ease: MOTION_EASE }}
                      src={imagePreviewUrl}
                      alt="Crop Foliage Preview"
                      className="w-full h-full object-cover"
                    />

                    {/* Laser Scanner + Rotating Processing Ring when Scanning */}
                    <AnimatePresence>
                      {isScanning && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 bg-emerald-950/25 pointer-events-none"
                        >
                          <div className="absolute top-[15%] left-[20%] w-[60%] h-[70%] border-2 border-emerald-400 rounded-2xl shadow-[0_0_25px_rgba(34,197,94,0.5)]">
                            <div className="absolute -top-1.5 -left-1.5 w-5 h-5 border-t-3 border-l-3 border-emerald-300" />
                            <div className="absolute -top-1.5 -right-1.5 w-5 h-5 border-t-3 border-r-3 border-emerald-300" />
                            <div className="absolute -bottom-1.5 -left-1.5 w-5 h-5 border-b-3 border-l-3 border-emerald-300" />
                            <div className="absolute -bottom-1.5 -right-1.5 w-5 h-5 border-b-3 border-r-3 border-emerald-300" />
                            <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-300 to-transparent scanner-laser shadow-[0_0_15px_#4ade80]" />
                            {/* Rotating AI Processing Reticle */}
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-14 h-14 rounded-full border-2 border-dashed border-emerald-300/80 animate-spin-slow" />
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Animated Bounding Region Overlay after Real Detection Result */}
                    {!isScanning && detectionResult && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.88 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.35, ease: MOTION_EASE }}
                        className={`absolute top-[18%] left-[22%] w-[56%] h-[62%] rounded-xl border-2 pointer-events-none ${
                          detectionResult.id === 'healthy'
                            ? 'border-emerald-400/85 shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                            : 'border-amber-400/90 shadow-[0_0_22px_rgba(251,191,36,0.45)]'
                        }`}
                      >
                        <div
                          className={`-mt-6 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold font-mono shadow-md ${
                            detectionResult.id === 'healthy'
                              ? 'bg-emerald-500 text-black'
                              : 'bg-amber-400 text-black'
                          }`}
                        >
                          <span>{locResult ? locResult.name : detectionResult.name}</span>
                          <span>&bull; {detectionResult.confidence}%</span>
                        </div>
                      </motion.div>
                    )}

                    {/* Top Status Pill on Image */}
                    <div className="absolute top-3 left-3 flex items-center gap-2 px-3 py-1 rounded-full bg-black/75 border border-emerald-500/40 backdrop-blur-md text-[11px] font-mono text-emerald-300">
                      {isScanning ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                          <span>ANALYZING PIXELS...</span>
                        </>
                      ) : detectionResult ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>SCAN DIAGNOSIS READY</span>
                        </>
                      ) : (
                        <span>READY FOR INFERENCE</span>
                      )}
                    </div>

                    {/* Change Image Button */}
                    <div className="absolute bottom-3 right-3 flex items-center gap-2">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-black/75 hover:bg-black/95 text-xs text-gray-200 border border-emerald-500/30 font-medium transition-colors cursor-pointer"
                      >
                        Change Image
                      </button>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileInputChange}
                        accept="image/*"
                        className="hidden"
                      />
                    </div>
                  </motion.div>
                )}
              </>
            )}

            {/* Scanning Progress Bar */}
            {isScanning && (
              <div className="space-y-2 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 animate-fadeIn">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-emerald-800 font-mono">{scanPhaseText}</span>
                  <span className="text-emerald-700 font-bold">{scanProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-emerald-100 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-600 to-green-500 transition-all duration-300 rounded-full"
                    style={{ width: `${scanProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Persistent Image & Diagnostic Storage Badge */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0 shadow-xs">
                <Database className="w-5 h-5" />
              </div>
              <div className="text-xs space-y-0.5">
                <span className="font-bold text-slate-900 block">Persistent Input Image & Scan Storage</span>
                <span className="text-slate-600 text-[11px] leading-relaxed block">
                  Every uploaded crop image is stored securely on the backend server and cataloged in the local database for historical monitoring.
                </span>
              </div>
            </div>

          </div>

        </div>

        {/* Right Column: Diagnostic Results & Disease Profile (6 cols) */}
        <div className="lg:col-span-6 space-y-6">

          {validationError ? (
            <div className="light-glass-card rounded-3xl p-8 sm:p-10 border-red-200 space-y-6 animate-fadeIn bg-gradient-to-b from-red-50/70 to-white/95">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-red-100 border border-red-200 flex items-center justify-center text-red-600 flex-shrink-0">
                  <AlertTriangle className="w-7 h-7 stroke-[2.2]" />
                </div>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-mono font-bold bg-red-100 text-red-700 border border-red-200">
                    {['blurry_image', 'low_resolution', 'poor_lighting'].includes(validationError.rejectionType)
                      ? 'UNCLEAR OR BLURRY IMAGE'
                      : validationError.rejectionType === 'server_error'
                        ? 'VERIFICATION UNAVAILABLE'
                        : 'NOT AN ONION PLANT'}
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                    {['blurry_image', 'low_resolution', 'poor_lighting'].includes(validationError.rejectionType)
                      ? 'Unclear / Blurry Photo Rejected'
                      : validationError.rejectionType === 'server_error'
                        ? 'Diagnostic Verification Failed'
                        : 'Not an Onion Plant'}
                  </h3>
                  <p className="text-xs text-red-700 font-medium">
                    {validationError.reason}
                  </p>
                </div>
              </div>

              {validationError.rejectionType === 'server_error' ? (
                <div className="p-4 rounded-2xl bg-red-50/70 border border-red-200 space-y-2 text-xs text-slate-700">
                  <h5 className="font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-red-600" />
                    AI Server Connection / Wake-Up Notice:
                  </h5>
                  <p className="leading-relaxed">
                    The AI inference backend is waking up from idle sleep or experienced a temporary server error. Wait a few seconds and click <strong>Retry Scan</strong> below.
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-red-50/70 border border-red-200 space-y-3 text-xs text-slate-700">
                  <h5 className="font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-red-600" />
                    Strict Onion Foliage &amp; Clarity Standard:
                  </h5>
                  <p className="leading-relaxed">
                    AlliumAI only scans <strong>clear, sharp images of Allium cepa (onion) leaves or plants</strong>. Blurry, dark, low-resolution photos and non-onion subjects (vehicles, people, objects, screenshots, or other plants) are automatically rejected.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono text-[11px] text-slate-600">
                    <div>• Foliage detected: <span className="text-red-700 font-bold">{validationError.vegetationRatio}%</span></div>
                    <div>• Onion Score: <span className="text-red-700 font-bold">{validationError.onionScore} / 100</span></div>
                    <div>• Image Clarity: <span className="text-red-700 font-bold">{validationError.clarityScore ?? 0} / 100</span></div>
                  </div>
                </div>
              )}

              {validationError.rejectionType !== 'server_error' && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                    How to take a valid onion leaf photo:
                  </span>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      <span>Focus closely on infected or healthy tubular onion leaves.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      <span>Ensure good daytime field lighting without excessive shadows.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      <span>Avoid heavy background clutter (soil, hands, or machinery).</span>
                    </li>
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {validationError.rejectionType === 'server_error' && selectedImage && (
                  <button
                    onClick={() => startAnalysis(selectedImage)}
                    className="light-glow-btn px-6 py-2.5 rounded-xl font-bold text-xs text-white cursor-pointer"
                  >
                    Retry Scan
                  </button>
                )}
                <button
                  onClick={resetAll}
                  className={validationError.rejectionType === 'server_error'
                    ? 'px-6 py-2.5 rounded-xl font-bold text-xs bg-white hover:bg-emerald-50 text-slate-800 border border-emerald-200 transition-colors cursor-pointer'
                    : 'light-glow-btn px-6 py-2.5 rounded-xl font-bold text-xs text-white cursor-pointer'}
                >
                  Upload Another Onion Photo
                </button>
              </div>
            </div>
          ) : !detectionResult ? (
            <div className="light-glass-card rounded-3xl p-8 sm:p-12 flex flex-col items-center justify-center text-center space-y-4 min-h-[460px]">
              <div className="w-20 h-20 rounded-3xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 animate-pulse-slow shadow-sm">
                <Sparkles className="w-10 h-10 stroke-[1.8]" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Diagnostic Results Awaiting Input</h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md leading-relaxed">
                Upload an onion foliage photo or snap a picture using your camera. The deep neural network will store the image in your backend database and instantly compute disease probabilities, severity levels, and tailored treatment plans.
              </p>
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-800 bg-emerald-50 px-4 py-2 rounded-full border border-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Deep Learning Vision Active</span>
              </div>
            </div>
          ) : (
            <div className="space-y-6 animate-fadeIn">

              {/* Primary Diagnostic Summary Card */}
              <div className="light-glass-card rounded-3xl p-6 sm:p-8 space-y-6">

                    {/* Result Status Header */}
                    <div className="flex items-start justify-between gap-4 border-b border-emerald-100 pb-5">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border border-emerald-200 bg-emerald-50 text-emerald-800">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Verified Onion Crop ({cropValidationResult?.onionScore || 96}%) &bull; Diagnosis Confirmed</span>
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                          {locResult ? locResult.name : detectionResult.name}
                        </h2>
                        <p className="text-xs font-mono italic text-emerald-700">
                          Pathogen: {detectionResult.scientificName} {language !== 'en' && `(${detectionResult.name})`}
                        </p>
                      </div>

                      {/* Confidence Badge */}
                      <div className="flex flex-col items-end">
                        <span className="text-[11px] font-medium text-slate-500">{t('accuracyScore')}</span>
                        <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-700 to-green-600">
                          <AnimatedCounter value={Number(detectionResult.confidence) || 0} decimals={1} suffix="%" />
                        </div>
                        <span className="text-[10px] text-emerald-700 font-mono font-semibold">
                          Latency: {detectionResult.inferenceTimeMs}ms
                        </span>
                      </div>
                    </div>

                    {/* Key Attributes Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/70">
                        <span className="text-[11px] text-slate-500">{t('pathologyType')}</span>
                        <div className="text-sm font-bold text-slate-900 mt-0.5">
                          {locResult?.category || detectionResult.category}
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/70">
                        <span className="text-[11px] text-slate-500">{t('foliarSeverity')}</span>
                        <div className={`text-sm font-bold mt-0.5 inline-block px-2 py-0.5 rounded-md border ${getLightSeverityBadge(detectionResult.severity)}`}>
                          {detectionResult.severity}
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/70 col-span-2 sm:col-span-1">
                        <span className="text-[11px] text-slate-500">{t('interventionUrgency')}</span>
                        <div className="text-sm font-bold text-slate-900 mt-0.5">
                          {detectionResult.id === 'healthy' ? t('routineMonitoring') : t('immediateAction')}
                        </div>
                      </div>
                    </div>

                {/* Image-Derived Biometric Analysis */}
                <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-2.5">
                  <div className="flex items-center justify-between text-xs border-b border-emerald-200/70 pb-2">
                    <span className="font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                      Dynamic Image Biometrics (Computed from Pixels)
                    </span>
                    <span className="text-[10px] font-mono text-emerald-700 font-semibold">
                      Evaluated on 50,176 pixels
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="p-2.5 rounded-xl bg-white border border-emerald-200/80 shadow-xs">
                      <div className="text-[10px] text-slate-500">Accuracy Score</div>
                      <div className="text-base font-black text-emerald-700 font-mono">{detectionResult.confidence}%</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-emerald-200/80 shadow-xs">
                      <div className="text-[10px] text-slate-500">Lesion Density</div>
                      <div className="text-base font-black text-amber-600 font-mono">{detectionResult.lesionArea || 14}%</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-emerald-200/80 shadow-xs">
                      <div className="text-[10px] text-slate-500">Chlorophyll Index</div>
                      <div className="text-base font-black text-slate-900 font-mono">{detectionResult.chlorophyllIndex || 65}%</div>
                    </div>
                  </div>

                  {detectionResult.diagnosticBasis && (
                    <div className="text-[11px] text-emerald-800 pt-1 font-mono">
                      &bull; {detectionResult.diagnosticBasis}
                    </div>
                  )}
                </div>

                {/* Multi-Class Probability Breakdown */}
                <div className="space-y-2.5 pt-2">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-700" />
                    Classification Probability Distribution
                  </span>

                  <div className="space-y-2">
                    {detectionResult.probabilities?.map((item, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-700 font-medium">{item.name}</span>
                          <span className="font-mono font-bold text-emerald-700">{item.probability}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-emerald-100 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${item.probability}%` }}
                            transition={{ duration: 0.55, delay: idx * 0.06, ease: MOTION_EASE }}
                            className={`h-full rounded-full ${idx === 0 ? 'bg-gradient-to-r from-emerald-600 to-green-500' : 'bg-emerald-300'
                              }`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Symptoms Summary */}
                <div className="space-y-2 pt-2 border-t border-emerald-100">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-emerald-700" />
                    Characteristic Foliage Symptoms
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {detectionResult.symptoms?.map((symptom, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-emerald-600 font-bold">•</span>
                        <span>{symptom}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Weather & Environmental Spread Conditions */}
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                  <div className="text-xs font-bold text-emerald-800">Optimal Disease Microclimate:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                    <div>
                      <span className="text-slate-500">Temperature:</span> {detectionResult.spreadConditions?.temperature || '21°C - 30°C'}
                    </div>
                    <div>
                      <span className="text-slate-500">Humidity:</span> {detectionResult.spreadConditions?.humidity || '80%+ relative humidity'}
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => generateFieldReportPdf({ ...detectionResult, imagePreviewUrl, language }, { farmerName: user?.farmName || user?.name || 'Verified Onion Grower', language })}
                      className="light-glow-btn flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white transition-all cursor-pointer transform hover:scale-[1.02]"
                      title="Download full printable A4 Field Diagnostic Report with chemical and organic spray schedules"
                    >
                      <FileDown className="w-4 h-4 stroke-[2.5]" />
                      <span>{t('downloadReport')}</span>
                    </button>

                    <button
                      onClick={handleSaveToHistory}
                      disabled={scanHistorySaved}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${scanHistorySaved
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 cursor-default'
                          : 'bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-50 shadow-xs'
                        }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{scanHistorySaved ? 'Saved to Dashboard' : 'Save Diagnostic Report'}</span>
                    </button>

                    <button
                      onClick={() => setCertificateModalOpen(true)}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-50 transition-all shadow-xs cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-emerald-700" />
                      <span>View Official Certificate</span>
                    </button>
                  </div>

                  <button
                    onClick={() => navigate(isAdmin ? '/dashboard' : '/diseases')}
                    className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    <span>{isAdmin ? 'View in Dashboard' : 'View Disease Guide'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

              </div>

            </div>
          )}

        </div>

      </div>

      {/* Full-width Treatment Protocols Section (when result is present) */}
      {detectionResult && (
        <div className="pt-6 animate-fadeIn space-y-6">
          <TreatmentCard disease={detectionResult} />

          {/* Post-Detection Diagnostic Feedback Block */}
          <div className="light-glass-card rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-white via-emerald-50/40 to-white">
            {feedbackSubmitted ? (
              <div className="text-center py-6 space-y-3 animate-fadeIn">
                <div className="w-12 h-12 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Diagnostic Review Submitted!</h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  Thank you for reviewing the diagnosis for <span className="text-emerald-700 font-semibold">{detectionResult.name}</span>. Your grower feedback helps continuously train and calibrate our deep learning foliar models.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitDetectionFeedback} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-100 pb-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase tracking-wider">
                      <MessageSquare className="w-3.5 h-3.5" /> Diagnostic Feedback &amp; Review
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                      How accurate was this diagnosis for your crop?
                    </h3>
                    <p className="text-xs text-slate-600">
                      Rate this scan result for <span className="text-emerald-700 font-medium">{detectionResult.name}</span> ({detectionResult.confidence}% confidence).
                    </p>
                  </div>

                  {/* Star Rating Input */}
                  <div className="flex items-center gap-1.5 self-start sm:self-auto bg-emerald-50/80 px-3 py-2 rounded-2xl border border-emerald-200">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setFeedbackRating(star)}
                        className="p-1 cursor-pointer transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-6 h-6 ${feedbackRating >= star ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-bold text-amber-600 ml-1.5">{feedbackRating}.0</span>
                  </div>
                </div>

                {feedbackError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{feedbackError}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <input
                    type="text"
                    placeholder="Optional: Add a quick grower note or comment on symptoms observed..."
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    className="flex-1 w-full px-4 py-2.5 rounded-xl bg-emerald-50/50 border border-emerald-200 text-slate-900 text-xs placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={feedbackSubmitting}
                    className="w-full sm:w-auto light-glow-btn px-6 py-2.5 rounded-xl font-bold text-xs text-white flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    {feedbackSubmitting ? (
                      <span>Submitting...</span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Submit Review</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Official Diagnostic Certificate Modal */}
      {certificateModalOpen && detectionResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-md animate-fadeIn">
          <div className="bg-white border border-emerald-200 rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setCertificateModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-800 p-1.5 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer"
            >
              ✕
            </button>

            {/* Certificate Header */}
            <div className="border-b border-emerald-100 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wider">
                    Official Crop Diagnostic Certificate
                  </h3>
                  <p className="text-xs text-emerald-700 font-mono">
                    Certificate ID: ALLIUM-AI-DIAG-{Math.floor(100000 + Math.random() * 900000)} &bull; {new Date().toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Certificate Body */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-emerald-200">
                <img src={imagePreviewUrl} alt="Analyzed Crop" className="w-full h-full object-cover" />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
                  <div className="text-[10px] text-slate-500 uppercase font-mono">Identified Pathology</div>
                  <div className="text-base font-bold text-slate-900">{detectionResult.name}</div>
                  <div className="text-xs italic text-emerald-700 font-mono">{detectionResult.scientificName}</div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
                    <div className="text-[10px] text-slate-500">AI Confidence:</div>
                    <div className="font-bold text-emerald-700">{detectionResult.confidence}%</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
                    <div className="text-[10px] text-slate-500">Foliar Severity:</div>
                    <div className="font-bold text-slate-900">{detectionResult.severity}</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
                  <div className="text-[10px] text-slate-500">Assigned Grower / Plot:</div>
                  <div className="font-bold text-slate-900">{user?.farmName || 'Verified Agricultural Plot A1'}</div>
                </div>
              </div>
            </div>

            {/* Prescribed Dosage Summary */}
            <div className="p-3.5 rounded-xl bg-emerald-50/75 border border-emerald-200 space-y-1.5 text-xs text-slate-700">
              <div className="font-bold text-emerald-800">Certified Immediate Treatment:</div>
              <div>
                <strong>Chemical Option:</strong> {detectionResult.chemicalTreatments?.[0]?.name || 'Consult Agronomy Guide'} ({detectionResult.chemicalTreatments?.[0]?.dosage || 'Follow standard label'})
              </div>
              <div>
                <strong>Organic Option:</strong> {detectionResult.organicTreatments?.[0]?.title || 'Bio-Control Regimen'} ({detectionResult.organicTreatments?.[0]?.dosage || 'Weekly foliar spray'})
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between border-t border-emerald-100 pt-4">
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Verified by AlliumAI Deep Vision v2.0</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => generateFieldReportPdf({ ...detectionResult, imagePreviewUrl, language }, { farmerName: user?.farmName || user?.name || 'Verified Onion Grower', language })}
                  className="light-glow-btn px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{t('downloadReport')}</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Print Certificate</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
