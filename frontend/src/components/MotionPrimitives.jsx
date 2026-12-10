import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

export const MOTION_EASE = [0.16, 1, 0.3, 1];

export const fadeUpVariant = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: MOTION_EASE }
  }
};

export const staggerContainerVariant = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.05
    }
  }
};

export const staggerItemVariant = {
  hidden: { opacity: 0, y: 16, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.4, ease: MOTION_EASE }
  }
};

export const modalOverlayVariant = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.22 } },
  exit: { opacity: 0, transition: { duration: 0.18 } }
};

export const modalContentVariant = {
  hidden: { opacity: 0, y: 14, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.28, ease: MOTION_EASE }
  },
  exit: {
    opacity: 0,
    y: 10,
    scale: 0.97,
    transition: { duration: 0.18 }
  }
};

/**
 * Scroll-triggered section reveal using GPU-friendly transform & opacity.
 */
export function RevealSection({ children, className = '', delay = 0 }) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.48, delay, ease: MOTION_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered grid wrapper triggered smoothly on scroll.
 */
export function StaggerGrid({ children, className = '' }) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      variants={staggerContainerVariant}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered card item with optional GPU hover lift.
 */
export function StaggerCard({ children, className = '', hoverLift = true, onClick }) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      variants={prefersReduced ? undefined : staggerItemVariant}
      whileHover={hoverLift && !prefersReduced ? { y: -4, transition: { duration: 0.2 } } : undefined}
      onClick={onClick}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Word-by-word reveal headline component without layout shift.
 */
export function AnimatedWordReveal({ text, className = '', delayOffset = 0 }) {
  const prefersReduced = useReducedMotion();
  const words = String(text || '').split(' ').filter(Boolean);

  if (prefersReduced) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={`inline-flex flex-wrap gap-x-[0.26em] ${className}`}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.38,
            delay: delayOffset + idx * 0.055,
            ease: MOTION_EASE
          }}
          className="inline-block"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

/**
 * GPU-friendly RequestAnimationFrame numeric counter triggered when visible.
 */
export function AnimatedCounter({ value, decimals = 0, suffix = '', prefix = '', duration = 900, useGrouping = true }) {
  const numericTarget = Number(value);
  const isValidNum = Number.isFinite(numericTarget);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const prefersReduced = useReducedMotion();
  const [displayVal, setDisplayVal] = useState(isValidNum ? 0 : value);

  useEffect(() => {
    if (!isValidNum) {
      setDisplayVal(value);
      return;
    }
    if (prefersReduced) {
      setDisplayVal(numericTarget);
      return;
    }
    if (!inView) return;

    let rafId = null;
    let startTime = null;

    const tick = (ts) => {
      if (startTime === null) startTime = ts;
      const elapsed = ts - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayVal(numericTarget * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayVal(numericTarget);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [numericTarget, isValidNum, inView, prefersReduced, duration, value]);

  if (!isValidNum) {
    return <span ref={ref}>{prefix}{value}{suffix}</span>;
  }

  const formatted =
    decimals > 0
      ? Number(displayVal).toFixed(decimals)
      : (useGrouping
        ? Math.round(Number(displayVal)).toLocaleString()
        : String(Math.round(Number(displayVal))));

  return (
    <span ref={ref}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

const PARTICLES = [
  { left: '8%', top: '18%', size: 4, delay: '0s', duration: '9s' },
  { left: '22%', top: '65%', size: 5, delay: '1.2s', duration: '11s' },
  { left: '41%', top: '26%', size: 3, delay: '2.1s', duration: '10s' },
  { left: '63%', top: '74%', size: 4, delay: '0.6s', duration: '12s' },
  { left: '78%', top: '22%', size: 5, delay: '1.8s', duration: '9.5s' },
  { left: '88%', top: '56%', size: 3, delay: '2.7s', duration: '11.5s' },
  { left: '52%', top: '86%', size: 4, delay: '0.9s', duration: '10.5s' }
];

/**
 * Lightweight ambient botanical forest & subtle particle layer (CPU/mobile friendly).
 */
export function BotanicalAmbientBackdrop({ variant = 'default', theme = 'dark' }) {
  if (theme === 'light') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden -z-10" aria-hidden="true">
        {/* Soft pastel sage waves matching crisp light botanical theme */}
        <svg
          className="absolute inset-0 w-full h-full object-cover opacity-70"
          viewBox="0 0 1440 820"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M0 120 C 320 40, 620 220, 1020 110 C 1240 50, 1360 95, 1440 70 L 1440 0 L 0 0 Z"
            fill="#e8f6ed"
            fillOpacity="0.65"
          />
          <path
            d="M0 640 C 380 540, 680 760, 1080 650 C 1280 595, 1380 620, 1440 590 L 1440 820 L 0 820 Z"
            fill="#d3edd9"
            fillOpacity="0.55"
          />
          <path
            d="M0 710 C 420 620, 820 790, 1440 660 L 1440 820 L 0 820 Z"
            fill="#bfe5ca"
            fillOpacity="0.45"
          />
        </svg>

        {/* Left edge translucent botanical leaves */}
        <svg
          className="absolute -left-14 bottom-10 w-64 sm:w-80 h-64 sm:h-80 text-emerald-300/45 botanical-drift"
          viewBox="0 0 240 240"
          fill="none"
        >
          <path d="M25 220 C50 155 82 95 130 35" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M55 170 C20 135 20 88 52 58 C78 90 80 132 55 170 Z" fill="currentColor" />
          <path d="M84 128 C126 116 154 88 158 52 C122 60 96 86 84 128 Z" fill="currentColor" fillOpacity="0.8" />
          <path d="M36 205 C88 196 122 175 136 144 C96 142 62 162 36 205 Z" fill="currentColor" fillOpacity="0.65" />
        </svg>

        {/* Right edge translucent botanical leaves */}
        <svg
          className="absolute -right-12 top-16 w-60 sm:w-80 h-60 sm:h-80 text-emerald-300/45 botanical-drift-reverse"
          viewBox="0 0 240 240"
          fill="none"
        >
          <path d="M210 220 C186 150 156 96 112 36" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M180 165 C215 132 216 84 185 55 C158 86 156 128 180 165 Z" fill="currentColor" />
          <path d="M150 120 C112 108 86 82 82 48 C118 56 140 82 150 120 Z" fill="currentColor" fillOpacity="0.75" />
        </svg>

        {/* Bottom-right soft mint glow */}
        <div className="hidden sm:block absolute -bottom-24 -right-24 w-[420px] h-[420px] rounded-full bg-emerald-200/45 blur-[95px]" />

        {/* Subtle GPU floating particles */}
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className="hidden sm:block absolute rounded-full bg-emerald-400/35 particle-dot"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.duration
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden -z-10" aria-hidden="true">
      {/* Soft slow-drifting emerald gradient aura */}
      <div
        className="absolute -top-24 left-1/4 w-[420px] sm:w-[560px] h-[420px] sm:h-[560px] rounded-full bg-emerald-600/12 blur-[110px] botanical-drift"
      />
      <div
        className="absolute bottom-0 right-1/6 w-[360px] sm:w-[460px] h-[360px] sm:h-[460px] rounded-full bg-green-500/10 blur-[100px] botanical-drift-reverse"
      />

      {/* Minimal botanical grid & vector stem accents */}
      {variant !== 'subtle' && (
        <svg
          className="absolute -left-16 top-12 w-72 h-72 text-emerald-500/[0.06] botanical-drift"
          viewBox="0 0 200 200"
          fill="none"
        >
          <path d="M90 190 C88 130 92 70 112 20" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <path d="M90 135 C55 110 42 75 56 42 C72 68 85 95 90 135 Z" fill="currentColor" />
          <path d="M93 110 C130 92 146 60 138 28 C118 52 102 78 93 110 Z" fill="currentColor" />
        </svg>
      )}

      {/* Lightweight GPU floating particles */}
      {PARTICLES.map((p, i) => (
        <span
          key={i}
          className="hidden sm:block absolute rounded-full bg-emerald-300/45 particle-dot"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDelay: p.delay,
            animationDuration: p.duration
          }}
        />
      ))}
    </div>
  );
}

/**
 * Zero-rerender mouse spotlight wrapper active only on desktop fine pointers.
 */
export function MouseGlowRegion({ children, className = '' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;
    if (!window.matchMedia('(pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const handleMove = (e) => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      el.style.setProperty('--my', `${e.clientY - rect.top}px`);
      el.style.setProperty('--glow-opacity', '1');
    };
    const handleLeave = () => {
      el.style.setProperty('--glow-opacity', '0');
    };

    el.addEventListener('mousemove', handleMove, { passive: true });
    el.addEventListener('mouseleave', handleLeave, { passive: true });
    return () => {
      el.removeEventListener('mousemove', handleMove);
      el.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative mouse-glow-surface ${className}`}>
      <div className="pointer-events-none absolute inset-0 mouse-glow-overlay -z-0" aria-hidden="true" />
      {children}
    </div>
  );
}
