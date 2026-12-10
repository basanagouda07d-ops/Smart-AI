import React, { useState, useEffect } from 'react';

/**
 * GrowingOnionPlant
 * A vector animation of an onion plant (Allium cepa) growing from seed
 * to full vegetative maturity with subterranean root expansion, bulb swelling,
 * tubular leaf unfurling, and continuous wind sway motion.
 */
export default function GrowingOnionPlant({ className = '', variant = 'dark' }) {
  const isLight = variant === 'light';
  const [cycleTime, setCycleTime] = useState(0);

  // Growth stage tracker (loops every 12 seconds)
  useEffect(() => {
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = ((Date.now() - start) % 12000) / 1000;
      setCycleTime(elapsed);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  // Determine stage label for subtle telemetry
  const getStageLabel = () => {
    if (cycleTime < 2.5) return 'Germination & Rooting';
    if (cycleTime < 6.0) return 'Vegetative Foliage Growth';
    if (cycleTime < 10.5) return 'Bulb Swelling & Maturity';
    return 'Rejuvenation Cycle';
  };

  return (
    <div className={`relative w-full h-full select-none overflow-hidden ${isLight ? 'bg-[#eef7f1]' : 'bg-[#05150c]'} ${className}`}>
      {/* Dynamic Keyframe Styles for Organic Growth & Sway */}
      <style>{`
        @keyframes onionSeedlingGrowth {
          0% {
            transform: scale(0.18) translateY(120px);
            opacity: 0.3;
          }
          15% {
            transform: scale(0.35) translateY(70px);
            opacity: 0.8;
          }
          45% {
            transform: scale(0.72) translateY(20px);
            opacity: 1;
          }
          75%, 90% {
            transform: scale(1) translateY(0px);
            opacity: 1;
          }
          98%, 100% {
            transform: scale(0.18) translateY(120px);
            opacity: 0.2;
          }
        }

        @keyframes bulbSwelling {
          0% {
            transform: scale(0.2, 0.25);
            opacity: 0.4;
          }
          20% {
            transform: scale(0.4, 0.45);
            opacity: 0.8;
          }
          50% {
            transform: scale(0.8, 0.82);
            opacity: 1;
          }
          70%, 90% {
            transform: scale(1, 1);
            opacity: 1;
          }
          98%, 100% {
            transform: scale(0.2, 0.25);
            opacity: 0.3;
          }
        }

        @keyframes rootSprout {
          0% {
            stroke-dashoffset: 220;
            opacity: 0.1;
          }
          25% {
            stroke-dashoffset: 140;
            opacity: 0.6;
          }
          60%, 90% {
            stroke-dashoffset: 0;
            opacity: 1;
          }
          98%, 100% {
            stroke-dashoffset: 220;
            opacity: 0.1;
          }
        }

        @keyframes leafArchLeft {
          0%, 100% {
            transform: rotate(0deg);
          }
          50% {
            transform: rotate(-3.5deg);
          }
        }

        @keyframes leafArchRight {
          0%, 100% {
            transform: rotate(0deg);
          }
          50% {
            transform: rotate(3.8deg);
          }
        }

        @keyframes leafSwayCenter {
          0%, 100% {
            transform: rotate(-1.5deg);
          }
          50% {
            transform: rotate(2deg);
          }
        }

        @keyframes nutrientPulse {
          0% {
            stroke-dashoffset: 180;
            opacity: 0.2;
          }
          50% {
            opacity: 1;
          }
          100% {
            stroke-dashoffset: 0;
            opacity: 0.1;
          }
        }

        @keyframes particleDrift {
          0% {
            transform: translateY(0px) translateX(0px);
            opacity: 0;
          }
          20% {
            opacity: 0.8;
          }
          80% {
            opacity: 0.6;
          }
          100% {
            transform: translateY(-90px) translateX(15px);
            opacity: 0;
          }
        }

        @keyframes soilBreath {
          0%, 100% {
            opacity: 0.85;
          }
          50% {
            opacity: 1;
          }
        }

        .growth-animation-core {
          animation: onionSeedlingGrowth 12s cubic-bezier(0.25, 1, 0.5, 1) infinite;
          transform-origin: 335px 325px;
        }

        .bulb-grow {
          animation: bulbSwelling 12s cubic-bezier(0.34, 1.3, 0.64, 1) infinite;
          transform-origin: 335px 308px;
        }

        .root-path-animated {
          stroke-dasharray: 220;
          animation: rootSprout 12s ease-in-out infinite;
        }

        .nutrient-flow {
          stroke-dasharray: 25 45;
          animation: nutrientPulse 3s linear infinite;
        }

        .sway-stalk-1 {
          animation: leafSwayCenter 4.2s ease-in-out infinite;
          transform-origin: 335px 280px;
        }

        .sway-stalk-2 {
          animation: leafArchRight 4.8s ease-in-out infinite;
          transform-origin: 336px 282px;
        }

        .sway-stalk-3 {
          animation: leafArchLeft 5.2s ease-in-out infinite;
          transform-origin: 333px 282px;
        }

        .sway-stalk-4 {
          animation: leafArchRight 3.9s ease-in-out infinite;
          transform-origin: 338px 286px;
        }

        .sway-stalk-5 {
          animation: leafArchLeft 4.5s ease-in-out infinite;
          transform-origin: 331px 286px;
        }
      `}</style>

      {/* Main SVG Vector Canvas */}
      <svg
        className="w-full h-full block"
        viewBox="0 0 600 450"
        preserveAspectRatio="xMidYMid meet"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Agriculture Sky/Atmosphere Gradient */}
          <radialGradient id="skyAtmosphere" cx="55%" cy="30%" r="65%">
            <stop offset="0%" stopColor={isLight ? '#fafdfb' : '#0d351b'} stopOpacity={isLight ? '0.96' : '0.85'} />
            <stop offset="45%" stopColor={isLight ? '#ebf7ef' : '#072212'} stopOpacity="0.96" />
            <stop offset="100%" stopColor={isLight ? '#d8efe0' : '#030f07'} stopOpacity="1" />
          </radialGradient>

          {/* Sunbeam / Growth Light */}
          <radialGradient id="growthSunbeam" cx="55%" cy="10%" r="50%">
            <stop offset="0%" stopColor={isLight ? '#86efac' : '#4ade80'} stopOpacity={isLight ? '0.28' : '0.18'} />
            <stop offset="50%" stopColor="#22c55e" stopOpacity={isLight ? '0.09' : '0.06'} />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </radialGradient>

          {/* Subterranean Loam / Soil Cross-Section Gradient */}
          <linearGradient id="soilCrossSection" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isLight ? '#784e2d' : '#0a2613'} stopOpacity="0.96" />
            <stop offset="25%" stopColor={isLight ? '#613c21' : '#061a0d'} stopOpacity="0.98" />
            <stop offset="70%" stopColor={isLight ? '#4b2d17' : '#030e06'} stopOpacity="1" />
            <stop offset="100%" stopColor={isLight ? '#382010' : '#020804'} stopOpacity="1" />
          </linearGradient>

          {/* Soil Top Crust Highlight */}
          <linearGradient id="soilCrust" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isLight ? '#8d5f39' : '#072010'} />
            <stop offset="30%" stopColor={isLight ? '#9c6b42' : '#11401f'} />
            <stop offset="55%" stopColor={isLight ? '#a67449' : '#175228'} />
            <stop offset="75%" stopColor={isLight ? '#8c5e38' : '#103d1d'} />
            <stop offset="100%" stopColor={isLight ? '#724929' : '#061c0e'} />
          </linearGradient>

          {/* Onion Bulb Outer Tunic (Red/Crimson-Violet & Golden Amber Tones) */}
          <radialGradient id="onionBulbGrad" cx="40%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#fb7185" />
            <stop offset="18%" stopColor="#e11d48" />
            <stop offset="42%" stopColor="#9f1239" />
            <stop offset="70%" stopColor="#640d25" />
            <stop offset="92%" stopColor="#3d0716" />
            <stop offset="100%" stopColor="#21030b" />
          </radialGradient>

          {/* Golden Onion Sheath Highlight */}
          <linearGradient id="onionGoldSheath" x1="25%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.75" />
            <stop offset="35%" stopColor="#f59e0b" stopOpacity="0.5" />
            <stop offset="75%" stopColor="#b45309" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#78350f" stopOpacity="0" />
          </linearGradient>

          {/* Neck / Pseudostem Transition (White to Emerald) */}
          <linearGradient id="stemTransition" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#fef2f2" stopOpacity="0.9" />
            <stop offset="25%" stopColor="#d1fae5" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#34d399" stopOpacity="1" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="1" />
          </linearGradient>

          {/* Main Leaf Gradient (Lush Emerald to Neon Lime) */}
          <linearGradient id="leafGradMain" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="30%" stopColor="#10b981" />
            <stop offset="75%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#4ade80" />
          </linearGradient>

          {/* Leaf Secondary Gradient (Deep Forest to Vibrant Lime) */}
          <linearGradient id="leafGradSecondary" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#047857" />
            <stop offset="40%" stopColor="#059669" />
            <stop offset="80%" stopColor="#22c55e" />
            <stop offset="100%" stopColor="#86efac" />
          </linearGradient>

          {/* Root Stroke Gradient */}
          <linearGradient id="rootGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.9" />
            <stop offset="40%" stopColor="#d9f99d" stopOpacity="0.75" />
            <stop offset="85%" stopColor="#4ade80" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#22c55e" stopOpacity="0.15" />
          </linearGradient>

          {/* Nutrient Pulse Flow */}
          <linearGradient id="nutrientGrad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#4ade80" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#86efac" stopOpacity="1" />
            <stop offset="100%" stopColor="#fef08a" stopOpacity="0.8" />
          </linearGradient>

          {/* Glow Filters */}
          <filter id="emeraldGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="bulbLuster" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* 1. SKY / ATMOSPHERE BACKGROUND */}
        <rect x="0" y="0" width="600" height="450" fill="url(#skyAtmosphere)" />
        <circle cx="335" cy="110" r="180" fill="url(#growthSunbeam)" />

        {/* Subtle Agronomic Grid Texture in Atmosphere */}
        <g stroke="#22c55e" strokeWidth="0.5" strokeOpacity="0.08">
          <line x1="0" y1="100" x2="600" y2="100" strokeDasharray="4 6" />
          <line x1="0" y1="180" x2="600" y2="180" strokeDasharray="4 6" />
          <line x1="0" y1="260" x2="600" y2="260" strokeDasharray="4 6" />
          <line x1="200" y1="0" x2="200" y2="320" strokeDasharray="4 6" />
          <line x1="335" y1="0" x2="335" y2="320" strokeDasharray="4 6" />
          <line x1="470" y1="0" x2="470" y2="320" strokeDasharray="4 6" />
        </g>

        {/* Floating Bioluminescent Nutrients / Spores */}
        <g opacity="0.75">
          <circle cx="280" cy="220" r="1.8" fill="#4ade80" style={{ animation: 'particleDrift 6s ease-in-out infinite', animationDelay: '0s' }} />
          <circle cx="370" cy="180" r="2.2" fill="#86efac" style={{ animation: 'particleDrift 7s ease-in-out infinite', animationDelay: '1.8s' }} />
          <circle cx="320" cy="140" r="1.5" fill="#fef08a" style={{ animation: 'particleDrift 5.5s ease-in-out infinite', animationDelay: '3.2s' }} />
          <circle cx="350" cy="250" r="2.0" fill="#34d399" style={{ animation: 'particleDrift 6.8s ease-in-out infinite', animationDelay: '4.5s' }} />
          <circle cx="410" cy="210" r="1.6" fill="#a7f3d0" style={{ animation: 'particleDrift 7.4s ease-in-out infinite', animationDelay: '2.4s' }} />
        </g>

        {/* 2. SUBTERRANEAN EARTH / SOIL STRATA */}
        <g id="subterranean-soil">
          {/* Main underground loam block */}
          <rect x="0" y="320" width="600" height="130" fill="url(#soilCrossSection)" />

          {/* Organic soil layer mounds at surface */}
          <path
            d="M 0 320 Q 90 316 180 320 Q 250 322 300 317 Q 335 314 370 318 Q 440 323 520 317 Q 570 319 600 320 L 600 326 L 0 326 Z"
            fill="url(#soilCrust)"
          />

          {/* Subsoil Horizon Texture (Tiny organic pebbles and mineral deposits) */}
          <g fill="#22c55e" fillOpacity="0.25">
            <circle cx="120" cy="355" r="1.5" />
            <circle cx="210" cy="390" r="2" />
            <circle cx="160" cy="420" r="1.2" />
            <circle cx="270" cy="370" r="1.8" />
            <circle cx="390" cy="360" r="1.5" />
            <circle cx="440" cy="415" r="2.2" />
            <circle cx="510" cy="375" r="1.3" />
            <circle cx="480" cy="435" r="1.6" />
            <circle cx="340" cy="425" r="1.4" />
          </g>

          {/* Subterranean Depth Horizon Lines */}
          <path d="M 0 370 Q 280 376 600 368" stroke="#10b981" strokeWidth="0.6" strokeOpacity="0.12" fill="none" />
          <path d="M 0 415 Q 320 422 600 412" stroke="#10b981" strokeWidth="0.6" strokeOpacity="0.08" fill="none" />
        </g>

        {/* 3. SUBTERRANEAN FIBROUS ROOT SYSTEM (Grows downward & branches) */}
        <g id="root-system">
          {/* Basal Plate Origin: (335, 325) */}

          {/* Main Primary Roots */}
          <path
            d="M 335 325 C 330 355, 310 395, 290 435"
            stroke="url(#rootGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            className="root-path-animated"
          />
          <path
            d="M 335 325 C 342 360, 365 395, 385 438"
            stroke="url(#rootGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            className="root-path-animated"
            style={{ animationDelay: '0.2s' }}
          />
          <path
            d="M 333 325 C 315 350, 275 375, 245 408"
            stroke="url(#rootGrad)"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
            className="root-path-animated"
            style={{ animationDelay: '0.4s' }}
          />
          <path
            d="M 337 325 C 355 350, 395 375, 425 405"
            stroke="url(#rootGrad)"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
            className="root-path-animated"
            style={{ animationDelay: '0.35s' }}
          />
          <path
            d="M 335 325 C 335 365, 332 405, 335 442"
            stroke="url(#rootGrad)"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
            className="root-path-animated"
            style={{ animationDelay: '0.1s' }}
          />
          <path
            d="M 334 328 C 300 342, 260 355, 220 372"
            stroke="url(#rootGrad)"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
            className="root-path-animated"
            style={{ animationDelay: '0.5s' }}
          />
          <path
            d="M 336 328 C 370 342, 410 355, 450 370"
            stroke="url(#rootGrad)"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
            className="root-path-animated"
            style={{ animationDelay: '0.6s' }}
          />

          {/* Secondary Delicate Rootlets */}
          <path d="M 318 368 C 298 382, 280 395, 265 418" stroke="url(#rootGrad)" strokeWidth="1.2" strokeLinecap="round" fill="none" className="root-path-animated" style={{ animationDelay: '0.7s' }} />
          <path d="M 352 370 C 372 385, 392 400, 408 422" stroke="url(#rootGrad)" strokeWidth="1.2" strokeLinecap="round" fill="none" className="root-path-animated" style={{ animationDelay: '0.75s' }} />
          <path d="M 334 380 C 322 400, 312 418, 305 436" stroke="url(#rootGrad)" strokeWidth="1.3" strokeLinecap="round" fill="none" className="root-path-animated" style={{ animationDelay: '0.8s' }} />
          <path d="M 336 385 C 348 402, 358 420, 368 438" stroke="url(#rootGrad)" strokeWidth="1.3" strokeLinecap="round" fill="none" className="root-path-animated" style={{ animationDelay: '0.85s' }} />

          {/* Dynamic Nutrient Pulses Moving Upward to Bulb */}
          <path d="M 290 435 C 310 395, 330 355, 335 325" stroke="url(#nutrientGrad)" strokeWidth="2.2" strokeLinecap="round" fill="none" className="nutrient-flow" />
          <path d="M 385 438 C 365 395, 342 360, 335 325" stroke="url(#nutrientGrad)" strokeWidth="2.2" strokeLinecap="round" fill="none" className="nutrient-flow" style={{ animationDelay: '1.2s' }} />
          <path d="M 335 442 C 332 405, 335 365, 335 325" stroke="url(#nutrientGrad)" strokeWidth="2.4" strokeLinecap="round" fill="none" className="nutrient-flow" style={{ animationDelay: '0.6s' }} />
        </g>

        {/* 4. MAIN ONION PLANT: BULB & FOLIAGE (Scales and grows from center) */}
        <g className="growth-animation-core">

          {/* A. GREEN TUBULAR ONION LEAVES (Foliage Tops) */}
          <g id="onion-leaves">

            {/* Leaf 5: Far Left Drooping Leaf */}
            <g className="sway-stalk-5">
              <path
                d="M 332 284 C 305 260, 260 252, 230 215 C 218 200, 214 185, 215 178 C 218 182, 235 210, 265 235 C 295 260, 328 280, 332 284 Z"
                fill="url(#leafGradSecondary)"
                opacity="0.9"
              />
            </g>

            {/* Leaf 4: Far Right Drooping Leaf */}
            <g className="sway-stalk-4">
              <path
                d="M 338 284 C 365 260, 410 252, 440 215 C 452 200, 456 185, 455 178 C 452 182, 435 210, 405 235 C 375 260, 342 280, 338 284 Z"
                fill="url(#leafGradSecondary)"
                opacity="0.9"
              />
            </g>

            {/* Leaf 3: Graceful Left Arching Leaf */}
            <g className="sway-stalk-3">
              {/* Main Body */}
              <path
                d="M 333 278 C 315 230, 290 180, 268 135 C 262 122, 258 112, 257 108 C 262 114, 275 140, 298 190 C 320 235, 334 270, 335 278 Z"
                fill="url(#leafGradMain)"
              />
              {/* Tubular Longitudinal Leaf Ridge Highlight */}
              <path
                d="M 334 276 C 316 230, 292 182, 270 138"
                stroke="#86efac"
                strokeWidth="1.2"
                strokeOpacity="0.6"
                strokeLinecap="round"
                fill="none"
              />
            </g>

            {/* Leaf 2: Graceful Right Arching Leaf */}
            <g className="sway-stalk-2">
              {/* Main Body */}
              <path
                d="M 337 278 C 355 230, 380 178, 402 125 C 408 112, 412 102, 413 98 C 408 105, 395 132, 372 182 C 350 232, 336 270, 335 278 Z"
                fill="url(#leafGradMain)"
              />
              {/* Tubular Leaf Ridge */}
              <path
                d="M 336 276 C 354 228, 378 180, 400 128"
                stroke="#86efac"
                strokeWidth="1.2"
                strokeOpacity="0.6"
                strokeLinecap="round"
                fill="none"
              />
            </g>

            {/* Leaf 1: Central Leader Shoot (Tallest & Most Prominent) */}
            <g className="sway-stalk-1">
              {/* Main Tapered Hollow Cylinder */}
              <path
                d="M 331 278 C 330 215, 326 150, 318 85 C 316 72, 314 62, 313 58 C 317 65, 326 100, 336 160 C 343 210, 340 268, 338 278 Z"
                fill="url(#leafGradMain)"
              />
              {/* Central Leaf Vein / Luster */}
              <path
                d="M 333 275 C 332 215, 328 152, 320 90"
                stroke="#bbf7d0"
                strokeWidth="1.5"
                strokeOpacity="0.75"
                strokeLinecap="round"
                fill="none"
              />
              {/* Tip Bright Glow Node */}
              <circle cx="313" cy="58" r="2.2" fill="#4ade80" filter="url(#emeraldGlow)" />
            </g>

            {/* Fresh Young Emerging Shoot at Center Neck */}
            <path
              d="M 334 274 C 334 235, 337 195, 340 162 C 341 168, 339 205, 337 274 Z"
              fill="#86efac"
              opacity="0.95"
            />
          </g>

          {/* B. ONION BULB & BASAL TUNIC (Swelling Teardrop Sphere) */}
          <g id="onion-bulb" className="bulb-grow">

            {/* Basal Root Plate Cushion */}
            <ellipse cx="335" cy="324" rx="14" ry="4" fill="#581c87" opacity="0.6" />

            {/* Main Onion Bulb Body: Plump, organic teardrop rounding out at sides */}
            <path
              d="M 335 274 
                 C 346 274, 362 284, 368 298 
                 C 374 312, 366 326, 352 328 
                 C 344 329, 335 329, 335 329 
                 C 335 329, 326 329, 318 328 
                 C 304 326, 296 312, 302 298 
                 C 308 284, 324 274, 335 274 Z"
              fill="url(#onionBulbGrad)"
              filter="url(#bulbLuster)"
            />

            {/* Golden Papery Onion Skin Overlay (Translucent Tunic) */}
            <path
              d="M 335 274 
                 C 344 274, 358 283, 364 296 
                 C 370 309, 363 322, 350 326 
                 C 335 326, 335 274, 335 274 Z"
              fill="url(#onionGoldSheath)"
            />

            {/* Onion Skin Tunic Striations (Curved contour lines showing 3D roundness) */}
            <path
              d="M 335 275 C 346 282, 356 295, 354 315 C 352 324, 346 328, 338 329"
              stroke="#fda4af"
              strokeWidth="0.8"
              strokeOpacity="0.45"
              fill="none"
            />
            <path
              d="M 335 275 C 324 282, 314 295, 316 315 C 318 324, 324 328, 332 329"
              stroke="#fda4af"
              strokeWidth="0.8"
              strokeOpacity="0.45"
              fill="none"
            />
            <path
              d="M 335 275 C 340 285, 344 300, 342 320"
              stroke="#fecdd3"
              strokeWidth="0.7"
              strokeOpacity="0.4"
              fill="none"
            />
            <path
              d="M 335 275 C 330 285, 326 300, 328 320"
              stroke="#fecdd3"
              strokeWidth="0.7"
              strokeOpacity="0.4"
              fill="none"
            />

            {/* Specular 3D Gloss Highlight on Curve */}
            <path
              d="M 314 290 C 310 298, 310 306, 314 314"
              stroke="#ffffff"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeOpacity="0.45"
              fill="none"
            />

            {/* Neck / Pseudostem Sheath Transition (Pearlescent White to Green) */}
            <path
              d="M 330 282 C 330 274, 332 268, 335 268 C 338 268, 340 274, 340 282 C 338 284, 332 284, 330 282 Z"
              fill="url(#stemTransition)"
            />
          </g>

          {/* Plant Vitality Glow Ring at Bulb Core */}
          <ellipse
            cx="335"
            cy="305"
            rx="18"
            ry="14"
            fill="#4ade80"
            fillOpacity="0.08"
            filter="url(#emeraldGlow)"
          />
        </g>

        {/* 5. AGRONOMIC HUD TELEMETRY OVERLAY (High-Tech Agricultural Sense) */}
        <g id="agri-hud-telemetry" pointerEvents="none">
          {/* Subtle Stage & Botanical Info at Top Left */}
          <g transform="translate(18, 22)">
            {/* Live Indicator Dot */}
            <circle cx="6" cy="6" r="3.5" fill="#16a34a" className="animate-pulse" />
            <circle cx="6" cy="6" r="6" stroke={isLight ? '#16a34a' : '#4ade80'} strokeWidth="0.8" strokeOpacity="0.5" fill="none" />
            <text x="18" y="9" fill={isLight ? '#14532d' : '#86efac'} fontSize="9.5" fontWeight="700" letterSpacing="0.8px" fontFamily="monospace">
              PLANT: HEALTHY (ALLIUM CEPA)
            </text>
            <text x="18" y="21" fill={isLight ? '#15803d' : '#4ade80'} fontSize="8" fontWeight="600" opacity="0.9" letterSpacing="0.5px" fontFamily="monospace">
              STATUS: {getStageLabel().toUpperCase()}
            </text>
          </g>

          {/* Soil Depth Metric Indicator at Bottom Left */}
          <g transform="translate(18, 335)">
            <line x1="0" y1="0" x2="35" y2="0" stroke={isLight ? '#fef3c7' : '#10b981'} strokeWidth="1" strokeOpacity="0.7" />
            <text x="40" y="3.5" fill={isLight ? '#fef3c7' : '#34d399'} fontSize="8" fontWeight="600" opacity="0.85" fontFamily="monospace">
              SOIL HORIZON: 0 cm
            </text>
            <line x1="0" y1="65" x2="30" y2="65" stroke={isLight ? '#fde68a' : '#10b981'} strokeWidth="0.8" strokeOpacity="0.5" strokeDasharray="2 3" />
            <text x="36" y="68.5" fill={isLight ? '#fde68a' : '#10b981'} fontSize="7.5" fontWeight="500" opacity="0.75" fontFamily="monospace">
              ROOT DEPTH: -25 cm
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}
