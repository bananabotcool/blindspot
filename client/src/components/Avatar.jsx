import React, { useState } from 'react';

/**
 * Avatar — safe avatar with fallback to initial letter.
 * Prevents broken image icons when src is null/empty/fails to load.
 */
export default function Avatar({ src, name = '?', size = 'md', className = '' }) {
  const [failed, setFailed] = useState(false);

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-sm',
    lg: 'w-20 h-20 text-2xl',
    xl: 'w-28 h-28 text-4xl',
    '10': 'w-10 h-10 text-sm',
  };

  const initial = (name || '?')[0].toUpperCase();
  const showImage = src && !failed;

  return showImage ? (
    <img
      src={src}
      alt=""
      className={`avatar ${sizeClasses[size] || sizeClasses.md} ${className}`}
      onError={() => setFailed(true)}
      loading="lazy"
    />
  ) : (
    <div className={`avatar ${sizeClasses[size] || sizeClasses.md} bg-[#6c5ce7]/20 flex items-center justify-center font-bold text-[#6c5ce7] ${className}`}>
      {initial}
    </div>
  );
}
