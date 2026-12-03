'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownLeft,
  ArrowLeft,
  History,
  ExternalLink,
  Clock,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { formatINR, formatDate } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function DepositHistoryPage() {
  const [deposits, setDeposits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDeposits() {
      try {
        const res = await fetch('/api/deposits');
        const json = await res.json();
        if (json.success) {
          setDeposits(json.data);
        }
      } catch (err) {
        console.error('Failed to load deposits', err);
      } finally {
        setLoading(false);
      }
    }
    loadDeposits();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/deposit"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-1"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Deposit
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Deposit Request History
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time verification log of all submitted UPI and bank deposit requests
          </p>
        </div>

        <Link
          href="/deposit"
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm self-start sm:self-auto transition-colors"
        >
          New Deposit Request
        </Link>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading deposit history...</div>
        ) : deposits.length > 0 ? (
          <>
            {/* Mobile View: High-Polish Deposit Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {deposits.map((dep) => (
            <div key={dep.id} className="p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {dep.request_number}
                </span>
                <StatusBadge status={dep.status} />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-black text-slate-900 dark:text-white">
                  {formatINR(dep.amount)}
                </span>
                <span className="text-[11px] text-slate-400">
                  {formatDate(dep.created_at)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                <span className="font-mono text-slate-600 dark:text-slate-300 truncate mr-2">
                  UTR: {dep.upi_transaction_id}
                </span>
                {dep.screenshot_path && (
                  <a
                    href={dep.screenshot_path}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 dark:text-blue-400 font-semibold shrink-0 flex items-center gap-1"
                  >
                    Proof <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              {dep.rejection_reason && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2 rounded-lg">
                  Reason: {dep.rejection_reason}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Desktop View: Full Responsive Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Request #</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">UPI / UTR Reference</th>
                <th className="py-3 px-4">Proof</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Submission Date</th>
                <th className="py-3 px-4">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {deposits.map((dep) => (
                <tr key={dep.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td className="py-3.5 px-4 font-mono font-medium text-slate-900 dark:text-slate-100">
                    {dep.request_number}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                    {formatINR(dep.amount)}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-400">
                    {dep.upi_transaction_id}
                  </td>
                  <td className="py-3.5 px-4">
                    {dep.screenshot_path ? (
                      <a
                        href={dep.screenshot_path}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                      >
                        View <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={dep.status} />
                  </td>
                  <td className="py-3.5 px-4 text-slate-400">
                    {formatDate(dep.created_at)}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                    {dep.rejection_reason || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    ) : (
          <div className="py-12 text-center text-xs text-slate-400 space-y-2">
            <ArrowDownLeft className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700" />
            <p className="font-semibold text-slate-600 dark:text-slate-300">No deposit requests recorded.</p>
            <Link href="/deposit" className="inline-block text-blue-600 hover:underline font-bold mt-1">
              Submit your first deposit →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
