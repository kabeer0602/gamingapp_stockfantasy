'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Swords,
  Users,
  Trophy,
  Flame,
  Clock,
  ArrowLeft,
  Send,
  Sparkles,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  CheckCircle2,
  Lock,
  Plus,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { getSocket } from '@/lib/socket';
import { ProChatPanel } from '@/components/chat/ProChatPanel';
import { BattleLivePortfolioTracker } from '@/components/battles/BattleLivePortfolioTracker';

export default function BattleRoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomCode = String(params.code || '');

  const [battleData, setBattleData] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Live Timer
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);
  const [claimingForfeit, setClaimingForfeit] = useState(false);

  // Chat
  const [messages, setMessages] = useState<any[]>([]);

  // Portfolio Picker Modal
  const [showPickModal, setShowPickModal] = useState(false);
  const [availableAssets, setAvailableAssets] = useState<any[]>([]);
  const [selectedPicks, setSelectedPicks] = useState<Array<{ symbol: string; percentage: number }>>([
    { symbol: 'BTC/USDT', percentage: 50 },
    { symbol: 'NVDA', percentage: 50 },
  ]);
  const [submittingPicks, setSubmittingPicks] = useState(false);

  // Selected asset for TradingView chart preview
  const [chartSymbol, setChartSymbol] = useState('BTCUSDT');

  // Mobile layout tab switcher ('match' | 'roster' | 'chat')
  const [mobileArenaTab, setMobileArenaTab] = useState<'match' | 'roster' | 'chat'>('match');

  // Load Battle State & User
  async function loadBattleState() {
    try {
      const [resBattle, resUser, resMarket, resChat] = await Promise.all([
        fetch(`/api/battles/${roomCode}`),
        fetch('/api/user/profile'),
        fetch('/api/market'),
        fetch(`/api/chat/battle/${roomCode}`),
      ]);

      const bJson = await resBattle.json();
      const uJson = await resUser.json();
      const mJson = await resMarket.json();
      const cJson = await resChat.json();

      if (bJson.success) setBattleData(bJson.data);
      if (uJson.success) setCurrentUser(uJson.data?.user);
      if (mJson.success) setAvailableAssets(mJson.data || []);
      if (cJson.success) setMessages(cJson.data || []);
    } catch (err: any) {
      console.error('Failed to load battle state', err);
      setErrorMsg('Failed to load battle room');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBattleState();

    // Socket.IO real-time events
    const socket = getSocket();
    socket.emit('battle:join', roomCode);

    socket.on('battle:live_update', (data: any) => {
      setBattleData(data);
    });

    socket.on('battle:new_chat', (msg: any) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      socket.emit('battle:leave', roomCode);
      socket.off('battle:live_update');
      socket.off('battle:new_chat');
    };
  }, [roomCode]);

  // Authoritative exact timer synchronization with jitter dampening
  useEffect(() => {
    const srvRem = battleData?.battle?.seconds_remaining;
    if (srvRem !== undefined && srvRem !== null) {
      setSecondsRemaining((current) => {
        if (current === null || Math.abs(current - srvRem) > 2) {
          return srvRem;
        }
        return current;
      });
    } else if (battleData?.battle?.ends_at && battleData?.battle?.status === 'ACTIVE') {
      const diff = Math.max(
        0,
        Math.floor((new Date(battleData.battle.ends_at).getTime() - Date.now()) / 1000)
      );
      setSecondsRemaining((current) => {
        if (current === null || Math.abs(current - diff) > 2) {
          return diff;
        }
        return current;
      });
    } else if (battleData?.battle?.status !== 'ACTIVE') {
      setSecondsRemaining(null);
    }
  }, [battleData?.battle?.seconds_remaining, battleData?.battle?.ends_at, battleData?.battle?.status]);

  useEffect(() => {
    if (battleData?.battle?.status !== 'ACTIVE' || secondsRemaining === null) return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev === null || prev <= 0) {
          loadBattleState();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [battleData?.battle?.status, secondsRemaining === null]);

  // Send Battle Room Chat
  async function handleSendChat(payload: {
    message: string;
    messageType: 'text' | 'image' | 'audio';
    mediaUrl?: string | null;
  }) {
    if (!currentUser || !isJoined) return;
    const socket = getSocket();
    socket.emit('battle:send_chat', {
      roomCode,
      senderId: currentUser.id,
      senderName: currentUser.name,
      message: payload.message,
      message_type: payload.messageType,
      media_url: payload.mediaUrl,
    });
  }

  // Auto-balance portfolio picks to equal 100%
  function handleAutoBalance() {
    if (selectedPicks.length === 0) return;
    const count = selectedPicks.length;
    const basePct = Math.floor(100 / count);
    const remainder = 100 - basePct * count;
    const balanced = selectedPicks.map((p, idx) => ({
      ...p,
      percentage: idx === 0 ? basePct + remainder : basePct,
    }));
    setSelectedPicks(balanced);
  }

  // Submit Portfolio
  async function handleSubmitPortfolio() {
    setSubmittingPicks(true);
    try {
      const res = await fetch(`/api/battles/${roomCode}/portfolio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ picks: selectedPicks }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      setShowPickModal(false);
      loadBattleState();
    } catch (err: any) {
      alert(err.message || 'Error submitting picks');
    } finally {
      setSubmittingPicks(false);
    }
  }

  // Join Battle CTA (if not joined yet)
  async function handleJoin(teamPref: 'TEAM_A' | 'TEAM_B') {
    try {
      const res = await fetch(`/api/battles/${roomCode}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamPreference: teamPref }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);
      loadBattleState();
    } catch (err: any) {
      alert(err.message);
    }
  }

  // Claim Forfeit Win if opponent stalled without selecting stocks
  async function handleClaimForfeit() {
    if (!currentUser || !isJoined) return;
    setClaimingForfeit(true);
    try {
      const res = await fetch(`/api/battles/${roomCode}/claim-forfeit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);
      loadBattleState();
    } catch (err: any) {
      alert(err.message || 'Failed to claim forfeit victory');
    } finally {
      setClaimingForfeit(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
        <p className="text-xs font-semibold text-slate-400">Loading Trading Battle Room...</p>
      </div>
    );
  }

  const { battle, teamA, teamB, participants } = battleData || {};
  const isJoined = participants?.some((p: any) => p.user_id === currentUser?.id);
  const myParticipant = participants?.find((p: any) => p.user_id === currentUser?.id);
  const isWaiting = battle?.status === 'WAITING';
  const isActive = battle?.status === 'ACTIVE';
  const isCompleted = battle?.status === 'COMPLETED';

  // Forfeit and readiness detection
  const requiredPlayers = battle?.mode === '1v1' ? 2 : battle?.mode === '2v2' ? 4 : 8;
  const isRoomFull = (participants?.length || 0) >= requiredPlayers;
  const myTeam = myParticipant?.team;
  const oppTeam = myTeam === 'TEAM_A' ? 'TEAM_B' : 'TEAM_A';
  const oppPlayers = participants?.filter((p: any) => p.team === oppTeam) || [];
  const oppUnready = oppPlayers.some((p: any) => !p.is_ready || (p.picks || []).length === 0);
  const forfeitCountdown = battle?.forfeit_countdown;

  // Format timer
  const safeSeconds = Math.max(0, secondsRemaining ?? 0);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  const formattedTimer = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-28 sm:pb-24">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/battles"
            className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                {battle?.mode === '1v1' ? '⚡ 1v1 DUEL' : battle?.mode === '2v2' ? '🔥 2v2 TEAM CLASH' : '🏆 4v4 SQUAD WAR'}
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-mono">
                Code: {battle?.room_code}
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                ⏱️ {battle?.duration_minutes} Min Round (Exact: {String(battle?.duration_minutes).padStart(2, '0')}:00)
              </span>
              {myParticipant && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {myParticipant.team === 'TEAM_A' ? '🛡️ You: Team Alpha' : '⚔️ You: Team Beta'}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              {battle?.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              Prize Pool
            </span>
            <span className="text-lg font-black text-amber-500 font-mono">
              {formatINR(Number(battle?.prize_pool || 0))}
            </span>
          </div>
        </div>
      </div>

      {/* Victory Banner (If Completed) */}
      {isCompleted && (
        <div className="rounded-3xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-500 p-6 text-white shadow-2xl relative overflow-hidden animate-bounce-subtle">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0 shadow-lg">
                <Trophy className="w-8 h-8" />
              </div>
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-amber-200 flex items-center gap-2">
                  <span>Match Concluded</span>
                  {battle?.win_reason === 'FORFEIT' && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-300 text-amber-950 font-black text-[10px]">
                      DEFAULT FORFEIT VICTORY
                    </span>
                  )}
                </span>
                <h2 className="text-2xl font-black">
                  Winner: {battle?.winner_team === 'DRAW' ? 'MATCH DRAW' : battle?.winner_team}!
                </h2>
                <p className="text-xs text-amber-100 mt-0.5">
                  {battle?.win_reason === 'FORFEIT'
                    ? `Opponent failed to select stocks within the deadline. The prize pool of ${formatINR(Number(battle?.prize_pool || 0))} has been awarded to the winning portfolio!`
                    : `The prize pool of ${formatINR(Number(battle?.prize_pool || 0))} has been credited to the winning portfolio!`}
                </p>
              </div>
            </div>
            <Link
              href="/battles"
              className="px-5 py-2.5 rounded-xl bg-white text-slate-900 font-bold text-xs shadow-lg hover:bg-slate-100 transition-all text-center"
            >
              Play Another Battle
            </Link>
          </div>
        </div>
      )}

      {/* Mobile Sticky Telemetry HUD (Pinned while scrolling on mobile) */}
      <div className="lg:hidden sticky top-2 z-20 bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-md rounded-2xl px-3 py-2 flex items-center justify-between text-xs transition-all">
        <div className="flex items-center gap-1.5 font-mono font-black text-blue-700">
          <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
          <span>A: {teamA?.avgProfitPct >= 0 ? '+' : ''}{teamA?.avgProfitPct || 0}%</span>
        </div>

        <div className="flex items-center gap-1.5 font-bold text-[11px] text-slate-700">
          <span className="px-2 py-0.5 rounded-full bg-slate-100 font-mono text-[10px]">
            Lead: {Math.abs(Number(((teamA?.avgProfitPct || 0) - (teamB?.avgProfitPct || 0)).toFixed(2)))}%
          </span>
          {isActive && (
            <span className="font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              ⏱️ {formattedTimer}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 font-mono font-black text-purple-700">
          <span>B: {teamB?.avgProfitPct >= 0 ? '+' : ''}{teamB?.avgProfitPct || 0}%</span>
          <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse" />
        </div>
      </div>

      {/* 1. Clash Arena Scoreboard (Team A vs Team B) */}
      <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-7 shadow-xs text-slate-900 relative overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          {/* Team A Score */}
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-xs border border-blue-200">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>TEAM ALPHA</span>
            </div>
            <div className="flex items-baseline justify-center md:justify-start gap-2">
              <span
                className={`text-3xl sm:text-4xl font-black font-mono ${
                  teamA?.avgProfitPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {teamA?.avgProfitPct >= 0 ? '+' : ''}
                {teamA?.avgProfitPct || 0}%
              </span>
              <span className="text-xs text-slate-500 font-medium">Avg Profit</span>
            </div>
            <p className="text-xs text-slate-500">
              {teamA?.players?.length || 0} Player(s) Active
            </p>
          </div>

          {/* Center VS / Timer */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-amber-600 font-black text-sm shadow-inner">
              VS
            </div>
            {isActive && (
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                  Time Remaining
                </span>
                <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-mono font-black text-lg">
                  <Clock className="w-4 h-4 animate-spin-slow text-amber-600" />
                  <span>{formattedTimer}</span>
                </div>
              </div>
            )}
            {isWaiting && (
              <div className="text-xs font-semibold text-slate-500">
                Waiting for players to ready up...
              </div>
            )}
          </div>

          {/* Team B Score */}
          <div className="space-y-2 text-center md:text-right">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 text-purple-700 font-bold text-xs border border-purple-200">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>TEAM BETA</span>
            </div>
            <div className="flex items-baseline justify-center md:justify-end gap-2">
              <span
                className={`text-3xl sm:text-4xl font-black font-mono ${
                  teamB?.avgProfitPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {teamB?.avgProfitPct >= 0 ? '+' : ''}
                {teamB?.avgProfitPct || 0}%
              </span>
              <span className="text-xs text-slate-500 font-medium">Avg Profit</span>
            </div>
            <p className="text-xs text-slate-500">
              {teamB?.players?.length || 0} Player(s) Active
            </p>
          </div>
        </div>

        {/* Tug of War Dynamic Progress Beam with Clash Marker */}
        <div className="mt-6 pt-6 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono font-bold px-1">
            <span className="text-blue-600">Alpha Momentum</span>
            <span className="text-slate-400 text-[10px] uppercase font-sans">
              Dynamic Tug-of-War Beam
            </span>
            <span className="text-purple-600">Beta Momentum</span>
          </div>

          <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden flex p-0.5 border border-slate-200 relative">
            <div
              className="h-full bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-400 rounded-l-full transition-all duration-700"
              style={{
                width: `${Math.min(
                  88,
                  Math.max(12, 50 + ((teamA?.avgProfitPct || 0) - (teamB?.avgProfitPct || 0)) * 5)
                )}%`,
              }}
            />
            {/* Clash Marker Spark */}
            <div className="w-2 h-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)] z-10 rounded-full" />
            <div
              className="h-full bg-gradient-to-r from-purple-400 via-indigo-500 to-purple-600 rounded-r-full flex-1 transition-all duration-700"
            />
          </div>
        </div>
      </div>

      {/* 2. Join CTAs / Pick Portfolio Bar */}
      {isWaiting && !isJoined && (
        <div className="p-5 rounded-3xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Swords className="w-4 h-4 text-blue-600" />
              <span>Join this battle with ₹{battle?.entry_fee}</span>
            </h3>
            <p className="text-xs text-slate-600">
              Select your team to join the match and allocate your ₹1,00,000 trading portfolio.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleJoin('TEAM_A')}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs active:scale-95 transition-all"
            >
              Join Team A
            </button>
            <button
              onClick={() => handleJoin('TEAM_B')}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs active:scale-95 transition-all"
            >
              Join Team B
            </button>
          </div>
        </div>
      )}

      {isJoined && !myParticipant?.is_ready && (
        <div className="p-5 rounded-3xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-amber-800 flex items-center gap-2">
              <span>⚠️</span>
              <span>Your Portfolio is Not Locked Yet!</span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Pick your winning stock & crypto combination to start the match.
            </p>
          </div>
          <button
            onClick={() => setShowPickModal(true)}
            className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-xs active:scale-95"
          >
            Pick Trading Portfolio (₹1,00,000)
          </button>
        </div>
      )}

      {/* Opponent Stock Selection Stall Protection & Forfeit Banner */}
      {isWaiting && isJoined && myParticipant?.is_ready && isRoomFull && oppUnready && (
        <div className="p-5 rounded-3xl bg-amber-500/10 border-2 border-amber-500/30 shadow-md space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                <span className="text-xs font-black uppercase tracking-wider text-amber-800">
                  Opponent Stock Selection Stall Protection Active
                </span>
              </div>
              <h3 className="text-base font-black text-slate-900">
                Waiting for opponent to select & lock stocks
              </h3>
              <p className="text-xs text-slate-600 max-w-xl">
                The match will NOT start without stocks selected. If the opponent fails to pick and lock their stocks within the deadline, you will win by <strong className="text-amber-800">default forfeit</strong> and receive the entire prize pool!
              </p>
            </div>

            {forfeitCountdown !== null && forfeitCountdown !== undefined && (
              <div className="shrink-0 flex flex-col items-center sm:items-end gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Forfeit Deadline
                </span>
                <div className="px-4 py-2 rounded-2xl bg-amber-500 text-white font-mono font-black text-xl shadow-md flex items-center gap-2">
                  <Clock className="w-5 h-5 animate-pulse" />
                  <span>
                    {String(Math.floor(forfeitCountdown / 60)).padStart(2, '0')}:
                    {String(forfeitCountdown % 60).padStart(2, '0')}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs text-amber-800 font-medium">
              {forfeitCountdown === 0
                ? '⏳ Opponent deadline has expired! Click below to claim default forfeit victory.'
                : 'Stall protection active. Ready trader wins if opponent fails to lock stocks.'}
            </span>
            <button
              onClick={handleClaimForfeit}
              disabled={claimingForfeit}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black text-xs shadow-md active:scale-95 transition-all flex items-center gap-2"
            >
              <Trophy className="w-4 h-4" />
              <span>{claimingForfeit ? 'Claiming Victory...' : `Claim Forfeit Victory (₹${battle?.prize_pool})`}</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile Arena Tab Switcher (Visible on mobile screens) */}
      <div className="lg:hidden flex items-center p-1 bg-slate-200/80 rounded-2xl gap-1">
        <button
          type="button"
          onClick={() => setMobileArenaTab('match')}
          className={`flex-1 py-2 text-center text-xs font-bold rounded-xl transition-all touch-manipulation ${
            mobileArenaTab === 'match'
              ? 'bg-white text-blue-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          📊 Live Radar & Chart
        </button>
        <button
          type="button"
          onClick={() => setMobileArenaTab('roster')}
          className={`flex-1 py-2 text-center text-xs font-bold rounded-xl transition-all touch-manipulation ${
            mobileArenaTab === 'roster'
              ? 'bg-white text-blue-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          👥 Rosters ({battleData?.battle?.current_players || 0})
        </button>
        <button
          type="button"
          onClick={() => setMobileArenaTab('chat')}
          className={`flex-1 py-2 text-center text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 touch-manipulation ${
            mobileArenaTab === 'chat'
              ? 'bg-white text-blue-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>💬 War Chat</span>
          {messages.length > 0 && (
            <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] flex items-center justify-center font-bold">
              {messages.length}
            </span>
          )}
        </button>
      </div>

      {/* 3. Main Arena Layout: Rosters & Live Ticker / TradingView Chart + Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Rosters & Live Asset Holdings & Radar */}
        <div className={`lg:col-span-2 space-y-6 ${mobileArenaTab === 'chat' ? 'hidden lg:block' : 'block'}`}>
          {/* Live Portfolio Tracker & Time-series Curve */}
          <div className={`${mobileArenaTab === 'match' ? 'block' : 'hidden'} lg:block`}>
            <BattleLivePortfolioTracker
              battle={battle}
              currentUserId={currentUser?.id}
              teamA={teamA}
              teamB={teamB}
              onSelectChartSymbol={(sym) => setChartSymbol(sym)}
              selectedChartSymbol={chartSymbol}
              secondsRemaining={isActive ? safeSeconds : null}
            />
          </div>

          {/* Team Rosters Container */}
          <div className={`${mobileArenaTab === 'roster' ? 'block' : 'hidden'} lg:block space-y-6`}>
            {/* Team Alpha Roster */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-blue-600 flex items-center gap-2">
                <span>🛡️ Team Alpha Members</span>
                <span className="text-slate-400">({teamA?.players?.length || 0})</span>
              </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {teamA?.players?.map((p: any) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 font-bold flex items-center justify-center text-xs">
                        {p.user_name?.slice(0, 2).toUpperCase() || 'TR'}
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">
                          {p.user_name}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {p.is_ready ? '✅ Portfolio Locked' : '⏳ Choosing Picks...'}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span
                        className={`text-xs font-black font-mono ${
                          p.profitPercentage >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {p.profitPercentage >= 0 ? '+' : ''}
                        {p.profitPercentage}%
                      </span>
                      <span className="text-[10px] text-slate-500 block font-mono">
                        {formatINR(p.currentCapital || 100000)}
                      </span>
                    </div>
                  </div>

                  {/* Portfolio Picks Chips */}
                  {p.picks && p.picks.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                      {p.picks.map((pick: any) => (
                        <button
                          key={pick.id}
                          onClick={() => setChartSymbol((pick?.symbol || pick?.asset_symbol || '').replace('/', ''))}
                          className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-semibold text-slate-700 hover:border-blue-500 flex items-center gap-1.5 transition-colors"
                        >
                          <span>{pick.symbol || pick.asset_symbol}</span>
                          <span
                            className={
                              pick.profitPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }
                          >
                            {pick.profitPct >= 0 ? '+' : ''}
                            {pick.profitPct}%
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Team Beta Roster */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-600 flex items-center gap-2">
              <span>⚔️ Team Beta Members</span>
              <span className="text-slate-400">({teamB?.players?.length || 0})</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {teamB?.players?.map((p: any) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 font-bold flex items-center justify-center text-xs">
                        {p.user_name?.slice(0, 2).toUpperCase() || 'TR'}
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">
                          {p.user_name}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {p.is_ready ? '✅ Portfolio Locked' : '⏳ Choosing Picks...'}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span
                        className={`text-xs font-black font-mono ${
                          p.profitPercentage >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {p.profitPercentage >= 0 ? '+' : ''}
                        {p.profitPercentage}%
                      </span>
                      <span className="text-[10px] text-slate-500 block font-mono">
                        {formatINR(p.currentCapital || 100000)}
                      </span>
                    </div>
                  </div>

                  {/* Portfolio Picks Chips */}
                  {p.picks && p.picks.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                      {p.picks.map((pick: any) => (
                        <button
                          key={pick.id}
                          onClick={() => setChartSymbol((pick?.symbol || pick?.asset_symbol || '').replace('/', ''))}
                          className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-semibold text-slate-700 hover:border-purple-500 flex items-center gap-1.5 transition-colors"
                        >
                          <span>{pick.symbol || pick.asset_symbol}</span>
                          <span
                            className={
                              pick.profitPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }
                          >
                            {pick.profitPct >= 0 ? '+' : ''}
                            {pick.profitPct}%
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive TradingView Chart Embed - visible on desktop, or mobile 'match' tab */}
        <div className={`${mobileArenaTab === 'match' ? 'block' : 'hidden'} lg:block`}>
          <div className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Live Technical Candlesticks
                </span>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <span>{chartSymbol} Real-Time Chart</span>
                  <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Live Stream
                  </span>
                </h3>
              </div>

              {/* Quick Symbol Switcher */}
              <div className="flex items-center gap-1 flex-wrap">
                {['BTCUSDT', 'NVDA', 'TSLA', 'ETHUSDT'].map((s) => (
                  <button
                    key={s}
                    onClick={() => setChartSymbol(s)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all touch-manipulation ${
                      chartSymbol === s
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* TradingView iframe */}
            <div className="h-72 sm:h-80 w-full rounded-2xl overflow-hidden border border-slate-200 bg-white">
              <iframe
                title="TradingView Live Chart"
                src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_1&symbol=${chartSymbol}&interval=1&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=ffffff&studies=[]&theme=light&style=1&timezone=Etc%2FUTC`}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Right 1 Col: In-Battle Live Banter & Chat with Voice Notes, Images, and Distinct User Colors */}
      <div className={`space-y-4 ${mobileArenaTab === 'chat' ? 'block' : 'hidden'} lg:block`}>
        <ProChatPanel
          title="Match War Room Chat"
          subtitle="Live Real-Time Socket"
          badge={`${messages.length} msgs`}
          messages={messages}
          currentUserId={currentUser?.id}
          placeholder={isJoined ? 'Send banter, voice note, or chart...' : 'Join battle to chat...'}
          onSendMessage={handleSendChat}
          emptyMessage="No banter yet. Celebrate winning stock picks or record a voice note!"
          heightClass="h-[calc(100dvh-220px)] min-h-[460px] max-h-[640px] sm:h-[600px] lg:h-[640px]"
        />
      </div>
      </div>

      {/* 4. Portfolio Allocation Modal */}
      {showPickModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
          <div className="relative w-full max-w-xl bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Pick Battle Portfolio
                </h3>
                <p className="text-xs text-slate-500">
                  Allocate your ₹1,00,000 virtual trading stake (Must sum to 100%)
                </p>
              </div>
              <button
                onClick={() => setShowPickModal(false)}
                className="text-slate-400 hover:text-slate-700 text-xs font-bold transition-colors"
              >
                Close
              </button>
            </div>

            {/* Selected Picks List */}
            <div className="space-y-3">
              {selectedPicks.map((pick, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs"
                >
                  <select
                    value={pick.symbol}
                    onChange={(e) => {
                      const updated = [...selectedPicks];
                      updated[idx].symbol = e.target.value;
                      setSelectedPicks(updated);
                    }}
                    className="flex-1 w-full sm:w-auto px-2.5 py-2 rounded-xl bg-white border border-slate-300 font-bold outline-none text-slate-800"
                  >
                    {availableAssets.map((a) => (
                      <option key={a.symbol} value={a.symbol}>
                        {a.symbol} ({a.name})
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={5}
                        max={100}
                        value={pick.percentage}
                        onChange={(e) => {
                          const updated = [...selectedPicks];
                          updated[idx].percentage = Number(e.target.value);
                          setSelectedPicks(updated);
                        }}
                        className="w-20 px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-center font-bold text-slate-900"
                      />
                      <span className="font-bold text-slate-500">%</span>
                    </div>

                    {selectedPicks.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedPicks(selectedPicks.filter((_, i) => i !== idx))
                        }
                        className="text-rose-600 hover:text-rose-700 font-bold px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {selectedPicks.length < 5 && (
                <button
                  onClick={() =>
                    setSelectedPicks([
                      ...selectedPicks,
                      { symbol: 'ETH/USDT', percentage: 0 },
                    ])
                  }
                  className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 hover:border-blue-500 text-blue-600 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add Asset to Portfolio
                </button>
              )}
            </div>

            {/* Total Percentage Calculation & Auto Balance */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700">Total Portfolio Allocation:</span>
                <span
                  className={
                    selectedPicks.reduce((s, p) => s + p.percentage, 0) === 100
                      ? 'text-emerald-600 font-mono text-sm font-black'
                      : 'text-amber-600 font-mono text-sm font-black'
                  }
                >
                  {selectedPicks.reduce((s, p) => s + p.percentage, 0)}% / 100%
                </span>
              </div>

              {/* Allocation Progress Bar */}
              <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    selectedPicks.reduce((s, p) => s + p.percentage, 0) === 100
                      ? 'bg-emerald-500'
                      : 'bg-amber-500'
                  }`}
                  style={{ width: `${Math.min(100, selectedPicks.reduce((s, p) => s + p.percentage, 0))}%` }}
                />
              </div>

              {/* Auto Balance Equal Weight Helper */}
              {selectedPicks.reduce((s, p) => s + p.percentage, 0) !== 100 && (
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-500">Must equal 100% to lock</span>
                  <button
                    type="button"
                    onClick={handleAutoBalance}
                    className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 font-bold text-xs transition-colors"
                  >
                    ⚖️ Auto-Balance (100%)
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowPickModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitPortfolio}
                disabled={
                  submittingPicks ||
                  selectedPicks.reduce((s, p) => s + p.percentage, 0) !== 100
                }
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs shadow-xs disabled:opacity-40"
              >
                {submittingPicks ? 'Locking...' : 'Lock & Ready Up!'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
