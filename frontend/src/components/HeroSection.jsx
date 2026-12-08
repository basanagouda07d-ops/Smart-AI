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
        <BotanicalAmbientBackdrop />

        {/* Subtle organic bottom blend matching botanical forest theme */}
        <div className="absolute bottom-0 inset-x-0 h-36 bg-gradient-to-t from-[#082919]/80 via-transparent to-transparent pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

          {/* Main Grid: Left Copy & Right High-Tech Graphic */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">

            {/* Left Column (6 cols) */}
            <div className="lg:col-span-6 space-y-7 z-10">

              {/* Hero Main Heading with Word-by-Word Reveal + Animated Gradient */}
              <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-black tracking-tight text-white leading-[1.08]">
                <AnimatedWordReveal text="AI-Powered" delayOffset={0.02} />
                <br />
                <motion.span
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.14, ease: MOTION_EASE }}
                  className="inline-block text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-200 to-green-400 hero-gradient-text"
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
                className="text-lg sm:text-xl text-gray-300 max-w-xl font-normal leading-relaxed"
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
                  className="glow-btn flex items-center gap-2.5 sm:gap-3 px-6 sm:px-7 py-3.5 rounded-full font-bold text-sm sm:text-base text-[#021308] shadow-[0_0_25px_rgba(34,197,94,0.5)] cursor-pointer"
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
                    className="flex items-center gap-2 px-5 py-3.5 rounded-full font-bold text-xs sm:text-sm text-emerald-300 bg-emerald-950/60 border border-emerald-400/40 hover:bg-emerald-900/80 hover:border-emerald-400 transition-colors backdrop-blur-md shadow-md cursor-pointer"
                  >
                    <User className="w-4 h-4 text-emerald-400" />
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
              <div className="relative w-full max-w-[560px] rounded-3xl overflow-hidden border border-emerald-500/30 shadow-[0_0_50px_rgba(16,185,129,0.25)] group">

                {/* Animated Growing Onion Plant Visual Block */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#071e12]">
                  <GrowingOnionPlant className="w-full h-full" />

                  {/* Subtle vignette for aesthetic depth */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#041009]/80 via-transparent to-black/15 pointer-events-none" />
                  <div className="absolute inset-0 bg-emerald-950/15 mix-blend-color pointer-events-none" />

                  {/* Holographic Scanner Overlay Box */}
                  <div className="absolute top-[16%] left-[30%] w-[52%] h-[62%] rounded-xl border border-emerald-400/60 shadow-[0_0_20px_rgba(74,222,128,0.35)] pointer-events-none">

                    {/* High-tech Cyan/Neon Corner Brackets */}
                    <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-emerald-300" />
                    <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-emerald-300" />
                    <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-emerald-300" />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-emerald-300" />

                    {/* Laser Sweeper Line */}
                    <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_12px_#4ade80] scanner-laser" />

                    {/* Concentric Circular Grid Overlay */}
                    <div className="absolute inset-0 border border-emerald-400/20 rounded-full scale-90 opacity-40 animate-pulse-slow" />
                  </div>

                  {/* Floating Glass Feature Card (Smart Agriculture with AI) */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.45, ease: MOTION_EASE }}
                    className="absolute bottom-6 right-5 p-4 rounded-2xl bg-[#05170d]/85 border border-emerald-500/40 backdrop-blur-md shadow-2xl max-w-[210px] space-y-2 animate-float-slow"
                  >
                    <div className="flex items-center gap-2 border-b border-emerald-500/20 pb-2">
                      <div className="w-6 h-6 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <Sprout className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-xs font-bold text-white leading-tight">
                        Smart Agriculture <br />
                        <span className="text-[10px] font-medium text-emerald-400">with AI</span>
                      </div>
                    </div>

                    <ul className="space-y-1.5 text-[11px] text-gray-200">
                      <li className="flex items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                        <span className="font-medium">Detect Diseases</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                        <span className="font-medium">Get Treatment Tips</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0">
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

            <StaggerCard className="glass-panel glass-card-hover rounded-2xl p-5 flex items-center gap-4">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-green-600/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(34,197,94,0.15)] flex-shrink-0 p-3">
                <ShieldCheck className="w-7 h-7 stroke-[2.2]" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white tracking-tight">High Accuracy</h4>
                <p className="text-xs text-emerald-400/90 font-medium">
                  Up to <AnimatedCounter value={91} suffix="%" /> detection rate
                </p>
              </div>
            </StaggerCard>

            <StaggerCard className="glass-panel glass-card-hover rounded-2xl p-5 flex items-center gap-4">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-green-600/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(34,197,94,0.15)] flex-shrink-0 p-3">
                <Zap className="w-7 h-7 stroke-[2.2] fill-emerald-400/20" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white tracking-tight">Real-Time Analysis</h4>
                <p className="text-xs text-emerald-400/90 font-medium">
                  <AnimatedCounter value={14} suffix="+" /> crop conditions
                </p>
              </div>
            </StaggerCard>

            <StaggerCard className="glass-panel glass-card-hover rounded-2xl p-5 flex items-center gap-4">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-green-600/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(34,197,94,0.15)] flex-shrink-0 p-3">
                <Sprout className="w-7 h-7 stroke-[2.2]" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white tracking-tight">Healthy Crops</h4>
                <p className="text-xs text-emerald-400/90 font-medium">
                  <AnimatedCounter value={17000} suffix="+" useGrouping={false} /> field samples trained
                </p>
              </div>
            </StaggerCard>

            <StaggerCard className="glass-panel glass-card-hover rounded-2xl p-5 flex items-center gap-4">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-green-600/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(34,197,94,0.15)] flex-shrink-0 p-3">
                <Leaf className="w-7 h-7 stroke-[2.2]" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white tracking-tight">Sustainable Farming</h4>
                <p className="text-xs text-emerald-400/90 font-medium">Shopkeeper-ready prescriptions</p>
              </div>
            </StaggerCard>

          </StaggerGrid>

          {/* Animated Scroll Indicator & Divider */}
          <div className="mt-14 relative flex flex-col items-center justify-center gap-3">
            <div className="w-full relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-emerald-500/20" />
              </div>
              <div className="relative bg-[#0a311e] border border-emerald-500/25 rounded-full px-6 py-1.5 flex items-center gap-2 text-xs font-semibold text-emerald-300 tracking-wider shadow-sm">
                <Leaf className="w-4 h-4 text-emerald-400" />
                <span>Together for a Healthier Harvest</span>
              </div>
            </div>
            <motion.div
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="text-emerald-400/70 flex flex-col items-center text-[10px] uppercase tracking-widest"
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
