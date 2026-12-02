/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        agri: {
          bg: '#05130b',
          dark: '#081c11',
          card: '#0c2718',
          border: 'rgba(34, 197, 94, 0.2)',
          accent: '#22c55e',
          neon: '#4ade80',
          emerald: '#10b981',
          lime: '#84cc16'
        }
      },
      animation: {
        'scan-line': 'scanLine 2.5s ease-in-out infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 4s ease-in-out infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'fadeIn': 'fadeIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pageEnter': 'pageEnter 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'scaleIn': 'scaleIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-right': 'slideInFromRight 0.34s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-left': 'slideInFromLeft 0.34s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'cinematic-slide-right': 'cinematicSlideFromRight 0.42s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'cinematic-slide-left': 'cinematicSlideFromLeft 0.42s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        scanLine: {
          '0%, 100%': { transform: 'translateY(0%)', opacity: '0.8' },
          '50%': { transform: 'translateY(100%)', opacity: '0.3' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        glow: {
          '0%': { boxShadow: '0 0 15px rgba(34, 197, 94, 0.3)' },
          '100%': { boxShadow: '0 0 30px rgba(74, 222, 128, 0.6)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pageEnter: {
          '0%': { opacity: '0', transform: 'translateY(12px) scale(0.995)', filter: 'blur(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)', filter: 'blur(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideInFromRight: {
          '0%': { opacity: '0', transform: 'translate3d(55px, 0, 0)', filter: 'blur(2px)' },
          '100%': { opacity: '1', transform: 'translate3d(0, 0, 0)', filter: 'blur(0)' },
        },
        slideInFromLeft: {
          '0%': { opacity: '0', transform: 'translate3d(-55px, 0, 0)', filter: 'blur(2px)' },
          '100%': { opacity: '1', transform: 'translate3d(0, 0, 0)', filter: 'blur(0)' },
        },
        cinematicSlideFromRight: {
          '0%': { opacity: '0', transform: 'translate3d(70px, 0, -45px) scale(0.94)', filter: 'blur(5px) brightness(0.85)' },
          '50%': { opacity: '0.85', filter: 'blur(2px) brightness(0.95)' },
          '100%': { opacity: '1', transform: 'translate3d(0, 0, 0) scale(1)', filter: 'blur(0) brightness(1)' },
        },
        cinematicSlideFromLeft: {
          '0%': { opacity: '0', transform: 'translate3d(-70px, 0, -45px) scale(0.94)', filter: 'blur(5px) brightness(0.85)' },
          '50%': { opacity: '0.85', filter: 'blur(2px) brightness(0.95)' },
          '100%': { opacity: '1', transform: 'translate3d(0, 0, 0) scale(1)', filter: 'blur(0) brightness(1)' },
        }
      }
    },
  },
  plugins: [],
}
