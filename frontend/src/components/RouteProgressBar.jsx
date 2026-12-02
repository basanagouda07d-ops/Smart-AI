import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * High-performance top route progress indicator.
 * Displays a glowing emerald pulse across the very top of the viewport
 * whenever the user switches between pages.
 */
export default function RouteProgressBar() {
  const location = useLocation();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Trigger transition pulse on route switch
    setVisible(true);
    setProgress(30);

    const t1 = setTimeout(() => {
      setProgress(70);
    }, 80);

    const t2 = setTimeout(() => {
      setProgress(100);
    }, 200);

    const t3 = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 450);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [location.pathname]);

  if (!visible && progress === 0) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[100] h-[3px] pointer-events-none transition-opacity duration-300"
      style={{ opacity: visible ? 1 : 0 }}
      aria-hidden="true"
    >
      <div
        className="h-full bg-gradient-to-r from-emerald-500 via-green-400 to-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.9),0_0_4px_rgba(16,185,129,0.8)] transition-all ease-out"
        style={{
          width: `${progress}%`,
          transitionDuration: progress === 100 ? '220ms' : '140ms'
        }}
      />
    </div>
  );
}
