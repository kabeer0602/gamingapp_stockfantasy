'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  ArrowLeft,
  History,
  Building2,
  Clock,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { formatINR, formatDate } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function WithdrawalHistoryPage() {
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadWithdrawals() {
      try {
        const res = await fetch('/api/withdrawals');
        const json = await res.json();
        if (json.success) {
          setWithdrawals(json.data);
        }
      } catch (err) {
        console.error('Failed to load withdrawals', err);
      } finally {
        setLoading(false);
      }
    }
    loadWithdrawals();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/withdrawal"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-1"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Withdrawal
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Withdrawal Request History
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Audit history of all bank redemption requests, fee deductions, and payout references
          </p>
        </div>

        <Link
          href="/withdrawal"
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm self-start sm:self-auto transition-colors"
        >
          New Withdrawal Request
        </Link>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading withdrawal records...</div>
        ) : withdrawals.length > 0 ? (
          <>
            {/* Mobile View: High-Polish Withdrawal Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {withdrawals.map((wth) => (
            <div key={wth.id} className="p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {wth.request_number}
                </span>
                <StatusBadge status={wth.status} />
              </div>

              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-xl font-black text-slate-900 dark:text-white">
                    {formatINR(wth.payable_amount)}
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    Gross: {formatINR(wth.requested_amount)} • Fee: -{formatINR(wth.fee_amount)}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {formatDate(wth.created_at)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                  <Building2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span>{wth.bank_name}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  {wth.masked_account}
                </span>
              </div>

              {wth.payout_reference && (
                <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-lg">
                  UTR Reference: {wth.payout_reference}
                </p>
              )}

              {wth.rejection_reason && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2 rounded-lg">
                  Rejection Reason: {wth.rejection_reason}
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
                <th className="py-3 px-4">Bank Account</th>
                <th className="py-3 px-4 text-right">Requested</th>
                <th className="py-3 px-4 text-right">Fee</th>
                <th className="py-3 px-4 text-right">Net Payable</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Payout Ref</th>
                <th className="py-3 px-4">Request Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {withdrawals.map((wth) => (
                <tr key={wth.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td className="py-3.5 px-4 font-mono font-medium text-slate-900 dark:text-slate-100">
                    {wth.request_number}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                    <p className="font-semibold">{wth.bank_name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{wth.masked_account}</p>
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-slate-900 dark:text-white">
                    {formatINR(wth.requested_amount)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-amber-600 dark:text-amber-400 font-medium">
                    -{formatINR(wth.fee_amount)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-black text-emerald-600 dark:text-emerald-400">
                    {formatINR(wth.payable_amount)}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={wth.status} />
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-500 text-[11px]">
                    {wth.payout_reference || (wth.rejection_reason ? `Rejected: ${wth.rejection_reason}` : '—')}
                  </td>
                  <td className="py-3.5 px-4 text-slate-400">
                    {formatDate(wth.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    ) : (
          <div className="py-12 text-center text-xs text-slate-400 space-y-2">
            <ArrowUpRight className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700" />
            <p className="font-semibold text-slate-600 dark:text-slate-300">No withdrawal requests found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
