'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  CheckCircle2,
  XCircle,
  Eye,
  Search,
  Filter,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  Clock,
  ShieldCheck,
  X,
  FileImage,
  QrCode,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import DualImageUploader from '@/components/ui/DualImageUploader';

export default function AdminDepositsPage() {
  const { toast } = useToast();
  const [deposits, setDeposits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Review modal state
  const [reviewDeposit, setReviewDeposit] = useState<any | null>(null);
  const [actionType, setActionType] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Screenshot preview modal
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Deposit QR Code & Payment Info Modal State
  const [showQrModal, setShowQrModal] = useState(false);
  const [loadingQr, setLoadingQr] = useState(false);
  const [savingQr, setSavingQr] = useState(false);
  const [qrSettings, setQrSettings] = useState({
    upi_id: '',
    upi_payee_name: '',
    upi_qr_url: '',
    min_deposit: '500',
    max_deposit: '100000',
  });

  async function openQrModal() {
    setShowQrModal(true);
    setLoadingQr(true);
    try {
      const res = await fetch('/api/admin/settings');
      const json = await res.json();
      if (json.success && json.data) {
        const map: Record<string, string> = {};
        if (Array.isArray(json.data)) {
          for (const item of json.data) {
            if (item.setting_key) map[item.setting_key] = item.setting_value;
          }
        } else {
          Object.assign(map, json.data);
        }
        setQrSettings({
          upi_id: map.upi_id || 'merchant@icici',
          upi_payee_name: map.upi_payee_name || map.upi_display_name || '',
          upi_qr_url: map.upi_qr_url || map.qr_code_url || '',
          min_deposit: map.min_deposit || '500',
          max_deposit: map.max_deposit || '100000',
        });
      }
    } catch (err) {
      toast('Failed to load payment settings', 'error');
    } finally {
      setLoadingQr(false);
    }
  }

  async function handleSaveQr(e: React.FormEvent) {
    e.preventDefault();
    setSavingQr(true);
    try {
      const payload = {
        upi_id: qrSettings.upi_id,
        upi_payee_name: qrSettings.upi_payee_name,
        upi_display_name: qrSettings.upi_payee_name,
        upi_qr_url: qrSettings.upi_qr_url,
        qr_code_url: qrSettings.upi_qr_url,
        min_deposit: qrSettings.min_deposit,
        max_deposit: qrSettings.max_deposit,
      };

      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success) {
        toast('Deposit QR Code & UPI settings updated successfully!', 'success');
        setShowQrModal(false);
      } else {
        toast(json.error || 'Failed to update QR settings', 'error');
      }
    } catch (err: any) {
      toast(err.message || 'Error updating settings', 'error');
    } finally {
      setSavingQr(false);
    }
  }

  useEffect(() => {
    loadDeposits();
  }, [filterStatus, page]);

  async function loadDeposits() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.set('status', filterStatus);
      if (search) params.set('search', search);
      params.set('page', page.toString());
      params.set('limit', '15');

      const res = await fetch(`/api/admin/deposits?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setDeposits(json.data || []);
        if (json.meta) {
          setTotalPages(json.meta.totalPages || 1);
          setTotalCount(json.meta.total || 0);
        }
      }
    } catch (err) {
      toast('Failed to load deposits', 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    loadDeposits();
  }

  async function handleReviewSubmit() {
    if (!reviewDeposit || !actionType) return;
    if (actionType === 'REJECTED' && !rejectionReason.trim()) {
      toast('Please provide a reason for rejecting this deposit', 'error');
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/deposits/${reviewDeposit.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: actionType,
          status: actionType,
          rejectionReason: actionType === 'REJECTED' ? rejectionReason : undefined,
        }),
      });

      const json = await res.json();
      if (json.success) {
        toast(json.message || `Deposit successfully ${actionType.toLowerCase()}`, 'success');
        setReviewDeposit(null);
        setActionType(null);
        setRejectionReason('');
        loadDeposits();
      } else {
        toast(json.error || 'Failed to update deposit', 'error');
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
            <ArrowDownLeft className="w-7 h-7 text-blue-600" />
            Deposit Review Queue
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Verify UPI transaction UTRs, review payment screenshots, and safely credit user balances.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={openQrModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Deposit QR Code & UPI</span>
          </button>

          <button
            onClick={() => {
              setPage(1);
              loadDeposits();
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
              placeholder="Search by UTR, User ID, name, or phone..."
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
              <option value="SUBMITTED">Submitted (Pending Review)</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="APPROVED">Approved (Credited)</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              className="w-full md:w-auto px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
            >
              Search Records
            </button>
          </div>
        </form>
      </div>

      {/* Deposits Container */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        {/* Mobile View: High-Density Deposit Review Cards */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700/60">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" />
              Loading deposits...
            </div>
          ) : deposits.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No deposits match the selected filter.
            </div>
          ) : (
            deposits.map((dep) => (
              <div key={dep.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white text-sm">#{dep.id}</span>
                      <StatusBadge status={dep.status} />
                    </div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-1">
                      {dep.user_name || 'User #' + dep.user_id}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400">{dep.user_mobile}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-black text-slate-900 dark:text-white block">
                      {formatINR(dep.amount)}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(dep.created_at).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                </div>

                {(() => {
                  const proof = dep.screenshot_url || dep.screenshot_path || dep.screenshotPath;
                  const utr = dep.upi_transaction_id || dep.utr_number || 'N/A';
                  return (
                    <div className="flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700">
                      <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate mr-2">
                        UTR: {utr}
                      </span>
                      {proof ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewImage(proof)}
                            className="w-7 h-7 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 shadow-2xs"
                          >
                            <img src={proof} alt="Proof" className="w-full h-full object-cover" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewImage(proof)}
                            className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                          >
                            <FileImage className="w-3 h-3" />
                            View Proof
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400">No Image</span>
                      )}
                    </div>
                  );
                })()}

                {dep.status === 'SUBMITTED' || dep.status === 'UNDER_REVIEW' ? (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => {
                        setReviewDeposit(dep);
                        setActionType('APPROVED');
                      }}
                      className="flex-1 py-2 px-3 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 shadow-sm transition-all"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve Deposit
                    </button>
                    <button
                      onClick={() => {
                        setReviewDeposit(dep);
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
                  <p className="text-[11px] text-slate-400 text-right pt-0.5 font-mono">
                    {dep.reviewed_by_name ? `Reviewed by ${dep.reviewed_by_name}` : 'Settled'}
                  </p>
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
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">UPI Ref / UTR</th>
                <th className="px-4 py-3">Screenshot</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                    Loading deposits queue...
                  </td>
                </tr>
              ) : deposits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    No deposits match the selected filter.
                  </td>
                </tr>
              ) : (
                deposits.map((dep) => (
                  <tr key={dep.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs">
                      <div className="font-bold text-slate-900 dark:text-white">#{dep.id}</div>
                      <div className="text-slate-400 text-[11px]">{dep.request_number || dep.deposit_reference}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {dep.user_name || 'User #' + dep.user_id}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {dep.user_mobile}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {formatINR(dep.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium">
                        {dep.upi_transaction_id || dep.utr_number || 'N/A'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {(() => {
                        const proof = dep.screenshot_url || dep.screenshot_path || dep.screenshotPath;
                        return proof ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewImage(proof)}
                              className="group relative w-10 h-10 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 shadow-2xs hover:ring-2 hover:ring-blue-500 transition-all cursor-pointer"
                              title="Click to view full screenshot"
                            >
                              <img
                                src={proof}
                                alt="Proof"
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPreviewImage(proof)}
                              className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                            >
                              <FileImage className="w-3.5 h-3.5" />
                              View Proof
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">No Image</span>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(dep.created_at).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={dep.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {dep.status === 'SUBMITTED' || dep.status === 'UNDER_REVIEW' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setReviewDeposit(dep);
                              setActionType('APPROVED');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              setReviewDeposit(dep);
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
                        <span className="text-xs text-slate-400 font-mono">
                          {dep.reviewed_by_name ? `By ${dep.reviewed_by_name}` : 'Settled'}
                        </span>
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
              Showing page {page} of {totalPages} ({totalCount} total deposits)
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

      {/* Screenshot Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="relative max-w-2xl w-full bg-white dark:bg-slate-900 rounded-xl overflow-hidden shadow-2xl border border-slate-700">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <FileImage className="w-5 h-5 text-blue-500" />
                Payment Proof Screenshot
              </h3>
              <button
                onClick={() => setPreviewImage(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex items-center justify-center bg-slate-950 min-h-[300px] max-h-[70vh] overflow-auto">
              <img
                src={previewImage}
                alt="Payment proof screenshot"
                className="max-h-[60vh] object-contain rounded"
              />
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs text-slate-500">
              <span>Verify that the UTR/Reference and Amount match the bank portal exactly.</span>
              <button
                onClick={() => setPreviewImage(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Confirmation Modal */}
      {reviewDeposit && actionType && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-md w-full max-h-[92vh] overflow-y-auto shadow-2xl p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {actionType === 'APPROVED' ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    Approve Deposit #{reviewDeposit.id}
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-500" />
                    Reject Deposit #{reviewDeposit.id}
                  </>
                )}
              </h3>
              <button
                onClick={() => {
                  setReviewDeposit(null);
                  setActionType(null);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-3.5 space-y-2 text-xs text-slate-600 dark:text-slate-300 mb-4 border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-400">User:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {reviewDeposit.user_name} ({reviewDeposit.user_mobile})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Deposit Amount:</span>
                <span className="font-bold text-blue-600 text-sm">
                  {formatINR(reviewDeposit.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">UTR / Ref:</span>
                <span className="font-mono font-medium text-slate-900 dark:text-white">
                  {reviewDeposit.upi_transaction_id || reviewDeposit.utr_number || 'N/A'}
                </span>
              </div>
              {(() => {
                const proof = reviewDeposit.screenshot_url || reviewDeposit.screenshot_path || reviewDeposit.screenshotPath;
                if (!proof) return null;
                return (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400 block mb-1.5 font-medium">Payment Proof Screenshot:</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setPreviewImage(proof)}
                        className="group relative w-16 h-16 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-600 bg-black shrink-0 hover:ring-2 hover:ring-blue-500 shadow-xs cursor-pointer"
                        title="Click to view full image"
                      >
                        <img src={proof} alt="Proof preview" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      </button>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">Uploaded by User</p>
                        <button
                          type="button"
                          onClick={() => setPreviewImage(proof)}
                          className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-bold mt-0.5 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileImage className="w-3 h-3" />
                          View Full Size Proof
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {actionType === 'APPROVED' ? (
              <div className="text-xs text-slate-600 dark:text-slate-400 mb-6 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3 rounded-lg">
                <p className="font-semibold text-blue-900 dark:text-blue-300 mb-1">
                  Financial Ledger Credit Warning:
                </p>
                Approving this deposit will immediately and atomically credit{' '}
                <strong className="text-blue-700 dark:text-blue-200">
                  {formatINR(reviewDeposit.amount)}
                </strong>{' '}
                to the user's available balance and generate an immutable ledger entry.
              </div>
            ) : (
              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Reason for Rejection <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. UTR not found in bank statement, screenshot illegible, duplicate entry..."
                  rows={3}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setReviewDeposit(null);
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
                  actionType === 'APPROVED'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {actionLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                Confirm {actionType === 'APPROVED' ? 'Approval' : 'Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deposit QR Code & UPI Settings Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-4 my-8">
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute right-5 top-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <QrCode className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Deposit QR Code & UPI Gateway
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure your official payment QR code image and merchant ID presented to users when depositing funds.
              </p>
            </div>

            {loadingQr ? (
              <div className="py-12 flex flex-col items-center justify-center text-slate-400 text-xs">
                <RefreshCw className="w-6 h-6 animate-spin text-blue-600 mb-2" />
                <span>Loading payment settings...</span>
              </div>
            ) : (
              <form onSubmit={handleSaveQr} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Active Business UPI ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={qrSettings.upi_id}
                    onChange={(e) => setQrSettings({ ...qrSettings, upi_id: e.target.value })}
                    placeholder="e.g. merchant@icici"
                    className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Beneficiary / Payee Display Name
                  </label>
                  <input
                    type="text"
                    value={qrSettings.upi_payee_name}
                    onChange={(e) => setQrSettings({ ...qrSettings, upi_payee_name: e.target.value })}
                    placeholder="e.g. CreativeAi Technologies Pvt Ltd"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Dual Image Uploader for Deposit QR Code */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <DualImageUploader
                    label="Official UPI Deposit QR Code"
                    value={qrSettings.upi_qr_url}
                    onChange={(url) => setQrSettings({ ...qrSettings, upi_qr_url: url })}
                    helperText="Upload your official PhonePe, GPay, Paytm, or BHIM QR Code image directly from your system or enter a direct URL."
                    placeholder="https://... or /uploads/qr.png"
                    previewAspect="square"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Min Deposit (₹)
                    </label>
                    <input
                      type="number"
                      value={qrSettings.min_deposit}
                      onChange={(e) => setQrSettings({ ...qrSettings, min_deposit: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Max Deposit (₹)
                    </label>
                    <input
                      type="number"
                      value={qrSettings.max_deposit}
                      onChange={(e) => setQrSettings({ ...qrSettings, max_deposit: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowQrModal(false)}
                    className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingQr}
                    className="px-5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {savingQr && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Payment Settings</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
