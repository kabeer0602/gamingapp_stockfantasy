'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  RefreshCw,
  Building2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  X,
  CreditCard,
  Send,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';

export default function AdminWithdrawalsPage() {
  const { toast } = useToast();
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Review modal state
  const [reviewWithdrawal, setReviewWithdrawal] = useState<any | null>(null);
  const [actionType, setActionType] = useState<'PAID' | 'REJECTED' | null>(null);
  const [payoutReference, setPayoutReference] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadWithdrawals();
  }, [filterStatus, page]);

  async function loadWithdrawals() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.set('status', filterStatus);
      if (search) params.set('search', search);
      params.set('page', page.toString());
      params.set('limit', '15');

      const res = await fetch(`/api/admin/withdrawals?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setWithdrawals(json.data || []);
        if (json.meta) {
          setTotalPages(json.meta.totalPages || 1);
          setTotalCount(json.meta.total || 0);
        }
      }
    } catch (err) {
      toast('Failed to load withdrawals', 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    loadWithdrawals();
  }

  async function handleReviewSubmit() {
    if (!reviewWithdrawal || !actionType) return;

    if (actionType === 'PAID' && !payoutReference.trim()) {
      toast('Please enter the bank transfer UTR or transaction reference number', 'error');
      return;
    }

    if (actionType === 'REJECTED' && !rejectionReason.trim()) {
      toast('Please provide a reason for rejecting this withdrawal', 'error');
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/withdrawals/${reviewWithdrawal.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: actionType,
          status: actionType,
          payoutReference: actionType === 'PAID' ? payoutReference : undefined,
          rejectionReason: actionType === 'REJECTED' ? rejectionReason : undefined,
        }),
      });

      const json = await res.json();
      if (json.success) {
        toast(
          json.message ||
            (actionType === 'PAID'
              ? 'Withdrawal marked as PAID successfully'
              : 'Withdrawal rejected and funds safely restored'),
          'success'
        );
        setReviewWithdrawal(null);
        setActionType(null);
        setPayoutReference('');
        setRejectionReason('');
        loadWithdrawals();
      } else {
        toast(json.error || 'Failed to update withdrawal', 'error');
      }
    } catch (err: any) {
      toast(err.message || 'Error executing review', 'error');
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <ArrowUpRight className="w-7 h-7 text-indigo-600" />
            Withdrawal Review & Payout Queue
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Review user bank payout requests, verify fee calculations, and execute transfers with bank UTRs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setPage(1);
              loadWithdrawals();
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
              placeholder="Search by Withdrawal Ref, Account, Name, or Mobile..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="md:col-span-4 flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Statuses ({totalCount})</option>
              <option value="PENDING">Pending Review</option>
              <option value="UNDER_REVIEW">Under Review / Processing</option>
              <option value="PAID">Paid (Transferred)</option>
              <option value="REJECTED">Rejected (Restored)</option>
            </select>
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              className="w-full md:w-auto px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
            >
              Filter Withdrawals
            </button>
          </div>
        </form>
      </div>

      {/* Withdrawals Container */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        {/* Mobile View: High-Density Withdrawal Cards */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700/60">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" />
              Loading withdrawals...
            </div>
          ) : withdrawals.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No withdrawal requests match criteria.
            </div>
          ) : (
            withdrawals.map((wth) => (
              <div key={wth.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white text-sm">#{wth.id}</span>
                      <StatusBadge status={wth.status} />
                    </div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-1">
                      {wth.user_name || 'User #' + wth.user_id}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400">{wth.user_mobile}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-black text-emerald-600 dark:text-emerald-400 block">
                      {formatINR(wth.final_amount)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Fee: -{formatINR(wth.fee_amount)}
                    </span>
                  </div>
                </div>

                {/* Bank Details Micro-Card */}
                <div className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                    <Building2 className="w-3.5 h-3.5 text-blue-500" />
                    <span>{wth.bank_name || 'Bank'}</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    A/C: {wth.account_number} • IFSC: {wth.ifsc_code}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Beneficiary: {wth.account_holder_name}
                  </div>
                </div>

                {wth.status === 'PENDING' || wth.status === 'UNDER_REVIEW' ? (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => {
                        setReviewWithdrawal(wth);
                        setActionType('PAID');
                        setPayoutReference('');
                      }}
                      className="flex-1 py-2 px-3 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 shadow-sm transition-all"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Record Payout
                    </button>
                    <button
                      onClick={() => {
                        setReviewWithdrawal(wth);
                        setActionType('REJECTED');
                        setRejectionReason('');
                      }}
                      className="flex-1 py-2 px-3 text-xs font-bold rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 flex items-center justify-center gap-1.5 transition-all"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                    <span>{new Date(wth.created_at).toLocaleDateString('en-IN')}</span>
                    <span className="font-mono">
                      {wth.payout_reference ? `Ref: ${wth.payout_reference}` : (wth.reviewed_by_name ? `By ${wth.reviewed_by_name}` : 'Settled')}
                    </span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Desktop View: Full Responsive Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3">Req ID / Ref</th>
                <th className="px-4 py-3">User Details</th>
                <th className="px-4 py-3">Gross Amount</th>
                <th className="px-4 py-3">Fee Deducted</th>
                <th className="px-4 py-3">Net Payable</th>
                <th className="px-4 py-3">Bank Account & IFSC</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                    Loading withdrawal requests...
                  </td>
                </tr>
              ) : withdrawals.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-400">
                    No withdrawal requests match criteria.
                  </td>
                </tr>
              ) : (
                withdrawals.map((wth) => (
                  <tr key={wth.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs">
                      <div className="font-bold text-slate-900 dark:text-white">#{wth.id}</div>
                      <div className="text-slate-400 text-[11px]">{wth.withdrawal_reference}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {wth.user_name || 'User #' + wth.user_id}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {wth.user_mobile}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400 font-medium">
                      {formatINR(wth.amount)}
                    </td>
                    <td className="px-4 py-3 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                      -{formatINR(wth.fee_amount)}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white text-base">
                      {formatINR(wth.final_amount)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-blue-500" />
                        {wth.bank_name || 'Bank'}
                      </div>
                      <div className="font-mono text-slate-500 dark:text-slate-400">
                        {wth.account_number} • {wth.ifsc_code}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate max-w-[150px]">
                        A/C: {wth.account_holder_name}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(wth.created_at).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={wth.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {wth.status === 'PENDING' || wth.status === 'UNDER_REVIEW' || wth.status === 'APPROVED' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setReviewWithdrawal(wth);
                              setActionType('PAID');
                              setPayoutReference('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Mark Paid
                          </button>
                          <button
                            onClick={() => {
                              setReviewWithdrawal(wth);
                              setActionType('REJECTED');
                              setRejectionReason('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 transition-colors"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 font-mono">
                          {wth.payout_reference ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                              Ref: {wth.payout_reference}
                            </span>
                          ) : (
                            'Settled'
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
            <div>
              Showing page {page} of {totalPages} ({totalCount} total withdrawals)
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

      {/* Review Confirmation Modal */}
      {reviewWithdrawal && actionType && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full max-h-[92vh] overflow-y-auto shadow-2xl p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {actionType === 'PAID' ? (
                  <>
                    <Send className="w-5 h-5 text-emerald-500" />
                    Record Payout for #{reviewWithdrawal.id}
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-500" />
                    Reject Withdrawal #{reviewWithdrawal.id}
                  </>
                )}
              </h3>
              <button
                onClick={() => {
                  setReviewWithdrawal(null);
                  setActionType(null);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 mb-4 border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-400">User:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {reviewWithdrawal.user_name} ({reviewWithdrawal.user_mobile})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Gross Requested:</span>
                <span className="font-semibold">{formatINR(reviewWithdrawal.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Processing Fee:</span>
                <span className="text-rose-500 font-medium">-{formatINR(reviewWithdrawal.fee_amount)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700">
                <span className="font-bold text-slate-900 dark:text-white">Net Payable Amount:</span>
                <span className="font-bold text-emerald-600 text-sm">
                  {formatINR(reviewWithdrawal.final_amount)}
                </span>
              </div>
              <div className="flex justify-between pt-1 text-[11px] text-slate-500">
                <span>Beneficiary Bank:</span>
                <span className="font-mono">{reviewWithdrawal.bank_name} ({reviewWithdrawal.account_number})</span>
              </div>
            </div>

            {actionType === 'PAID' ? (
              <div className="space-y-3 mb-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bank Payout UTR / IMPS Reference <span className="text-emerald-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={payoutReference}
                    onChange={(e) => setPayoutReference(e.target.value)}
                    placeholder="e.g. CMS2026101912443029"
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div className="text-xs text-slate-500 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-2.5 rounded-lg">
                  Notice: Ensure funds have been dispatched via corporate net-banking or payout gateway before recording this UTR.
                </div>
              </div>
            ) : (
              <div className="space-y-3 mb-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Reason for Rejection <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Invalid bank IFSC, account name mismatch, KYC verification required..."
                    rows={3}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-2.5 rounded-lg">
                  <p className="font-semibold text-rose-900 dark:text-rose-300 mb-0.5">
                    Safe Balance Restoration Policy:
                  </p>
                  Rejecting this withdrawal will automatically release the{' '}
                  <strong className="text-rose-700 dark:text-rose-200">
                    {formatINR(reviewWithdrawal.amount)}
                  </strong>{' '}
                  hold and restore it to the user's available balance in the immutable ledger.
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setReviewWithdrawal(null);
                  setActionType(null);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleReviewSubmit}
                className={`px-4 py-2 text-xs font-semibold rounded-lg text-white shadow-sm flex items-center gap-1.5 ${
                  actionType === 'PAID'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {actionLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                Confirm {actionType === 'PAID' ? 'Payout Marked' : 'Rejection & Restore'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
