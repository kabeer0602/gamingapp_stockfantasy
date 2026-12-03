'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import {
  Gamepad2,
  Sparkles,
  Clock,
  CheckCircle2,
  Lock,
  ChevronRight,
  X,
  Flame,
  Volume2,
  VolumeX,
  Trophy,
  Zap,
  Star,
  Award,
  Coins,
  ArrowRightLeft,
  Wallet,
  Check,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';
import CandyCrushGame from '@/components/user/CandyCrushGame';

interface GameItem {
  id: string;
  name: string;
  shortDesc: string;
  type: 'SPIN' | 'SCRATCH' | 'CHEST' | 'TAP';
  icon: string;
  themeColor: string;
  isUnlocked: boolean;
  isPlayedToday: boolean;
  todayReward: number | null;
  todayPoints?: number | null;
  cashEquivalent?: number | null;
  level: number;
}

interface HubData {
  systemEnabled: boolean;
  hasActivePlan: boolean;
  primaryPlanName: string | null;
  totalActiveInvestment: number;
  dailyPoolTarget: number;
  perGameBaseReward: number;
  rewardPct: number;
  currentLevel: number;
  todayDate: string;
  msUntilReset: number;
  userRewardPoints: number;
  totalPointsEarned: number;
  pointsConversionRate: number;
  totalPointsEarnedToday: number;
  totalEarnedToday: number;
  completedGamesCount: number;
  totalGamesCount: number;
  probability?: {
    mode: string;
    lowPct: number;
    midPct: number;
    jackpotPct: number;
  };
  games: GameItem[];
}

export default function GamesAndRewardsPage() {
  const { toast } = useToast();
  const [data, setData] = useState<HubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeTab, setActiveTab] = useState<'candy_crush' | 'daily_quests'>('candy_crush');

  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>({
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  // Active game modal state
  const [activeGame, setActiveGame] = useState<GameItem | null>(null);
  const [showPlanRequiredModal, setShowPlanRequiredModal] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [gameResult, setGameResult] = useState<{
    reward: number;
    pointsAwarded?: number;
    cashEquivalent?: number;
    level: number;
    multiplier: number;
    tier: string;
    tierName: string;
    message: string;
  } | null>(null);

  // Points Conversion Modal state
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [convertPointsInput, setConvertPointsInput] = useState<string>('100');
  const [converting, setConverting] = useState(false);

  // Mini-game specific states
  const [spinDeg, setSpinDeg] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [scratchProgress, setScratchProgress] = useState(0);
  const [scratchRevealed, setScratchRevealed] = useState(false);
  const [selectedChest, setSelectedChest] = useState<number | null>(null);
  const [tapCount, setTapCount] = useState(0);
  const [tapRipples, setTapRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  // Web Audio Synthesizer (Zero-dependency rich audio)
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playSound = (type: 'tap' | 'spin' | 'win' | 'jackpot' | 'chest' | 'scratch', param = 0) => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;

      if (type === 'tap') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const freq = 520 + param * 140; // rises with each tap
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.08);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (type === 'spin') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(700, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.04);
      } else if (type === 'chest') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.25);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);
      } else if (type === 'scratch') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(900 + Math.random() * 400, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === 'win') {
        // Joyful chord (C - E - G - C)
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.25, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.35);
        });
      } else if (type === 'jackpot') {
        // Grand fanfare arpeggio
        const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.07);
          gain.gain.setValueAtTime(0.3, now + idx * 0.07);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.45);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.07);
          osc.stop(now + idx * 0.07 + 0.45);
        });
      }
    } catch (e) {
      // AudioContext muted/unsupported
    }
  };

  // Load hub state from backend
  const loadHub = async () => {
    try {
      const res = await fetch('/api/rewards');
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      }
    } catch (err) {
      console.error('Failed to load games hub', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHub();
  }, []);

  // Countdown timer to midnight (12:00 AM)
  useEffect(() => {
    if (!data) return;

    let remainingMs = data.msUntilReset;
    const updateCountdown = () => {
      if (remainingMs <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      const totalSeconds = Math.floor(remainingMs / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      setTimeLeft({ hours, minutes, seconds });
      remainingMs -= 1000;
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [data]);

  // Open game modal
  const openGameModal = (game: GameItem) => {
    if (!data?.hasActivePlan) {
      setShowPlanRequiredModal(true);
      return;
    }
    if (game.isPlayedToday) {
      toast(`Level ${game.level} already completed today! Unlocks tomorrow at 12:00 AM.`, 'info');
      return;
    }
    setActiveGame(game);
    setGameResult(null);
    setSpinDeg(0);
    setIsSpinning(false);
    setScratchRevealed(false);
    setScratchProgress(0);
    setSelectedChest(null);
    setTapCount(0);
    setTapRipples([]);
  };

  // Close modal
  const closeGameModal = () => {
    if (isSpinning || playing) return;
    setActiveGame(null);
    setGameResult(null);
  };

  // Submit gameplay to backend
  const submitGamePlay = async (gameId: string, metadata?: any) => {
    setPlaying(true);
    try {
      const res = await fetch('/api/rewards/play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId, metadata }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to claim reward');
      }

      const tier = json.data.tier || 'REGULAR';
      const tierName = json.data.tierName || 'Standard Return';

      if (tier === 'JACKPOT') {
        playSound('jackpot');
      } else {
        playSound('win');
      }

      const pointsAwarded = Number(
        json.data.pointsAwarded ??
          (json.data.rewardAmount ? Math.round(json.data.rewardAmount * 100) : 50)
      );
      const cashEquivalent = Number(
        json.data.cashEquivalent ?? Number((pointsAwarded / 100).toFixed(2))
      );

      setGameResult({
        reward: cashEquivalent,
        pointsAwarded,
        cashEquivalent,
        level: json.data.levelNumber,
        multiplier: json.data.multiplier || 1.0,
        tier,
        tierName,
        message: json.data.message || 'Reward points credited successfully!',
      });

      toast(`Won +${pointsAwarded} Points (≈ ₹${cashEquivalent.toFixed(2)})!`, 'success');
      loadHub();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setPlaying(false);
    }
  };

  // Convert points to wallet cash
  const handleConvertPoints = async () => {
    const pts = parseInt(convertPointsInput, 10);
    if (isNaN(pts) || pts < 100) {
      toast('Minimum 100 points required to convert to cash (100 Points = ₹1.00)', 'error');
      return;
    }
    const currentPts = data?.userRewardPoints ?? 0;
    if (pts > currentPts) {
      toast(`Insufficient points! You have ${currentPts} points.`, 'error');
      return;
    }

    setConverting(true);
    try {
      const res = await fetch('/api/rewards/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ points: pts }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to convert points');
      }

      playSound('jackpot');
      toast(json.data?.message || `Converted ${pts} points to ₹${(pts / 100).toFixed(2)} cash!`, 'success');
      setShowConvertModal(false);
      loadHub();
    } catch (err: any) {
      toast(err.message || 'Failed to convert points', 'error');
    } finally {
      setConverting(false);
    }
  };

  // 1. Play Spin Wheel with Click Sounds
  const handleSpinClick = () => {
    if (isSpinning || playing || gameResult) return;
    setIsSpinning(true);

    const sliceAngle = 60; // 6 slices
    const randomTurns = 6 + Math.floor(Math.random() * 4);
    const targetSlice = Math.floor(Math.random() * 6);
    const totalRotation = spinDeg + randomTurns * 360 + targetSlice * sliceAngle + 30;

    setSpinDeg(totalRotation);

    // Audio ticks during rotation
    let tickCount = 0;
    const tickInterval = setInterval(() => {
      playSound('spin');
      tickCount++;
      if (tickCount > 28) clearInterval(tickInterval);
    }, 110);

    setTimeout(() => {
      setIsSpinning(false);
      clearInterval(tickInterval);
      submitGamePlay('spin_wheel', { targetSlice });
    }, 3800);
  };

  // 2. Play Scratch Card
  const handleScratchReveal = () => {
    if (scratchRevealed || playing || gameResult) return;
    playSound('scratch');
    setScratchProgress(100);
    setScratchRevealed(true);
    setTimeout(() => {
      submitGamePlay('scratch_card', { scratched: true });
    }, 700);
  };

  // 3. Play Treasure Chest
  const handleChestPick = (chestIdx: number) => {
    if (selectedChest !== null || playing || gameResult) return;
    playSound('chest');
    setSelectedChest(chestIdx);
    setTimeout(() => {
      submitGamePlay('treasure_box', { chestPicked: chestIdx });
    }, 850);
  };

  // 4. Play Tap Coin with Haptics and Rising Pitch
  const handleCoinTap = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (tapCount >= 5 || playing || gameResult) return;
    const nextCount = tapCount + 1;
    setTapCount(nextCount);
    playSound('tap', nextCount);

    // Haptic vibration on mobile
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(35);
    }

    // Add tap ripple animation
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setTapRipples((prev) => [...prev.slice(-4), { id: Date.now(), x, y }]);

    if (nextCount >= 5) {
      setTimeout(() => {
        submitGamePlay('coin_tap', { tapsCompleted: 5 });
      }, 500);
    }
  };

  const padZero = (n: number) => n.toString().padStart(2, '0');

  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto px-2 sm:px-4 pb-8 overflow-x-hidden">
      {/* Live Wins Marquee Ticker */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-blue-500/10 border border-amber-500/20 p-2 px-3 text-xs flex items-center gap-2 overflow-hidden shadow-xs">
        <span className="flex items-center gap-1 font-bold text-amber-500 text-[11px] uppercase tracking-wider shrink-0 bg-amber-500/20 px-2 py-0.5 rounded-full">
          <Zap className="w-3 h-3 fill-amber-500" /> Live Wins
        </span>
        <div className="truncate text-[11px] text-slate-600 dark:text-slate-300 font-medium">
          🔥 Priya won ₹240.00 (Jackpot!) • Rahul won ₹85.00 on Spin Wheel • Sameer won ₹125.00 on Mystery Box • Vikram won ₹95.00 on Coin Rush
        </div>
      </div>

      {/* 1. Header (Cyber-Gaming Arena) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs">
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Daily Rewards Arena</span>
            </span>
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              title={soundEnabled ? 'Mute Game Sounds' : 'Unmute Game Sounds'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-500" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>
          </div>
          <h1 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1 tracking-tight">
            Play & Earn Daily Profits
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            4 fast daily gaming levels with instant wallet payouts based on your active plan
          </p>
        </div>

        {/* Midnight Countdown Glowing Pill (Responsive full width on mobile) */}
        <div className="flex items-center justify-between sm:justify-start gap-2.5 p-2.5 px-3.5 rounded-2xl bg-[#0F172A] text-white border border-amber-500/30 shadow-md shadow-amber-500/10 w-full sm:w-auto shrink-0 ring-1 ring-amber-500/20">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider leading-none">
              Next Unlock at 12:00 AM:
            </span>
          </div>
          <span className="font-mono font-black text-xs sm:text-sm text-amber-400 shrink-0">
            {padZero(timeLeft.hours)}h : {padZero(timeLeft.minutes)}m : {padZero(timeLeft.seconds)}s
          </span>
        </div>
      </div>

      {/* Points Balance & Cash Converter Card */}
      <div className="relative rounded-3xl bg-gradient-to-br from-amber-500/15 via-[#0F172A] to-purple-950/40 border-2 border-amber-500/30 p-4 sm:p-5 shadow-xl shadow-amber-500/5 overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-amber-400 via-orange-500 to-amber-600 flex items-center justify-center text-2xl sm:text-3xl text-white shadow-lg shadow-amber-500/30 shrink-0">
              🪙
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-amber-400 bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-500/30 shadow-xs">
                  Reward Points Wallet
                </span>
                <span className="text-[10px] sm:text-[11px] font-extrabold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  100 Points = ₹1.00
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-1 flex-wrap">
                <span className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight">
                  {(data?.userRewardPoints ?? 0).toLocaleString()} <span className="text-amber-400 text-base sm:text-lg">Pts</span>
                </span>
                <span className="text-xs sm:text-sm font-bold text-emerald-400 font-mono">
                  ≈ ₹{(((data?.userRewardPoints ?? 0)) / 100).toFixed(2)} INR
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Earn 1–100 random points in every game! Convert points to wallet cash anytime.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:self-center shrink-0">
            <button
              onClick={() => {
                setConvertPointsInput(Math.max(100, Math.floor((data?.userRewardPoints ?? 0) / 100) * 100 || 100).toString());
                setShowConvertModal(true);
              }}
              className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-700 text-white font-black text-xs sm:text-sm shadow-xl shadow-amber-500/25 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <Coins className="w-4 h-4" />
              <span>Convert Points to Cash (₹)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Game Mode Selector Tabs */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-inner box-border">
        <button
          onClick={() => setActiveTab('candy_crush')}
          className={`flex items-center justify-center gap-2 py-2.5 sm:py-3 px-2 sm:px-4 rounded-xl font-black text-xs sm:text-sm transition-all min-w-0 ${
            activeTab === 'candy_crush'
              ? 'bg-gradient-to-r from-rose-500 via-purple-600 to-amber-500 text-white shadow-lg shadow-rose-500/25 scale-[1.01]'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <span className="text-lg sm:text-xl shrink-0">🍬</span>
          <div className="text-left min-w-0">
            <div className="leading-tight flex items-center gap-1">
              <span className="truncate">Candy Crush</span>
              <span className="hidden sm:inline-block px-1.5 py-0.2 rounded text-[9px] bg-white/20 text-white uppercase font-extrabold shrink-0">
                MAIN
              </span>
            </div>
            <div className="text-[9px] sm:text-[10px] font-semibold opacity-90 truncate">
              Continuous Play • Cash
            </div>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('daily_quests')}
          className={`flex items-center justify-center gap-2 py-2.5 sm:py-3 px-2 sm:px-4 rounded-xl font-black text-xs sm:text-sm transition-all min-w-0 ${
            activeTab === 'daily_quests'
              ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/25 scale-[1.01]'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <span className="text-lg sm:text-xl shrink-0">🎡</span>
          <div className="text-left min-w-0">
            <div className="leading-tight flex items-center gap-1">
              <span className="truncate">4 Daily Quests</span>
              <span className="hidden sm:inline-block px-1.5 py-0.2 rounded text-[9px] bg-white/20 text-white uppercase font-extrabold shrink-0">
                12 AM
              </span>
            </div>
            <div className="text-[9px] sm:text-[10px] font-semibold opacity-90 truncate">
              Spin, Scratch & Tap
            </div>
          </div>
        </button>
      </div>

      {/* Conditionally Rendered Content */}
      {activeTab === 'candy_crush' ? (
        <CandyCrushGame onBalanceUpdated={loadHub} />
      ) : (
        <>
          {/* 2. Investor Tier & Probability Card (Or VIP Locked State if No Plan) */}
          {data && !data.hasActivePlan ? (
        <div className="rounded-3xl border-2 border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-[#0F172A] to-amber-950/30 p-5 sm:p-7 shadow-xl shadow-amber-500/10 text-center space-y-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 mx-auto flex items-center justify-center text-white shadow-lg shadow-amber-500/30">
              <Lock className="w-7 h-7 stroke-[2.5]" />
            </div>
            <div>
              <span className="inline-block px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30 mb-1.5">
                🔒 Games Locked • Active Investment Plan Required
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                Subscribe to Any Plan to Unlock Daily Games
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto mt-1 leading-relaxed">
                Daily rewards games are an exclusive benefit for active investors. Once you activate a plan, all 4 game levels unlock every single day at 12:00 AM with guaranteed daily profit rewards credited directly to your wallet!
              </p>
            </div>

            {/* Benefit pills */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] text-slate-300 font-semibold">
              <span className="px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/80">
                ⚡ 3.0%+ Daily Game Quota Returns
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/80">
                💥 Up to 2.30x Mega Jackpots
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/80">
                💎 100% Instant Wallet Crediting
              </span>
            </div>

            <div className="pt-2">
              <Link
                href="/plans"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-700 text-white font-black text-xs sm:text-sm shadow-xl shadow-amber-500/30 active:scale-95 transition-all"
              >
                <span>🚀 Explore Plans & Unlock Games</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      ) : data && (
        <div className="rounded-3xl border border-amber-500/25 bg-gradient-to-br from-white via-white to-amber-500/5 dark:from-[#0F172A] dark:via-[#0F172A] dark:to-amber-950/20 p-4 sm:p-6 shadow-lg shadow-amber-500/5 relative overflow-hidden space-y-4">
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-extrabold tracking-wider block">
                Investor Reward Multiplier Engine
              </span>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white">
                  {data.primaryPlanName || 'Active Investment Plan'}
                </h3>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-xs">
                  Plan Active • 3.0%/day
                </span>
              </div>
            </div>

            {/* Quick Stats Strip */}
            <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center sm:gap-6 text-xs bg-slate-50 dark:bg-slate-800/60 p-3 sm:p-0 rounded-2xl sm:bg-transparent sm:dark:bg-transparent border border-slate-100 dark:border-slate-800 sm:border-0">
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold uppercase">Daily Quota Pool</span>
                <strong className="text-base sm:text-lg font-black text-slate-900 dark:text-white font-mono block">
                  {formatINR(data.dailyPoolTarget)}
                </strong>
              </div>
              <div className="text-right sm:text-right">
                <span className="text-[10px] text-slate-400 block font-semibold uppercase">Today's Won Cash</span>
                <strong className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono block">
                  +{formatINR(data.totalEarnedToday)}
                </strong>
              </div>
            </div>
          </div>

          {/* Probability Odds Bar */}
          {data.probability && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Star className="w-3 h-3 text-amber-500" />
                  Admin Probability Odds: {data.probability.mode} Mode
                </span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                  {data.probability.jackpotPct}% Jackpot Chance!
                </span>
              </div>
              <div className="w-full h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-700">
                <div style={{ width: `${data.probability.lowPct}%` }} className="bg-blue-500 h-full" title="Regular Return" />
                <div style={{ width: `${data.probability.midPct}%` }} className="bg-purple-500 h-full" title="Super Win" />
                <div style={{ width: `${data.probability.jackpotPct}%` }} className="bg-amber-400 h-full animate-pulse" title="Mega Jackpot" />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Regular ({data.probability.lowPct}%)</span>
                <span>Super Win ({data.probability.midPct}%)</span>
                <span className="text-amber-500 font-bold">Mega Jackpot ({data.probability.jackpotPct}%)</span>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          <div className="space-y-1 pt-1">
            <div className="flex justify-between text-[11px] font-semibold">
              <span className="text-slate-500 dark:text-slate-400">
                Today's Progress: {data.completedGamesCount} of {data.totalGamesCount} Completed
              </span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">
                Level {data.currentLevel}
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-600 via-indigo-600 to-amber-500 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${(data.completedGamesCount / data.totalGamesCount) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. The 4 Fancy Games Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" />
            4 Daily Levels (Instant Cash Payouts)
          </h2>
          <span className="text-[11px] text-slate-400 font-semibold">1 Play / Game / Day</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-pulse">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-36 rounded-3xl bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            {data?.games.map((g, idx) => {
              const bgGradients = [
                'from-amber-500 via-orange-500 to-red-500',
                'from-yellow-400 via-amber-500 to-orange-600',
                'from-purple-600 via-indigo-600 to-blue-600',
                'from-emerald-500 via-teal-500 to-cyan-600',
              ];

              const isLocked = !data?.hasActivePlan;

              return (
                <div
                  key={g.id}
                  className={`rounded-3xl border p-4 sm:p-5 flex flex-col justify-between shadow-sm transition-all duration-300 relative overflow-hidden group ${
                    isLocked
                      ? 'bg-slate-50/80 dark:bg-[#111827]/80 border-slate-200 dark:border-slate-800'
                      : g.isPlayedToday
                      ? 'bg-slate-50/70 dark:bg-[#111827]/70 border-slate-200/80 dark:border-slate-800 opacity-90'
                      : 'bg-white dark:bg-[#111827] border-slate-200/90 dark:border-slate-800 hover:border-amber-500/40 hover:shadow-xl hover:shadow-amber-500/5'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* 3D-Styled Game Icon Orb */}
                        <div
                          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-md bg-gradient-to-br ${bgGradients[idx]} ${
                            isLocked ? 'grayscale-[0.4] opacity-80' : 'group-hover:scale-105'
                          } transition-transform shrink-0`}
                        >
                          {idx === 0 ? '🎡' : idx === 1 ? '💎' : idx === 2 ? '🎁' : '🪙'}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-black text-sm sm:text-base text-slate-900 dark:text-white truncate">
                            {g.name}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                              Level {g.level}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isLocked ? (
                        <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] px-2.5 py-1 rounded-full font-black bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 shrink-0">
                          <Lock className="w-3 h-3" />
                          Locked
                        </span>
                      ) : g.isPlayedToday ? (
                        <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] px-2.5 py-1 rounded-full font-black bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Done
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] px-2.5 py-1 rounded-full font-black bg-gradient-to-r from-amber-500/15 to-orange-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 shrink-0 animate-pulse">
                          <Sparkles className="w-3 h-3" />
                          Play Ready
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-1">{g.shortDesc}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Reward Prize</span>
                      <strong className="text-xs sm:text-sm font-mono font-black text-slate-900 dark:text-white truncate block">
                        {isLocked
                          ? 'Plan Required'
                          : g.isPlayedToday && g.todayPoints !== undefined && g.todayPoints !== null
                          ? `+${g.todayPoints} Pts Won (≈ ₹${(g.todayPoints / 100).toFixed(2)})`
                          : '1 – 100 Points (≈ ₹1.00)'}
                      </strong>
                    </div>

                    {isLocked ? (
                      <button
                        onClick={() => setShowPlanRequiredModal(true)}
                        className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-black text-xs inline-flex items-center gap-1.5 transition-all active:scale-95 shrink-0"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Unlock</span>
                      </button>
                    ) : g.isPlayedToday ? (
                      <button
                        disabled
                        className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 font-semibold text-xs cursor-not-allowed inline-flex items-center gap-1.5 shrink-0"
                      >
                        <Lock className="w-3 h-3" />
                        <span>12 AM</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => openGameModal(g)}
                        className={`px-4 py-2.5 rounded-2xl text-white font-black text-xs shadow-md transition-all inline-flex items-center gap-1 active:scale-95 shrink-0 bg-gradient-to-r ${bgGradients[idx]}`}
                      >
                        <span>Play Level {g.level}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      </>
      )}

      {/* 4. Interactive Fancy Game Modals */}
      {activeGame && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-sm sm:max-w-md bg-white dark:bg-[#0F172A] rounded-3xl shadow-2xl border-2 border-amber-500/40 p-5 sm:p-7 text-center space-y-4 max-h-[92vh] overflow-y-auto ring-1 ring-amber-500/30">
            {/* Close button */}
            <button
              onClick={closeGameModal}
              disabled={isSpinning || playing}
              className="absolute right-4 top-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 disabled:opacity-30 touch-target transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Game Header */}
            <div>
              <span className="inline-block px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-500 border border-amber-500/30 mb-1">
                Level {activeGame.level} Challenge
              </span>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {activeGame.name}
              </h3>
            </div>

            {/* ===================== GAME 1: ROYAL CHAKRA WHEEL ===================== */}
            {activeGame.id === 'spin_wheel' && (
              <div className="py-2 space-y-4">
                <div className="relative w-48 h-48 min-[380px]:w-56 min-[380px]:h-56 sm:w-60 sm:h-60 mx-auto">
                  {/* Pointer Needle */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 z-30 drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]">
                    <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[22px] border-t-amber-400" />
                  </div>

                  {/* 3D Casino Rim with Lights */}
                  <div className="w-full h-full rounded-full border-8 border-amber-500 shadow-[0_0_30px_rgba(245,158,11,0.35)] overflow-hidden relative bg-slate-950 p-1.5">
                    <div
                      className="w-full h-full rounded-full relative transition-transform duration-[3800ms] ease-out shadow-inner"
                      style={{
                        transform: `rotate(${spinDeg}deg)`,
                        background:
                          'conic-gradient(#f59e0b 0deg 60deg, #ec4899 60deg 120deg, #3b82f6 120deg 180deg, #10b981 180deg 240deg, #8b5cf6 240deg 300deg, #ef4444 300deg 360deg)',
                      }}
                    >
                      {/* Slices Labels */}
                      <div className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-white drop-shadow-md">
                        <span className="absolute top-3 font-mono">1.2x</span>
                        <span className="absolute right-4 font-mono font-extrabold text-yellow-300">JACKPOT</span>
                        <span className="absolute bottom-3 font-mono">1.5x</span>
                        <span className="absolute left-4 font-mono">1.0x</span>
                      </div>
                    </div>

                    {/* Center Glowing Hub */}
                    <div className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 shadow-lg border-2 border-white flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-amber-950 animate-spin" />
                    </div>
                  </div>
                </div>

                {!gameResult && (
                  <button
                    onClick={handleSpinClick}
                    disabled={isSpinning || playing}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-600 hover:to-orange-600 text-white font-black text-sm shadow-lg shadow-orange-500/30 transition-all active:scale-95 disabled:opacity-50 uppercase tracking-wider"
                  >
                    {isSpinning ? '🎡 CHAKRA IS SPINNING...' : '⚡ SPIN CHAKRA NOW ⚡'}
                  </button>
                )}
              </div>
            )}

            {/* ===================== GAME 2: DIAMOND SCRATCH CARD ===================== */}
            {activeGame.id === 'scratch_card' && (
              <div className="py-2 space-y-4">
                <div
                  onClick={handleScratchReveal}
                  className="w-full h-44 rounded-3xl border-2 border-dashed border-amber-400 bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-600 p-5 flex flex-col items-center justify-center text-center cursor-pointer relative overflow-hidden shadow-xl select-none group"
                >
                  <div className="absolute -top-12 -right-12 w-32 h-32 bg-white/30 rounded-full blur-xl" />

                  {scratchRevealed ? (
                    <div className="animate-in zoom-in-90 duration-300 space-y-2">
                      <div className="flex justify-center gap-3 text-4xl animate-bounce">
                        <span>💎</span>
                        <span>💎</span>
                        <span>💎</span>
                      </div>
                      <p className="font-black text-amber-950 text-lg uppercase tracking-wide">
                        TRIPLE DIAMONDS REVEALED!
                      </p>
                      <p className="text-xs text-amber-950 font-bold">
                        Unlocking your wallet cash prize...
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Sparkles className="w-10 h-10 text-amber-950 mx-auto animate-pulse" />
                      <p className="font-black text-amber-950 text-base uppercase tracking-wider">
                        TAP OR SWIPE TO SCRATCH
                      </p>
                      <p className="text-xs text-amber-950/80 font-semibold">
                        Scratch golden foil to reveal triple diamond symbols!
                      </p>
                    </div>
                  )}
                </div>

                {!gameResult && !scratchRevealed && (
                  <button
                    onClick={handleScratchReveal}
                    disabled={playing}
                    className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-md transition-all active:scale-95 uppercase tracking-wider"
                  >
                    ✨ Scratch All To Reveal ✨
                  </button>
                )}
              </div>
            )}

            {/* ===================== GAME 3: MYSTERY TREASURE CHESTS ===================== */}
            {activeGame.id === 'treasure_box' && (
              <div className="py-2 space-y-4">
                <p className="text-xs font-semibold text-slate-400">
                  Pick any 1 lucky chest to crack open today's hidden bounty!
                </p>

                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  {[1, 2, 3].map((boxNum) => {
                    const isPicked = selectedChest === boxNum;
                    return (
                      <button
                        key={boxNum}
                        onClick={() => handleChestPick(boxNum)}
                        disabled={selectedChest !== null || playing}
                        className={`h-28 rounded-3xl border-2 flex flex-col items-center justify-center p-2 text-center transition-all duration-300 ${
                          isPicked
                            ? 'bg-purple-500/25 border-purple-500 ring-4 ring-purple-500/30 scale-105 shadow-xl shadow-purple-500/20'
                            : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-purple-400 hover:scale-105'
                        } disabled:cursor-not-allowed`}
                      >
                        <span className={`text-3xl sm:text-4xl mb-1 block transition-transform ${isPicked ? 'scale-125 animate-bounce' : 'group-hover:scale-110'}`}>
                          {isPicked ? '👑' : '🎁'}
                        </span>
                        <span className="font-black text-xs text-slate-900 dark:text-white block">
                          Chest {boxNum}
                        </span>
                        <span className="text-[10px] text-amber-500 font-bold">
                          {isPicked ? 'Unlocked!' : 'Open'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ===================== GAME 4: SPEED COIN TAP RUSH ===================== */}
            {activeGame.id === 'coin_tap' && (
              <div className="py-2 space-y-4">
                <p className="text-xs font-semibold text-slate-400">
                  Tap the gold medallion <strong>5 times fast</strong> to collect your reward!
                </p>

                {/* Big Animated 3D Coin Button */}
                <div className="flex justify-center py-2 relative">
                  <button
                    onClick={handleCoinTap}
                    disabled={tapCount >= 5 || playing}
                    className="w-32 h-32 rounded-full bg-gradient-to-tr from-yellow-300 via-amber-400 to-amber-600 shadow-2xl border-4 border-yellow-200 flex flex-col items-center justify-center text-amber-950 font-black text-center active:scale-90 transition-transform select-none cursor-pointer relative overflow-hidden group ring-4 ring-amber-500/20"
                  >
                    <span className="text-4xl group-hover:scale-110 transition-transform">🪙</span>
                    <span className="text-[11px] uppercase font-black tracking-wider mt-1">TAP ME!</span>

                    {/* Tap Ripple Effects */}
                    {tapRipples.map((r) => (
                      <span
                        key={r.id}
                        className="absolute w-10 h-10 rounded-full bg-white/60 pointer-events-none animate-ping"
                        style={{ left: r.x - 20, top: r.y - 20 }}
                      />
                    ))}
                  </button>
                </div>

                {/* Tap Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-400">RUSH PROGRESS</span>
                    <span className="text-emerald-500 font-mono text-sm">
                      {tapCount} / 5 TAPS
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700">
                    <div
                      className="bg-gradient-to-r from-yellow-400 via-amber-500 to-emerald-500 h-full rounded-full transition-all duration-150"
                      style={{ width: `${(tapCount / 5) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Victory / Jackpot Celebration Modal */}
            {gameResult && (
              <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-emerald-500/15 via-emerald-500/10 to-amber-500/10 border-2 border-emerald-500/40 text-center space-y-2 animate-in zoom-in-90 duration-200 shadow-xl shadow-emerald-500/10">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-white flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="inline-block px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  {gameResult.tierName}
                </div>
                <h4 className="font-black text-lg sm:text-xl text-slate-900 dark:text-white">
                  Level {gameResult.level} Complete!
                </h4>
                <p className="text-emerald-600 dark:text-emerald-400 font-mono font-black text-2xl sm:text-3xl drop-shadow-sm">
                  +{gameResult.pointsAwarded ?? Math.round(gameResult.reward * 100)} Points
                </p>
                <p className="text-xs font-black text-amber-500 dark:text-amber-400 font-mono">
                  ≈ ₹{(gameResult.cashEquivalent ?? gameResult.reward).toFixed(2)} INR
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Points added to your Reward Points balance! Convert to cash at 100 Pts = ₹1.00.
                </p>
                <button
                  onClick={closeGameModal}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-xs shadow-md transition-all active:scale-95 mt-2 uppercase tracking-wider"
                >
                  Collect Points & Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Plan Required Modal (Shown if user has no active plan and tries to play) */}
      {showPlanRequiredModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-sm sm:max-w-md bg-white dark:bg-[#0F172A] rounded-3xl shadow-2xl border-2 border-amber-500/40 p-5 sm:p-7 text-center space-y-4 ring-1 ring-amber-500/30">
            <button
              onClick={() => setShowPlanRequiredModal(false)}
              className="absolute right-4 top-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 touch-target transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-amber-500/30">
              <Lock className="w-7 h-7 stroke-[2.5]" />
            </div>

            <div>
              <span className="inline-block px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-500 border border-amber-500/30 mb-1.5">
                Active Plan Required
              </span>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Daily Games Are Locked
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                To play and earn daily reward points convertible to cash, you must have an active investment plan.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-left space-y-2">
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                ⭐ What you get with an active plan:
              </div>
              <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <li>• Play 5 exclusive reward games (Candy Crush + 4 Quests)</li>
                <li>• Win 1–100 random points with rare 100-point jackpots</li>
                <li>• Convert points to real INR cash anytime (100 Points = ₹1.00)</li>
                <li>• Instant crediting to your available wallet balance</li>
              </ul>
            </div>

            <div className="space-y-2 pt-1">
              <Link
                href="/plans"
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-700 text-white font-black text-xs sm:text-sm shadow-lg shadow-amber-500/30 transition-all active:scale-95 flex items-center justify-center gap-1.5 uppercase tracking-wider"
              >
                <span>🚀 View Plans & Unlock Games</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
              <button
                onClick={() => setShowPlanRequiredModal(false)}
                className="w-full py-2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-semibold transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Convert Points to Cash Modal */}
      {showConvertModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-sm sm:max-w-md bg-white dark:bg-[#0F172A] rounded-3xl shadow-2xl border-2 border-amber-500/40 p-5 sm:p-6 space-y-4 ring-1 ring-amber-500/30">
            <button
              onClick={() => setShowConvertModal(false)}
              disabled={converting}
              className="absolute right-4 top-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 disabled:opacity-40 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-amber-500/30 text-2xl">
                🪙
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Convert Points to Cash
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Official Rate: <strong>100 Points = ₹1.00 INR</strong> (Instant Wallet Credit)
              </p>
            </div>

            {/* Current Balance Pill */}
            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-semibold">Available Points:</span>
              <span className="font-mono font-black text-slate-900 dark:text-amber-400 text-sm">
                {(data?.userRewardPoints ?? 0).toLocaleString()} Pts (≈ ₹{(((data?.userRewardPoints ?? 0)) / 100).toFixed(2)})
              </span>
            </div>

            {/* Conversion Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Points to Convert (Min. 100 Pts):
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="1"
                  min="100"
                  max={data?.userRewardPoints ?? 0}
                  value={convertPointsInput}
                  onChange={(e) => setConvertPointsInput(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono font-black text-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="100"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Pts
                </span>
              </div>

              {/* Quick Select Buttons */}
              <div className="flex items-center gap-1.5 pt-1">
                {[100, 250, 500, 1000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setConvertPointsInput(preset.toString())}
                    disabled={preset > (data?.userRewardPoints ?? 0)}
                    className="flex-1 py-1 px-2 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/20 hover:text-amber-400 border border-slate-200 dark:border-slate-700 disabled:opacity-40 transition-colors"
                  >
                    {preset}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setConvertPointsInput((data?.userRewardPoints ?? 0).toString())}
                  disabled={(data?.userRewardPoints ?? 0) < 100}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-black bg-amber-500/20 text-amber-500 border border-amber-500/40 hover:bg-amber-500/30 disabled:opacity-40"
                >
                  MAX
                </button>
              </div>
            </div>

            {/* Live Calculation Preview */}
            {(() => {
              const pts = parseInt(convertPointsInput, 10) || 0;
              const cash = (pts / 100).toFixed(2);
              const remaining = Math.max(0, (data?.userRewardPoints ?? 0) - pts);
              return (
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/15 via-emerald-500/10 to-teal-500/10 border border-emerald-500/30 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-300">Wallet Cash Credited:</span>
                    <strong className="text-emerald-500 dark:text-emerald-400 font-mono text-base font-black">
                      +₹{cash} INR
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-200/50 dark:border-slate-700/50 pt-1.5">
                    <span>Points remaining:</span>
                    <span className="font-mono font-semibold">{remaining.toLocaleString()} Pts</span>
                  </div>
                </div>
              );
            })()}

            {/* Action buttons */}
            <div className="space-y-2 pt-1">
              <button
                onClick={handleConvertPoints}
                disabled={
                  converting ||
                  !convertPointsInput ||
                  parseInt(convertPointsInput, 10) < 100 ||
                  parseInt(convertPointsInput, 10) > (data?.userRewardPoints ?? 0)
                }
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-600 hover:to-teal-600 text-white font-black text-xs sm:text-sm shadow-xl shadow-emerald-500/25 transition-all active:scale-95 flex items-center justify-center gap-2 uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {converting ? (
                  <span>Converting Points...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirm & Redeem ₹{((parseInt(convertPointsInput, 10) || 0) / 100).toFixed(2)} Cash</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowConvertModal(false)}
                disabled={converting}
                className="w-full py-2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-semibold transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
