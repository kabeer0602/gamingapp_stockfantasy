'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  User,
  ShieldCheck,
  Ban,
  CheckCircle,
  Clock,
  Wallet,
  ShoppingBag,
  ArrowDownLeft,
  ArrowUpRight,
  FileText,
} from 'lucide-react';
import { formatINR, formatDate, maskMobile } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';

export default function AdminUserDossierPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();

  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDossier();
  }, [params.id]);

  async function loadDossier() {
    try {
      const res = await fetch(`/api/admin/users/${params.id}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        toast('User not found', 'error');
        router.push('/admin/users');
      }
    } catch (err) {
      toast('Failed to load user', 'error');
    } finally {
      setLoading(false);
    }
  }

  const handleUpdateStatus = async (newStatus: string) => {
    const note = prompt(`Enter internal operational note for setting status to ${newStatus}:`);
    if (note === null) return;

    try {
      const res = await fetch(`/api/admin/users/${params.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountStatus: newStatus, note }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      toast(`Account status updated to ${newStatus}`, 'success');
      loadDossier();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-400">Loading user dossier...</div>;
  }

  if (!data) return null;

  const { user, balance, orders, deposits, withdrawals, ledger, kyc } = data;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
      >
        <ArrowLeft className="w-4 h-4" /> Back to User Directory
      </Link>

      {/* Header Profile Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center text-xl font-bold uppercase shadow-sm">
            {user.name ? user.name[0] : 'U'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">{user.name}</h1>
              <StatusBadge status={user.account_status} />
            </div>
            <p className="text-xs text-slate-400 mt-1">
              User ID #{user.id} • Mobile: {user.mobile} • Referral Code: <strong>{user.referral_code}</strong>
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          {user.account_status === 'ACTIVE' ? (
            <button
              onClick={() => handleUpdateStatus('SUSPENDED')}
              className="px-4 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-900 text-rose-700 dark:text-rose-300 font-bold text-xs hover:bg-rose-100"
            >
              Suspend Account
            </button>
          ) : (
            <button
              onClick={() => handleUpdateStatus('ACTIVE')}
              className="px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 font-bold text-xs hover:bg-emerald-100"
            >
              Reactivate Account
            </button>
          )}
        </div>
      </div>

      {/* Financial Balances Card */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-slate-400 text-[11px]">Available Balance</span>
          <p className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {formatINR(balance?.available_balance)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-slate-400 text-[11px]">Reserved Balance</span>
          <p className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {formatINR(balance?.reserved_balance)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-slate-400 text-[11px]">Total Deposited</span>
          <p className="text-lg font-black text-emerald-600 mt-1">
            {formatINR(balance?.total_deposited)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-slate-400 text-[11px]">Total Withdrawn</span>
          <p className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {formatINR(balance?.total_withdrawn)}
          </p>
        </div>
      </div>

      {/* Orders & Deposits Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        {/* User Orders */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center justify-between">
            <span>Investment Orders ({orders?.length || 0})</span>
            <Link href="/admin/orders" className="text-blue-600 hover:underline text-xs">All Orders</Link>
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {orders?.map((ord: any) => (
              <div key={ord.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <p className="font-bold">{ord.plan_name}</p>
                  <p className="text-[10px] text-slate-400 font-mono">#{ord.order_number}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatINR(ord.invested_amount)}</p>
                  <StatusBadge status={ord.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* User Deposits */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center justify-between">
            <span>Deposits History ({deposits?.length || 0})</span>
            <Link href="/admin/deposits" className="text-blue-600 hover:underline text-xs">All Deposits</Link>
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {deposits?.map((dep: any) => (
              <div key={dep.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <p className="font-bold">{formatINR(dep.amount)}</p>
                  <p className="text-[10px] text-slate-400 font-mono">UTR: {dep.upi_transaction_id}</p>
                </div>
                <StatusBadge status={dep.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
