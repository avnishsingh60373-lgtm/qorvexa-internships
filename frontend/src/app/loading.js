export default function Loading() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading page"
      className="min-h-[calc(100dvh-10rem)] flex items-center justify-center px-4"
    >
      <div className="flex flex-col items-center justify-center gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-3.5 h-3.5 rounded-full bg-[#f05a40] animate-bounce [animation-delay:-0.3s]" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#0a1526] animate-bounce [animation-delay:-0.15s]" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#06b6d4] animate-bounce" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-600">
          Loading Qorvexa...
        </p>
      </div>
    </div>
  );
}
