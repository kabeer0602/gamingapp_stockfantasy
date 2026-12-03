'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Trophy,
  Users,
  Coins,
  Clock,
  Shield,
  Play,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Copy,
  Check,
  Sparkles,
  Gavel,
  Activity,
  Share2,
  UserCheck,
  UserPlus,
  Flame,
  ChevronRight,
  Crown,
  Wifi,
  Palette,
  MapPin,
} from 'lucide-react';
import { getSocket } from '@/lib/socket';
import { CricketAuctionRoom } from '@/components/cricket/CricketAuctionRoom';
import { CricketSquadBuilder } from '@/components/cricket/CricketSquadBuilder';
import { CricketMatchCenter2D } from '@/components/cricket/CricketMatchCenter2D';
import { CricketStandings } from '@/components/cricket/CricketStandings';
import { TeamSettingsModal } from '@/components/cricket/TeamSettingsModal';
import { KIT_PRESETS, LOGO_PRESETS, HOME_GROUNDS } from '@/components/cricket/CricketKitConfig';

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('finvest_token') : null;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

export default function CricketTournamentRoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomCode = String(params.code || '').toUpperCase();

  const [tournament, setTournament] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [currentParticipant, setCurrentParticipant] = useState<any>(null);
  const [matches, setMatches] = useState<any[]>([]);
  const [standings, setStandings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [togglingReady, setTogglingReady] = useState(false);
  const [startingAuction, setStartingAuction] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Team Customizer state
  const [showTeamCustomizer, setShowTeamCustomizer] = useState(false);
  const [customizations, setCustomizations] = useState<Record<number, { kitId: string; logo: string; ground: string }>>({});
  const [myCustomization, setMyCustomization] = useState<{ kitId: string; logo: string; ground: string }>({
    kitId: 'mumbai_blue',
    logo: '🦁',
    ground: 'wankhede',
  });

  // Join state
  const [joinTeamName, setJoinTeamName] = useState('Royal Strikers XI');
  const [joining, setJoining] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);

  async function loadTournamentState() {
    try {
      const res = await fetch(`/api/cricket/tournaments/${roomCode}`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const json = await res.json();
      if (json.success && json.data) {
        const tour = json.data.tournament || json.data;
        const parts = json.data.participants || tour.participants || [];
        const matchData = json.data.matches || tour.matches || [];
        const standingData = json.data.standings || tour.standings || [];
        const currentUserId = json.data.current_user_id || tour.current_user_id;

        setTournament(tour);
        setParticipants(parts);
        setMatches(matchData);
        setStandings(standingData);

        const myPart = parts.find(
          (p: any) => p.is_current_user || (currentUserId && p.user_id === currentUserId)
        );
        setCurrentParticipant(myPart || null);
        if (!myPart) setShowJoinForm(true);

        // Load saved identity from localStorage
        if (tour?.id && myPart?.id) {
          try {
            const saved = localStorage.getItem(`cricket_team_${tour.id}_${myPart.id}`);
            if (saved) {
              const parsed = JSON.parse(saved);
              setMyCustomization(parsed);
              setCustomizations(prev => ({ ...prev, [myPart.id]: parsed }));
            }
          } catch {}
        }
      } else {
        setErrorMsg('Tournament room not found');
      }
    } catch (err) {
      console.error('Failed to load tournament room', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTournamentState();
    const socket = getSocket();
    socket.emit('cricket:join_tournament', roomCode);
    const onUpdate = () => loadTournamentState();
    const onCustomized = (data: any) => {
      if (data?.participantId) {
        setCustomizations(prev => ({
          ...prev,
          [data.participantId]: { kitId: data.kitId, logo: data.logo, ground: data.ground }
        }));
      }
    };

    socket.on('cricket:participant_joined', onUpdate);
    socket.on('cricket:participant_ready', onUpdate);
    socket.on('cricket:readiness_updated', onUpdate);
    socket.on('cricket:state_changed', onUpdate);
    socket.on('cricket:auction_started', onUpdate);
    socket.on('cricket:auction_concluded', onUpdate);
    socket.on('cricket:match_scheduled', onUpdate);
    socket.on('cricket:match_completed', onUpdate);
    socket.on('cricket:team_customized', onCustomized);
    const interval = setInterval(loadTournamentState, 3000);
    return () => {
      socket.emit('cricket:leave_tournament', roomCode);
      ['cricket:participant_joined','cricket:participant_ready','cricket:readiness_updated',
       'cricket:state_changed','cricket:auction_started','cricket:auction_concluded',
       'cricket:match_scheduled','cricket:match_completed', 'cricket:team_customized'].forEach(ev => socket.off(ev, onUpdate));
      socket.off('cricket:team_customized', onCustomized);
      clearInterval(interval);
    };
  }, [roomCode]);

  async function handleToggleReady() {
    if (!currentParticipant) return;
    setTogglingReady(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/cricket/tournaments/${roomCode}/ready`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ isReady: !currentParticipant.is_ready }),
      });
      const json = await res.json();
      if (json.success) {
        await loadTournamentState();
      } else {
        setErrorMsg(json.message || 'Failed to update ready status');
      }
    } catch {
      setErrorMsg('Network error updating readiness');
    } finally {
      setTogglingReady(false);
    }
  }

  async function handleStartAuction() {
    setStartingAuction(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/cricket/tournaments/${roomCode}/auction/start`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const json = await res.json();
      if (json.success) {
        await loadTournamentState();
      } else {
        setErrorMsg(json.message || 'Failed to start auction');
      }
    } catch {
      setErrorMsg('Error triggering auction start');
    } finally {
      setStartingAuction(false);
    }
  }

  async function handleJoinTournament(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!joinTeamName.trim()) return;
    setJoining(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/cricket/tournaments/${roomCode}/join`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ teamName: joinTeamName.trim() }),
      });
      const json = await res.json();
      if (json.success) {
        setShowJoinForm(false);
        await loadTournamentState();
      } else {
        setErrorMsg(json.message || 'Failed to join tournament');
      }
    } catch {
      setErrorMsg('Error connecting to server to join tournament');
    } finally {
      setJoining(false);
    }
  }

  function copyRoomCode() {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function shareRoomLink() {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    navigator.clipboard.writeText(url);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  }

  /* ─── LOADING ─── */
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 sm:p-16 text-center space-y-4 max-w-sm w-full mx-auto">
          <div className="w-14 h-14 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mx-auto" />
          <h3 className="font-extrabold text-white text-base">Connecting to Arena [{roomCode}]</h3>
          <p className="text-xs text-slate-400">Loading live tournament status...</p>
        </div>
      </div>
    );
  }

  /* ─── NOT FOUND ─── */
  if (!tournament) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-12 text-center space-y-4 max-w-lg w-full mx-auto">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-black text-white">Tournament Not Found</h2>
          <p className="text-xs text-slate-400">
            The room code <span className="font-mono text-amber-400 font-bold">{roomCode}</span> is invalid or expired.
          </p>
          <Link href="/cricket" className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-sm inline-flex items-center gap-2 shadow-lg">
            <ArrowLeft className="w-4 h-4" /> Back to Lobby
          </Link>
        </div>
      </div>
    );
  }

  const isHost = Boolean(
    tournament.is_creator || (currentParticipant && tournament.created_by_user_id === currentParticipant.user_id)
  );
  const readyCount = participants.filter((p) => p.is_ready).length;
  const allReady = participants.length >= 2 && participants.every((p) => p.is_ready);
  const activeMatch = matches.find((m) => m.status === 'IN_PROGRESS' || m.status === 'SCHEDULED') || matches[matches.length - 1];

  const statusColor: Record<string, string> = {
    WAITING: 'text-amber-400 border-amber-500/40 bg-amber-500/15',
    AUCTION: 'text-rose-400 border-rose-500/40 bg-rose-500/15',
    SQUAD_SELECTION: 'text-blue-400 border-blue-500/40 bg-blue-500/15',
    LIVE_MATCH: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/15',
    COMPLETED: 'text-slate-400 border-slate-500/40 bg-slate-500/15',
  };

  return (
    <div className="space-y-3 sm:space-y-5 pb-24 sm:pb-10 max-w-7xl mx-auto px-0 sm:px-2">

      {/* ─── TOP HEADER BAR ─── */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Back button */}
          <Link
            href="/cricket"
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex-shrink-0"
            title="Back to Lobby"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          {/* Room Code + Title */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono font-black text-amber-400 text-sm tracking-wider bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/30">
                {roomCode}
              </span>
              <button
                onClick={copyRoomCode}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 flex items-center gap-1 transition-all active:scale-95"
                title="Copy Room Code"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span className="hidden xs:inline">{copied ? 'Copied!' : 'Copy'}</span>
              </button>
              <button
                onClick={shareRoomLink}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 flex items-center gap-1 transition-all active:scale-95"
                title="Share Room Link"
              >
                {shareCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Share2 className="w-3 h-3 text-blue-400" />}
                <span className="hidden xs:inline">{shareCopied ? 'Link Copied!' : 'Share'}</span>
              </button>
            </div>
            <h1 className="text-sm sm:text-base font-black text-white truncate mt-0.5">{tournament.title}</h1>
          </div>

          {/* Status Pill */}
          <div className="flex-shrink-0 flex flex-col items-end gap-1">
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border uppercase tracking-wider flex items-center gap-1 ${statusColor[tournament.status] || statusColor.WAITING}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              {(tournament.status || '').replace('_', ' ')}
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold hidden sm:block">Free-to-Play</span>
          </div>
        </div>
      </div>

      {/* ─── ERROR MESSAGE ─── */}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center justify-between gap-2 shadow-lg">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium">{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="p-1 hover:text-white flex-shrink-0">✕</button>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          STAGE 1: WAITING LOBBY
      ══════════════════════════════════════════════ */}
      {tournament.status === 'WAITING' && (
        <div className="space-y-3 sm:space-y-4">

          {/* ── JOIN BANNER (if not yet joined) ── */}
          {!currentParticipant && (
            <div className="relative overflow-hidden bg-gradient-to-br from-amber-950 via-slate-900 to-blue-950 border-2 border-amber-500/70 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl">
              {/* Glowing bg orbs */}
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-amber-500/40">
                    <UserPlus className="w-5 h-5 text-slate-950" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-slate-950 uppercase tracking-wider mb-1">
                      Action Required
                    </span>
                    <h2 className="text-lg sm:text-2xl font-black text-white tracking-tight leading-tight">
                      Join to Start Bidding!
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Enter your franchise name to join the 350-player live auction
                    </p>
                  </div>
                </div>

                {/* Join Form */}
                {showJoinForm ? (
                  <form onSubmit={handleJoinTournament} className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300 block">Your Franchise Name</label>
                      <input
                        type="text"
                        value={joinTeamName}
                        onChange={(e) => setJoinTeamName(e.target.value)}
                        placeholder="e.g. Mumbai Mavericks..."
                        maxLength={30}
                        className="w-full bg-slate-950/80 border border-amber-500/40 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-semibold"
                        autoFocus
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={joining || !joinTeamName.trim()}
                        className="flex-1 py-3 rounded-xl font-black text-sm bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/30 active:scale-95 disabled:opacity-50"
                      >
                        {joining ? (
                          <><span className="w-4 h-4 border-2 border-slate-950/40 border-t-slate-950 rounded-full animate-spin" /> Joining...</>
                        ) : (
                          <><UserPlus className="w-4 h-4" /> Join Tournament Now</>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowJoinForm(false)}
                        className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold transition-all active:scale-95"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    onClick={() => setShowJoinForm(true)}
                    className="w-full py-3.5 rounded-xl font-black text-sm bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/30 active:scale-95"
                  >
                    <UserPlus className="w-5 h-5" /> Join This Tournament
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ── STEPS PROGRESS ── */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {/* Step 1: Join */}
            <div className={`rounded-xl sm:rounded-2xl p-3 sm:p-4 border transition-all ${
              participants.length >= 1
                ? 'bg-blue-500/10 border-blue-500/40'
                : participants.length < 2
                ? 'bg-slate-900 border-blue-500/30 ring-1 ring-blue-500/20'
                : 'bg-slate-950/60 border-slate-800'
            }`}>
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center mb-2 ${
                participants.length >= 1 ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-800 text-slate-500'
              }`}>
                <Users className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <p className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 leading-none">Step 1</p>
              <p className="text-xs sm:text-sm font-black text-white leading-tight mt-0.5">Join Room</p>
              <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">{participants.length}/{tournament.max_participants} Joined</p>
            </div>

            {/* Step 2: Ready */}
            <div className={`rounded-xl sm:rounded-2xl p-3 sm:p-4 border transition-all ${
              allReady
                ? 'bg-emerald-500/10 border-emerald-500/40'
                : participants.length >= 2 && !allReady
                ? 'bg-slate-900 border-emerald-500/30 ring-1 ring-emerald-500/20'
                : 'bg-slate-950/60 border-slate-800'
            }`}>
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center mb-2 ${
                allReady || (participants.length >= 2) ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'
              }`}>
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <p className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 leading-none">Step 2</p>
              <p className="text-xs sm:text-sm font-black text-white leading-tight mt-0.5">Mark Ready</p>
              <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">{readyCount}/{participants.length} Ready</p>
            </div>

            {/* Step 3: Start Auction */}
            <div className={`rounded-xl sm:rounded-2xl p-3 sm:p-4 border transition-all ${
              allReady
                ? 'bg-amber-500/15 border-amber-500/50 animate-pulse'
                : 'bg-slate-950/60 border-slate-800'
            }`}>
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center mb-2 ${
                allReady ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-500'
              }`}>
                <Gavel className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <p className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 leading-none">Step 3</p>
              <p className="text-xs sm:text-sm font-black text-white leading-tight mt-0.5">Start Auction</p>
              <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">{allReady ? '🚀 Launch Ready!' : 'Waiting...'}</p>
            </div>
          </div>


          {/* ── LOBBY MAIN PANEL ── */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 shadow-xl space-y-4">

            {/* Info bar */}
            <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-400 flex-shrink-0" />
                    {participants.length === 0
                      ? 'Waiting for players to join...'
                      : participants.length === 1
                      ? 'Share room code with a friend to start!'
                      : allReady
                      ? '🔥 All Ready! Host can launch the auction now!'
                      : 'Both players must click "Mark Ready" below 👇'}
                  </p>
                  <p className="text-xs text-slate-400">
                    Room Code:{' '}
                    <button onClick={copyRoomCode} className="font-mono text-amber-400 font-bold hover:text-amber-300 transition-colors">
                      {roomCode}
                    </button>{' '}
                    • Virtual Purse: <strong className="text-white">1,000 Credits</strong>
                  </p>
                </div>

                {/* Share buttons */}
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={copyRoomCode}
                    className="flex-1 sm:flex-initial px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied!' : 'Copy Code'}
                  </button>
                  <button
                    onClick={shareRoomLink}
                    className="flex-1 sm:flex-initial px-3 py-2 rounded-xl bg-blue-500/20 border border-blue-500/30 hover:bg-blue-500/30 text-blue-400 text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95"
                  >
                    {shareCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                    {shareCopied ? 'Copied!' : 'Share Link'}
                  </button>
                </div>
              </div>
            </div>

            {/* ── CUSTOMIZE TEAM & KIT BUTTON ── */}
            {currentParticipant && (
              <button
                onClick={() => setShowTeamCustomizer(true)}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 hover:brightness-110 border border-blue-500/40 text-white font-bold text-xs sm:text-sm flex items-center justify-between gap-2 shadow-lg transition-all active:scale-[0.98]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-2xl flex-shrink-0">{myCustomization.logo}</span>
                  <div className="text-left min-w-0">
                    <p className="font-extrabold text-white text-xs sm:text-sm leading-tight truncate">
                      🎨 Customize Team Kit & Stadium
                    </p>
                    <p className="text-[10px] text-slate-300 truncate">
                      Jersey: {KIT_PRESETS.find(k => k.id === myCustomization.kitId)?.name || 'Custom'} • Ground: {HOME_GROUNDS.find(g => g.id === myCustomization.ground)?.name || 'Stadium'}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-400 text-xs font-bold border border-amber-500/30 flex items-center gap-1 flex-shrink-0">
                  <Palette className="w-3.5 h-3.5" />
                  Customize
                </span>
              </button>
            )}

            {/* ── READY BUTTON (big, impossible to miss on mobile) ── */}
            {currentParticipant && (
              <button
                disabled={togglingReady}
                onClick={handleToggleReady}
                className={`w-full py-4 sm:py-4 rounded-2xl font-black text-sm sm:text-base transition-all flex items-center justify-center gap-2.5 shadow-lg active:scale-[0.98] ${
                  currentParticipant.is_ready
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-emerald-500/30'
                    : 'bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:brightness-110 text-slate-950 shadow-amber-500/40 animate-pulse'
                }`}
              >
                {togglingReady ? (
                  <>
                    <span className="w-5 h-5 border-2 border-slate-950/40 border-t-slate-950 rounded-full animate-spin" />
                    Updating...
                  </>
                ) : currentParticipant.is_ready ? (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    ✅ You're Ready! (Tap to Cancel)
                  </>
                ) : (
                  <>
                    <UserCheck className="w-5 h-5" />
                    👉 Tap Here: Mark Myself as READY!
                  </>
                )}
              </button>
            )}

            {/* ── PARTICIPANTS ROSTER ── */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5 text-blue-400" />
                  Connected Managers
                </h3>
                <span className="text-xs text-slate-500">{participants.length}/{tournament.max_participants} • Min 2 to start</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                {participants.map((p, idx) => {
                  const isMe = p.is_current_user || (currentParticipant && p.id === currentParticipant.id);
                  const isPlayerHost = p.user_id === tournament.created_by_user_id;
                  const custom = customizations[p.id] || (isMe ? myCustomization : null);
                  const pLogo = custom?.logo || '🦁';
                  const pKit = KIT_PRESETS.find(k => k.id === custom?.kitId) || KIT_PRESETS[0];
                  const pGround = HOME_GROUNDS.find(g => g.id === custom?.ground) || HOME_GROUNDS[0];

                  return (
                    <div
                      key={p.id || idx}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                        isMe
                          ? `${pKit.border} bg-amber-500/10 ring-1 ring-amber-500/20`
                          : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Custom Logo & Kit Swatch */}
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shadow-md border border-white/20 flex-shrink-0"
                          style={{ background: pKit.jerseyCss }}
                        >
                          {pLogo}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-black text-white text-sm truncate">{p.team_name}</h4>
                            {isMe && (
                              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-amber-500 text-slate-950 rounded">YOU</span>
                            )}
                            {isPlayerHost && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 bg-blue-500/20 text-blue-400 rounded border border-blue-500/30 flex items-center gap-0.5">
                                <Crown className="w-2.5 h-2.5" /> HOST
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-300 flex items-center gap-1 truncate mt-0.5">
                            <MapPin className="w-3 h-3 text-rose-400 flex-shrink-0" />
                            {pGround.name}
                          </p>
                          <span className="text-xs text-amber-400 font-mono font-bold">{p.purse_remaining || 1000} cr remaining</span>
                        </div>
                      </div>

                      <div className="flex-shrink-0">
                        {p.is_ready ? (
                          <span className="text-xs font-black text-emerald-400 bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-1 rounded-lg flex items-center gap-1">
                            <Check className="w-3 h-3" /> Ready
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-slate-500 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
                            Waiting
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Empty slots */}
                {Array.from({ length: Math.max(0, Math.min(2, tournament.max_participants) - participants.length) }).map((_, i) => (
                  <div key={`empty-${i}`} className="p-3.5 rounded-xl border-2 border-dashed border-slate-800 flex items-center gap-3 text-slate-600 min-h-[72px]">
                    <div className="w-10 h-10 rounded-xl border-2 border-dashed border-slate-700 flex items-center justify-center">
                      <UserPlus className="w-4 h-4 text-slate-700" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-600">Empty Slot</p>
                      <p className="text-xs text-slate-700">Waiting for manager...</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── HOST LAUNCH CONTROL ── */}
            {isHost && (
              <div className={`border rounded-2xl p-4 space-y-3 transition-all ${
                allReady
                  ? 'bg-gradient-to-r from-amber-950/50 to-slate-900 border-amber-500/50'
                  : 'bg-slate-950/40 border-slate-800'
              }`}>
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-amber-400 block">👑 You are the Host</span>
                    <span className="text-[11px] text-slate-400">
                      {participants.length < 2
                        ? 'Need at least 2 managers to launch the auction.'
                        : allReady
                        ? '🚀 Everyone is ready! Launch the auction now!'
                        : `Waiting for ${participants.length - readyCount} more player(s) to mark ready.`}
                    </span>
                  </div>
                </div>
                <button
                  disabled={startingAuction || participants.length < 2}
                  onClick={handleStartAuction}
                  className="w-full py-4 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:brightness-110 text-slate-950 font-black rounded-xl text-sm transition-all shadow-xl shadow-amber-500/25 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {startingAuction ? (
                    <>
                      <span className="w-5 h-5 border-2 border-slate-950/40 border-t-slate-950 rounded-full animate-spin" />
                      Launching...
                    </>
                  ) : (
                    <>
                      <Gavel className="w-5 h-5" />
                      🚀 Start Live Auction Now
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Non-host: waiting for host message */}
            {!isHost && currentParticipant && allReady && (
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-center space-y-1">
                <p className="text-sm font-bold text-amber-300 flex items-center justify-center gap-2">
                  <Sparkles className="w-4 h-4" /> All Ready!
                </p>
                <p className="text-xs text-slate-400">
                  Waiting for the host to launch the auction...
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          STAGE 2: LIVE AUCTION
      ══════════════════════════════════════════════ */}
      {tournament.status === 'AUCTION' && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 px-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse flex-shrink-0" />
            <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">Live Auction in Progress</span>
          </div>
          <CricketAuctionRoom
            tournament={tournament}
            currentParticipant={currentParticipant}
            allParticipants={participants}
            onLotConcluded={() => loadTournamentState()}
            onAuctionFinished={() => loadTournamentState()}
          />
        </div>
      )}

      {/* ══════════════════════════════════════════════
          STAGE 3: SQUAD SELECTION
      ══════════════════════════════════════════════ */}
      {tournament.status === 'SQUAD_SELECTION' && (
        <CricketSquadBuilder
          tournament={tournament}
          currentParticipant={currentParticipant}
          onStrategySubmitted={() => loadTournamentState()}
        />
      )}

      {/* ══════════════════════════════════════════════
          STAGE 4: LIVE MATCH
      ══════════════════════════════════════════════ */}
      {tournament.status === 'LIVE_MATCH' && (
        activeMatch ? (
          <CricketMatchCenter2D
            tournament={tournament}
            matchId={activeMatch.id}
            onMatchFinished={() => loadTournamentState()}
          />
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 sm:p-12 text-center space-y-4">
            <Activity className="w-10 h-10 text-amber-500 mx-auto animate-pulse" />
            <h3 className="text-lg font-bold text-white">Live Match in Progress</h3>
            <p className="text-xs text-slate-400">Match fixtures are generating. Refreshing in a moment...</p>
            <button
              onClick={() => loadTournamentState()}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition-all active:scale-95"
            >
              Refresh State
            </button>
          </div>
        )
      )}

      {/* ══════════════════════════════════════════════
          STAGE 5: COMPLETED
      ══════════════════════════════════════════════ */}
      {tournament.status === 'COMPLETED' && (
        <CricketStandings standings={standings} tournament={tournament} />
      )}

      {/* ── Fallback ── */}
      {!['WAITING', 'AUCTION', 'SQUAD_SELECTION', 'LIVE_MATCH', 'COMPLETED'].includes(tournament.status) && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center text-slate-400 space-y-3">
          <Sparkles className="w-8 h-8 text-amber-500 mx-auto" />
          <h3 className="text-base font-bold text-white">Tournament Status: {tournament.status}</h3>
          <p className="text-xs text-slate-400">Loading current phase of the tournament arena...</p>
        </div>
      )}

      {/* ── TEAM IDENTITY & STADIUM SETTINGS MODAL ── */}
      {currentParticipant && tournament && (
        <TeamSettingsModal
          tournamentId={tournament.id}
          roomCode={roomCode}
          participantId={currentParticipant.id}
          teamName={currentParticipant.team_name}
          currentKitId={myCustomization.kitId}
          currentLogo={myCustomization.logo}
          currentGroundId={myCustomization.ground}
          isOpen={showTeamCustomizer}
          onClose={() => setShowTeamCustomizer(false)}
          onSave={(data) => {
            setMyCustomization(data);
            setCustomizations((prev) => ({ ...prev, [currentParticipant.id]: data }));
          }}
        />
      )}
    </div>
  );
}
