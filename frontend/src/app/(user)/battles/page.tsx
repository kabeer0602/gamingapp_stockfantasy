'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Swords,
  Users,
  Trophy,
  Flame,
  Plus,
  Clock,
  Sparkles,
  ArrowRight,
  Shield,
  Coins,
  Search,
  Filter,
  CheckCircle2,
  X,
  TrendingUp,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { getSocket } from '@/lib/socket';

export default function BattlesArenaPage() {
  const router = useRouter();
  const [battles, setBattles] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modeFilter, setModeFilter] = useState<'ALL' | 'MY' | '1v1' | '2v2' | '4v4'>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Form states
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<'1v1' | '2v2' | '4v4'>('1v1');
  const [entryFee, setEntryFee] = useState(500);
  const [duration, setDuration] = useState(5);
  const [marketType, setMarketType] = useState<'ALL' | 'STOCKS' | 'CRYPTO'>('ALL');

  async function loadUser() {
    try {
      const res = await fetch('/api/user/profile');
      const json = await res.json();
      if (json.success && json.data?.user) {
        setCurrentUser(json.data.user);
      }
    } catch {}
  }

  async function loadBattles() {
    try {
      const isMode = modeFilter !== 'ALL' && modeFilter !== 'MY';
      const q = isMode ? `?mode=${modeFilter}` : '';
      const res = await fetch(`/api/battles${q}`);
      const json = await res.json();
      if (json.success) {
        setBattles(json.data || []);
      }
    } catch (err) {
      console.error('Failed to load battles', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    loadBattles();
    const interval = setInterval(loadBattles, 4000);
    return () => clearInterval(interval);
  }, [modeFilter]);

  async function handleCreateBattle(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/battles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title || `${mode === '1v1' ? '1v1 Duel' : mode === '2v2' ? '2v2 Clash' : '4v4 Squad War'}`,
          mode,
          entryFee,
          durationMinutes: duration,
          marketType,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to create battle');
      }

      setShowCreateModal(false);
      router.push(`/battles/${json.data.roomCode}`);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setCreating(false);
    }
  }

  const myBattles = battles.filter(
    (b) => Boolean(b.is_my_battle) || (currentUser && b.created_by_user_id === currentUser.id)
  );

  const displayedBattles = modeFilter === 'MY' ? myBattles : battles;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* 1. Hero Arena Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 p-6 sm:p-8 text-white border border-blue-500/30 shadow-xl shadow-blue-500/10 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/4 -bottom-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 border border-white/30 text-white text-xs font-bold backdrop-blur-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Live Trading Battleground
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white flex items-center gap-3">
              Trading Battles Arena <span className="text-amber-300">⚔️</span>
            </h1>
            <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
              Host or join 1v1 duels, 2v2 team clashes, and 4v4 squad wars. Select your stocks & crypto, lock your portfolio, and compete with ₹1,00,000 virtual capital!
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <button
              onClick={() => setShowCreateModal(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-blue-600 font-extrabold text-sm shadow-md shadow-blue-900/10 active:scale-95 transition-all"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              <span>Create Battle Room</span>
            </button>
            <Link
              href="/market"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold text-sm transition-all"
            >
              <TrendingUp className="w-4 h-4 text-emerald-300" />
              <span>Live Market</span>
            </Link>
          </div>
        </div>

        {/* Mode Quick Stats */}
        <div className="grid grid-cols-1 min-[500px]:grid-cols-3 gap-3 sm:gap-4 mt-6 pt-6 border-t border-white/20">
          <div className="bg-white/10 rounded-2xl p-3 sm:p-4 border border-white/15">
            <span className="text-xs text-blue-100 flex items-center gap-1.5 font-semibold">
              <span className="text-amber-300">⚡</span> 1v1 Duels
            </span>
            <p className="text-sm sm:text-base lg:text-lg font-bold text-white mt-1">Head-to-Head</p>
            <span className="text-[11px] text-blue-200">2 Players • Exact Duration</span>
          </div>
          <div className="bg-white/10 rounded-2xl p-3 sm:p-4 border border-white/15">
            <span className="text-xs text-blue-100 flex items-center gap-1.5 font-semibold">
              <span className="text-amber-300">🔥</span> 2v2 Clash
            </span>
            <p className="text-sm sm:text-base lg:text-lg font-bold text-white mt-1">Team Synergy</p>
            <span className="text-[11px] text-blue-200">4 Players • 2 per Team</span>
          </div>
          <div className="bg-white/10 rounded-2xl p-3 sm:p-4 border border-white/15">
            <span className="text-xs text-blue-100 flex items-center gap-1.5 font-semibold">
              <span className="text-amber-300">🏆</span> 4v4 Squad War
            </span>
            <p className="text-sm sm:text-base lg:text-lg font-bold text-white mt-1">Mega Prize Pool</p>
            <span className="text-[11px] text-blue-200">8 Players • Squad vs Squad</span>
          </div>
        </div>
      </div>

      {/* 2. DEDICATED MY BATTLES HUB (Shows battles you are currently in or waiting for) */}
      {myBattles.length > 0 && (
        <div className="space-y-3.5 bg-gradient-to-br from-blue-50/70 via-indigo-50/40 to-slate-50 border border-blue-200/80 rounded-3xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <Swords className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                  <span>Your Active & Joined Battles</span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-bold">
                    {myBattles.length}
                  </span>
                </h2>
                <p className="text-xs text-slate-500">
                  Quick access to matches you are participating in or waiting for opponents.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
            {myBattles.map((b) => {
              const isActive = b.status === 'ACTIVE';
              const isWaiting = b.status === 'WAITING';
              const isCompleted = b.status === 'COMPLETED';

              return (
                <div
                  key={`my-${b.id}`}
                  className="rounded-2xl bg-white border-2 border-blue-500/80 p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-3 relative overflow-hidden"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black px-2.5 py-0.5 rounded-lg bg-blue-100 text-blue-800">
                        {b.mode === '1v1' ? '⚡ 1v1 DUEL' : b.mode === '2v2' ? '🔥 2v2 TEAMS' : '🏆 4v4 SQUADS'}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                          isActive
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : isWaiting
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isActive ? 'bg-amber-500 animate-ping' : isWaiting ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                          }`}
                        />
                        {isActive ? 'LIVE MATCH' : isWaiting ? 'WAITING LOBBY' : 'CONCLUDED'}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-slate-900 truncate">{b.title}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Code: <span className="font-mono font-bold text-slate-700">{b.room_code}</span> • {b.duration_minutes} min round
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                      <span className="text-slate-500">Your Role:</span>
                      <span className="font-bold text-blue-700">
                        {b.my_team ? (b.my_team === 'TEAM_A' ? '🛡️ Team Alpha' : '⚔️ Team Beta') : 'Participant'}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/battles/${b.room_code}`}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-black shadow-xs transition-all flex items-center justify-center gap-2 ${
                      isActive
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    <span>{isActive ? '🔥 Resume Live Duel' : '⚔️ Enter Match Room'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-x-auto pb-1">
        <div className="flex items-center gap-2 shrink-0">
          {[
            { id: 'ALL', label: '🔥 All Battles' },
            { id: 'MY', label: `🎮 My Battles (${myBattles.length})` },
            { id: '1v1', label: '⚡ 1v1 Duels' },
            { id: '2v2', label: '🔥 2v2 Teams' },
            { id: '4v4', label: '🏆 4v4 Squads' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setModeFilter(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                modeFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-slate-500 font-medium">
          Showing {displayedBattles.length} matches
        </span>
      </div>

      {/* 4. Battles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-56 bg-slate-200 rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : displayedBattles.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8 space-y-4 shadow-xs">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Swords className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No matches found in this category</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {modeFilter === 'MY'
              ? 'You have not joined any battles yet. Pick a battle from All Battles or host your own!'
              : 'Be the first trader to host a match! Create a room, set your stake, and challenge others.'}
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs"
          >
            <Plus className="w-4 h-4" /> Create Battle Room
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedBattles.map((b) => {
            const isWaiting = b.status === 'WAITING';
            const isActive = b.status === 'ACTIVE';
            const maxPlayers = b.mode === '1v1' ? 2 : b.mode === '2v2' ? 4 : 8;
            const currentPlayers = b.participants_count || 1;
            const isMy = Boolean(b.is_my_battle) || (currentUser && b.created_by_user_id === currentUser.id);

            return (
              <div
                key={b.id}
                className={`group rounded-3xl bg-white border p-5 shadow-xs hover:shadow-md transition-all relative overflow-hidden flex flex-col justify-between ${
                  isMy ? 'border-blue-500 ring-2 ring-blue-500/10' : 'border-slate-200 hover:border-blue-500'
                }`}
              >
                <div className="space-y-4">
                  {/* Header Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-extrabold px-2.5 py-1 rounded-lg ${
                          b.mode === '1v1'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : b.mode === '2v2'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-purple-50 text-purple-700 border border-purple-200'
                        }`}
                      >
                        {b.mode === '1v1' ? '1v1 Duel' : b.mode === '2v2' ? '2v2 Clash' : '4v4 Squads'}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400 font-mono">
                        Code: {b.room_code}
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        isWaiting
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : isActive
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isWaiting
                            ? 'bg-emerald-500 animate-pulse'
                            : isActive
                            ? 'bg-amber-500 animate-ping'
                            : 'bg-slate-400'
                        }`}
                      />
                      {b.status}
                    </span>
                  </div>

                  {/* My Participation Badge */}
                  {isMy && (
                    <div className="px-3 py-1 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                      <span>You are in this battle ({b.my_team === 'TEAM_A' ? 'Team Alpha' : 'Team Beta'})</span>
                    </div>
                  )}

                  {/* Title & Duration */}
                  <div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {b.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Hosted by <span className="text-slate-800 font-medium">{b.creator_name || 'Trader'}</span> • <span className="font-semibold text-slate-700">{b.duration_minutes} min round</span>
                    </p>
                  </div>

                  {/* Prize & Entry Fee Highlights */}
                  <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Prize Pool</span>
                      <p className="text-base font-extrabold text-amber-600 font-mono">
                        {formatINR(Number(b.prize_pool))}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Entry Stake</span>
                      <p className="text-base font-extrabold text-slate-900 font-mono">
                        {formatINR(Number(b.entry_fee))}
                      </p>
                    </div>
                  </div>

                  {/* Slots Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                      <span>Players Joined</span>
                      <span>
                        {currentPlayers} / {maxPlayers} Slots
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-300"
                        style={{ width: `${(currentPlayers / maxPlayers) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action CTA */}
                <div className="pt-5 mt-2">
                  <Link
                    href={`/battles/${b.room_code}`}
                    className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs font-bold shadow-xs active:scale-95 transition-all ${
                      isMy && isActive
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white'
                        : isMy
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    <span>
                      {isMy
                        ? isActive
                          ? '🔥 Resume My Live Match'
                          : '⚔️ Enter My Battle Room'
                        : isWaiting
                        ? 'Enter Battle Room'
                        : 'Spectate / View Live'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. Create Battle Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
          <div className="relative w-full max-w-lg bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Swords className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Create Battle Room</h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateBattle} className="space-y-4 text-xs">
              {/* Battle Title */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Room Name</label>
                <input
                  type="text"
                  placeholder="e.g. Crypto Lightning Duel"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                />
              </div>

              {/* Mode Selection */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Game Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: '1v1', label: '1v1 Duel', sub: '2 Players' },
                    { id: '2v2', label: '2v2 Teams', sub: '4 Players' },
                    { id: '4v4', label: '4v4 Squads', sub: '8 Players' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id as any)}
                      className={`p-3 rounded-2xl border text-center transition-all ${
                        mode === m.id
                          ? 'bg-blue-50 border-blue-600 text-blue-600 font-bold'
                          : 'border-slate-200 hover:border-slate-300 text-slate-600'
                      }`}
                    >
                      <p className="text-xs font-extrabold">{m.label}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{m.sub}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Entry Fee Quick Selector */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Entry Stake per Player</label>
                <div className="grid grid-cols-4 gap-2">
                  {[200, 500, 1000, 2500].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setEntryFee(amt)}
                      className={`py-2 rounded-xl border font-bold text-center transition-all ${
                        entryFee === amt
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Match Duration & Universe */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Round Duration</label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs outline-none focus:border-blue-500"
                  >
                    <option value={2}>2 Minutes (Blitz)</option>
                    <option value={5}>5 Minutes (Rapid)</option>
                    <option value={15}>15 Minutes (Standard)</option>
                    <option value={30}>30 Minutes (Deep War)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Asset Market</label>
                  <select
                    value={marketType}
                    onChange={(e) => setMarketType(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs outline-none focus:border-blue-500"
                  >
                    <option value="ALL">All (Stocks & Crypto)</option>
                    <option value="CRYPTO">Crypto Only</option>
                    <option value="STOCKS">Stocks Only</option>
                  </select>
                </div>
              </div>

              {/* Summary Box */}
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 space-y-1">
                <div className="flex items-center justify-between font-bold text-xs">
                  <span>Expected Prize Pool:</span>
                  <span className="text-sm font-extrabold text-amber-900 font-mono">
                    {formatINR(entryFee * (mode === '1v1' ? 2 : mode === '2v2' ? 4 : 8) * 0.95)}
                  </span>
                </div>
                <p className="text-[10px] text-amber-700">
                  Entry fee ₹{entryFee} will be deducted from your available wallet balance upon creating the room.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50 shadow-xs"
                >
                  {creating ? 'Creating...' : 'Create & Join Team A'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
