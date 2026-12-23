'use client';

import { useEffect, useState } from 'react';

export function showToast(message, type = 'success') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('qorvexa-toast', { detail: { message, type } }));
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    function onToast(e) {
      const id = Date.now() + Math.random();
      const { message, type = 'success' } = e.detail || {};
      if (!message) return;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3000);
    }
    window.addEventListener('qorvexa-toast', onToast);
    return () => window.removeEventListener('qorvexa-toast', onToast);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold flex items-center justify-between gap-2 qrx-fade-up ${
            t.type === 'error'
              ? 'bg-red-600 text-white border-red-700'
              : 'bg-[#0e2a33] text-white border-cyan-500/40'
          }`}
        >
          <span>{t.message}</span>
          <button
            type="button"
            onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
            className="text-white/70 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
