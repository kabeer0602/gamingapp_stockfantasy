'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  ShieldCheck,
  ArrowDownLeft,
  ArrowUpRight,
  Swords,
  LifeBuoy,
  Gift,
  Clock,
  TrendingUp,
  AlertTriangle,
  ChevronRight,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { formatINR, formatDate } from '@/lib/utils';

const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await fetch('/api/admin/dashboard/kpis');
        const analyticsRes = await fetch('/api/admin/dashboard/analytics');
        const kpisJson = await res.json();
        const analyticsJson = await analyticsRes.json();

        setData({
          kpis: kpisJson.success ? kpisJson.data : {},
          analytics: analyticsJson.success ? analyticsJson.data : {},
        });
      } catch (err) {
        console.error('Failed to load admin dashboard', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-400">Loading system KPI metrics...</div>;
  }

  const { kpis, analytics } = data || {};

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            System Operations Oversight
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            Executive Admin Control Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Aggregated real-time metrics computed directly from database ledger records
          </p>
        </div>

        {/* Quick Review Badges */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {kpis?.pendingDepositCount > 0 && (
            <Link
              href="/admin/deposits"
              className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-semibold flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              {kpis.pendingDepositCount} Deposits to Review
            </Link>
          )}

          {kpis?.pendingWithdrawalCount > 0 && (
            <Link
              href="/admin/withdrawals"
              className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 font-semibold flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              {kpis.pendingWithdrawalCount} Withdrawals Pending
            </Link>
          )}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 min-[340px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Users */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-center text-slate-400 text-xs mb-1">
            <span className="truncate mr-1">Total Players</span>
            <Users className="w-4 h-4 text-blue-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">{kpis?.totalUsers || 0}</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1 truncate">
            {kpis?.activeUsers || 0} Active Accounts
          </p>
        </div>

        {/* Total Approved Deposits */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-center text-slate-400 text-xs mb-1">
            <span className="truncate mr-1">Deposited (Stripe & UPI)</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
            {formatINR(kpis?.totalApprovedDeposits || 0)}
          </p>
          <p className="text-[11px] text-amber-600 font-medium mt-1 truncate">
            Queue: {formatINR(kpis?.pendingDeposits || 0)}
          </p>
        </div>

        {/* Total Withdrawals Disbursed */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-center text-slate-400 text-xs mb-1">
            <span className="truncate mr-1">Disbursed Payouts</span>
            <ArrowUpRight className="w-4 h-4 text-rose-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
            {formatINR(kpis?.totalWithdrawalsPaid || 0)}
          </p>
          <p className="text-[11px] text-amber-600 font-medium mt-1 truncate">
            Pending: {formatINR(kpis?.pendingWithdrawals || 0)}
          </p>
        </div>

        {/* Active Trading Battles */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-center text-slate-400 text-xs mb-1">
            <span className="truncate mr-1">Trading Battles</span>
            <Swords className="w-4 h-4 text-indigo-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
            {kpis?.totalBattles || 0} Matches
          </p>
          <p className="text-[11px] text-slate-400 mt-1 truncate">
            Prize Pools: {formatINR(kpis?.totalPrizePool || 0)}
          </p>
        </div>

        {/* Pending Support Tickets */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-center text-slate-400 text-xs mb-1">
            <span className="truncate mr-1">Support Tickets</span>
            <LifeBuoy className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">{kpis?.pendingTickets || 0}</p>
          <Link href="/admin/support" className="text-[11px] text-blue-600 font-semibold hover:underline mt-1 block truncate">
            Open Support Desk →
          </Link>
        </div>

        {/* Referral Liabilities */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-center text-slate-400 text-xs mb-1">
            <span className="truncate mr-1">Referral Rewards</span>
            <Gift className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
            {formatINR(kpis?.totalReferralLiabilities || 0)}
          </p>
          <Link href="/admin/referrals" className="text-[11px] text-blue-600 font-semibold hover:underline mt-1 block truncate">
            View Referrals →
          </Link>
        </div>

        {/* Quick Operations Button */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-gradient-to-br from-blue-700 to-indigo-700 text-white shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
              Operations
            </span>
            <p className="font-bold text-sm mt-1">Review Financials</p>
          </div>
          <div className="flex gap-2 pt-3">
            <Link
              href="/admin/deposits"
              className="flex-1 py-1.5 text-center rounded-lg bg-white/20 hover:bg-white/30 text-xs font-bold"
            >
              Deposits
            </Link>
            <Link
              href="/admin/withdrawals"
              className="flex-1 py-1.5 text-center rounded-lg bg-white/20 hover:bg-white/30 text-xs font-bold"
            >
              Payouts
            </Link>
          </div>
        </div>
      </div>

      {/* Analytics Charts & Live Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Growth Bar Chart */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Daily User Registration Trends
            </h3>
            <p className="text-xs text-slate-500">New verified player accounts registered</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics?.userTrend?.length > 0 ? analytics.userTrend : [
                  { date: '18 Oct', count: 1 },
                  { date: '19 Oct', count: 3 },
                  { date: '20 Oct', count: 2 },
                  { date: '21 Oct', count: 4 },
                  { date: '22 Oct', count: 6 },
                  { date: '23 Oct', count: 5 },
                ]}
              >
                <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '12px',
                    border: '1px solid #1E293B',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Battle Mode Distribution */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            Battle Arena Distribution
          </h3>
          <p className="text-xs text-slate-500">Matches breakdown per game mode</p>

          <div className="space-y-3 pt-2">
            {analytics?.battleDistribution?.map((p: any, idx: number) => (
              <div key={p.mode} className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {p.mode} Battles
                  </span>
                </div>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {p.count} matches ({formatINR(Number(p.totalPrizePool || 0))})
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <Link
              href="/admin/battles"
              className="w-full py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold block text-center transition-colors"
            >
              Monitor Battle Arenas →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
