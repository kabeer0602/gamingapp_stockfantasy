import React from 'react';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status = '', className = '' }: StatusBadgeProps) {
  const safeStatus = String(status || '');
  const normalized = safeStatus.toUpperCase();

  let styles = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700';

  if (['APPROVED', 'ACTIVE', 'PAID', 'COMPLETED', 'SUCCESS'].includes(normalized)) {
    styles = 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
  } else if (['PENDING', 'SUBMITTED', 'UNDER_REVIEW', 'AWAITING_PAYMENT', 'PROCESSING', 'IN_PROGRESS'].includes(normalized)) {
    styles = 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800';
  } else if (['REJECTED', 'FAILED', 'CANCELLED', 'SUSPENDED'].includes(normalized)) {
    styles = 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800';
  } else if (['DRAFT', 'NOT_SUBMITTED'].includes(normalized)) {
    styles = 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700';
  }

  const formatText = (text: string) => {
    return String(text || '').replace(/_/g, ' ');
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border tracking-wide uppercase ${styles} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-75" />
      {formatText(safeStatus)}
    </span>
  );
}
