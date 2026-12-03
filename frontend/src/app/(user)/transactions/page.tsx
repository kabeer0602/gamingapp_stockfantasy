'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Search,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Download,
} from 'lucide-react';
import { formatINR, formatDate } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function UserTransactionsPage() {
  const [ledger, setLedger] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function loadLedger() {
      try {
        const res = await fetch('/api/user/dashboard');
        const json = await res.json();
        if (json.success && json.data.recentTransactions) {
          setLedger(json.data.recentTransactions);
        }
      } catch (err) {
        console.error('Failed to load ledger', err);
      } finally {
        setLoading(false);
      }
    }
    loadLedger();
  }, []);

  const filtered = ledger.filter((item) => {
    if (typeFilter !== 'ALL' && item.entry_type !== typeFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        item.transaction_number.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Financial Ledger Transactions
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Immutable audit record of all posted financial debits, credits, and balance holds
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#111827] text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 self-start sm:self-auto shadow-xs"
        >
          <Download className="w-4 h-4" /> Print Ledger
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs no-scrollbar">
          {[
            { label: 'All Transactions', val: 'ALL' },
            { label: 'Deposits', val: 'DEPOSIT_CREDIT' },
            { label: 'Investments', val: 'INVESTMENT_DEBIT' },
            { label: 'Earnings', val: 'INVESTMENT_PAYOUT' },
            { label: 'Withdrawals', val: 'WITHDRAWAL_DEBIT' },
            { label: 'Referral Credits', val: 'REFERRAL_CREDIT' },
          ].map((tab) => (
            <button
              key={tab.val}
              onClick={() => setTypeFilter(tab.val)}
              className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition-colors ${
                typeFilter === tab.val
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/90 dark:border-slate-800/90'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search txn # or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-3 py-1.5 rounded-xl text-xs border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 w-full sm:w-60 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/90 dark:border-slate-800/90 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading financial ledger...</div>
        ) : filtered.length > 0 ? (
          <>
            {/* Mobile View: High-Polish Ledger Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((item) => {
            const isPositive = Number(item.amount) > 0;
            return (
              <div key={item.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {item.transaction_number}
                  </span>
                  <StatusBadge status={item.entry_type} />
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                  {item.description}
                </p>
                <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-[11px] text-slate-400">
                    {formatDate(item.created_at)}
                  </span>
                  <div className="text-right">
                    <span
                      className={`font-black text-sm block ${
                        isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {isPositive ? `+${formatINR(item.amount)}` : formatINR(item.amount)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Balance: {formatINR(item.balance_after)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop View: Full Data Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Transaction ID</th>
                <th className="py-3 px-4">Entry Type</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4 text-right">Debit / Credit</th>
                <th className="py-3 px-4 text-right">Balance After</th>
                <th className="py-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((item) => {
                const isPositive = Number(item.amount) > 0;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-900 dark:text-slate-100">
                      {item.transaction_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={item.entry_type} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 max-w-sm">
                      {item.description}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-black ${
                        isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {isPositive ? `+${formatINR(item.amount)}` : formatINR(item.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-800 dark:text-slate-200">
                      {formatINR(item.balance_after)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {formatDate(item.created_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    ) : (
          <div className="py-12 text-center text-xs text-slate-400 space-y-2">
            <FileText className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700" />
            <p className="font-semibold text-slate-600 dark:text-slate-300">No ledger records match this query.</p>
          </div>
        )}
      </div>
    </div>
  );
}
