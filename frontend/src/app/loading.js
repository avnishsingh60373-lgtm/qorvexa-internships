export default function Loading() {
  return (
    <div role="status" className="max-w-5xl mx-auto py-8 space-y-6" aria-busy="true" aria-label="Loading page">
      <div className="flex flex-col items-center justify-center py-6 gap-3">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#f05a40] animate-bounce [animation-delay:-0.3s]" />
          <span className="w-3 h-3 rounded-full bg-[#0a1526] animate-bounce [animation-delay:-0.15s]" />
          <span className="w-3 h-3 rounded-full bg-[#06b6d4] animate-bounce" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-600">
          Loading Qorvexa...
        </p>
      </div>
      <div className="h-36 rounded-2xl bg-slate-200/80 qrx-skeleton" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="h-24 rounded-2xl bg-slate-200/70 qrx-skeleton" />
        <div className="h-24 rounded-2xl bg-slate-200/70 qrx-skeleton" />
        <div className="h-24 rounded-2xl bg-slate-200/70 qrx-skeleton" />
      </div>
    </div>
  );
}
