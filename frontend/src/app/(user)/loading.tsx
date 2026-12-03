import React from 'react';

export default function UserWorkspaceLoading() {
  return (
    <div className="space-y-4 sm:space-y-5 animate-pulse max-w-7xl mx-auto">
      {/* 1. Header Banner Skeleton */}
      <div className="rounded-3xl bg-slate-200/80 dark:bg-slate-800/60 p-6 sm:p-7 border border-slate-200 dark:border-slate-800 relative overflow-hidden">
        <div className="space-y-3 max-w-sm">
          <div className="h-3 w-28 bg-slate-300 dark:bg-slate-700 rounded-full" />
          <div className="h-6 w-48 bg-slate-300 dark:bg-slate-700 rounded-xl" />
          <div className="h-8 w-36 bg-slate-300 dark:bg-slate-700 rounded-xl mt-2" />
        </div>
      </div>

      {/* 2. Four Metric Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="p-4 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="w-8 h-8 rounded-xl bg-slate-300 dark:bg-slate-700" />
              <div className="w-12 h-3 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>
            <div className="h-5 w-24 bg-slate-300 dark:bg-slate-700 rounded-lg" />
            <div className="h-3 w-16 bg-slate-300 dark:bg-slate-700 rounded-full" />
          </div>
        ))}
      </div>

      {/* 3. Content Section / Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="p-5 rounded-3xl bg-slate-200/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-slate-300 dark:bg-slate-700" />
              <div className="w-16 h-4 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>
            <div className="h-5 w-3/4 bg-slate-300 dark:bg-slate-700 rounded-lg" />
            <div className="h-3 w-full bg-slate-300 dark:bg-slate-700 rounded-full" />
            <div className="h-3 w-2/3 bg-slate-300 dark:bg-slate-700 rounded-full" />
            <div className="pt-3 border-t border-slate-300/40 dark:border-slate-700/40 flex justify-between items-center">
              <div className="h-4 w-20 bg-slate-300 dark:bg-slate-700 rounded-md" />
              <div className="h-8 w-24 bg-slate-300 dark:bg-slate-700 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
