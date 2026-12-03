import React from 'react';

export default function AdminLoading() {
  return (
    <div className="space-y-5 animate-pulse max-w-7xl mx-auto">
      {/* Admin Top Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <div className="h-6 w-44 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-3.5 w-64 bg-slate-200 dark:bg-slate-800 rounded-full" />
        </div>
        <div className="h-9 w-28 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      </div>

      {/* KPI Stats Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="p-4 rounded-2xl bg-slate-200/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2"
          >
            <div className="h-3 w-20 bg-slate-300 dark:bg-slate-700 rounded-full" />
            <div className="h-6 w-28 bg-slate-300 dark:bg-slate-700 rounded-lg" />
          </div>
        ))}
      </div>

      {/* Admin Table Skeleton */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
        <div className="h-5 w-32 bg-slate-200 dark:bg-slate-800 rounded-md" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-12 bg-slate-100 dark:bg-slate-800/60 rounded-xl flex items-center px-4 justify-between"
            >
              <div className="h-4 w-1/4 bg-slate-200 dark:bg-slate-700 rounded-md" />
              <div className="h-4 w-1/6 bg-slate-200 dark:bg-slate-700 rounded-md" />
              <div className="h-4 w-1/6 bg-slate-200 dark:bg-slate-700 rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
