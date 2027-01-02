'use client';

import { useEffect, useRef, useState } from 'react';

export function InternshipStackCard({ index = 0, children, className = '' }) {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const stackSlot = index % 5;
  const colDelay = (index % 3) * 65;

  return (
    <div
      ref={ref}
      style={{
        '--qrx-stack-top': `calc(76px + ${stackSlot * 12}px)`,
        '--qrx-stack-z': `${10 + (index % 40)}`,
        transitionDelay: revealed ? `${colDelay}ms` : '0ms',
      }}
      className={`qrx-stack-card ${revealed ? 'qrx-stack-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export default function InternshipCardStack({ children, className = '' }) {
  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 ${className}`}>
      {children}
    </div>
  );
}
