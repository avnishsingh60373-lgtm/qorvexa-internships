export default function Loading() {
  return (
    <div className="max-w-5xl mx-auto py-8 space-y-6 animate-pulse" aria-busy="true" aria-label="Loading page">
      <div className="h-40 rounded-2xl bg-slate-200/80" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="h-28 rounded-2xl bg-slate-200/70" />
        <div className="h-28 rounded-2xl bg-slate-200/70" />
        <div className="h-28 rounded-2xl bg-slate-200/70" />
      </div>
      <div className="space-y-3">
        <div className="h-16 rounded-xl bg-slate-200/60" />
        <div className="h-16 rounded-xl bg-slate-200/60" />
        <div className="h-16 rounded-xl bg-slate-200/60" />
      </div>
    </div>
  );
}
