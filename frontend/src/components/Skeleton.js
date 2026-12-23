'use client';

export function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="bg-white border border-cyan-100 rounded-2xl p-6 flex justify-between items-center">
        <div className="space-y-2">
          <div className="h-6 w-56 rounded qrx-skeleton" />
          <div className="h-4 w-72 rounded qrx-skeleton" />
        </div>
        <div className="h-10 w-40 rounded-lg qrx-skeleton" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2].map((i) => (
          <div key={i} className="bg-white border border-cyan-100 rounded-xl p-5 space-y-4">
            <div className="h-4 w-24 rounded-full qrx-skeleton" />
            <div className="h-5 w-3/4 rounded qrx-skeleton" />
            <div className="grid grid-cols-3 gap-2">
              <div className="h-12 rounded-lg qrx-skeleton" />
              <div className="h-12 rounded-lg qrx-skeleton" />
              <div className="h-12 rounded-lg qrx-skeleton" />
            </div>
            <div className="h-2 w-full rounded-full qrx-skeleton" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="p-4 space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 w-full rounded-lg qrx-skeleton" />
      ))}
    </div>
  );
}
