'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Swords,
  Users,
  Trophy,
  Flame,
  Search,
  Filter,
  ArrowRight,
  ExternalLink,
  Shield,
  Clock,
} from 'lucide-react';
import { formatINR, formatDate } from '@/lib/utils';

export default function AdminBattlesPage() {
  const [battles, setBattles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState('ALL');
  const [search, setSearch] = useState('');

  async function loadBattles() {
    try {
      const q = filterMode !== 'ALL' ? `?mode=${filterMode}` : '';
      const res = await fetch(`/api/admin/battles${q}`);
      const json = await res.json();
      if (json.success) {
        setBattles(json.data || []);
      }
    } catch (err) {
      console.error('Failed to load admin battles', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBattles();
    const interval = setInterval(loadBattles, 5000);
    return () => clearInterval(interval);
  }, [filterMode]);

  const filtered = battles.filter((b) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      b.title.toLowerCase().includes(q) ||
      b.room_code.toLowerCase().includes(q) ||
      (b.creator_name && b.creator_name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Swords className="w-6 h-6 text-blue-500" />
            <span>Trading Battles Oversight</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monitor real-time 1v1, 2v2, and 4v4 matches, virtual capital allocations, and prize distributions.
          </p>
        </div>

        <Link
          href="/battles"
          target="_blank"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-500/20"
        >
          <span>Open Player Arena</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1">
          {['ALL', '1v1', '2v2', '4v4'].map((m) => (
            <button
              key={m}
              onClick={() => setFilterMode(m)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                filterMode === m
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {m === 'ALL' ? 'All Matches' : `${m} Matches`}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search code, title, creator..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Battles Table */}
      <div className="rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-400 uppercase font-extrabold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Room Code</th>
                <th className="py-3.5 px-4">Title & Mode</th>
                <th className="py-3.5 px-4">Creator</th>
                <th className="py-3.5 px-4 text-right">Entry Stake</th>
                <th className="py-3.5 px-4 text-right">Prize Pool</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading battle records...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-semibold">
                    No battles found matching this criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                      {b.room_code}
                    </td>
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {b.title}
                        </span>
                        <span className="text-[10px] font-semibold text-blue-500">
                          {b.mode} • {b.duration_minutes} min • {b.market_type}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                      {b.creator_name || 'Player'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 dark:text-white">
                      {formatINR(Number(b.entry_fee))}
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-amber-500">
                      {formatINR(Number(b.prize_pool))}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          b.status === 'ACTIVE'
                            ? 'bg-amber-500/10 text-amber-500'
                            : b.status === 'COMPLETED'
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : 'bg-blue-500/10 text-blue-500'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <Link
                        href={`/battles/${b.room_code}`}
                        target="_blank"
                        className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[10px] inline-flex items-center gap-1"
                      >
                        <span>Inspect Room</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
