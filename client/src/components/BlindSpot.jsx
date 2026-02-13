import React, { useState, useRef, useCallback } from 'react';

const DISMISSALS = [
  'Nice try',
  'The blind spot holds',
  'Some things are better unknown',
  'Curiosity killed the cat...',
  'Not today!',
];

/**
 * BlindSpot — the signature hidden-stat component.
 * Renders a blurred/glitched overlay with an eye icon where a stat would be.
 * Click the pulsing "?" for a playful dismissal.
 * @param {string} size - 'sm' | 'md' | 'lg'
 * @param {boolean} interactive - show the curiosity "?" tap target
 * @param {string} className - additional classes
 */
export default function BlindSpot({ size = 'md', interactive = true, className = '' }) {
  const [tooltip, setTooltip] = useState(null);
  const timerRef = useRef(null);

  const sizes = {
    sm: 'min-w-[2.5rem] min-h-[1.25rem] text-xs',
    md: 'min-w-[3.5rem] min-h-[1.75rem] text-sm',
    lg: 'min-w-[5rem] min-h-[2.5rem] text-base',
  };

  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 22 : 18;

  const handleTap = useCallback((e) => {
    e.stopPropagation();
    e.preventDefault();
    const msg = DISMISSALS[Math.floor(Math.random() * DISMISSALS.length)];
    setTooltip(msg);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setTooltip(null), 2000);
  }, []);

  return (
    <span
      className={`blind-spot ${sizes[size] || sizes.md} ${interactive ? 'cursor-pointer' : ''} ${className}`}
      title="This stat is hidden from you"
      onClick={interactive ? handleTap : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={interactive ? (e) => { if (e.key === 'Enter' || e.key === ' ') handleTap(e); } : undefined}
    >
      <span className="blind-spot-blur" />
      <span className="blind-spot-static" />
      <span className="blind-spot-icon flex items-center gap-0.5">
        {/* Crossed-out eye */}
        <svg
          width={iconSize} height={iconSize}
          viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        >
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
        {/* Pulsing ? indicator */}
        {interactive && (
          <span className="blind-spot-q" style={{ fontSize: iconSize * 0.7 }}>?</span>
        )}
      </span>

      {/* Tooltip */}
      {tooltip && (
        <span className="blind-spot-tooltip">{tooltip}</span>
      )}
    </span>
  );
}
