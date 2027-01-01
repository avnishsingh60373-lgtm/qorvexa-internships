'use client';

import { useState } from 'react';

export default function InternshipLogoIcon({ logo, fallbackIcon, size = 'md' }) {
  const [failed, setFailed] = useState(false);
  const boxClass = size === 'sm' ? 'w-10 h-10 p-1.5 rounded-xl' : 'w-12 h-12 p-2 rounded-2xl';
  const imgClass = size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';

  if (failed || !logo?.url) {
    return (
      <div className={`shrink-0 ${boxClass} bg-white/20 flex items-center justify-center shadow-lg text-white`}>
        {fallbackIcon}
      </div>
    );
  }

  if (logo.kind === 'lucide') {
    return (
      <div
        className={`shrink-0 ${boxClass} flex items-center justify-center shadow-lg`}
        style={{ backgroundColor: logo.bg || '#ffffff' }}
        title={logo.name}
      >
        <span
          role="img"
          aria-label={logo.name}
          className={imgClass}
          style={{
            display: 'inline-block',
            backgroundColor: logo.color || '#0a1526',
            mask: `url(${logo.url}) center / contain no-repeat`,
            WebkitMask: `url(${logo.url}) center / contain no-repeat`,
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`shrink-0 ${boxClass} flex items-center justify-center shadow-lg`}
      style={{ backgroundColor: logo.bg || '#ffffff' }}
      title={logo.name}
    >
      <img
        src={logo.url}
        alt={logo.name}
        width={28}
        height={28}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`${imgClass} object-contain`}
      />
    </div>
  );
}
