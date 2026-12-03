'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Swords,
  Users2,
  Gift,
  Clock,
  ChevronRight,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  Shield,
  CreditCard,
  Star,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { formatINR, formatDate } from '@/lib/utils';
import { getSocket } from '@/lib/socket';

export default function UserDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showBalance, setShowBalance] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await fetch('/api/user/dashboard');
        const json = await res.json();
        if (json.success) {
          setData(json.data);
        }
      } catch (err) {
        console.error('Failed to load dashboard', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-44 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const { user, metrics, activeBattles, recentBattles, watchlist, recentTransactions, earningsChart } = data || {};
  const isKycApproved = user?.kycStatus === 'APPROVED';

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* 1. Hero Battle & Wallet Card */}
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white p-6 sm:p-8 shadow-xl shadow-blue-500/10 border border-blue-500/30 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -bottom-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          {/* Header Row */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-blue-100 font-medium">Welcome back, Trader</p>
              <div className="flex items-center gap-2 mt-0.5">
                <h1 className="text-xl sm:text-2xl font-black text-white">
                  {user?.name || 'Player'}
                </h1>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border backdrop-blur-xs ${
                    isKycApproved
                      ? 'bg-emerald-400/20 text-emerald-100 border-emerald-300/40'
                      : 'bg-amber-400/20 text-amber-100 border-amber-300/40'
                  }`}
                >
                  {isKycApproved ? 'Verified Trader' : 'KYC Pending'}
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowBalance(!showBalance)}
              className="p-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white transition-colors border border-white/20 shadow-xs"
              title={showBalance ? 'Hide balances' : 'Show balances'}
            >
              {showBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>

          {/* Balance & Earnings Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-blue-100 block">
                Available Wallet Balance
              </span>
              <div className="text-3xl sm:text-4xl font-black tracking-tight text-white font-mono">
                {showBalance ? formatINR(metrics?.availableBalance || 0) : '••••••••'}
              </div>
              <p className="text-[11px] text-blue-100">Ready for instant battle stakes</p>
            </div>

            <div className="space-y-1 sm:border-l sm:border-white/20 sm:pl-6">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-blue-100 block">
                Battle Realized Earnings
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-200 font-mono">
                {showBalance ? formatINR(metrics?.realizedEarnings || 0) : '••••••••'}
              </div>
              <p className="text-[11px] text-blue-100">Prizes won from trading battles</p>
            </div>

            <div className="space-y-1 sm:border-l sm:border-white/20 sm:pl-6">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-blue-100 block">
                Total Deposited (Stripe)
              </span>
              <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
                {showBalance ? formatINR(metrics?.totalDeposited || 0) : '••••••••'}
              </div>
              <p className="text-[11px] text-blue-100">Lifetime funds added</p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="pt-2 flex flex-wrap gap-2.5">
            <Link
              href="/battles"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-slate-50 text-blue-600 font-black text-xs shadow-md shadow-blue-900/10 active:scale-95 transition-all"
            >
              <Swords className="w-4 h-4 text-blue-600" />
              <span>Enter 1v1 / 2v2 / 4v4 Arena</span>
            </Link>

            <Link
              href="/deposit"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs border border-white/25 transition-all"
            >
              <CreditCard className="w-4 h-4 text-emerald-300" />
              <span>Stripe Instant Deposit</span>
            </Link>

            <Link
              href="/withdrawal"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-all"
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>Withdraw Payout</span>
            </Link>

            <Link
              href="/friends"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-all"
            >
              <Users2 className="w-4 h-4 text-blue-200" />
              <span>Friends & Chat</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Live Battles Arena Widget */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-base font-black text-slate-900">
              Live & Open Battles
            </h2>
          </div>
          <Link
            href="/battles"
            className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
          >
            <span>View All Arenas</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {activeBattles && activeBattles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeBattles.map((b: any) => (
              <div
                key={b.id}
                className="rounded-3xl bg-white border border-slate-200 p-5 shadow-xs space-y-4 hover:border-blue-500 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                    {b.mode}
                  </span>
                  <span className="text-xs text-slate-500 font-mono font-bold">
                    {b.room_code}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {b.title}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {b.duration_minutes} min round • {b.market_type}
                  </p>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block font-semibold">PRIZE</span>
                    <span className="font-extrabold text-amber-600">{formatINR(b.prize_pool)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block font-semibold">ENTRY</span>
                    <span className="font-extrabold text-slate-900">{formatINR(b.entry_fee)}</span>
                  </div>
                </div>

                <Link
                  href={`/battles/${b.room_code}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs"
                >
                  <span>Enter Room</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3 shadow-xs">
            <Swords className="w-8 h-8 mx-auto text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">
              No battle joined yet
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Challenge friends or jump into an open 1v1 duel or 4v4 team match!
            </p>
            <Link
              href="/battles"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs"
            >
              Browse Open Battles
            </Link>
          </div>
        )}
      </div>

      {/* 3. Watchlist & Recent Financial Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Watchlist Quick View */}
        <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                My Watchlist
              </h3>
            </div>
            <Link href="/market" className="text-xs font-bold text-blue-600 hover:underline">
              View All
            </Link>
          </div>

          <div className="space-y-2">
            {watchlist && watchlist.length > 0 ? (
              watchlist.map((item: any) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-slate-900">
                      {item.symbol}
                    </span>
                    <span className="text-[10px] text-slate-500">{item.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-slate-900 block">
                      ${item.currentPrice}
                    </span>
                    <span
                      className={`text-[10px] font-bold ${
                        item.changePercent >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {item.changePercent >= 0 ? '+' : ''}
                      {item.changePercent}%
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">
                Star stocks & crypto on the Market page to view them here.
              </p>
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              Recent Transactions
            </h3>
            <Link href="/transactions" className="text-xs font-bold text-blue-600 hover:underline">
              View Full Ledger
            </Link>
          </div>

          <div className="space-y-2">
            {recentTransactions && recentTransactions.length > 0 ? (
              recentTransactions.slice(0, 5).map((tx: any) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900 block truncate max-w-xs">
                      {tx.description}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {formatDate(tx.created_at)}
                    </span>
                  </div>
                  <span
                    className={`font-mono font-bold ${
                      tx.entry_type.includes('CREDIT') || tx.entry_type.includes('PAYOUT') || tx.entry_type.includes('DEPOSIT')
                        ? 'text-emerald-600'
                        : 'text-rose-600'
                    }`}
                  >
                    {formatINR(tx.amount)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">
                No recent transactions.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
