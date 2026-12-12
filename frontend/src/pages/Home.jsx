import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import HeroSection from '../components/HeroSection';
import FeedbackSection from '../components/FeedbackSection';
import { diseasesData } from '../data/diseasesData';
import { RevealSection, StaggerGrid, StaggerCard } from '../components/MotionPrimitives';
import {
  Scan,
  Cpu,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  Upload,
  Sparkles,
  TrendingUp,
  Activity,
  Award,
  Database,
  Camera
} from 'lucide-react';

export default function Home() {
  const [activeFaq, setActiveFaq] = useState(null);
  const navigate = useNavigate();

  const faqs = [
    {
      q: 'How does AlliumAI detect onion crop diseases?',
      a: 'AlliumAI is powered by a fine-tuned MobileNetV2 Deep Learning Convolutional Neural Network trained on 4,502 field images of onion foliar pathologies, paired with real-time chlorophyll & necrotic lesion pixel verification.'
    },
    {
      q: 'Can AlliumAI distinguish between Purple Blotch and Stemphylium Blight?',
      a: 'Yes. Our neural network classifies distinct morphological markers such as concentric violet zonation, spindle vs oval lesion shapes, and spore density patterns directly from your uploaded photograph.'
    },
    {
      q: 'Are my uploaded field photos stored safely?',
      a: 'Yes. Every uploaded input image is stored on the dedicated backend server and cataloged directly in our MongoDB database, allowing you to track historical scan records, accuracy trends, and disease spread across your farm.'
    },
    {
      q: 'Are the recommended treatments safe for organic export farming?',
      a: 'AlliumAI offers dedicated Organic and Bio-Control tabs containing OMRI-compliant products (such as Trichoderma viride, Bacillus subtilis, and neem formulations) alongside traditional chemical fungicides.'
    }
  ];

  // Priority 6 diseases requested on landing overview + encyclopedia
  const featuredIds = ['purple_blotch', 'stemphylium_blight', 'downy_mildew', 'anthracnose', 'fusarium_rot', 'healthy'];
  const featuredDiseases = featuredIds
    .map((id) => diseasesData.find((d) => d.id === id))
    .filter(Boolean);

  const lightSeverityBadge = (sev) => {
    if (sev === 'Severe') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (sev === 'High') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (sev === 'Healthy') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="space-y-24 pb-20">
      {/* 1. Hero Section */}
      <HeroSection />

      {/* 2. Direct Field Upload & Highlighted Disease Cards */}
      <RevealSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl p-8 sm:p-12 overflow-hidden bg-gradient-to-br from-white/95 via-[#f4fbf6]/95 to-[#e5f4ea]/95 border border-emerald-200/80 shadow-[0_20px_50px_rgba(16,185,129,0.09)]">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-200/35 rounded-full blur-[100px] pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Real-Time Deep Learning Pathology
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Upload Any Onion Foliage Image For Instant AI Detection
              </h2>
              <p className="text-slate-600 text-base leading-relaxed">
                Take a direct smartphone photo or upload an image from your harvest. The system validates foliar chlorophyll, saves your image in the backend database, and computes exact pathogen probabilities.
              </p>

              {/* 6 Key Onion Pathology Cards with Hover Glow & Staggered Reveal */}
              <StaggerGrid className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3">
                {featuredDiseases.map((d) => (
                  <StaggerCard
                    key={d.id}
                    onClick={() => navigate('/diseases', { state: { diseaseId: d.id } })}
                    className="p-3.5 rounded-2xl bg-white/95 border border-emerald-200/75 hover:border-emerald-400 hover:shadow-[0_10px_24px_rgba(16,185,129,0.12)] flex flex-col justify-between cursor-pointer transition-all group"
                  >
                    <div>
                      <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider ${lightSeverityBadge(d.severity)}`}>
                        {d.severity}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 mt-2 group-hover:text-emerald-700 transition-colors truncate">
                        {d.name}
                      </h4>
                      <p className="text-[10px] text-slate-500 italic truncate mt-0.5">{d.scientificName}</p>
                    </div>
                    <span className="text-[10px] text-emerald-700 mt-2 font-mono font-semibold flex items-center justify-between">
                      <span>{d.defaultConfidence}%</span>
                      <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                  </StaggerCard>
                ))}
              </StaggerGrid>
            </div>

            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.25 }}
              className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-2xl bg-white/95 border border-emerald-200/80 shadow-sm text-center space-y-4"
            >
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-sm animate-float-slow">
                <Upload className="w-8 h-8 stroke-[2.2]" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">Ready to scan a field sample?</h3>
                <p className="text-xs text-slate-600 mt-1 max-w-xs">
                  Upload high-res JPG, PNG, or WEBP or use your device camera. Photos are securely stored and analyzed in milliseconds.
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate('/detect')}
                className="w-full light-glow-btn py-3 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Launch Disease Detection Lab</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </motion.button>
            </motion.div>
          </div>
        </div>
      </RevealSection>

      {/* 3. How It Works (3 Steps) */}
      <RevealSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold uppercase tracking-wider border border-emerald-200">
            Intelligent Workflow
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            From Foliage Photo to Actionable Cure in Seconds
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Engineered for allium agronomists and commercial onion farmers seeking instant disease mitigation.
          </p>
        </div>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <StaggerCard className="light-glass-card light-glass-card-hover rounded-2xl p-7 relative group">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold text-lg mb-5 group-hover:scale-110 transition-transform">
              1
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Upload Field Photo</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Snap a leaf close-up directly in the field using your smartphone or upload a batch of crop photographs.
            </p>
          </StaggerCard>

          <StaggerCard className="light-glass-card light-glass-card-hover rounded-2xl p-7 relative group">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold text-lg mb-5 group-hover:scale-110 transition-transform">
              2
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Neural Vision Analysis</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Deep neural vision validates onion foliage, isolates lesions, and computes exact diagnostic probabilities.
            </p>
          </StaggerCard>

          <StaggerCard className="light-glass-card light-glass-card-hover rounded-2xl p-7 relative group">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold text-lg mb-5 group-hover:scale-110 transition-transform">
              3
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Targeted Treatment</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Receive tailored fertilizer, manure, organic, and chemical prescriptions with simple agro-shop slip PDFs.
            </p>
          </StaggerCard>
        </StaggerGrid>
      </RevealSection>

      {/* 5. Frequently Asked Questions */}
      <RevealSection className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold uppercase tracking-wider border border-emerald-200">
            <HelpCircle className="w-3.5 h-3.5 text-emerald-600" /> Support & Science
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="light-glass-card rounded-2xl overflow-hidden transition-colors"
            >
              <button
                onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                className="w-full p-5 text-left flex items-center justify-between text-slate-900 font-semibold text-sm sm:text-base hover:text-emerald-700 transition-colors cursor-pointer"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-5 h-5 text-emerald-600 transition-transform duration-300 ${activeFaq === idx ? 'rotate-180 text-emerald-700' : ''
                    }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {activeFaq === idx && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5 text-slate-600 text-xs sm:text-sm leading-relaxed border-t border-emerald-100 pt-3">
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </RevealSection>

      {/* 6. Grower Community Feedback & Reviews Section */}
      <RevealSection>
        <FeedbackSection lightTheme />
      </RevealSection>

    </div>
  );
}
