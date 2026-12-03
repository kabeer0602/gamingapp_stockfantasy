'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Trophy,
  Users,
  Coins,
  Plus,
  ArrowRight,
  Shield,
  Clock,
  Sparkles,
  Flame,
  Search,
  Filter,
  CheckCircle2,
  X,
  AlertTriangle,
  Gavel,
  Activity,
  Layers,
} from 'lucide-react';

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('finvest_token') : null;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export default function CricketArenaLobbyPage() {
  const router = useRouter();
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // Quick Direct Join Input on Banner
  const [directCode, setDirectCode] = useState('');

  // Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [createMaxParticipants, setCreateMaxParticipants] = useState(8);
  const [createTeamName, setCreateTeamName] = useState('');
  const [createBidTimer, setCreateBidTimer] = useState(15);
  const [createPaidSelected, setCreatePaidSelected] = useState(false);
  const [createError, setCreateError] = useState('');

  // Join Modal
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinRoomCode, setJoinRoomCode] = useState('');
  const [joinTeamName, setJoinTeamName] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  async function loadTournaments() {
    try {
      const q = filterStatus !== 'ALL' ? `?status=${filterStatus}` : '';
      const res = await fetch(`/api/cricket/tournaments${q}`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const json = await res.json();
      if (json.success) {
        setTournaments(json.data || []);
      }
    } catch (err) {
      console.error('Failed to load tournaments', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTournaments();
    const interval = setInterval(loadTournaments, 4000);
    return () => clearInterval(interval);
  }, [filterStatus]);

  async function handleCreateTournament() {
    if (createPaidSelected) {
      setCreateError('Paid entry contributions (₹50) are currently disabled pending qualified legal approval. Please select Free-to-Play mode.');
      return;
    }

    setCreating(true);
    setCreateError('');
    try {
      const res = await fetch('/api/cricket/tournaments', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          title: createTitle || 'T20 Premiere Championship',
          format: 'T20',
          maxParticipants: createMaxParticipants,
          teamName: createTeamName || 'My XI Warriors',
          bidTimerSeconds: createBidTimer,
          virtualPurseCredits: 1000,
          entryFeeInr: 0,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setCreateError(json.message || 'Failed to create tournament room');
      } else {
        setShowCreateModal(false);
        router.push(`/cricket/${json.data.room_code || json.data.roomCode}`);
      }
    } catch (err: any) {
      setCreateError('Network error creating tournament');
    } finally {
      setCreating(false);
    }
  }

  async function handleJoinRoom(customCode?: string) {
    const rawCode = customCode || joinRoomCode;
    if (!rawCode.trim()) {
      setJoinError('Please enter a tournament room code');
      return;
    }
    setJoining(true);
    setJoinError('');

    try {
      const code = rawCode.trim().toUpperCase();
      const res = await fetch(`/api/cricket/tournaments/${code}/join`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          teamName: joinTeamName.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        // If already joined, simply navigate to the room!
        if (json.message?.toLowerCase().includes('already joined') || json.message?.toLowerCase().includes('already registered')) {
          router.push(`/cricket/${code}`);
          return;
        }
        setJoinError(json.message || 'Failed to join tournament room');
      } else {
        setShowJoinModal(false);
        router.push(`/cricket/${code}`);
      }
    } catch (err) {
      setJoinError('Network error joining tournament');
    } finally {
      setJoining(false);
    }
  }

  // Filtered tournament list
  const filteredTournaments = tournaments.filter((t) => {
    if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.room_code.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  function getStatusBadge(status: string) {
    switch (status) {
      case 'WAITING':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'AUCTION':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30 animate-pulse';
      case 'SQUAD_SELECTION':
        return 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30';
      case 'LIVE_MATCH':
        return 'bg-rose-500/20 text-rose-400 border-rose-500/30 animate-pulse';
      case 'COMPLETED':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-amber-950/20 to-slate-900 border border-slate-800 p-6 sm:p-10 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Trophy className="w-3.5 h-3.5" />
              NEW MULTIPLAYER GAME MODULE
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Cricket Auction Arena
            </h1>
            <p className="text-sm sm:text-base text-slate-300">
              Compete in synchronized multiplayer virtual-credit auctions, build your dream Playing XI, configure your 20-over bowling plan, and watch a genuine deterministic 2D ball-by-ball cricket match!
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-emerald-400" /> Free-to-Play Skill Arena
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-400" /> 1,000 Virtual Credits
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-blue-400" /> Cricbuzz Form Ratings
              </span>
            </div>
          </div>

          {/* Call to Actions */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 flex-shrink-0">
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-2xl shadow-xl shadow-amber-500/20 transition-all active:scale-95 text-sm flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              Create Tournament
            </button>

            <button
              onClick={() => setShowJoinModal(true)}
              className="px-6 py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-2xl border border-slate-700 transition-all text-sm flex items-center justify-center gap-2"
            >
              <Users className="w-4 h-4" />
              Join with Room Code
            </button>

            <Link
              href="/cricket/players"
              className="px-6 py-3 bg-slate-950/60 hover:bg-slate-900 text-slate-300 hover:text-white font-semibold rounded-2xl border border-slate-800 transition-all text-xs flex items-center justify-center gap-2"
            >
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              Player Catalogue & Form
            </Link>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto w-full sm:w-auto pb-1">
          {['ALL', 'WAITING', 'AUCTION', 'LIVE_MATCH', 'COMPLETED'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                filterStatus === st
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800'
              }`}
            >
              {(st || '').replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tournament or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Tournaments Grid */}
      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
          <div className="w-8 h-8 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mx-auto" />
          <p className="font-semibold text-white text-sm">Loading Live Cricket Tournaments...</p>
        </div>
      ) : filteredTournaments.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
          <Trophy className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-lg font-bold text-white">No tournaments found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Create a new tournament room to invite your friends and kick off the auction!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTournaments.map((t) => (
            <div
              key={t.id}
              className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-3xl p-5 shadow-xl transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-lg">
                    {t.room_code}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadge(t.status)}`}>
                    {(t.status || '').replace('_', ' ')}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors line-clamp-1">
                  {t.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1">Host: {t.creator_name || 'Tournament Master'}</p>

                {/* Details HUD */}
                <div className="mt-4 pt-4 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Participants</span>
                    <span className="text-white font-bold">
                      {t.participant_count || 1} / {t.max_participants}
                    </span>
                  </div>

                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Entry Mode</span>
                    <span className="text-emerald-400 font-bold">Free-to-Play</span>
                  </div>
                </div>
              </div>

              {/* Enter Button */}
              <div className="mt-5">
                <Link
                  href={`/cricket/${t.room_code}`}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5 active:scale-95"
                >
                  <span>Enter Tournament Arena</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Rules & Skill Gaming Compliance Card */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 text-xs text-slate-400 space-y-2">
        <h4 className="font-bold text-sm text-slate-200 flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-emerald-400" />
          Tournament Rules & Legal Classification
        </h4>
        <p>
          Cricket Auction Arena operates under a 100% Free-to-Play skill format using non-purchasable, non-redeemable virtual credits. Real money is not wagered, and tournament trophies cannot be converted into cash. The ₹50 contribution option remains disabled by default until qualified legal documentation is authorized.
        </p>
      </div>

      {/* CREATE TOURNAMENT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                Create Cricket Tournament
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <div className="space-y-3 text-xs sm:text-sm">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Tournament Title</label>
                <input
                  type="text"
                  placeholder="e.g. IPL 2026 Championship Trophy"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Your Team Name</label>
                <input
                  type="text"
                  placeholder="e.g. Royal Challengers Bengaluru"
                  value={createTeamName}
                  onChange={(e) => setCreateTeamName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Max Participants</label>
                  <select
                    value={createMaxParticipants}
                    onChange={(e) => setCreateMaxParticipants(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500"
                  >
                    {[2, 4, 6, 8, 10, 12, 16].map((num) => (
                      <option key={num} value={num}>
                        {num} Teams
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Bid Timer (seconds)</label>
                  <select
                    value={createBidTimer}
                    onChange={(e) => setCreateBidTimer(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500"
                  >
                    {[10, 15, 20, 30].map((sec) => (
                      <option key={sec} value={sec}>
                        {sec} Seconds
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Entry Contribution Mode */}
              <div className="pt-2 border-t border-slate-800">
                <label className="text-slate-400 font-semibold block mb-1.5">Entry Contribution Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  <div
                    onClick={() => setCreatePaidSelected(false)}
                    className={`p-3 rounded-xl border cursor-pointer text-xs transition-all ${
                      !createPaidSelected
                        ? 'bg-amber-500/10 border-amber-500 text-amber-300 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <span className="block font-bold">Free-to-Play</span>
                    <span className="text-[10px] opacity-80">₹0 Entry • 1,000 Credits</span>
                  </div>

                  <div
                    onClick={() => setCreatePaidSelected(true)}
                    className={`p-3 rounded-xl border cursor-pointer text-xs transition-all ${
                      createPaidSelected
                        ? 'bg-rose-500/10 border-rose-500 text-rose-300 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <span className="block font-bold">₹50 Contribution</span>
                    <span className="text-[10px] text-rose-400 font-medium">Requires Legal Approval</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-2">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                disabled={creating}
                onClick={handleCreateTournament}
                className="px-6 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all"
              >
                {creating ? 'Creating...' : 'Create & Launch Room'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JOIN ROOM MODAL */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-400" />
                Join Tournament Room
              </h3>
              <button onClick={() => setShowJoinModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            {joinError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{joinError}</span>
              </div>
            )}

            <div className="space-y-3 text-xs sm:text-sm">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Room Code</label>
                <input
                  type="text"
                  placeholder="e.g. CRIC-IPL2026"
                  value={joinRoomCode}
                  onChange={(e) => setJoinRoomCode(e.target.value.toUpperCase())}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono uppercase text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Your Team Name</label>
                <input
                  type="text"
                  placeholder="e.g. Chennai Super Kings"
                  value={joinTeamName}
                  onChange={(e) => setJoinTeamName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-2">
              <button
                onClick={() => setShowJoinModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                disabled={joining}
                onClick={() => handleJoinRoom()}
                className="px-6 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all"
              >
                {joining ? 'Joining...' : 'Join Tournament'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
