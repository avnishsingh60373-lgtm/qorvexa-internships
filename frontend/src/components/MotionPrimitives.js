'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function BounceLoader({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-4" role="status" aria-live="polite">
      <div className="flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-[#f05a40] animate-bounce [animation-delay:-0.3s]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#0a1526] animate-bounce [animation-delay:-0.15s]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#06b6d4] animate-bounce" />
      </div>
      {label && <span className="text-xs font-bold uppercase tracking-wider text-slate-600">{label}</span>}
    </div>
  );
}

export function UploadIndicator({ label = 'Uploading...' }) {
  return (
    <div className="inline-flex flex-col gap-1.5 w-full max-w-xs" role="status" aria-live="polite">
      <div className="flex items-center gap-2 text-xs font-bold text-[#0a1526]">
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-cyan-600 text-white" aria-hidden="true">
          <svg aria-hidden="true" className="w-3 h-3 animate-bounce" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19V5" />
            <path d="m5 12 7-7 7 7" />
          </svg>
        </span>
        <span>{label}</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
        <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#ff6b4a] via-[#06b6d4] to-emerald-500 animate-pulse" />
      </div>
    </div>
  );
}

export function ThankYouPopup({
  open,
  title = 'Thank You!',
  message = 'Your submission has been received successfully.',
  durationMs = 5000,
  onClose,
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      onClose?.();
    }, durationMs);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, durationMs, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qrx-thankyou-title"
      className="fixed inset-0 z-[9500] flex items-center justify-center p-4 bg-[#07101f]/50 sm:backdrop-blur-sm"
      onClick={() => onClose?.()}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden qrx-scale-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full bg-emerald-500 relative overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#0a1526] to-cyan-500 origin-left"
            style={{ animation: `qrxShrinkBar ${durationMs}ms linear forwards` }}
          />
        </div>
        <div className="p-6 text-center space-y-3">
          <div aria-hidden="true" className="w-12 h-12 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-sm">
            <svg aria-hidden="true" className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </div>
          <h3 id="qrx-thankyou-title" className="text-lg font-extrabold text-[#0a1526]">{title}</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{message}</p>
          <p className="text-[10px] uppercase tracking-wider font-bold text-slate-600">
            Auto-closing in {Math.round(durationMs / 1000)}s
          </p>
          <button
            type="button"
            onClick={() => onClose?.()}
            className="px-5 py-2 rounded-full bg-[#0a1526] text-white text-xs font-bold hover:bg-[#152b47] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function HoldToDeleteButton({
  onConfirm,
  disabled = false,
  holdMs = 1200,
  label = 'DELETE',
  hint = 'Hold to delete',
  className = '',
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef(null);
  const startRef = useRef(0);
  const triggeredRef = useRef(false);

  function cancelHold() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setHolding(false);
    setProgress(0);
  }

  function startHold() {
    if (disabled) return;
    triggeredRef.current = false;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now) => {
      const pct = Math.min(100, ((now - startRef.current) / holdMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        if (!triggeredRef.current) {
          triggeredRef.current = true;
          cancelHold();
          onConfirm?.();
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  useEffect(() => () => cancelHold(), []);

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={disabled}
        aria-label={hint ? `${label} — ${hint}` : label}
        onPointerDown={startHold}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            startHold();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            cancelHold();
          }
        }}
        onBlur={cancelHold}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative overflow-hidden select-none touch-none px-6 py-2.5 rounded-xl font-extrabold text-xs tracking-widest uppercase border-2 border-red-600 text-red-700 bg-white transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
          holding ? 'scale-[0.98] text-white' : 'hover:bg-red-50'
        } ${className}`}
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#ff2a2a] via-[#ff003c] to-[#be123c] transition-none"
          style={{ width: `${progress}%` }}
        />
        <span className={`relative z-10 inline-flex items-center gap-2 ${progress > 45 ? 'text-white' : ''}`}>
          <svg aria-hidden="true" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18M8 6V4h8v2m-1 0v14a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V6" />
          </svg>
          {holding ? `HOLD... ${Math.round(progress)}%` : label}
        </span>
      </button>
      {hint && <span className="text-[10px] font-semibold text-slate-500">{hint}</span>}
    </div>
  );
}

export function SlideToPayButton({
  amountLabel = 'Rs 59',
  disabled = false,
  loading = false,
  onComplete,
}) {
  const trackRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [offsetX, setOffsetX] = useState(0);
  const [completed, setCompleted] = useState(false);

  const THUMB_SIZE = 44;

  function getMaxOffset() {
    if (!trackRef.current) return 200;
    return Math.max(0, trackRef.current.clientWidth - THUMB_SIZE - 8);
  }

  function handlePointerDown(e) {
    if (disabled || loading || completed) return;
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function handlePointerMove(e) {
    if (!dragging || !trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const max = getMaxOffset();
    const raw = e.clientX - rect.left - THUMB_SIZE / 2 - 4;
    setOffsetX(Math.max(0, Math.min(max, raw)));
  }

  function handlePointerEnd() {
    if (!dragging) return;
    setDragging(false);
    const max = getMaxOffset();
    if (max > 0 && offsetX >= max * 0.82) {
      setOffsetX(max);
      setCompleted(true);
      Promise.resolve(onComplete?.()).finally(() => {
        setTimeout(() => {
          setCompleted(false);
          setOffsetX(0);
        }, 1200);
      });
    } else {
      setOffsetX(0);
    }
  }

  const max = getMaxOffset();
  const pct = max > 0 ? Math.min(100, (offsetX / max) * 100) : 0;

  return (
    <div
      ref={trackRef}
      className={`relative h-[52px] w-full max-w-sm rounded-full overflow-hidden select-none touch-none p-1 transition ${
        disabled
          ? 'bg-slate-200 border border-slate-300 opacity-60 cursor-not-allowed'
          : 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-green-500 shadow-[0_10px_24px_-8px_rgba(16,185,129,0.75)]'
      }`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-emerald-700/35 pointer-events-none"
        style={{ width: `${pct}%` }}
      />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none pl-8">
        <span
          className={`text-xs sm:text-sm font-extrabold tracking-wide ${
            disabled ? 'text-slate-500' : 'text-white'
          }`}
        >
          {loading
            ? 'Opening Payment...'
            : completed
            ? 'Proceeding ✓'
            : `Slide to Pay ${amountLabel} →`}
        </span>
      </div>
      <button
        type="button"
        role="slider"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-valuetext={completed ? 'Payment proceeding' : `${Math.round(pct)}%`}
        disabled={disabled || loading}
        aria-label={`Slide to Pay ${amountLabel}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={(e) => {
          if (disabled || loading || completed) return;
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
            e.preventDefault();
            const targetMax = getMaxOffset();
            setOffsetX(targetMax);
            setCompleted(true);
            Promise.resolve(onComplete?.()).finally(() => {
              setTimeout(() => {
                setCompleted(false);
                setOffsetX(0);
              }, 1200);
            });
          }
        }}
        style={{
          width: THUMB_SIZE,
          height: THUMB_SIZE,
          transform: `translateX(${offsetX}px)`,
          transition: dragging ? 'none' : 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`relative z-10 rounded-full flex items-center justify-center shadow-lg ${
          disabled
            ? 'bg-white text-slate-400 cursor-not-allowed'
            : 'bg-white text-emerald-700 cursor-grab active:cursor-grabbing'
        }`}
      >
        <svg aria-hidden="true" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          {completed ? <path d="M20 6 9 17l-5-5" /> : <path d="M5 12h14m-6-6 6 6-6 6" />}
        </svg>
      </button>
    </div>
  );
}

export function MagneticButton({ children, className = '', strength = 0.2 }) {
  const ref = useRef(null);

  function handleMove(e) {
    if (typeof window !== 'undefined' && !window.matchMedia('(hover: hover)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const y = (e.clientY - (rect.top + rect.height / 2)) * strength;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }

  function handleLeave() {
    if (ref.current) ref.current.style.transform = 'translate3d(0, 0, 0)';
  }

  return (
    <span
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`inline-flex transition-transform duration-200 ease-out ${className}`}
    >
      {children}
    </span>
  );
}
