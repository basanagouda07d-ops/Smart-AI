import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Upload,
  ShieldCheck,
  Zap,
  Sprout,
  Check,
  ArrowRight,
  Leaf,
  User,
  ChevronDown
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import GrowingOnionPlant from './GrowingOnionPlant';
import {
  AnimatedWordReveal,
  AnimatedCounter,
  BotanicalAmbientBackdrop,
  MouseGlowRegion,
  StaggerGrid,
  StaggerCard,
  MOTION_EASE
} from './MotionPrimitives';

export default function HeroSection() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();

  return (
    <MouseGlowRegion>
      <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24">
        <BotanicalAmbientBackdrop theme="light" />

        {/* Subtle organic bottom blend matching mint-botanical light theme */}
        <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-[#ecf7f0]/75 via-transparent to-transparent pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

          {/* Main Grid: Left Copy & Right High-Tech Graphic */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">

            {/* Left Column (6 cols) */}
            <div className="lg:col-span-6 space-y-7 z-10">

              {/* Hero Main Heading with Word-by-Word Reveal + Animated Gradient */}
              <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-black tracking-tight text-slate-900 leading-[1.08]">
                <AnimatedWordReveal text="AI-Powered" delayOffset={0.02} />
                <br />
                <motion.span
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.14, ease: MOTION_EASE }}
                  className="inline-block text-transparent bg-clip-text bg-gradient-to-r from-[#166534] via-[#15803d] to-[#059669]"
                >
                  Onion Disease
                </motion.span>{' '}
                <br />
                <AnimatedWordReveal text="Detection" delayOffset={0.22} />
              </h1>

              {/* Subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.3, ease: MOTION_EASE }}
                className="text-lg sm:text-xl text-slate-600 max-w-xl font-normal leading-relaxed"
              >
                Protect your crop, ensure better yield and smarter farming with AI.
              </motion.p>

              {/* CTA Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.38, ease: MOTION_EASE }}
                className="flex flex-wrap items-center gap-3 sm:gap-4 pt-2"
              >
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => navigate('/detect')}
                  className="light-glow-btn flex items-center gap-2.5 sm:gap-3 px-6 sm:px-7 py-3.5 rounded-full font-bold text-sm sm:text-base text-white cursor-pointer"
                >
                  <Upload className="w-5 h-5 stroke-[2.5]" />
                  <span>Upload Image & Detect</span>
                  <ArrowRight className="w-4 h-4 stroke-[3]" />
                </motion.button>

                {/* Dashboard / Farm Button when authenticated */}
                {isAuthenticated && (
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate(isAdmin ? '/dashboard' : '/profile')}
                    className="flex items-center gap-2 px-5 py-3.5 rounded-full font-bold text-xs sm:text-sm text-slate-800 bg-white/95 border border-slate-300 hover:bg-emerald-50 hover:border-emerald-500 hover:text-emerald-800 transition-colors backdrop-blur-md shadow-sm cursor-pointer"
                  >
                    <User className="w-4 h-4 text-emerald-700" />
                    <span>My Farm ({user?.fullName?.split(' ')[0]})</span>
                  </motion.button>
                )}
              </motion.div>

            </div>

            {/* Right Column: High-Tech Scanner Graphic (6 cols) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18, ease: MOTION_EASE }}
              className="lg:col-span-6 relative flex justify-center"
            >

              {/* Visual Container */}
              <div className="relative w-full max-w-[560px] rounded-3xl overflow-hidden border border-emerald-200/90 shadow-[0_22px_50px_rgba(22,163,74,0.12)] group bg-white">

                {/* Animated Growing Onion Plant Visual Block */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#eef7f1]">
                  <GrowingOnionPlant className="w-full h-full" variant="light" />

                  {/* Subtle pastel highlight */}
                  <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/10 via-transparent to-white/10 pointer-events-none" />

                  {/* Holographic Scanner Overlay Box */}
                  <div className="absolute top-[16%] left-[30%] w-[52%] h-[62%] rounded-xl border border-emerald-600/45 shadow-[0_0_20px_rgba(22,163,74,0.18)] pointer-events-none">

                    {/* Corner Brackets */}
                    <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-emerald-600" />
                    <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-emerald-600" />
                    <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-emerald-600" />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-emerald-600" />

                    {/* Laser Sweeper Line */}
                    <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-500 to-transparent shadow-[0_0_10px_#16a34a] scanner-laser" />

                    {/* Concentric Circular Grid Overlay */}
                    <div className="absolute inset-0 border border-emerald-600/20 rounded-full scale-90 opacity-45 animate-pulse-slow" />
                  </div>

                  {/* Floating Glass Feature Card (Smart Agriculture with AI) */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.45, ease: MOTION_EASE }}
                    className="absolute bottom-6 right-5 p-4 rounded-2xl bg-white/95 border border-emerald-100 backdrop-blur-md shadow-[0_14px_34px_rgba(15,23,42,0.12)] max-w-[215px] space-y-2 animate-float-slow"
                  >
                    <div className="flex items-center gap-2 border-b border-emerald-100 pb-2">
                      <div className="w-6 h-6 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                        <Sprout className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-xs font-bold text-slate-900 leading-tight">
                        Smart Agriculture <br />
                        <span className="text-[10px] font-semibold text-emerald-700">with AI</span>
                      </div>
                    </div>

                    <ul className="space-y-1.5 text-[11px] text-slate-700">
                      <li className="flex items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                        <span className="font-medium">Detect Diseases</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                        <span className="font-medium">Get Treatment Tips</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                        <span className="font-medium">Increase Yield</span>
                      </li>
                    </ul>
                  </motion.div>

                </div>

              </div>

            </motion.div>

          </div>

          {/* 4 Bottom Highlight Cards with Staggered Entrance & Animated Counter */}
          <StaggerGrid className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">

            <StaggerCard className="light-glass-card light-glass-card-hover rounded-2xl p-5 flex items-center gap-4">
              <div className="w-13 h-13 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700 flex-shrink-0 p-3">
                <ShieldCheck className="w-7 h-7 stroke-[2.2]" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 tracking-tight">High Accuracy</h4>
                <p className="text-xs text-emerald-700 font-medium">
                  Up to <AnimatedCounter value={98} suffix="%" /> detection rate
                </p>
              </div>
            </StaggerCard>

            <StaggerCard className="light-glass-card light-glass-card-hover rounded-2xl p-5 flex items-center gap-4">
              <div className="w-13 h-13 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700 flex-shrink-0 p-3">
                <Zap className="w-7 h-7 stroke-[2.2] fill-emerald-100" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 tracking-tight">Real-Time Analysis</h4>
                <p className="text-xs text-emerald-700 font-medium">
                  <AnimatedCounter value={14} suffix="+" /> crop conditions
                </p>
              </div>
            </StaggerCard>

            <StaggerCard className="light-glass-card light-glass-card-hover rounded-2xl p-5 flex items-center gap-4">
              <div className="w-13 h-13 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700 flex-shrink-0 p-3">
                <Sprout className="w-7 h-7 stroke-[2.2]" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 tracking-tight">Healthy Crops</h4>
                <p className="text-xs text-emerald-700 font-medium">
                  <AnimatedCounter value={17000} suffix="+" useGrouping={false} /> field samples trained
                </p>
              </div>
            </StaggerCard>

            <StaggerCard className="light-glass-card light-glass-card-hover rounded-2xl p-5 flex items-center gap-4">
              <div className="w-13 h-13 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700 flex-shrink-0 p-3">
                <Leaf className="w-7 h-7 stroke-[2.2]" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 tracking-tight">Sustainable Farming</h4>
                <p className="text-xs text-emerald-700 font-medium">Shopkeeper-ready prescriptions</p>
              </div>
            </StaggerCard>

          </StaggerGrid>

          {/* Animated Scroll Indicator & Divider */}
          <div className="mt-14 relative flex flex-col items-center justify-center gap-3">
            <div className="w-full relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-emerald-200/90" />
              </div>
              <div className="relative bg-white/95 border border-emerald-200 rounded-full px-6 py-1.5 flex items-center gap-2 text-xs font-semibold text-emerald-800 tracking-wider shadow-sm">
                <Leaf className="w-4 h-4 text-emerald-600" />
                <span>Together for a Healthier Harvest</span>
              </div>
            </div>
            <motion.div
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="text-emerald-600/70 flex flex-col items-center text-[10px] uppercase tracking-widest"
              aria-hidden="true"
            >
              <ChevronDown className="w-4 h-4" />
            </motion.div>
          </div>

        </div>
      </section>
    </MouseGlowRegion>
  );
}
