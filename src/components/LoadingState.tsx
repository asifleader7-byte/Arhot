import React from 'react';

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading ARHOT...' }) => {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 py-12">
      <div className="arhot-spinner flex h-11 w-11 items-center justify-center p-1">
        <div className="h-full w-full rounded-full bg-[#FFEAF3]" />
      </div>
      <p className="text-sm font-semibold text-[#5C2563]">{label}</p>
    </div>
  );
};

export const CardSkeletonGrid: React.FC<{ count?: number }> = ({ count = 6 }) => {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="glass-surface rounded-2xl p-5"
          aria-hidden="true"
        >
          <div className="flex items-center gap-3">
            <div className="skeleton-pink h-12 w-12 rounded-xl" />
            <div className="flex-1 space-y-2">
              <div className="skeleton-pink h-4 w-3/4 rounded-md" />
              <div className="skeleton-pink h-3 w-1/2 rounded-md" />
            </div>
          </div>
          <div className="skeleton-pink mt-4 h-3 w-full rounded-md" />
          <div className="skeleton-pink mt-2 h-3 w-5/6 rounded-md" />
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <div className="skeleton-pink h-10 rounded-xl" />
            <div className="skeleton-pink h-10 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
};
