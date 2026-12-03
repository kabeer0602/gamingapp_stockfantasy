'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Trophy,
  Star,
  Volume2,
  VolumeX,
  RotateCcw,
  ArrowRight,
  Zap,
  Lock,
  Coins,
  TrendingUp,
  CheckCircle2,
  Flame,
  Sparkles,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

// 6 Candy Types
export type CandyType = 'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'orange';
export type SpecialType = 'striped_h' | 'striped_v' | 'wrapped' | 'color_bomb' | null;

export interface CandyCell {
  id: string;
  type: CandyType;
  special?: SpecialType;
  isMatched?: boolean;
  isNew?: boolean;
}

interface FloatingScore {
  id: string;
  xPct: number;
  yPct: number;
  text: string;
}

interface LaserRay {
  id: string;
  type: 'row' | 'col';
  index: number;
}

interface CandyCrushData {
  hasActivePlan: boolean;
  primaryPlanName: string | null;
  totalActiveInvestment: number;
  userRewardPoints?: number;
  totalPointsEarned?: number;
  pointsConversionRate?: number;
  progress: {
    currentLevel: number;
    highestLevelUnlocked: number;
    totalStars: number;
    highScore: number;
    totalRewardsEarned: number;
    totalPointsEarned?: number;
    levelHistory?: Record<string, { stars: number; score: number; reward: number }>;
  };
  currentLevelConfig: {
    level: number;
    targetScore: number;
    maxMoves: number;
    baseUnit?: number;
    levelMultiplier?: number;
    estimatedReward?: number;
    estimatedPoints?: string;
    cashEquivalentEstimate?: string;
  };
}

const CANDY_TYPES: CandyType[] = ['red', 'yellow', 'green', 'blue', 'purple', 'orange'];
const GRID_SIZE = 7;

/**
 * 3D SVG CANDY RENDERER
 * Vector graphics with specular highlights, realistic candy gradients, and candy textures
 */
function CandyIcon({
  type,
  special,
  isSelected,
}: {
  type: CandyType;
  special?: SpecialType;
  isSelected?: boolean;
}) {
  // Color Bomb Special Candy (The iconic Rainbow Chocolate Sprinkle Ball)
  if (special === 'color_bomb') {
    return (
      <div className="relative w-full h-full flex items-center justify-center animate-pulse">
        <svg viewBox="0 0 100 100" className="w-[94%] h-[94%] drop-shadow-lg">
          <defs>
            <radialGradient id="chocoGrad" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#6d4c41" />
              <stop offset="60%" stopColor="#3e2723" />
              <stop offset="100%" stopColor="#1a0c08" />
            </radialGradient>
            <radialGradient id="gloss" cx="30%" cy="30%" r="40%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Chocolate Sphere */}
          <circle cx="50" cy="50" r="44" fill="url(#chocoGrad)" stroke="#ffb300" strokeWidth="2.5" />
          {/* Specular highlight */}
          <ellipse cx="38" cy="36" rx="16" ry="11" fill="url(#gloss)" />
          {/* Rainbow Sprinkles */}
          <circle cx="32" cy="46" r="4.5" fill="#ff1744" />
          <circle cx="48" cy="30" r="4.5" fill="#00e676" />
          <circle cx="66" cy="40" r="4.5" fill="#ffea00" />
          <circle cx="56" cy="58" r="4.5" fill="#2979ff" />
          <circle cx="38" cy="66" r="4.5" fill="#d500f9" />
          <circle cx="68" cy="62" r="4.5" fill="#ff9100" />
          <circle cx="50" cy="46" r="4.5" fill="#ffffff" />
        </svg>
        {/* Glow Ring */}
        <div className="absolute inset-0 rounded-full border-2 border-amber-300 animate-spin-slow pointer-events-none opacity-80" />
      </div>
    );
  }

  // Pure 3D Candies Rendered via crisp SVGs
  const renderShape = () => {
    switch (type) {
      case 'red': // Strawberry Jelly Bean / Heart
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
            <defs>
              <radialGradient id="redGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#ff5252" />
                <stop offset="50%" stopColor="#d50000" />
                <stop offset="100%" stopColor="#8a0000" />
              </radialGradient>
              <linearGradient id="redSheen" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M50,22 C32,6 10,24 16,52 C22,78 48,92 50,92 C52,92 78,78 84,52 C90,24 68,6 50,22 Z"
              fill="url(#redGrad)"
              stroke="#ff8a80"
              strokeWidth="2"
            />
            {/* Gloss highlight */}
            <path
              d="M32,24 C24,30 22,44 26,56 C28,52 30,36 44,28 C39,24 35,23 32,24 Z"
              fill="url(#redSheen)"
            />
            <circle cx="64" cy="32" r="3" fill="#ffffff" opacity="0.8" />
          </svg>
        );

      case 'orange': // Oval Lozenge with Swirls
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
            <defs>
              <radialGradient id="orangeGrad" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#ffab40" />
                <stop offset="50%" stopColor="#ff6d00" />
                <stop offset="100%" stopColor="#b33c00" />
              </radialGradient>
            </defs>
            <ellipse
              cx="50"
              cy="50"
              rx="42"
              ry="32"
              fill="url(#orangeGrad)"
              stroke="#ffd180"
              strokeWidth="2"
            />
            {/* Candy pinstripes */}
            <path
              d="M26,38 Q50,56 74,38"
              stroke="#ffffff"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.75"
            />
            <ellipse cx="42" cy="32" rx="18" ry="6" fill="#ffffff" opacity="0.6" />
          </svg>
        );

      case 'yellow': // Lemon Drop
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
            <defs>
              <radialGradient id="yelGrad" cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#fff59d" />
                <stop offset="45%" stopColor="#ffd600" />
                <stop offset="100%" stopColor="#ff9100" />
              </radialGradient>
            </defs>
            <path
              d="M50,14 C50,14 78,44 78,64 C78,80 65,90 50,90 C35,90 22,80 22,64 C22,44 50,14 50,14 Z"
              fill="url(#yelGrad)"
              stroke="#ffff8d"
              strokeWidth="2"
            />
            {/* Specular sheen */}
            <path
              d="M44,28 C34,42 32,58 35,68 C38,56 42,42 50,34 Z"
              fill="#ffffff"
              opacity="0.85"
            />
            <circle cx="62" cy="58" r="3.5" fill="#ffffff" opacity="0.9" />
          </svg>
        );

      case 'green': // Emerald Square Chiclet
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
            <defs>
              <radialGradient id="grnGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#69f0ae" />
                <stop offset="50%" stopColor="#00c853" />
                <stop offset="100%" stopColor="#00600f" />
              </radialGradient>
            </defs>
            <rect
              x="18"
              y="18"
              width="64"
              height="64"
              rx="18"
              fill="url(#grnGrad)"
              stroke="#b9f6ca"
              strokeWidth="2.5"
            />
            {/* Top-left gloss facet */}
            <path
              d="M26,26 L64,26 C68,26 62,38 48,42 C34,44 26,40 26,26 Z"
              fill="#ffffff"
              opacity="0.75"
            />
            <circle cx="32" cy="34" r="3" fill="#ffffff" opacity="0.9" />
          </svg>
        );

      case 'blue': // Round Lollipop Mint
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
            <defs>
              <radialGradient id="blueGrad" cx="30%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#80d8ff" />
                <stop offset="45%" stopColor="#0091ea" />
                <stop offset="100%" stopColor="#01579b" />
              </radialGradient>
            </defs>
            <circle cx="50" cy="50" r="40" fill="url(#blueGrad)" stroke="#b3e5fc" strokeWidth="2.5" />
            {/* Circular gloss dome */}
            <ellipse cx="38" cy="34" rx="16" ry="10" fill="#ffffff" opacity="0.7" />
            <circle cx="62" cy="40" r="3" fill="#ffffff" opacity="0.6" />
          </svg>
        );

      case 'purple': // Grape Cluster / Gumdrop
        return (
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
            <defs>
              <radialGradient id="purpGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#ea80fc" />
                <stop offset="45%" stopColor="#aa00ff" />
                <stop offset="100%" stopColor="#4a148c" />
              </radialGradient>
            </defs>
            <path
              d="M26,78 L34,34 Q50,18 66,34 L74,78 Q50,88 26,78 Z"
              fill="url(#purpGrad)"
              stroke="#e1bee7"
              strokeWidth="2.5"
            />
            {/* Sheen arc */}
            <path
              d="M38,32 Q50,24 62,32 Q50,38 38,32 Z"
              fill="#ffffff"
              opacity="0.8"
            />
            <ellipse cx="42" cy="52" rx="6" ry="14" fill="#ffffff" opacity="0.4" />
          </svg>
        );
    }
  };

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center select-none transition-transform duration-150 ${
        isSelected ? 'scale-110 z-20' : ''
      }`}
    >
      <div className="w-[88%] h-[88%] flex items-center justify-center relative">
        {renderShape()}

        {/* Striped Candy Laser Overlays */}
        {special === 'striped_h' && (
          <div className="absolute inset-0 flex flex-col justify-around py-2 pointer-events-none">
            <div className="h-1 sm:h-1.5 w-full bg-white/95 rounded-full shadow-[0_0_8px_#ffffff] animate-pulse" />
            <div className="h-1 sm:h-1.5 w-full bg-white/95 rounded-full shadow-[0_0_8px_#ffffff] animate-pulse" />
            <div className="h-1 sm:h-1.5 w-full bg-white/95 rounded-full shadow-[0_0_8px_#ffffff] animate-pulse" />
          </div>
        )}

        {special === 'striped_v' && (
          <div className="absolute inset-0 flex justify-around px-2 pointer-events-none">
            <div className="w-1 sm:w-1.5 h-full bg-white/95 rounded-full shadow-[0_0_8px_#ffffff] animate-pulse" />
            <div className="w-1 sm:w-1.5 h-full bg-white/95 rounded-full shadow-[0_0_8px_#ffffff] animate-pulse" />
            <div className="w-1 sm:w-1.5 h-full bg-white/95 rounded-full shadow-[0_0_8px_#ffffff] animate-pulse" />
          </div>
        )}

        {/* Selection Glow */}
        {isSelected && (
          <div className="absolute -inset-1 rounded-2xl border-2 sm:border-3 border-white shadow-[0_0_16px_rgba(255,255,255,0.9)] animate-ping-slow pointer-events-none" />
        )}
      </div>
    </div>
  );
}

interface CandyCrushGameProps {
  onBalanceUpdated?: () => void;
}

export default function CandyCrushGame({ onBalanceUpdated }: CandyCrushGameProps) {
  const { toast } = useToast();

  // Backend state
  const [serverData, setServerData] = useState<CandyCrushData | null>(null);
  const [loading, setLoading] = useState(true);
  const [playingLevel, setPlayingLevel] = useState<number>(1);

  // In-Game state
  const [board, setBoard] = useState<CandyCell[][]>([]);
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(null);
  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(18);
  const [targetScore, setTargetScore] = useState(1000);
  const [isProcessing, setIsProcessing] = useState(false);
  const [comboBanner, setComboBanner] = useState<{ text: string; sub: string } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [screenShake, setScreenShake] = useState(false);

  // Visual Effects: Floating score numbers & Laser rays
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const [laserRays, setLaserRays] = useState<LaserRay[]>([]);

  // Victory / Defeat modals
  const [showWinModal, setShowWinModal] = useState(false);
  const [showLoseModal, setShowLoseModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastWinResult, setLastWinResult] = useState<{
    reward: number;
    pointsAwarded?: number;
    cashEquivalent?: number;
    stars: number;
    score: number;
    level: number;
  } | null>(null);

  // Touch drag coordinates & mobile touch timestamp
  const touchStartRef = useRef<{ r: number; c: number; x: number; y: number } | null>(null);
  const lastTouchTimeRef = useRef<number>(0);

  // Live mutable score ref to eliminate stale closure bugs during multi-cascades & color bombs
  const scoreRef = useRef<number>(0);

  // Audio synthesizer ref
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Audio Sound Synthesizer
  const playSfx = useCallback(
    (type: 'swap' | 'pop' | 'combo' | 'sugar' | 'star' | 'win' | 'fail' | 'laser', param = 0) => {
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

        if (type === 'swap') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(320, now);
          osc.frequency.exponentialRampToValueAtTime(560, now + 0.08);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.08);
        } else if (type === 'pop') {
          // Candy Crunch / Pop
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          const baseFreq = 480 + Math.min(param * 75, 900);
          osc.frequency.setValueAtTime(baseFreq, now);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.12);
          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.13);
        } else if (type === 'laser') {
          // Laser beam sweep
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(800, now);
          osc.frequency.exponentialRampToValueAtTime(200, now + 0.25);
          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.25);
        } else if (type === 'combo') {
          [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.05);
            gain.gain.setValueAtTime(0.22, now + idx * 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.28);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.05);
            osc.stop(now + idx * 0.05 + 0.28);
          });
        } else if (type === 'star') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          const f = param === 1 ? 659.25 : param === 2 ? 830.61 : 1046.5;
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.exponentialRampToValueAtTime(f * 1.25, now + 0.25);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.3);
        } else if (type === 'win') {
          const notes = [440, 554.37, 659.25, 880, 739.99, 880, 1108.73];
          notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.1);
            gain.gain.setValueAtTime(0.25, now + idx * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.35);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.1);
            osc.stop(now + idx * 0.1 + 0.35);
          });
        } else if (type === 'sugar') {
          [300, 450, 600, 750, 900, 1200].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now + idx * 0.06);
            gain.gain.setValueAtTime(0.2, now + idx * 0.06);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.2);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.06);
            osc.stop(now + idx * 0.06 + 0.2);
          });
        }
      } catch (e) {
        // audio muted
      }
    },
    [soundEnabled]
  );

  // Fetch Candy Crush details from backend (reInitBoard controls if board is reset)
  const fetchCandyCrushState = async (targetLevel?: number, reInitBoard = true) => {
    try {
      const res = await fetch('/api/rewards/candy-crush');
      const json = await res.json();
      if (json.success && json.data) {
        setServerData(json.data);
        const lvl = targetLevel || json.data.progress.currentLevel || 1;
        setPlayingLevel(lvl);
        if (reInitBoard) {
          initLevel(lvl);
        }
      }
    } catch (err) {
      console.error('Failed to load candy crush details', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandyCrushState();
  }, []);

  // Initialize a new board for a level with no matches and at least one playable move
  const initLevel = (level: number) => {
    const baseTarget = 1000;
    const computedTarget = Math.floor(baseTarget * Math.pow(level, 1.35));
    const computedMoves = Math.min(32, 16 + Math.floor(level / 2));

    setTargetScore(computedTarget);
    setMovesLeft(computedMoves);
    scoreRef.current = 0;
    setScore(0);
    setSelectedCell(null);
    setShowWinModal(false);
    setShowLoseModal(false);
    setComboBanner(null);
    setFloatingScores([]);
    setLaserRays([]);
    setIsProcessing(false);

    // Create 7x7 grid without 3-in-a-row matches and with valid playable moves
    let newBoard: CandyCell[][] = [];
    let attempts = 0;
    do {
      newBoard = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        const row: CandyCell[] = [];
        for (let c = 0; c < GRID_SIZE; c++) {
          let candyType: CandyType;
          do {
            candyType = CANDY_TYPES[Math.floor(Math.random() * CANDY_TYPES.length)];
          } while (
            (c >= 2 && row[c - 1]?.type === candyType && row[c - 2]?.type === candyType) ||
            (r >= 2 && newBoard[r - 1]?.[c]?.type === candyType && newBoard[r - 2]?.[c]?.type === candyType)
          );
          row.push({
            id: `candy-${r}-${c}-${Math.random().toString(36).substring(2, 7)}`,
            type: candyType,
          });
        }
        newBoard.push(row);
      }
      attempts++;
    } while ((hasMatches(newBoard) || !hasPossibleMoves(newBoard)) && attempts < 25);

    setBoard(newBoard);
  };

  // Check if board contains 3-in-a-row matches
  const hasMatches = (grid: CandyCell[][]): boolean => {
    if (!grid || grid.length !== GRID_SIZE) return false;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE - 2; c++) {
        const t = grid[r]?.[c]?.type;
        if (t && grid[r]?.[c + 1]?.type === t && grid[r]?.[c + 2]?.type === t) {
          return true;
        }
      }
    }
    for (let c = 0; c < GRID_SIZE; c++) {
      for (let r = 0; r < GRID_SIZE - 2; r++) {
        const t = grid[r]?.[c]?.type;
        if (t && grid[r + 1]?.[c]?.type === t && grid[r + 2]?.[c]?.type === t) {
          return true;
        }
      }
    }
    return false;
  };

  // Check if at least one valid 3-match swap can be made on the board
  const hasPossibleMoves = (grid: CandyCell[][]): boolean => {
    if (!grid || grid.length !== GRID_SIZE) return true;

    // Any special candy (color_bomb, striped_h, striped_v) is an instant valid move
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (grid[r]?.[c]?.special) return true;
      }
    }

    // Clone grid shallowly to test potential swaps
    const testGrid = grid.map((row) => row.map((cell) => ({ ...cell })));

    // Test horizontal swaps
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE - 1; c++) {
        const temp = testGrid[r][c];
        testGrid[r][c] = testGrid[r][c + 1];
        testGrid[r][c + 1] = temp;

        const formsMatch = hasMatches(testGrid);

        // Revert
        testGrid[r][c + 1] = testGrid[r][c];
        testGrid[r][c] = temp;

        if (formsMatch) return true;
      }
    }

    // Test vertical swaps
    for (let r = 0; r < GRID_SIZE - 1; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const temp = testGrid[r][c];
        testGrid[r][c] = testGrid[r + 1][c];
        testGrid[r + 1][c] = temp;

        const formsMatch = hasMatches(testGrid);

        // Revert
        testGrid[r + 1][c] = testGrid[r][c];
        testGrid[r][c] = temp;

        if (formsMatch) return true;
      }
    }

    return false;
  };

  // Automatic deadlock shuffle when no valid moves exist
  const shuffleBoard = (currentGrid: CandyCell[][]) => {
    showComboToast('RESHUFFLING! 🔀', 'No valid moves found — free shuffle!');
    playSfx('sugar');

    const flatCandies: CandyCell[] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        flatCandies.push(currentGrid[r][c]);
      }
    }

    let attempts = 0;
    let newGrid: CandyCell[][] = [];
    do {
      for (let i = flatCandies.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = flatCandies[i];
        flatCandies[i] = flatCandies[j];
        flatCandies[j] = temp;
      }

      newGrid = [];
      let idx = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        const row: CandyCell[] = [];
        for (let c = 0; c < GRID_SIZE; c++) {
          row.push({
            ...flatCandies[idx++],
            id: `candy-${r}-${c}-${Math.random().toString(36).substring(2, 7)}`,
          });
        }
        newGrid.push(row);
      }
      attempts++;
    } while ((hasMatches(newGrid) || !hasPossibleMoves(newGrid)) && attempts < 25);

    setBoard(newGrid);
  };

  // Find all matched coordinates with match lengths for special candy generation
  const findMatchesWithDetails = (grid: CandyCell[][]) => {
    const matchedCoords = new Set<string>();
    const horizontalRuns: { r: number; cStart: number; cEnd: number; len: number; type: CandyType }[] = [];
    const verticalRuns: { cStart: number; rStart: number; rEnd: number; len: number; type: CandyType }[] = [];

    // Horizontal check
    for (let r = 0; r < GRID_SIZE; r++) {
      let matchLen = 1;
      for (let c = 0; c < GRID_SIZE; c++) {
        const isSame = c < GRID_SIZE - 1 && grid[r][c]?.type === grid[r][c + 1]?.type;
        if (isSame) {
          matchLen++;
        } else {
          if (matchLen >= 3) {
            horizontalRuns.push({
              r,
              cStart: c - matchLen + 1,
              cEnd: c,
              len: matchLen,
              type: grid[r][c].type,
            });
            for (let i = 0; i < matchLen; i++) {
              matchedCoords.add(`${r},${c - i}`);
            }
          }
          matchLen = 1;
        }
      }
    }

    // Vertical check
    for (let c = 0; c < GRID_SIZE; c++) {
      let matchLen = 1;
      for (let r = 0; r < GRID_SIZE; r++) {
        const isSame = r < GRID_SIZE - 1 && grid[r][c]?.type === grid[r + 1][c]?.type;
        if (isSame) {
          matchLen++;
        } else {
          if (matchLen >= 3) {
            verticalRuns.push({
              cStart: c,
              rStart: r - matchLen + 1,
              rEnd: r,
              len: matchLen,
              type: grid[r][c].type,
            });
            for (let i = 0; i < matchLen; i++) {
              matchedCoords.add(`${r - i},${c}`);
            }
          }
          matchLen = 1;
        }
      }
    }

    const coords = Array.from(matchedCoords).map((coord) => {
      const [r, c] = coord.split(',').map(Number);
      return { r, c };
    });

    return { coords, horizontalRuns, verticalRuns };
  };

  const isAdjacent = (r1: number, c1: number, r2: number, c2: number) => {
    return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
  };

  // Execute Swap & cascade loop
  const handleSwap = async (r1: number, c1: number, r2: number, c2: number) => {
    if (isProcessing) return;
    setIsProcessing(true);
    setSelectedCell(null);
    playSfx('swap');

    // Haptic vibration on mobile
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(25);
    }

    // Check COLOR BOMB swap combos
    const cell1 = board[r1][c1];
    const cell2 = board[r2][c2];

    // Double Color Bomb combo -> Super Board Clear!
    if (cell1.special === 'color_bomb' && cell2.special === 'color_bomb') {
      playSfx('sugar');
      showComboToast('SUPER COLOR BOMB! 🌈💥', 'Entire board cleared!');
      setScreenShake(true);
      setTimeout(() => setScreenShake(false), 500);

      const nextGrid = board.map((row) => row.map((cell) => ({ ...cell })));
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          nextGrid[r][c].isMatched = true;
        }
      }

      const earned = GRID_SIZE * GRID_SIZE * 120;
      const newScore = scoreRef.current + earned;
      scoreRef.current = newScore;
      setScore(newScore);
      addFloatingScore(50, 50, `+${earned} 🌈 MEGA BOMB!`);

      setBoard([...nextGrid]);
      await new Promise((resolve) => setTimeout(resolve, 350));

      const newMoves = movesLeft - 1;
      setMovesLeft(newMoves);
      await processCascades(nextGrid, newMoves, undefined, newScore);
      return;
    }

    // Single Color Bomb combo
    if (cell1.special === 'color_bomb' || cell2.special === 'color_bomb') {
      const bombR = cell1.special === 'color_bomb' ? r1 : r2;
      const bombC = cell1.special === 'color_bomb' ? c1 : c2;
      const targetType = cell1.special === 'color_bomb' ? cell2.type : cell1.type;

      await triggerColorBombZap(bombR, bombC, targetType);
      return;
    }

    // Standard swap clone
    const nextGrid = board.map((row) => row.map((cell) => ({ ...cell })));
    const temp = nextGrid[r1][c1];
    nextGrid[r1][c1] = nextGrid[r2][c2];
    nextGrid[r2][c2] = temp;

    const { coords } = findMatchesWithDetails(nextGrid);

    // If no match formed, revert swap smoothly
    if (coords.length === 0) {
      setBoard(nextGrid);
      setTimeout(() => {
        const reverted = nextGrid.map((row) => row.map((cell) => ({ ...cell })));
        reverted[r1][c1] = nextGrid[r2][c2];
        reverted[r2][c2] = nextGrid[r1][c1];
        setBoard(reverted);
        setIsProcessing(false);
      }, 240);
      return;
    }

    // Decrement move
    const newMoves = movesLeft - 1;
    setMovesLeft(newMoves);
    setBoard(nextGrid);

    // Run Cascades with current live score
    await processCascades(nextGrid, newMoves, { swapR: r2, swapC: c2 }, scoreRef.current);
  };

  // Color Bomb Special Action
  const triggerColorBombZap = async (bombR: number, bombC: number, targetType: CandyType) => {
    playSfx('laser');
    setScreenShake(true);
    setTimeout(() => setScreenShake(false), 450);

    const nextGrid = board.map((row) => row.map((cell) => ({ ...cell })));
    nextGrid[bombR][bombC].isMatched = true;

    let zappedCount = 1;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (nextGrid[r][c].type === targetType) {
          nextGrid[r][c].isMatched = true;
          zappedCount++;
        }
      }
    }

    const earned = zappedCount * 120;
    const newScore = scoreRef.current + earned;
    scoreRef.current = newScore;
    setScore(newScore);
    addFloatingScore(50, 50, `+${earned} 💥 COLOR BOMB!`);
    showComboToast('COLOR BOMB ZAP! 🌈', `Eliminated all ${targetType.toUpperCase()} candies!`);

    setBoard([...nextGrid]);
    await new Promise((resolve) => setTimeout(resolve, 350));

    const newMoves = movesLeft - 1;
    setMovesLeft(newMoves);
    await processCascades(nextGrid, newMoves, undefined, newScore);
  };

  // Cascading match & refill loop
  const processCascades = async (
    currentGrid: CandyCell[][],
    currentMovesLeft: number,
    lastSwap?: { swapR: number; swapC: number },
    initialScore?: number
  ) => {
    let grid = currentGrid.map((row) => row.map((cell) => ({ ...cell })));
    let cascadeIteration = 0;
    let accumulatedScore = initialScore !== undefined ? initialScore : scoreRef.current;

    while (true) {
      const { coords, horizontalRuns, verticalRuns } = findMatchesWithDetails(grid);
      if (coords.length === 0) break;

      cascadeIteration++;

      // Trigger Specials Creation:
      // Match 5 -> Color Bomb
      // Match 4 Horizontal -> Vertical Striped
      // Match 4 Vertical -> Horizontal Striped
      let specialCreated = false;
      const matchedToClear = new Set(coords.map((c) => `${c.r},${c.c}`));

      // Check 5-match for Color Bomb
      const fiveRun = [...horizontalRuns, ...verticalRuns].find((run) => run.len >= 5);
      if (fiveRun) {
        const placeR = 'r' in fiveRun ? fiveRun.r : fiveRun.rStart + 2;
        const placeC = 'r' in fiveRun ? fiveRun.cStart + 2 : fiveRun.cStart;
        grid[placeR][placeC] = {
          id: `bomb-${Date.now()}-${Math.random()}`,
          type: 'yellow',
          special: 'color_bomb',
          isMatched: false,
        };
        matchedToClear.delete(`${placeR},${placeC}`);
        specialCreated = true;
        showComboToast('COLOR BOMB! 🍫', 'Match 5 Miracle!');
        playSfx('sugar');
      }

      // Check 4-match for Striped Candies
      if (!specialCreated) {
        const fourH = horizontalRuns.find((run) => run.len === 4);
        if (fourH) {
          const placeR = fourH.r;
          const placeC = lastSwap && lastSwap.swapR === fourH.r ? lastSwap.swapC : fourH.cStart + 1;
          grid[placeR][placeC] = {
            id: `striped-v-${Date.now()}-${Math.random()}`,
            type: fourH.type,
            special: 'striped_v',
            isMatched: false,
          };
          matchedToClear.delete(`${placeR},${placeC}`);
          showComboToast('STRIPED CANDY! ⚡', 'Vertical Laser Blast Ready!');
          playSfx('combo');
          specialCreated = true;
        }

        const fourV = verticalRuns.find((run) => run.len === 4);
        if (fourV && !specialCreated) {
          const placeC = fourV.cStart;
          const placeR = lastSwap && lastSwap.swapC === fourV.cStart ? lastSwap.swapR : fourV.rStart + 1;
          grid[placeR][placeC] = {
            id: `striped-h-${Date.now()}-${Math.random()}`,
            type: fourV.type,
            special: 'striped_h',
            isMatched: false,
          };
          matchedToClear.delete(`${placeR},${placeC}`);
          showComboToast('STRIPED CANDY! ⚡', 'Horizontal Laser Blast Ready!');
          playSfx('combo');
          specialCreated = true;
        }
      }

      // Trigger Striped Candy Blasts
      const activatedStripes: { r: number; c: number; special: SpecialType }[] = [];
      coords.forEach(({ r, c }) => {
        if (grid[r][c]?.special === 'striped_h' || grid[r][c]?.special === 'striped_v') {
          activatedStripes.push({ r, c, special: grid[r][c].special });
        }
      });

      if (activatedStripes.length > 0) {
        playSfx('laser');
        setScreenShake(true);
        setTimeout(() => setScreenShake(false), 400);

        activatedStripes.forEach(({ r, c, special }) => {
          if (special === 'striped_h') {
            triggerLaserRay('row', r);
            for (let col = 0; col < GRID_SIZE; col++) matchedToClear.add(`${r},${col}`);
          } else if (special === 'striped_v') {
            triggerLaserRay('col', c);
            for (let row = 0; row < GRID_SIZE; row++) matchedToClear.add(`${row},${c}`);
          }
        });
      }

      // Calculate Points & Floating Score Indicators
      const totalPopped = matchedToClear.size;
      const pointsEarned = totalPopped * 60 * cascadeIteration;
      accumulatedScore += pointsEarned;
      scoreRef.current = accumulatedScore;
      setScore(accumulatedScore);

      // Trigger Floating Score
      const firstCoord = coords[0] || { r: 3, c: 3 };
      addFloatingScore(
        ((firstCoord.c + 0.5) / GRID_SIZE) * 100,
        ((firstCoord.r + 0.5) / GRID_SIZE) * 100,
        `+${pointsEarned}`
      );

      playSfx('pop', cascadeIteration);

      // Combo announcements
      if (cascadeIteration === 2) {
        showComboToast('SWEET! 🍬', '2x Cascade');
        playSfx('combo');
      } else if (cascadeIteration === 3) {
        showComboToast('TASTY! 🍓', '3x Mega Crush');
        playSfx('combo');
      } else if (cascadeIteration === 4) {
        showComboToast('DELICIOUS! 🌟', '4x Super Combo');
        playSfx('sugar');
      } else if (cascadeIteration >= 5) {
        showComboToast('SUGAR CRUSH! 💥', `${cascadeIteration}x Insane Combo!`);
        playSfx('sugar');
      }

      // Mark cleared candies
      matchedToClear.forEach((key) => {
        const [r, c] = key.split(',').map(Number);
        if (grid[r] && grid[r][c]) {
          grid[r][c].isMatched = true;
        }
      });
      setBoard(grid.map((row) => [...row]));

      // Wait for pop animation
      await new Promise((resolve) => setTimeout(resolve, 240));

      // Gravity: drop candies down
      for (let c = 0; c < GRID_SIZE; c++) {
        let emptySpots = 0;
        for (let r = GRID_SIZE - 1; r >= 0; r--) {
          if (grid[r][c].isMatched) {
            emptySpots++;
          } else if (emptySpots > 0) {
            grid[r + emptySpots][c] = grid[r][c];
            grid[r][c] = {
              id: `empty-${r}-${c}`,
              type: CANDY_TYPES[0],
              isMatched: true,
            };
          }
        }

        // Fill top empty spots with new random candies
        for (let r = 0; r < emptySpots; r++) {
          grid[r][c] = {
            id: `new-${r}-${c}-${Math.random().toString(36).substring(2, 7)}`,
            type: CANDY_TYPES[Math.floor(Math.random() * CANDY_TYPES.length)],
            isNew: true,
          };
        }
      }

      setBoard(grid.map((row) => [...row]));
      await new Promise((resolve) => setTimeout(resolve, 220));
    }

    setIsProcessing(false);

    // After cascade, check if moves are still possible. If not, auto-shuffle!
    if (!hasPossibleMoves(grid) && accumulatedScore < targetScore && currentMovesLeft > 0) {
      shuffleBoard(grid);
    }

    // Check Victory or Game Over
    checkLevelEnding(accumulatedScore, currentMovesLeft);
  };

  const addFloatingScore = (xPct: number, yPct: number, text: string) => {
    const id = `score-${Date.now()}-${Math.random()}`;
    setFloatingScores((prev) => [...prev.slice(-3), { id, xPct, yPct, text }]);
    setTimeout(() => {
      setFloatingScores((prev) => prev.filter((s) => s.id !== id));
    }, 900);
  };

  const triggerLaserRay = (type: 'row' | 'col', index: number) => {
    const id = `laser-${Date.now()}-${Math.random()}`;
    setLaserRays((prev) => [...prev, { id, type, index }]);
    setTimeout(() => {
      setLaserRays((prev) => prev.filter((l) => l.id !== id));
    }, 350);
  };

  const showComboToast = (text: string, sub: string) => {
    setComboBanner({ text, sub });
    setTimeout(() => {
      setComboBanner(null);
    }, 1100);
  };

  // Evaluate Level Cleared vs Out of Moves
  const checkLevelEnding = (currentScore: number, remainingMoves: number) => {
    if (currentScore >= targetScore) {
      handleVictory(currentScore, remainingMoves);
    } else if (remainingMoves <= 0) {
      playSfx('fail');
      setShowLoseModal(true);
    }
  };

  // Victory Submission to Backend
  const handleVictory = async (finalScore: number, remainingMoves: number) => {
    if (submitting) return;
    setSubmitting(true);
    playSfx('win');

    const stars = finalScore >= targetScore * 1.5 ? 3 : finalScore >= targetScore * 1.2 ? 2 : 1;

    try {
      const res = await fetch('/api/rewards/candy-crush/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          level: playingLevel,
          score: finalScore,
          stars,
          movesRemaining: remainingMoves,
          movesLeft: remainingMoves,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to submit victory');
      }

      const pointsAwarded = Number(
        json.data.pointsAwarded ??
          (json.data.rewardAmount ? Math.round(json.data.rewardAmount * 100) : 50)
      );
      const cashEquivalent = Number(
        json.data.cashEquivalent ?? Number((pointsAwarded / 100).toFixed(2))
      );

      setLastWinResult({
        reward: cashEquivalent,
        pointsAwarded,
        cashEquivalent,
        stars: json.data.stars || stars,
        score: finalScore,
        level: playingLevel,
      });

      setShowWinModal(true);

      setTimeout(() => playSfx('star', 1), 300);
      if (stars >= 2) setTimeout(() => playSfx('star', 2), 650);
      if (stars >= 3) setTimeout(() => playSfx('star', 3), 1000);

      if (onBalanceUpdated) onBalanceUpdated();

      // Refresh server stats in background WITHOUT wiping out the win modal or reinitializing the board!
      const nextLvl = json.data.nextLevel || playingLevel + 1;
      await fetchCandyCrushState(nextLvl, false);
    } catch (err: any) {
      toast(err.message || 'Error recording level win', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Cell Click / Tap handler (with ghost click suppression for mobile touchscreens)
  const handleCellClick = (r: number, c: number, fromTouch = false) => {
    // If a mobile touch just occurred within 650ms, block synthetic mouse click to prevent double-toggle/deselection
    if (!fromTouch && Date.now() - lastTouchTimeRef.current < 650) {
      return;
    }

    if (isProcessing || showWinModal || showLoseModal) return;

    if (!selectedCell) {
      setSelectedCell({ r, c });
      playSfx('swap');
      return;
    }

    if (selectedCell.r === r && selectedCell.c === c) {
      setSelectedCell(null);
      return;
    }

    if (isAdjacent(selectedCell.r, selectedCell.c, r, c)) {
      handleSwap(selectedCell.r, selectedCell.c, r, c);
    } else {
      setSelectedCell({ r, c });
      playSfx('swap');
    }
  };

  // Touch Swipe for mobile drag-to-swap
  const handleTouchStart = (r: number, c: number, e: React.TouchEvent) => {
    lastTouchTimeRef.current = Date.now();
    if (isProcessing) return;
    const touch = e.touches[0];
    touchStartRef.current = { r, c, x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (r: number, c: number, e: React.TouchEvent) => {
    lastTouchTimeRef.current = Date.now();
    if (!touchStartRef.current || isProcessing) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    // Tap detected
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) {
      handleCellClick(r, c, true);
      return;
    }

    // Swipe gesture detected
    let targetR = r;
    let targetC = c;
    if (Math.abs(dx) > Math.abs(dy)) {
      targetC = dx > 0 ? c + 1 : c - 1;
    } else {
      targetR = dy > 0 ? r + 1 : r - 1;
    }

    if (targetR >= 0 && targetR < GRID_SIZE && targetC >= 0 && targetC < GRID_SIZE) {
      handleSwap(r, c, targetR, targetC);
    }
  };

  // Next Level Handler (Advances level and initializes new board)
  const handleNextLevel = () => {
    setShowWinModal(false);
    const nextLvl = (lastWinResult?.level ?? playingLevel) + 1;
    setPlayingLevel(nextLvl);
    initLevel(nextLvl);
  };

  // Retry Current Level
  const handleRetryLevel = () => {
    initLevel(playingLevel);
  };

  const scorePct = Math.min(100, Math.floor((score / targetScore) * 100));
  const hasActivePlan = serverData?.hasActivePlan ?? true;

  if (loading) {
    return (
      <div className="w-full bg-slate-900/95 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 flex flex-col items-center justify-center min-h-[380px] text-center">
        <div className="relative w-16 h-16 mb-3">
          <div className="absolute inset-0 rounded-full border-4 border-rose-500/20 animate-ping"></div>
          <div className="w-16 h-16 rounded-full border-4 border-rose-500 border-t-transparent animate-spin flex items-center justify-center text-2xl">
            🍬
          </div>
        </div>
        <h3 className="text-lg font-bold text-white">Loading Candy Crush Saga...</h3>
        <p className="text-slate-400 text-xs mt-1">Preparing juicy candies & progressive cash rewards</p>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full max-w-full bg-gradient-to-b from-slate-900 via-purple-950/40 to-slate-950 border border-purple-500/25 rounded-2xl sm:rounded-3xl p-3 sm:p-5 shadow-2xl overflow-hidden box-border ${
        screenShake ? 'animate-wiggle' : ''
      }`}
    >
      {/* Decorative Glow Orbs */}
      <div className="absolute -top-24 -left-24 w-60 h-60 bg-rose-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-60 h-60 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-purple-500/15">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-rose-500 via-purple-600 to-amber-500 p-0.5 shadow-lg shadow-rose-500/20 flex items-center justify-center shrink-0">
            <div className="w-full h-full bg-slate-950/70 rounded-[14px] flex items-center justify-center text-xl sm:text-2xl">
              🍬
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-base sm:text-xl font-black bg-gradient-to-r from-rose-400 via-pink-300 to-amber-300 bg-clip-text text-transparent tracking-tight truncate">
                CANDY CRUSH SAGA
              </h2>
              <span className="px-1.5 py-0.2 rounded-full text-[9px] sm:text-[10px] font-black bg-gradient-to-r from-rose-500 to-amber-500 text-white uppercase tracking-wider">
                MAIN GAME
              </span>
            </div>
            <p className="text-[11px] text-purple-200/70 font-medium flex items-center gap-1 truncate">
              <span>Continuous Play • Har Level Par Zada Cash</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
            </p>
          </div>
        </div>

        {/* Global Controls & Stats */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Sound Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 text-slate-300 transition-colors"
            title={soundEnabled ? 'Mute Sounds' : 'Unmute Sounds'}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
          </button>

          {/* Level Badge */}
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-950/60 border border-purple-500/30">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[11px] font-bold text-purple-200">Lvl</span>
            <span className="text-xs sm:text-sm font-black text-amber-300">#{playingLevel}</span>
          </div>

          {/* Total Stars */}
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span className="text-xs sm:text-sm font-black text-amber-300">
              {serverData?.progress.totalStars ?? 0}
            </span>
          </div>

          {/* Reward Points Balance */}
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-500/30">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs sm:text-sm font-black text-amber-300">
              {(serverData?.userRewardPoints ?? 0).toLocaleString()} Pts
            </span>
          </div>
        </div>
      </div>

      {/* Plan Notice Banner if no active plan */}
      {!hasActivePlan && (
        <div className="mt-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-2.5 text-amber-300 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="w-4 h-4 shrink-0 text-amber-400" />
            <span className="truncate">Active Investment Plan unlocks real cash withdrawals!</span>
          </div>
          <Link
            href="/plans"
            className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-bold hover:brightness-110 shrink-0 text-[11px]"
          >
            View Plans
          </Link>
        </div>
      )}

      {/* Game HUD (Moves Left, Target, Stars, Rewards) */}
      <div className="mt-3 grid grid-cols-3 gap-1.5 sm:gap-3">
        {/* Moves Left */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-2 sm:p-2.5 flex flex-col items-center justify-center text-center shadow-inner min-w-0">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase tracking-wider truncate">Moves</span>
          <span
            className={`text-lg sm:text-2xl font-black tracking-tight ${
              movesLeft <= 5 ? 'text-rose-400 animate-pulse' : 'text-white'
            }`}
          >
            {movesLeft}
          </span>
        </div>

        {/* Score & Target Progress */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-2 sm:p-2.5 flex flex-col justify-center shadow-inner min-w-0">
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] mb-1">
            <span className="text-slate-400 truncate">Target: {targetScore}</span>
            <span className="text-amber-300 font-black">{score}</span>
          </div>
          {/* Progress bar */}
          <div className="relative w-full h-2 sm:h-2.5 bg-slate-800 rounded-full overflow-hidden p-0.5">
            <div
              className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${scorePct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[8px] sm:text-[9px] text-slate-400 font-semibold mt-1">
            <span className="flex items-center gap-0.5">
              <Star className={`w-2.5 h-2.5 ${score >= targetScore ? 'text-amber-400 fill-amber-400' : 'text-slate-600'}`} />
              1★
            </span>
            <span className="flex items-center gap-0.5">
              <Star className={`w-2.5 h-2.5 ${score >= targetScore * 1.2 ? 'text-amber-400 fill-amber-400' : 'text-slate-600'}`} />
              2★
            </span>
            <span className="flex items-center gap-0.5">
              <Star className={`w-2.5 h-2.5 ${score >= targetScore * 1.5 ? 'text-amber-400 fill-amber-400' : 'text-slate-600'}`} />
              3★
            </span>
          </div>
        </div>

        {/* Points Reward Value */}
        <div className="bg-gradient-to-br from-amber-950/40 to-slate-950/70 border border-amber-500/20 rounded-2xl p-2 sm:p-2.5 flex flex-col items-center justify-center text-center shadow-inner min-w-0">
          <span className="text-[10px] sm:text-[11px] font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-0.5 truncate">
            <Coins className="w-3 h-3 shrink-0" />
            <span className="truncate">Reward</span>
          </span>
          <span className="text-sm sm:text-lg font-black text-amber-300 truncate font-mono">
            1–100 Pts
          </span>
          <span className="text-[8px] sm:text-[9px] text-emerald-400/80 font-medium truncate">100 Pts = ₹1</span>
        </div>
      </div>

      {/* Main Board Container (Responsive Auto-Sizing Fluid Grid) */}
      <div className="w-full flex flex-col items-center justify-center my-3 select-none">
        <div
          className="relative w-full max-w-[min(100%,375px)] aspect-square p-1.5 sm:p-2.5 rounded-2xl sm:rounded-3xl bg-slate-950/95 border-2 sm:border-4 border-purple-500/30 shadow-[0_8px_32px_rgba(0,0,0,0.6)] box-border flex items-center justify-center overflow-hidden touch-none"
          style={{ touchAction: 'none' }}
          onTouchMove={(e) => {
            if (e.cancelable) e.preventDefault();
          }}
        >
          {/* Dynamic Laser Ray Blasts */}
          {laserRays.map((laser) => {
            if (laser.type === 'row') {
              const topPct = ((laser.index + 0.5) / GRID_SIZE) * 100;
              return (
                <div
                  key={laser.id}
                  className="absolute inset-x-0 h-4 -translate-y-1/2 z-40 bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_20px_#00ffff] pointer-events-none animate-pulse"
                  style={{ top: `${topPct}%` }}
                />
              );
            } else {
              const leftPct = ((laser.index + 0.5) / GRID_SIZE) * 100;
              return (
                <div
                  key={laser.id}
                  className="absolute inset-y-0 w-4 -translate-x-1/2 z-40 bg-gradient-to-b from-transparent via-cyan-300 to-transparent shadow-[0_0_20px_#00ffff] pointer-events-none animate-pulse"
                  style={{ left: `${leftPct}%` }}
                />
              );
            }
          })}

          {/* Floating Score Indicators */}
          {floatingScores.map((fs) => (
            <div
              key={fs.id}
              className="absolute z-50 pointer-events-none font-black text-sm sm:text-base text-yellow-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] animate-float-fade"
              style={{
                left: `${fs.xPct}%`,
                top: `${fs.yPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              {fs.text}
            </div>
          ))}

          {/* Dynamic Combo Toast Overlay */}
          {comboBanner && (
            <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 z-40 pointer-events-none flex flex-col items-center justify-center animate-bounce">
              <div className="px-4 py-2 rounded-2xl bg-gradient-to-r from-rose-600 via-amber-500 to-purple-600 text-white font-black text-base sm:text-xl shadow-2xl border-2 border-white/70 tracking-wider text-center drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]">
                {comboBanner.text}
                <div className="text-[10px] sm:text-xs font-bold text-amber-200 mt-0.5 tracking-normal">
                  {comboBanner.sub}
                </div>
              </div>
            </div>
          )}

          {/* 7x7 Match-3 Grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 w-full h-full">
            {board.map((row, r) =>
              row.map((cell, c) => {
                const isSelected = selectedCell?.r === r && selectedCell?.c === c;

                return (
                  <div
                    key={cell.id}
                    onClick={() => handleCellClick(r, c, false)}
                    onTouchStart={(e) => handleTouchStart(r, c, e)}
                    onTouchEnd={(e) => handleTouchEnd(r, c, e)}
                    className={`relative w-full h-full aspect-square rounded-lg sm:rounded-xl cursor-pointer flex items-center justify-center transition-all duration-150 select-none box-border touch-none ${
                      cell.isMatched
                        ? 'scale-0 opacity-0 transition-transform duration-200'
                        : cell.isNew
                        ? 'animate-fade-in'
                        : isSelected
                        ? 'bg-purple-900/40 ring-2 ring-white z-20 scale-105'
                        : 'bg-slate-900/60 hover:bg-slate-800/60 active:scale-95'
                    }`}
                  >
                    <CandyIcon
                      type={cell.type}
                      special={cell.special}
                      isSelected={isSelected}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Action Controls & Instructions */}
        <div className="mt-2.5 flex items-center justify-between w-full max-w-[390px] text-xs text-slate-400 px-1">
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <span>👆 Swipe or Tap adjacent candies</span>
          </span>
          <button
            onClick={handleRetryLevel}
            disabled={isProcessing}
            className="flex items-center gap-1 text-purple-300 hover:text-white transition-colors disabled:opacity-50 text-[11px] font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart Level</span>
          </button>
        </div>
      </div>

      {/* Level Roadmap & Continuous Progression Footer */}
      <div className="mt-3 pt-3 border-t border-purple-500/15">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-amber-400" />
              <span>Level Rewards Progression (No Wait Time)</span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Har level par reward badhta hai. Ek level jeeto aur agla level turant khelo!
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-right">
              <div className="text-[9px] text-slate-400 uppercase font-semibold">Total Candy Points</div>
              <div className="text-xs sm:text-sm font-black text-amber-400 font-mono">
                {(serverData?.progress.totalPointsEarned ?? Math.round(Number(serverData?.progress.totalRewardsEarned || 0) * 100)).toLocaleString()} Pts
              </div>
            </div>
          </div>
        </div>

        {/* Level Map Badges */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lvl) => {
            const isCompleted = (serverData?.progress.highestLevelUnlocked || 1) > lvl;
            const isCurrent = playingLevel === lvl;
            const isLocked = lvl > (serverData?.progress.highestLevelUnlocked || 1);

            return (
              <button
                key={lvl}
                disabled={isLocked}
                onClick={() => {
                  setPlayingLevel(lvl);
                  initLevel(lvl);
                }}
                className={`min-w-[62px] p-1.5 sm:p-2 rounded-xl flex flex-col items-center justify-center border transition-all ${
                  isCurrent
                    ? 'bg-gradient-to-br from-rose-500/20 to-purple-600/30 border-rose-400 text-white shadow-lg shadow-rose-500/20 scale-105'
                    : isCompleted
                    ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/40'
                    : isLocked
                    ? 'bg-slate-900/40 border-slate-800 text-slate-600 cursor-not-allowed opacity-60'
                    : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-1 text-[10px] font-bold">
                  {isLocked ? <Lock className="w-2.5 h-2.5" /> : isCompleted ? <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" /> : '🍬'}
                  <span>Lvl {lvl}</span>
                </div>
                <div className="text-[9px] font-semibold text-amber-300 mt-0.5 font-mono">
                  1–100 Pts
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 🌟 LEVEL VICTORY MODAL 🌟 */}
      {showWinModal && lastWinResult && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in">
          <div className="relative w-full max-w-sm sm:max-w-md bg-gradient-to-b from-purple-900 via-slate-900 to-slate-950 border-2 border-amber-400/50 rounded-3xl p-5 sm:p-6 shadow-2xl text-center overflow-hidden">
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-60 h-60 bg-amber-400/20 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10">
              <span className="text-4xl animate-bounce inline-block mb-1">🎉</span>
              <h3 className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-300 via-rose-300 to-purple-300 bg-clip-text text-transparent">
                SWEET VICTORY!
              </h3>
              <p className="text-xs text-purple-200 mt-0.5 font-medium">
                Level {lastWinResult.level} Cleared Successfully!
              </p>

              {/* 3 Stars Animation */}
              <div className="flex items-center justify-center gap-2.5 my-3.5">
                {[1, 2, 3].map((starNum) => (
                  <div
                    key={starNum}
                    className={`transform transition-all duration-300 ${
                      lastWinResult.stars >= starNum
                        ? 'scale-125 text-amber-400 fill-amber-400 filter drop-shadow-[0_0_12px_rgba(251,191,36,0.8)] animate-pulse'
                        : 'text-slate-700'
                    }`}
                  >
                    <Star className="w-8 h-8 sm:w-10 sm:h-10" />
                  </div>
                ))}
              </div>

              {/* Points Reward Card */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/15 via-purple-950/50 to-slate-900/80 border border-amber-500/40 my-3.5 shadow-inner">
                <span className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
                  Reward Points Won
                </span>
                <div className="text-2xl sm:text-3xl font-black text-amber-400 mt-1 flex items-center justify-center gap-1.5 font-mono">
                  <Coins className="w-6 h-6 text-amber-400" />
                  <span>+{lastWinResult.pointsAwarded ?? Math.round(Number(lastWinResult.reward || 0) * 100)} Points</span>
                </div>
                <p className="text-xs font-bold text-emerald-400 mt-0.5">
                  ≈ ₹{Number(lastWinResult.cashEquivalent ?? lastWinResult.reward ?? 0).toFixed(2)} Cash Value (100 Pts = ₹1.00)
                </p>
                <p className="text-[10px] text-slate-300 mt-1">
                  Added to Reward Points! Convert to cash anytime in the Rewards Hub.
                </p>
              </div>

              {/* Score summary */}
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-300 mb-4">
                <div className="p-2 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-slate-400 text-[9px]">FINAL SCORE</div>
                  <div className="text-sm sm:text-base font-extrabold text-amber-300">
                    {lastWinResult.score.toLocaleString()}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-slate-400 text-[9px]">STAR BONUS</div>
                  <div className="text-sm sm:text-base font-extrabold text-purple-300">
                    {lastWinResult.stars === 3 ? '+25% Extra!' : lastWinResult.stars === 2 ? '+10% Extra' : 'Standard'}
                  </div>
                </div>
              </div>

              {/* Instant Next Level Button - NO DELAY! */}
              <div className="flex flex-col gap-2">
                <button
                  onClick={handleNextLevel}
                  className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-amber-400 via-rose-500 to-purple-600 text-slate-950 font-black text-sm sm:text-base shadow-xl shadow-rose-500/25 hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                  <span>PLAY LEVEL {lastWinResult.level + 1}</span>
                  <ArrowRight className="w-4 h-4 text-slate-950" />
                </button>

                <button
                  onClick={() => setShowWinModal(false)}
                  className="w-full py-2 text-xs font-bold text-slate-400 hover:text-white transition-colors"
                >
                  Back to Hub
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ❌ OUT OF MOVES MODAL ❌ */}
      {showLoseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in">
          <div className="relative w-full max-w-sm sm:max-w-md bg-gradient-to-b from-rose-950 via-slate-900 to-slate-950 border border-rose-500/40 rounded-3xl p-5 sm:p-6 shadow-2xl text-center">
            <span className="text-3xl sm:text-4xl inline-block mb-1">💔</span>
            <h3 className="text-xl sm:text-2xl font-black text-rose-300">OUT OF MOVES!</h3>
            <p className="text-xs text-slate-300 mt-1">
              Target was {targetScore.toLocaleString()} pts. You achieved {score.toLocaleString()} pts.
            </p>

            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 my-3 text-xs text-slate-300">
              <p>Koi cooldown ya penalty nahi hai! Turant dobara khele aur level clear karein.</p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                onClick={handleRetryLevel}
                className="w-full py-2.5 px-5 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 text-slate-950 font-black text-xs sm:text-sm shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-950" />
                <span>TRY LEVEL {playingLevel} AGAIN</span>
              </button>
              <button
                onClick={() => setShowLoseModal(false)}
                className="w-full py-1.5 text-xs font-bold text-slate-400 hover:text-white transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
