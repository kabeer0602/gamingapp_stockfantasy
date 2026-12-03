'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Gavel,
  Coins,
  Clock,
  Shield,
  User,
  CheckCircle2,
  AlertTriangle,
  History,
  Zap,
  X,
  ChevronRight,
  ChevronDown,
  Star,
  Trophy,
  Layers,
  Activity,
  Volume2,
  VolumeX,
  Palette,
  Sparkles,
  MapPin,
  Users,
} from 'lucide-react';
import { getSocket } from '@/lib/socket';
import { CricketPlayerAvatar } from './CricketPlayerAvatar';
import {
  KIT_PRESETS,
  LOGO_PRESETS,
  HOME_GROUNDS,
  KitPreset,
  LogoPreset,
  HomeGround,
} from './CricketKitConfig';
import { TeamSettingsModal } from './TeamSettingsModal';

// Re-export for any existing consumers
export { KIT_PRESETS, LOGO_PRESETS, HOME_GROUNDS };

interface CricketAuctionRoomProps {
  tournament: any;
  currentParticipant: any;
  allParticipants?: any[];
  onLotConcluded?: () => void;
  onAuctionFinished?: () => void;
  teamKit?: { color: string; accent: string; logo: string };
}

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('finvest_token') : null;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

// ═══════════════════════════════════════════════════════════
// SOUND & SPEECH ENGINE (Web Audio API + SpeechSynthesis)
// Zero latency, zero external audio assets, works on all devices
// ═══════════════════════════════════════════════════════════
class AuctionSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public initAudio(): void {
    try {
      const ctx = this.getCtx();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
    } catch {}
  }

  private getCtx(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (m && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  private beep(freq: number, duration: number, type: OscillatorType = 'sine', gain = 0.3, start = 0) {
    if (this.muted) return;
    try {
      const ctx = this.getCtx();
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      osc.connect(vol);
      vol.connect(ctx.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      vol.gain.setValueAtTime(0, ctx.currentTime + start);
      vol.gain.linearRampToValueAtTime(gain, ctx.currentTime + start + 0.01);
      vol.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + duration);
    } catch {}
  }

  playBid() {
    this.beep(880, 0.12, 'sine', 0.25);
    this.beep(1100, 0.08, 'sine', 0.15, 0.1);
  }

  playOutbid() {
    this.beep(440, 0.1, 'sawtooth', 0.25);
    this.beep(380, 0.1, 'sawtooth', 0.25, 0.12);
    this.beep(320, 0.18, 'sawtooth', 0.25, 0.24);
  }

  playCountdownTick() {
    this.beep(700, 0.06, 'square', 0.12);
  }

  playUrgentAlert() {
    for (let i = 0; i < 4; i++) {
      this.beep(920, 0.08, 'square', 0.3, i * 0.12);
    }
  }

  playSold() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this.beep(n, 0.25, 'sine', 0.4, i * 0.16));
    this.beep(1047, 0.5, 'sine', 0.35, 0.7);
  }

  playUnsold() {
    this.beep(330, 0.3, 'sawtooth', 0.25);
    this.beep(262, 0.45, 'sawtooth', 0.2, 0.25);
  }

  playNewPlayer() {
    const notes = [523, 659, 784, 659, 1047];
    notes.forEach((n, i) => this.beep(n, 0.2, 'sine', 0.35, i * 0.12));
  }

  playGavel() {
    this.beep(160, 0.12, 'square', 0.5);
    this.beep(120, 0.28, 'square', 0.35, 0.1);
  }

  // Realistic Auctioneer Voice Announcer (Zero network latency)
  announce(text: string) {
    if (this.muted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.volume = 0.9;
      const voices = window.speechSynthesis.getVoices();
      const engVoice = voices.find((v) => v.lang.startsWith('en')) || voices[0];
      if (engVoice) utterance.voice = engVoice;
      window.speechSynthesis.speak(utterance);
    } catch {}
  }
}

const soundEngine = typeof window !== 'undefined' ? new AuctionSoundEngine() : null;

// ═══════════════════════════════════════════════════════════
// OUTBID POPUP / ALERT COMPONENT
// "Please bid otherwise it will be sold to other user!"
// ═══════════════════════════════════════════════════════════
function OutbidAlert({
  bidderName,
  bidAmount,
  playerName,
  timeLeft,
  onBid,
  minBid,
  purse,
  bidding,
  onDismiss,
}: {
  bidderName: string;
  bidAmount: number;
  playerName: string;
  timeLeft: number;
  onBid: (amt: number) => void;
  minBid: number;
  purse: number;
  bidding: boolean;
  onDismiss: () => void;
}) {
  const canAffordMin = purse >= minBid;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative bg-gradient-to-br from-rose-950 via-slate-900 to-slate-950 border-2 border-rose-500/80 rounded-3xl p-5 sm:p-8 max-w-md w-full shadow-2xl shadow-rose-500/30 text-center space-y-4 sm:space-y-5 overflow-hidden">
        {/* Glowing background halo */}
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-56 h-56 bg-rose-500/25 rounded-full blur-3xl pointer-events-none" />

        {/* Pulsing Alert Icon */}
        <div className="relative inline-block">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-rose-500/20 border-2 border-rose-500/70 flex items-center justify-center mx-auto animate-pulse">
            <Zap className="w-8 h-8 sm:w-10 sm:h-10 text-rose-400" />
          </div>
          <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center shadow-lg animate-bounce">
            !
          </div>
        </div>

        {/* Outbid Details */}
        <div className="space-y-1">
          <p className="text-[11px] sm:text-xs uppercase font-black text-rose-400 tracking-widest flex items-center justify-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            Action Required: You've Been Outbid!
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
            <span className="text-amber-400 font-extrabold">{bidderName}</span> has bid{' '}
            <span className="text-emerald-400 font-mono">{bidAmount}</span> cr
          </h2>
          <p className="text-sm text-slate-300">
            for <span className="font-bold text-white">{playerName}</span>
          </p>
        </div>

        {/* URGENT WARNING BANNER REQUIRED BY USER */}
        <div className="p-3 bg-amber-500/15 border border-amber-500/40 rounded-2xl text-left">
          <p className="text-xs sm:text-sm font-bold text-amber-300 leading-snug flex items-start gap-2">
            <span className="text-base leading-none">⚠️</span>
            <span>
              Please bid now! Otherwise, <strong className="text-white">{playerName}</strong> will be{' '}
              <span className="text-rose-400 font-extrabold uppercase">SOLD</span> to{' '}
              <strong className="text-white">{bidderName}</strong> in seconds!
            </span>
          </p>
        </div>

        {/* Live Countdown Timer Badge */}
        <div
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border font-mono font-black text-base sm:text-lg ${
            timeLeft <= 5
              ? 'bg-rose-500/30 border-rose-500/80 text-rose-300 animate-pulse'
              : 'bg-slate-800 border-slate-700 text-amber-400'
          }`}
        >
          <Clock className="w-5 h-5" />
          <span>{timeLeft}s remaining before gavel!</span>
        </div>

        {/* Primary Action Buttons */}
        <div className="space-y-2.5">
          {canAffordMin ? (
            <>
              {/* BIG QUICK BID CTA */}
              <button
                disabled={bidding || timeLeft === 0}
                onClick={() => onBid(minBid)}
                className="w-full py-4 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:brightness-110 text-slate-950 font-black text-base sm:text-lg rounded-2xl transition-all shadow-xl shadow-amber-500/30 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Gavel className="w-5 h-5" />
                {bidding ? 'Placing Bid...' : `BID ${minBid} CREDITS NOW! 🔥`}
              </button>

              {/* Quick Jump Options (+25, +50) */}
              <div className="grid grid-cols-2 gap-2">
                {[minBid + 15, minBid + 35].map((jumpAmt) => {
                  const canAffordJump = purse >= jumpAmt;
                  return (
                    <button
                      key={jumpAmt}
                      disabled={bidding || !canAffordJump || timeLeft === 0}
                      onClick={() => onBid(jumpAmt)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                        canAffordJump
                          ? 'bg-slate-800/80 hover:bg-slate-700 border-slate-700 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      Power Bid {jumpAmt} cr
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400">
                Purse Remaining:{' '}
                <span className="text-amber-400 font-mono font-bold">{purse} cr</span>
              </p>
            </>
          ) : (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs font-semibold">
              Insufficient credits to outbid! (You have {purse} cr remaining)
            </div>
          )}

          {/* Dismiss button */}
          <button
            onClick={onDismiss}
            className="text-xs text-slate-400 hover:text-slate-200 transition-colors pt-1 block mx-auto underline underline-offset-4"
          >
            Dismiss popup — I'll pass on this player
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// NEW PLAYER ANNOUNCEMENT OVERLAY
// Real IPL broadcast style with player stats, role & announcer
// ═══════════════════════════════════════════════════════════
function PlayerAnnouncementOverlay({
  player,
  lotNumber,
  onDone,
}: {
  player: any;
  lotNumber: number;
  onDone: () => void;
}) {
  const handleDismiss = useCallback(() => {
    try {
      soundEngine?.initAudio();
    } catch {}
    onDone();
  }, [onDone]);

  useEffect(() => {
    const t = setTimeout(handleDismiss, 3400);
    return () => clearTimeout(t);
  }, [handleDismiss]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDismiss]);

  const roleColors: Record<string, string> = {
    BATSMAN: 'text-blue-400 border-blue-500/60 bg-blue-500/15',
    BOWLER: 'text-purple-400 border-purple-500/60 bg-purple-500/15',
    ALL_ROUNDER: 'text-amber-400 border-amber-500/60 bg-amber-500/15',
    WICKET_KEEPER: 'text-emerald-400 border-emerald-500/60 bg-emerald-500/15',
  };
  const rStyle = roleColors[player?.role] || 'text-slate-400 border-slate-500/60 bg-slate-500/15';

  return (
    <div
      onClick={handleDismiss}
      role="button"
      tabIndex={0}
      aria-label="Tap anywhere to start bidding"
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-300 cursor-pointer select-none outline-none"
    >
      {/* Top right quick skip button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleDismiss();
        }}
        className="absolute top-4 right-4 z-10 px-3.5 py-1.5 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-slate-700/80 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 transition-all shadow-lg active:scale-95"
      >
        <span>Skip</span>
        <X className="w-3.5 h-3.5" />
      </button>

      <div className="text-center space-y-5 px-6 max-w-lg w-full animate-in zoom-in-95 duration-500">
        {/* Lot badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/50 text-amber-400 text-xs sm:text-sm font-black uppercase tracking-widest shadow-lg shadow-amber-500/20 animate-pulse">
          <Gavel className="w-4 h-4" />
          LOT #{lotNumber} — NOW ON AUCTION
        </div>

        {/* Player Avatar */}
        <div className="relative inline-block">
          <div className="w-32 h-32 sm:w-44 sm:h-44 mx-auto rounded-full border-4 border-amber-500/80 shadow-2xl shadow-amber-500/40 overflow-hidden bg-slate-800">
            <CricketPlayerAvatar
              name={player?.name || 'Player'}
              role={player?.role}
              country={player?.country}
              avatarUrl={player?.avatar_url}
              size="hero"
              pulse={true}
              showBadge={false}
            />
          </div>
          <div
            className={`absolute -bottom-2 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-xs font-black border whitespace-nowrap shadow-lg ${rStyle}`}
          >
            {(player?.role || 'CRICKETER').replace('_', ' ')}
          </div>
        </div>

        {/* Name and Style */}
        <div className="space-y-1">
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
            {player?.name}
          </h1>
          <p className="text-base text-slate-300 font-semibold">{player?.country}</p>
          <p className="text-xs text-slate-400">
            {[player?.batting_style, player?.bowling_style].filter(Boolean).join(' • ')}
          </p>
        </div>

        {/* Base price */}
        <div className="inline-flex items-center gap-3 bg-slate-900/90 border border-slate-700/80 rounded-2xl px-6 py-2.5 shadow-xl">
          <span className="text-slate-400 text-xs uppercase tracking-wider font-bold">
            Base Price:
          </span>
          <span className="text-2xl font-black text-amber-400 font-mono">
            {player?.base_price_credits || 50} cr
          </span>
        </div>

        {/* Interactive Tap Prompt */}
        <div className="pt-1">
          <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500/20 via-amber-400/25 to-amber-500/20 hover:from-amber-500/35 hover:to-amber-500/35 border border-amber-500/50 hover:border-amber-400 text-amber-300 hover:text-white text-xs sm:text-sm font-bold tracking-wide shadow-xl shadow-amber-500/10 transition-all active:scale-95 animate-pulse">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>Bidding arena is live • Tap anywhere to start</span>
            <ChevronRight className="w-4 h-4 text-amber-400" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// DRAMATIC SOLD / UNSOLD POPUP
// ═══════════════════════════════════════════════════════════
function LotResultPopup({
  result,
  onClose,
}: {
  result: {
    type: 'sold' | 'unsold';
    playerName: string;
    winnerTeam?: string;
    price?: number;
    isMyWin?: boolean;
  };
  onClose: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [onClose]);

  if (result.type === 'sold') {
    return (
      <div
        onClick={onClose}
        className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 cursor-pointer"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`relative overflow-hidden rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-4 border-2 shadow-2xl cursor-default ${
            result.isMyWin
              ? 'bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 border-emerald-500/80 shadow-emerald-500/30'
              : 'bg-gradient-to-br from-amber-950 via-slate-900 to-slate-950 border-amber-500/80 shadow-amber-500/30'
          }`}
        >
          <div className="relative">
            <div
              className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center text-4xl border-2 ${
                result.isMyWin
                  ? 'border-emerald-500/60 bg-emerald-500/20 shadow-lg shadow-emerald-500/20'
                  : 'border-amber-500/60 bg-amber-500/20 shadow-lg shadow-amber-500/20'
              }`}
            >
              {result.isMyWin ? '🏆' : '🔨'}
            </div>
          </div>

          <div>
            <p
              className={`text-xs uppercase font-black tracking-widest mb-1 ${
                result.isMyWin ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {result.isMyWin ? '🎉 PLAYER ACQUIRED!' : '⚡ SOLD UNDER THE GAVEL!'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
              {result.playerName}
            </h2>
          </div>

          <div className="bg-slate-900/80 border border-slate-700/80 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="text-slate-400">Winning Franchise</span>
              <span className="font-black text-white">{result.winnerTeam}</span>
            </div>
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="text-slate-400">Final Sale Price</span>
              <span className="font-black text-amber-400 font-mono text-xl sm:text-2xl">
                {result.price} cr
              </span>
            </div>
          </div>

          {result.isMyWin && (
            <div className="p-3 bg-emerald-500/20 border border-emerald-500/50 rounded-xl text-emerald-300 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5">
              <span>🏏</span>
              <span>Added to your squad roster!</span>
            </div>
          )}

          <button
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-white transition-colors block mx-auto pt-1 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200 cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 border-2 border-slate-600/60 rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center space-y-4 shadow-2xl cursor-default"
      >
        <div className="w-16 h-16 mx-auto rounded-full bg-slate-700/50 border border-slate-600 flex items-center justify-center text-3xl">
          😔
        </div>
        <div>
          <p className="text-xs uppercase font-black tracking-widest text-slate-400 mb-1">
            GAVEL FALLS — UNSOLD
          </p>
          <h2 className="text-2xl font-black text-white">{result.playerName}</h2>
          <p className="text-xs text-slate-400 mt-1">No qualifying bids received this round</p>
        </div>
        <button
          onClick={onClose}
          className="text-xs text-slate-400 hover:text-white transition-colors block mx-auto cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// SQUAD & PURSE SIDEBAR
// Shows "My Squad" AND "All Opponent Teams & Purses"
// ═══════════════════════════════════════════════════════════
function SquadSidebar({
  squad,
  purse,
  teamName,
  kitPreset,
  logo,
  ground,
  allParticipants = [],
  currentParticipantId,
  tournamentId,
  onOpenTeamSettings,
  onClose,
}: {
  squad: any[];
  purse: number;
  teamName: string;
  kitPreset: KitPreset;
  logo: string;
  ground: string;
  allParticipants?: any[];
  currentParticipantId?: number;
  tournamentId: number;
  onOpenTeamSettings: () => void;
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'my' | 'opponents'>('my');
  const spent = 1000 - purse;
  const groundInfo = HOME_GROUNDS.find((g) => g.id === ground) || HOME_GROUNDS[0];

  const roleOrder = ['WICKET_KEEPER', 'BATSMAN', 'ALL_ROUNDER', 'BOWLER'];
  const sortedSquad = [...squad].sort(
    (a, b) => roleOrder.indexOf(a.player?.role) - roleOrder.indexOf(b.player?.role)
  );

  return (
    <div className="fixed inset-0 z-[110] flex justify-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-slate-900 border-l border-slate-700/80 flex flex-col h-full overflow-hidden shadow-2xl animate-in slide-in-from-right duration-300">
        {/* ── HEADER BANNER ── */}
        <div className={`p-4 border-b border-slate-800 bg-gradient-to-r ${kitPreset.bg}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-3xl">{logo}</span>
              <div>
                <h3 className="font-black text-white text-base leading-tight">{teamName}</h3>
                <p className="text-[11px] text-slate-300 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-rose-400" />
                  {groundInfo.name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={onOpenTeamSettings}
                className="p-2 rounded-xl bg-slate-900/60 hover:bg-slate-800 text-amber-400 transition-colors"
                title="Change Kit / Stadium"
              >
                <Palette className="w-4 h-4" />
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-900/60 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-900/70 border border-white/5 rounded-xl p-2">
              <p className="text-[9px] uppercase font-bold text-slate-400">Purse Left</p>
              <p className="text-base font-black text-amber-400 font-mono">{purse} cr</p>
            </div>
            <div className="bg-slate-900/70 border border-white/5 rounded-xl p-2">
              <p className="text-[9px] uppercase font-bold text-slate-400">Total Spent</p>
              <p className="text-base font-black text-rose-400 font-mono">{spent} cr</p>
            </div>
            <div className="bg-slate-900/70 border border-white/5 rounded-xl p-2">
              <p className="text-[9px] uppercase font-bold text-slate-400">Squad Size</p>
              <p className="text-base font-black text-white">
                {squad.length}
                <span className="text-xs text-slate-400">/15</span>
              </p>
            </div>
          </div>

          {/* Budget progress bar */}
          <div className="mt-2.5">
            <div className="flex justify-between text-[10px] text-slate-300 mb-1">
              <span>Budget Used: {Math.round((spent / 1000) * 100)}%</span>
              <span className="font-mono">{purse} cr available</span>
            </div>
            <div className="w-full h-1.5 bg-slate-950/60 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (spent / 1000) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* ── TABS: MY SQUAD vs ALL TEAMS ── */}
        <div className="flex border-b border-slate-800 bg-slate-950/50 px-3 pt-2 gap-2 text-xs font-bold">
          <button
            onClick={() => setActiveTab('my')}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-all ${
              activeTab === 'my'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            My Squad ({squad.length})
          </button>
          <button
            onClick={() => setActiveTab('opponents')}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-all ${
              activeTab === 'opponents'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            All Teams & Purses ({allParticipants.length || 2})
          </button>
        </div>

        {/* ── TAB CONTENT ── */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {activeTab === 'my' ? (
            /* MY SQUAD LIST */
            squad.length === 0 ? (
              <div className="text-center py-16 space-y-3">
                <div className="text-5xl">🏏</div>
                <h4 className="text-base font-bold text-white">No Players Acquired Yet</h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  Win auction lots to build your dream squad! Keep an eye on player roles to fulfill
                  squad minimums.
                </p>
              </div>
            ) : (
              sortedSquad.map((item, idx) => {
                const p = item.player || item;
                const roleTag: Record<string, string> = {
                  BATSMAN: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
                  BOWLER: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
                  ALL_ROUNDER: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
                  WICKET_KEEPER: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
                };
                return (
                  <div
                    key={idx}
                    className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3 flex items-center gap-3 hover:bg-slate-800/90 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-700 flex-shrink-0">
                      <CricketPlayerAvatar
                        name={p.name || 'P'}
                        role={p.role}
                        country={p.country}
                        avatarUrl={p.avatar_url}
                        size="sm"
                        showBadge={false}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-white truncate">{p.name}</p>
                        <span className="text-xs font-mono font-bold text-amber-400 flex-shrink-0 ml-2">
                          {item.purchase_price_credits || item.bid_amount_credits || p.base_price_credits || '—'} cr
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.5 rounded border uppercase ${
                            roleTag[p.role] || 'text-slate-400 bg-slate-800'
                          }`}
                        >
                          {(p.role || '').replace('_', ' ')}
                        </span>
                        <span className="text-[10px] text-slate-400">{p.country}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )
          ) : (
            /* ALL OPPONENT TEAMS & REMAINING PURSES */
            <div className="space-y-2.5">
              <p className="text-[11px] text-slate-400">
                Track all competing managers' remaining budgets to strategize your outbids!
              </p>
              {allParticipants.map((part: any, pIdx: number) => {
                const isMe = part.id === currentParticipantId;
                const partSpent = 1000 - (part.purse_remaining || 1000);
                return (
                  <div
                    key={part.id || pIdx}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isMe
                        ? 'bg-amber-500/10 border-amber-500/40 ring-1 ring-amber-500/20'
                        : 'bg-slate-800/60 border-slate-700/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm ${
                            isMe ? 'bg-amber-500 text-slate-950' : 'bg-slate-700 text-white'
                          }`}
                        >
                          {(part.team_name || 'T')[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h5 className="font-bold text-white text-xs truncate">
                              {part.team_name}
                            </h5>
                            {isMe && (
                              <span className="text-[8px] font-black uppercase px-1 py-0.2 bg-amber-500 text-slate-950 rounded">
                                YOU
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400">{part.user_name || 'Manager'}</p>
                        </div>
                      </div>

                      {/* Purse display */}
                      <div className="text-right">
                        <p className="text-sm font-black text-amber-400 font-mono">
                          {part.purse_remaining || 1000} cr
                        </p>
                        <p className="text-[9px] text-slate-400">
                          Spent: <span className="text-rose-400 font-mono">{partSpent} cr</span>
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── REQUIREMENTS CHECKER (BOTTOM) ── */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/80">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1.5">
            Squad Requirements Tracker
          </p>
          <div className="grid grid-cols-4 gap-1.5 text-center text-[9px]">
            {[
              {
                role: 'WK',
                count: squad.filter((s) => (s.player?.role || s.role) === 'WICKET_KEEPER').length,
                min: 1,
              },
              {
                role: 'BAT',
                count: squad.filter((s) => (s.player?.role || s.role) === 'BATSMAN').length,
                min: 4,
              },
              {
                role: 'AR',
                count: squad.filter((s) => (s.player?.role || s.role) === 'ALL_ROUNDER').length,
                min: 2,
              },
              {
                role: 'BWL',
                count: squad.filter((s) => (s.player?.role || s.role) === 'BOWLER').length,
                min: 4,
              },
            ].map(({ role, count, min }) => (
              <div
                key={role}
                className={`rounded-xl p-2 border ${
                  count >= min
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300'
                }`}
              >
                <p className={`font-black text-sm ${count >= min ? 'text-emerald-400' : 'text-slate-200'}`}>
                  {count}
                </p>
                <p className={count >= min ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                  {role} (min {min})
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// MAIN AUCTION ROOM COMPONENT
// ═══════════════════════════════════════════════════════════
export function CricketAuctionRoom({
  tournament,
  currentParticipant,
  allParticipants = [],
  onLotConcluded,
  onAuctionFinished,
  teamKit,
}: CricketAuctionRoomProps) {
  const [currentLot, setCurrentLot] = useState<any>(null);
  const currentLotRef = useRef<any>(null);
  const [timeLeft, setTimeLeft] = useState<number>(15);
  const [maxTime, setMaxTime] = useState<number>(15);
  const [bidHistory, setBidHistory] = useState<any[]>([]);
  const [purse, setPurse] = useState<number>(currentParticipant?.purse_remaining || 1000);
  const [squad, setSquad] = useState<any[]>([]);
  const [bidding, setBidding] = useState(false);
  const [customBid, setCustomBid] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(
    null
  );
  const [wasExtended, setWasExtended] = useState(false);
  const [pulseBid, setPulseBid] = useState(false);

  // UI State
  const [muted, setMuted] = useState(false);
  const [showSquad, setShowSquad] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const [announcedLotId, setAnnouncedLotId] = useState<number | null>(null);
  const [showTeamSettings, setShowTeamSettings] = useState(false);

  const [outbidAlert, setOutbidAlert] = useState<null | {
    bidderName: string;
    bidAmount: number;
    playerName: string;
  }>(null);

  const [lotResult, setLotResult] = useState<null | {
    type: 'sold' | 'unsold';
    playerName: string;
    winnerTeam?: string;
    price?: number;
    isMyWin?: boolean;
  }>(null);

  // Team customization (from localStorage)
  const storageKey = `cricket_team_${tournament.id}_${currentParticipant?.id}`;
  const [myKit, setMyKit] = useState<KitPreset>(KIT_PRESETS[0]);
  const [myLogo, setMyLogo] = useState('🦁');
  const [myGround, setMyGround] = useState('wankhede');

  // Keep currentLotRef in sync to eliminate stale closures in socket handlers
  useEffect(() => {
    currentLotRef.current = currentLot;
  }, [currentLot]);

  // Load team settings on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const { kitId, logo, ground } = JSON.parse(saved);
        const kit = KIT_PRESETS.find((k) => k.id === kitId);
        if (kit) setMyKit(kit);
        if (logo) setMyLogo(logo);
        if (ground) setMyGround(ground);
      }
    } catch {}
  }, [storageKey]);

  useEffect(() => {
    soundEngine?.setMuted(muted);
  }, [muted]);

  async function loadActiveLot() {
    try {
      const res = await fetch(`/api/cricket/tournaments/${tournament.id}/auction/lot`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const json = await res.json();
      if (json.success && json.data) {
        setCurrentLot(json.data);
        if (json.data.timer_seconds_remaining !== undefined) {
          setTimeLeft(json.data.timer_seconds_remaining);
        }
        if (json.data.bid_timer_seconds) {
          setMaxTime(json.data.bid_timer_seconds);
        }
        if (json.data.bid_history) {
          setBidHistory(json.data.bid_history);
        }
      }
    } catch {}
  }

  async function loadSquad() {
    if (!currentParticipant?.id) return;
    try {
      const res = await fetch(
        `/api/cricket/tournaments/${tournament.id}/participants/${currentParticipant.id}/squad`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );
      const json = await res.json();
      if (json.success) setSquad(json.data || []);
    } catch {}
  }

  // Socket setup
  useEffect(() => {
    loadActiveLot();
    loadSquad();

    const socket = getSocket();
    socket.emit('cricket:join_tournament', tournament.room_code);

    // New Bid broadcast
    socket.on('cricket:new_bid', (data: any) => {
      if (data.tournamentId !== tournament.id) return;

      const isMyBid = data.bidderParticipantId === currentParticipant?.id;
      const lotPlayerName =
        data.playerName || currentLotRef.current?.player?.name || 'Current Player';

      setCurrentLot((prev: any) => {
        if (!prev || prev.id !== data.lotId) return prev;
        return {
          ...prev,
          current_bid_credits: data.bidAmount,
          current_bidder_team_name: data.bidderTeamName,
          current_bidder_participant_id: data.bidderParticipantId,
          bid_count: (prev.bid_count || 0) + 1,
        };
      });

      if (data.wasExtended) {
        setTimeLeft(6);
        setWasExtended(true);
        setTimeout(() => setWasExtended(false), 3000);
        soundEngine?.playUrgentAlert();
      } else {
        soundEngine?.playBid();
      }

      setBidHistory((prev) => [
        {
          id: Date.now(),
          team_name: data.bidderTeamName,
          bid_amount_credits: data.bidAmount,
          created_at: new Date().toISOString(),
          is_mine: isMyBid,
        },
        ...prev,
      ]);

      setPulseBid(true);
      setTimeout(() => setPulseBid(false), 800);

      // Trigger Outbid Popup and Audio if bid is NOT mine
      if (!isMyBid) {
        soundEngine?.playOutbid();
        soundEngine?.announce(`Outbid! ${data.bidderTeamName} bids ${data.bidAmount} credits.`);
        setOutbidAlert({
          bidderName: data.bidderTeamName,
          bidAmount: data.bidAmount,
          playerName: lotPlayerName,
        });
      } else {
        setOutbidAlert(null);
      }
    });

    // Lot Changed / Next Player
    socket.on('cricket:lot_changed', (data: any) => {
      if (data.tournamentId !== tournament.id || !data.lot) return;
      setCurrentLot(data.lot);
      setTimeLeft(data.lot.timer_seconds_remaining || 15);
      setMaxTime(data.lot.bid_timer_seconds || 15);
      setBidHistory([]);
      setOutbidAlert(null);
      setLotResult(null);
      loadSquad();
      if (onLotConcluded) onLotConcluded();

      // Show player announcement overlay & announce via voice
      if (data.lot.id !== announcedLotId) {
        setAnnouncedLotId(data.lot.id);
        setShowAnnouncement(true);
        soundEngine?.playNewPlayer();
        const p = data.lot.player;
        if (p) {
          const roleText = (p.role || '').replace('_', ' ');
          soundEngine?.announce(
            `Lot number ${data.lot.lot_number || 1}. ${p.name}. ${roleText} from ${
              p.country || 'India'
            }. Base price ${p.base_price_credits || 50} credits.`
          );
        }
      }
    });

    // Lot Sold
    socket.on('cricket:lot_sold', (data: any) => {
      if (data.tournamentId !== tournament.id) return;
      const isMyWin = data.winnerParticipantId === currentParticipant?.id;
      setOutbidAlert(null);
      setLotResult({
        type: 'sold',
        playerName: data.playerName || 'Player',
        winnerTeam: data.winnerTeamName,
        price: data.soldPrice,
        isMyWin,
      });

      if (isMyWin) {
        setPurse(data.remainingPurse);
        loadSquad();
        soundEngine?.playSold();
        soundEngine?.announce(
          `Congratulations! You have acquired ${data.playerName} for ${data.soldPrice} credits!`
        );
      } else {
        soundEngine?.playGavel();
        soundEngine?.announce(
          `Sold! ${data.playerName} is sold to ${data.winnerTeamName} for ${data.soldPrice} credits.`
        );
      }
    });

    // Lot Unsold
    socket.on('cricket:lot_unsold', (data: any) => {
      if (data.tournamentId !== tournament.id) return;
      setOutbidAlert(null);
      setLotResult({
        type: 'unsold',
        playerName: data.playerName || 'Player',
      });
      soundEngine?.playUnsold();
      soundEngine?.announce(`Unsold! ${data.playerName} goes unsold.`);
    });

    // Tournament Concluded
    socket.on('cricket:auction_concluded', (data: any) => {
      if (data.tournamentId === tournament.id && onAuctionFinished) {
        onAuctionFinished();
      }
    });

    return () => {
      socket.emit('cricket:leave_tournament', tournament.room_code);
      socket.off('cricket:new_bid');
      socket.off('cricket:lot_changed');
      socket.off('cricket:lot_sold');
      socket.off('cricket:lot_unsold');
      socket.off('cricket:auction_concluded');
    };
  }, [tournament.id, tournament.room_code, currentParticipant?.id, announcedLotId]);

  // Local Countdown Tick & Sound Effect
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 1);
        if (next <= 5 && next > 0) {
          soundEngine?.playCountdownTick();
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft > 0 ? Math.ceil(timeLeft) : 0]);

  // Place Bid Handler
  async function handlePlaceBid(amount: number) {
    if (!currentLot || bidding) return;

    if (amount > purse) {
      setFeedbackMsg({
        text: `Insufficient purse! You have ${purse} cr remaining.`,
        type: 'error',
      });
      soundEngine?.playUnsold();
      return;
    }

    setBidding(true);
    setFeedbackMsg(null);

    try {
      const res = await fetch(`/api/cricket/tournaments/${tournament.id}/auction/bid`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ lotId: currentLot.id, bidAmount: amount }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedbackMsg({
          text: json.message || 'Bid rejected by auctioneer',
          type: 'error',
        });
        soundEngine?.playUnsold();
      } else {
        setFeedbackMsg({
          text: `✅ Bid of ${amount} cr successfully placed!`,
          type: 'success',
        });
        setCustomBid('');
        setOutbidAlert(null);
        setTimeout(() => setFeedbackMsg(null), 2500);
      }
    } catch {
      setFeedbackMsg({ text: 'Network connection error', type: 'error' });
    } finally {
      setBidding(false);
    }
  }

  const currentBid = currentLot?.current_bid_credits || currentLot?.base_price_credits || 50;
  const minNextBid =
    (currentLot?.bid_count || 0) === 0
      ? currentLot?.base_price_credits || 50
      : currentBid + 10;
  const isHighestBidder = currentLot?.current_bidder_participant_id === currentParticipant?.id;
  const player = currentLot?.player;
  const form = player?.form;
  const timerCritical = timeLeft <= 5;
  const timerPct = maxTime > 0 ? (timeLeft / maxTime) * 100 : 100;

  const roleStyleMap: Record<string, { bg: string; text: string; border: string }> = {
    BATSMAN: { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/40' },
    BOWLER: { bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/40' },
    ALL_ROUNDER: { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/40' },
    WICKET_KEEPER: {
      bg: 'bg-emerald-500/15',
      text: 'text-emerald-400',
      border: 'border-emerald-500/40',
    },
  };
  const rStyle = roleStyleMap[player?.role] || {
    bg: 'bg-slate-500/15',
    text: 'text-slate-400',
    border: 'border-slate-500/40',
  };

  return (
    <>
      {/* ── MODALS & OVERLAYS ── */}
      {showAnnouncement && currentLot?.player && (
        <PlayerAnnouncementOverlay
          player={currentLot.player}
          lotNumber={currentLot.lot_number || 1}
          onDone={() => setShowAnnouncement(false)}
        />
      )}

      {lotResult && <LotResultPopup result={lotResult} onClose={() => setLotResult(null)} />}

      {outbidAlert && !showAnnouncement && !lotResult && (
        <OutbidAlert
          bidderName={outbidAlert.bidderName}
          bidAmount={outbidAlert.bidAmount}
          playerName={outbidAlert.playerName}
          timeLeft={timeLeft}
          onBid={handlePlaceBid}
          minBid={minNextBid}
          purse={purse}
          bidding={bidding}
          onDismiss={() => setOutbidAlert(null)}
        />
      )}

      {showSquad && (
        <SquadSidebar
          squad={squad}
          purse={purse}
          teamName={currentParticipant?.team_name || 'My Franchise'}
          kitPreset={myKit}
          logo={myLogo}
          ground={myGround}
          allParticipants={allParticipants}
          currentParticipantId={currentParticipant?.id}
          tournamentId={tournament.id}
          onOpenTeamSettings={() => setShowTeamSettings(true)}
          onClose={() => setShowSquad(false)}
        />
      )}

      <TeamSettingsModal
        tournamentId={tournament.id}
        roomCode={tournament.room_code}
        participantId={currentParticipant?.id}
        teamName={currentParticipant?.team_name || 'My Franchise'}
        currentKitId={myKit.id}
        currentLogo={myLogo}
        currentGroundId={myGround}
        isOpen={showTeamSettings}
        onClose={() => setShowTeamSettings(false)}
        onSave={(data) => {
          const kit = KIT_PRESETS.find((k) => k.id === data.kitId);
          if (kit) setMyKit(kit);
          if (data.logo) setMyLogo(data.logo);
          if (data.ground) setMyGround(data.ground);
        }}
      />

      {/* ── MAIN AUCTION ROOM CONTAINER ── */}
      <div className="space-y-2 sm:space-y-3">
        {/* ═══ TOP CONTROL BAR ═══ */}
        <div className="flex items-center justify-between gap-2 bg-slate-900/95 border border-slate-800 rounded-2xl px-3 py-2.5">
          {/* Lot info */}
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1.5 flex-shrink-0">
              <Gavel className="w-3.5 h-3.5" />
              LOT #{currentLot?.lot_number || '—'}
            </span>
            {player && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border hidden sm:inline ${rStyle.bg} ${rStyle.text} ${rStyle.border}`}
              >
                {(player.role || '').replace('_', ' ')}
              </span>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5">
            {/* Anti-snipe notice */}
            {wasExtended && (
              <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                <Zap className="w-3 h-3" />
                +6s Anti-Snipe
              </span>
            )}

            {/* Team Kit & Stadium Settings button */}
            <button
              onClick={() => setShowTeamSettings(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold transition-colors"
              title="Change Kit & Stadium"
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kit & Stadium</span>
            </button>

            {/* Mute Toggle */}
            <button
              onClick={() => setMuted((m) => !m)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>

            {/* Squad & Opponents button */}
            <button
              onClick={() => setShowSquad(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Squads & Purses</span>
              <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-black flex items-center justify-center">
                {squad.length}
              </span>
            </button>
          </div>
        </div>

        {/* ═══ HUD: Purse + Timer + Squad ═══ */}
        <div className="grid grid-cols-3 gap-2">
          {/* Purse */}
          <div
            className={`rounded-xl border p-2.5 sm:p-3.5 ${myKit.border} bg-gradient-to-br from-slate-900 to-slate-950`}
          >
            <div className="flex items-center gap-1.5 mb-0.5">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[9px] uppercase font-bold text-slate-400">Purse Left</span>
            </div>
            <p className="text-lg sm:text-2xl font-black text-amber-400 font-mono leading-none">
              {purse.toLocaleString()}
            </p>
            <div className="w-full bg-slate-800 h-1 rounded-full mt-1.5 overflow-hidden">
              <div
                className="bg-amber-500 h-full rounded-full transition-all"
                style={{ width: `${(purse / 1000) * 100}%` }}
              />
            </div>
          </div>

          {/* Timer Ring */}
          <div
            className={`rounded-xl border p-2.5 sm:p-3.5 flex flex-col items-center justify-center transition-all ${
              timerCritical
                ? 'bg-rose-500/15 border-rose-500/50 animate-pulse'
                : 'bg-slate-900 border-slate-700'
            }`}
          >
            <div className="relative w-12 h-12 sm:w-14 sm:h-14">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 48 48">
                <circle cx="24" cy="24" r="20" fill="none" stroke="#1e293b" strokeWidth="4" />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke={timerCritical ? '#f43f5e' : '#f59e0b'}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 20}`}
                  strokeDashoffset={`${2 * Math.PI * 20 * (1 - timerPct / 100)}`}
                  style={{ transition: 'stroke-dashoffset 0.9s linear' }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span
                  className={`font-black font-mono text-sm ${
                    timerCritical ? 'text-rose-400' : 'text-amber-400'
                  }`}
                >
                  {timeLeft}s
                </span>
              </div>
            </div>
            <span className="text-[9px] text-slate-400 font-bold mt-0.5">COUNTDOWN</span>
          </div>

          {/* Squad Roster quick card */}
          <div
            className="rounded-xl border border-blue-500/30 bg-gradient-to-br from-slate-900 to-slate-950 p-2.5 sm:p-3.5 cursor-pointer hover:border-blue-500/50 transition-colors"
            onClick={() => setShowSquad(true)}
          >
            <div className="flex items-center gap-1.5 mb-0.5">
              <User className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-[9px] uppercase font-bold text-slate-400">My Squad</span>
            </div>
            <p className="text-lg sm:text-2xl font-black text-white leading-none">
              {squad.length}
              <span className="text-xs text-slate-500 font-normal">/15</span>
            </p>
            <p className="text-[9px] text-blue-400 font-semibold mt-0.5">View all squads →</p>
          </div>
        </div>

        {/* ═══ MAIN AUCTION ARENA ═══ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-3">
          {/* ── LEFT: Player Card ── */}
          <div className="lg:col-span-7">
            <div
              className={`relative overflow-hidden rounded-2xl sm:rounded-3xl border shadow-2xl transition-all duration-300 ${
                isHighestBidder
                  ? 'bg-gradient-to-br from-amber-950/60 via-slate-900 to-slate-950 border-amber-500/70 shadow-amber-500/15'
                  : 'bg-gradient-to-br from-slate-900 via-slate-900/90 to-slate-950 border-slate-800'
              } ${pulseBid ? 'scale-[1.005]' : ''}`}
            >
              {/* Player photo + summary */}
              <div className="flex items-start gap-3 p-4 pb-3">
                <div className="relative flex-shrink-0">
                  <div
                    className={`w-24 h-24 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border-2 ${
                      isHighestBidder
                        ? 'border-amber-500/60 shadow-lg shadow-amber-500/20'
                        : 'border-slate-700'
                    }`}
                  >
                    <CricketPlayerAvatar
                      name={player?.name || 'Player'}
                      role={player?.role}
                      country={player?.country}
                      avatarUrl={player?.avatar_url}
                      size="hero"
                      pulse={pulseBid}
                      showBadge={false}
                    />
                  </div>
                  <div
                    className={`absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] font-black border whitespace-nowrap ${rStyle.bg} ${rStyle.text} ${rStyle.border}`}
                  >
                    {(player?.role || 'CRICKETER').replace('_', ' ')}
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-tight truncate">
                      {player?.name || 'Nominated Player'}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {player?.country} •{' '}
                      {[player?.batting_style, player?.bowling_style].filter(Boolean).join(' / ')}
                    </p>
                  </div>

                  {/* Price Chips */}
                  <div className="flex flex-wrap gap-2">
                    <div className="bg-slate-800/80 border border-slate-700 rounded-lg px-2.5 py-1">
                      <p className="text-[9px] uppercase font-bold text-slate-400 leading-none">
                        Base Price
                      </p>
                      <p className="text-sm font-black text-slate-200 font-mono">
                        {player?.base_price_credits || 50} cr
                      </p>
                    </div>

                    <div
                      className={`border rounded-lg px-2.5 py-1 transition-all ${
                        (currentLot?.bid_count || 0) > 0
                          ? 'bg-emerald-500/10 border-emerald-500/30'
                          : 'bg-slate-800/50 border-slate-700'
                      }`}
                    >
                      <p className="text-[9px] uppercase font-bold text-emerald-400 leading-none">
                        Current Bid
                      </p>
                      <p className="text-sm font-black text-emerald-400 font-mono">
                        {currentBid} cr
                      </p>
                    </div>

                    {currentLot?.current_bidder_team_name && (
                      <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1">
                        <p className="text-[9px] uppercase font-bold text-amber-400 leading-none">
                          Leader
                        </p>
                        <p className="text-xs font-bold text-amber-300 max-w-[90px] truncate">
                          {currentLot.current_bidder_team_name}
                        </p>
                      </div>
                    )}
                  </div>

                  {isHighestBidder && (
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-1 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      You Hold Highest Bid! 🏆
                    </div>
                  )}
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-4 gap-1.5 px-4 pb-3">
                {[
                  {
                    label: 'Rating',
                    value: `${form?.recent_form_rating || 7.5}/10`,
                    color: 'text-emerald-400',
                  },
                  { label: 'Runs L5', value: form?.runs_last_5 ?? 120, color: 'text-blue-400' },
                  { label: 'SR', value: form?.batting_strike_rate ?? 145, color: 'text-amber-400' },
                  { label: 'Wkts L5', value: form?.wickets_last_5 ?? 3, color: 'text-purple-400' },
                ].map(({ label, value, color }) => (
                  <div
                    key={label}
                    className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-2 text-center"
                  >
                    <p className="text-[9px] uppercase font-bold text-slate-400 leading-none">
                      {label}
                    </p>
                    <p className={`text-sm font-black ${color} leading-tight mt-0.5`}>{value}</p>
                  </div>
                ))}
              </div>

              {/* Skill Bars */}
              <div className="bg-slate-950/60 border-t border-slate-800 px-4 py-3">
                <div className="grid grid-cols-3 gap-x-4 gap-y-1.5">
                  {[
                    { label: 'Batting', val: player?.batting_skill || 75, color: 'bg-blue-500' },
                    { label: 'Bowling', val: player?.bowling_skill || 50, color: 'bg-purple-500' },
                    { label: 'Fielding', val: player?.fielding_skill || 75, color: 'bg-amber-500' },
                  ].map(({ label, val, color }) => (
                    <div key={label}>
                      <div className="flex justify-between text-[9px] mb-0.5">
                        <span className="text-slate-400">{label}</span>
                        <span className="text-slate-300 font-mono">{val}</span>
                      </div>
                      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`${color} h-full rounded-full`}
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bid History (Desktop) */}
            <div className="mt-2 bg-slate-900/80 border border-slate-800 rounded-xl p-3 hidden lg:block">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <History className="w-3 h-3" /> Bid History
              </h4>
              <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                {bidHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 italic text-center py-2">No bids yet</p>
                ) : (
                  bidHistory.map((b, idx) => (
                    <div
                      key={b.id || idx}
                      className={`flex items-center justify-between text-xs py-1 px-2 rounded-lg ${
                        b.is_mine
                          ? 'bg-amber-500/10 border border-amber-500/20'
                          : 'bg-slate-950/40 border border-slate-800/60'
                      }`}
                    >
                      <span
                        className={`font-semibold ${b.is_mine ? 'text-amber-300' : 'text-slate-300'}`}
                      >
                        {b.team_name}
                      </span>
                      <span className="font-mono font-bold text-amber-400">
                        +{b.bid_amount_credits} cr
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* ── RIGHT: Bidding Console ── */}
          <div className="lg:col-span-5 space-y-2.5">
            {/* Current Bid Display */}
            <div
              className={`rounded-2xl border p-4 shadow-xl ${
                isHighestBidder
                  ? 'bg-gradient-to-br from-emerald-950/50 to-slate-900 border-emerald-500/40'
                  : 'bg-slate-900/90 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Highest Bid
                </span>
                {isHighestBidder ? (
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> You Lead!
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400">
                    {currentLot?.bid_count || 0} bids placed
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-4xl sm:text-5xl font-black text-amber-400 font-mono tracking-tight">
                  {currentBid.toLocaleString()}
                </span>
                <span className="text-sm text-slate-400 font-semibold">credits</span>
              </div>

              <div className="flex items-center gap-2 bg-slate-950/60 border border-slate-800 rounded-xl p-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center text-xs font-black flex-shrink-0">
                  {currentLot?.current_bidder_team_name?.[0] || '🏏'}
                </div>
                <div className="min-w-0">
                  <span className="text-[9px] text-slate-500 block">Leading Franchise</span>
                  <span className="text-xs font-bold text-white truncate block">
                    {currentLot?.current_bidder_team_name || 'No bids placed yet'}
                  </span>
                </div>
              </div>
            </div>

            {/* Notification / Feedback Toast */}
            {feedbackMsg && (
              <div
                className={`text-xs px-3 py-2.5 rounded-xl border flex items-center gap-2 animate-in fade-in ${
                  feedbackMsg.type === 'success'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                }`}
              >
                {feedbackMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{feedbackMsg.text}</span>
              </div>
            )}

            {/* ══ BID ACTION PANEL ══ */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-700/80 rounded-2xl p-4 space-y-3 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Gavel className="w-3.5 h-3.5 text-amber-400" />
                  Place Your Bid
                </span>
                <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full font-mono">
                  Min Next: {minNextBid} cr
                </span>
              </div>

              {isHighestBidder && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                  You're currently winning! Wait for opponents to bid.
                </div>
              )}

              {/* Quick Increment Buttons */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { inc: 10, label: '+10' },
                  { inc: 25, label: '+25' },
                  { inc: 50, label: '+50' },
                ].map(({ inc, label }) => {
                  const target =
                    (currentLot?.bid_count || 0) === 0
                      ? currentLot?.base_price_credits || 50
                      : currentBid + inc;
                  const canAfford = purse >= target;
                  const disabled =
                    bidding ||
                    isHighestBidder ||
                    !canAfford ||
                    !currentParticipant ||
                    timeLeft === 0;

                  return (
                    <button
                      key={inc}
                      disabled={disabled}
                      onClick={() => handlePlaceBid(target)}
                      className={`py-3.5 rounded-xl border font-bold text-sm transition-all flex flex-col items-center active:scale-95 select-none ${
                        disabled
                          ? 'bg-slate-800/40 border-slate-700/40 text-slate-600 cursor-not-allowed'
                          : 'bg-slate-800 hover:bg-amber-500/15 border-slate-700 hover:border-amber-500/50 text-white'
                      }`}
                    >
                      <span className={`text-base font-black ${disabled ? 'text-slate-600' : 'text-amber-400'}`}>
                        {label}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">{target} cr</span>
                    </button>
                  );
                })}
              </div>

              {/* ── CUSTOM BID INPUT (FIXED & FULLY FUNCTIONAL) ── */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    Custom Bid Amount
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    Max: {purse} cr
                  </span>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="number"
                      placeholder={`Min ${minNextBid} cr`}
                      value={customBid}
                      onChange={(e) => setCustomBid(e.target.value)}
                      min={minNextBid}
                      max={purse}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const val = Number(customBid);
                          if (!customBid || isNaN(val)) return;
                          if (val < minNextBid) {
                            setFeedbackMsg({
                              text: `Minimum allowed bid is ${minNextBid} cr`,
                              type: 'error',
                            });
                            return;
                          }
                          if (val > purse) {
                            setFeedbackMsg({
                              text: `You only have ${purse} cr remaining in purse!`,
                              type: 'error',
                            });
                            return;
                          }
                          handlePlaceBid(val);
                        }
                      }}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-3 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-amber-500/70 font-mono transition-colors pr-12"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-mono">
                      cr
                    </span>
                  </div>

                  <button
                    disabled={bidding || isHighestBidder || timeLeft === 0}
                    onClick={() => {
                      const val = Number(customBid);
                      if (!customBid || isNaN(val)) {
                        setFeedbackMsg({ text: 'Please enter a valid bid amount', type: 'error' });
                        return;
                      }
                      if (val < minNextBid) {
                        setFeedbackMsg({
                          text: `Bid too low! Minimum required is ${minNextBid} credits`,
                          type: 'error',
                        });
                        return;
                      }
                      if (val > purse) {
                        setFeedbackMsg({
                          text: `Cannot exceed purse (${purse} credits available)`,
                          type: 'error',
                        });
                        return;
                      }
                      handlePlaceBid(val);
                    }}
                    className="px-5 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-black text-sm rounded-xl transition-all shadow-lg shadow-amber-500/20 active:scale-95 whitespace-nowrap min-w-[70px] flex items-center justify-center"
                  >
                    {bidding ? (
                      <span className="w-4 h-4 border-2 border-slate-950/40 border-t-slate-950 rounded-full animate-spin" />
                    ) : (
                      'Bid! 🔨'
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>Press Enter or tap Bid to confirm</span>
                  <span className="text-amber-400 font-mono">{purse} cr in purse</span>
                </div>
              </div>

              {/* BIG Mobile CTA button */}
              <button
                disabled={
                  bidding ||
                  isHighestBidder ||
                  !currentParticipant ||
                  purse < minNextBid ||
                  timeLeft === 0
                }
                onClick={() => handlePlaceBid(minNextBid)}
                className={`w-full py-4 font-black text-base rounded-2xl transition-all shadow-xl active:scale-[0.98] flex items-center justify-center gap-2 sm:hidden ${
                  timerCritical
                    ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/30 text-white animate-pulse'
                    : 'bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:brightness-110 shadow-amber-500/30 text-slate-950'
                } disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                <Gavel className="w-5 h-5" />
                {bidding
                  ? 'Placing Bid...'
                  : timerCritical
                  ? `⚡ QUICK BID ${minNextBid} CR NOW!`
                  : `Bid ${minNextBid} Credits`}
              </button>

              {/* Anti-snipe & security footnote */}
              <div className="flex items-center justify-between text-[9px] text-slate-500 pt-1 border-t border-slate-800">
                <span className="flex items-center gap-1">
                  <Shield className="w-3 h-3 text-emerald-400" /> Anti-snipe: +6s on late bids
                </span>
                <span className="font-mono">{purse} cr available</span>
              </div>
            </div>

            {/* Bid History (Mobile view) */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 lg:hidden">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <History className="w-3 h-3" /> Recent Bids
              </h4>
              <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
                {bidHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 italic text-center py-1">No bids yet</p>
                ) : (
                  bidHistory.slice(0, 5).map((b, idx) => (
                    <div
                      key={b.id || idx}
                      className={`flex items-center justify-between text-xs py-1 px-2 rounded-lg ${
                        b.is_mine
                          ? 'bg-amber-500/10 border border-amber-500/20'
                          : 'bg-slate-950/40 border border-slate-800/60'
                      }`}
                    >
                      <span
                        className={`font-semibold ${b.is_mine ? 'text-amber-300' : 'text-slate-300'} truncate mr-2`}
                      >
                        {b.team_name}
                      </span>
                      <span className="font-mono font-bold text-amber-400 flex-shrink-0">
                        +{b.bid_amount_credits} cr
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
