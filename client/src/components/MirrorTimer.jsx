import React, { useState, useEffect, useRef, useCallback } from 'react';

/**
 * MirrorTimer — 60-second countdown ring.
 * Circular SVG progress ring that shifts teal → purple → pink.
 * @param {number} duration - seconds (default 60)
 * @param {function} onComplete - callback when timer hits 0
 * @param {boolean} running - whether to count down
 */
export default function MirrorTimer({ duration = 60, onComplete, running = true }) {
  const [remaining, setRemaining] = useState(duration);
  const intervalRef = useRef(null);

  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const progress = remaining / duration;
  const offset = circumference * (1 - progress);

  // Color interpolation: teal → purple → pink
  const getColor = useCallback((pct) => {
    if (pct > 0.5) {
      // teal → purple
      const t = (pct - 0.5) / 0.5;
      return lerpColor('#00cec9', '#6c5ce7', 1 - t);
    }
    // purple → pink
    const t = pct / 0.5;
    return lerpColor('#fd79a8', '#6c5ce7', t);
  }, []);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          onComplete?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [running, onComplete]);

  const strokeColor = getColor(progress);
  const glowFilter = progress < 0.2 ? 'drop-shadow(0 0 12px rgba(253,121,168,0.6))' : 'drop-shadow(0 0 8px rgba(108,92,231,0.4))';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="200" height="200" viewBox="0 0 200 200" style={{ filter: glowFilter }}>
        {/* Background ring */}
        <circle cx="100" cy="100" r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
        {/* Progress ring */}
        <circle
          cx="100" cy="100" r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="mirror-ring"
          transform="rotate(-90 100 100)"
          style={{ transition: 'stroke-dashoffset 1s linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-5xl font-black tabular-nums" style={{ color: strokeColor }}>{remaining}</span>
        <span className="text-xs uppercase tracking-widest mt-1" style={{ color: 'var(--muted)' }}>seconds</span>
      </div>
    </div>
  );
}

function lerpColor(a, b, t) {
  const ah = parseInt(a.replace('#', ''), 16);
  const bh = parseInt(b.replace('#', ''), 16);
  const ar = (ah >> 16) & 0xff, ag = (ah >> 8) & 0xff, ab = ah & 0xff;
  const br = (bh >> 16) & 0xff, bg = (bh >> 8) & 0xff, bb = bh & 0xff;
  const rr = Math.round(ar + (br - ar) * t);
  const rg = Math.round(ag + (bg - ag) * t);
  const rb = Math.round(ab + (bb - ab) * t);
  return `#${((rr << 16) | (rg << 8) | rb).toString(16).padStart(6, '0')}`;
}
