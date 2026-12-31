export function NeonSpinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="w-11 h-11 arhot-loader-ring p-[3px]">
        <div className="w-full h-full rounded-full bg-[#050507]" />
      </div>
      {label && <p className="text-xs text-zinc-400">{label}</p>}
    </div>
  );
}

export function VideoGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="glass-card rounded-2xl overflow-hidden">
          <div className="aspect-video w-full skeleton-shimmer" />
          <div className="p-4 space-y-2.5">
            <div className="h-4 w-4/5 rounded skeleton-shimmer" />
            <div className="h-3 w-1/2 rounded skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}
