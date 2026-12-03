'use client';

import React, { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Search,
  Filter,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  Download,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';

export default function AdminLedgerPage() {
  const { toast } = useToast();
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [entryType, setEntryType] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    loadLedger();
  }, [entryType, page]);

  async function loadLedger() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (entryType) params.set('entryType', entryType);
      if (search) params.set('search', search);
      params.set('page', page.toString());
      params.set('limit', '20');

      const res = await fetch(`/api/admin/ledger?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setEntries(json.data || []);
        if (json.meta) {
          setTotalPages(json.meta.totalPages || 1);
          setTotalCount(json.meta.total || 0);
        }
      }
    } catch (err) {
      toast('Failed to load financial ledger', 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    loadLedger();
  }

  function exportCSV() {
    if (entries.length === 0) {
      toast('No entries to export', 'error');
      return;
    }
    const headers = [
      'Entry ID',
      'User ID',
      'User Name',
      'User Mobile',
      'Entry Type',
      'Amount',
      'Balance Before',
      'Balance After',
      'Reference ID',
      'Description',
      'Created At',
    ];

    const rows = entries.map((e) => [
      e.id,
      e.user_id,
      `"${e.user_name || ''}"`,
      `"${e.user_mobile || ''}"`,
      e.entry_type,
      e.amount,
      e.balance_before,
      e.balance_after,
      `"${e.reference_id || ''}"`,
      `"${(e.description || '').replace(/"/g, '""')}"`,
      `"${new Date(e.created_at).toISOString()}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `creativeai_ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast('Ledger entries exported successfully', 'success');
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <FileSpreadsheet className="w-7 h-7 text-blue-600" />
            Financial Audit Ledger
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Immutable double-entry book of accounts. Every balance debit, credit, and reserve is recorded atomically with raw SQL transactions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => {
              setPage(1);
              loadLedger();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="relative md:col-span-5">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Reference ID, User Name, or Mobile..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="md:col-span-4 flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={entryType}
              onChange={(e) => {
                setEntryType(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Ledger Types ({totalCount})</option>
              <option value="DEPOSIT_CREDIT">DEPOSIT_CREDIT (Funds Received)</option>
              <option value="WITHDRAWAL_HOLD">WITHDRAWAL_HOLD (Payout Reserved)</option>
              <option value="WITHDRAWAL_PAID">WITHDRAWAL_PAID (Payout Dispatched)</option>
              <option value="WITHDRAWAL_REJECTED_REFUND">WITHDRAWAL_REJECTED_REFUND (Restored)</option>
              <option value="INVESTMENT_DEBIT">INVESTMENT_DEBIT (Capital Committed)</option>
              <option value="REFERRAL_CREDIT">REFERRAL_CREDIT (Reward Credited)</option>
              <option value="ADMIN_CORRECTION">ADMIN_CORRECTION (Compensating Entry)</option>
            </select>
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              className="w-full md:w-auto px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
            >
              Filter Ledger
            </button>
          </div>
        </form>
      </div>

      {/* Ledger Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3">Ledger ID</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Type & Direction</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Before Balance</th>
                <th className="px-4 py-3">After Balance</th>
                <th className="px-4 py-3">Reference / Tx ID</th>
                <th className="px-4 py-3">Posted Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                    Querying ledger entries...
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    No ledger entries match criteria.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => {
                  const isCredit =
                    entry.entry_type === 'DEPOSIT_CREDIT' ||
                    entry.entry_type === 'REFERRAL_CREDIT' ||
                    entry.entry_type === 'WITHDRAWAL_REJECTED_REFUND';

                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900 dark:text-white">
                        #{entry.id}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {entry.user_name || 'User #' + entry.user_id}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          {entry.user_mobile}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className="font-mono px-2 py-0.5 rounded font-semibold bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200">
                          {entry.entry_type}
                        </span>
                        <div className="text-[11px] text-slate-400 mt-0.5 truncate max-w-[200px]">
                          {entry.description}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold">
                        <span
                          className={
                            isCredit
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }
                        >
                          {isCredit ? '+' : '-'}
                          {formatINR(entry.amount)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {formatINR(entry.balance_before)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900 dark:text-white">
                        {formatINR(entry.balance_after)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        <span className="text-blue-600 dark:text-blue-400 font-semibold">
                          {entry.reference_id || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(entry.created_at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
            <div>
              Showing page {page} of {totalPages} ({totalCount} total posted ledger lines)
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-white dark:hover:bg-slate-800"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-white dark:hover:bg-slate-800"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
