'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Clock,
  Flame,
  LineChart as LineChartIcon,
  Shield,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Bot,
  Zap,
  Activity,
  Radio,
  Lock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import {
  isSoundEnabled,
  toggleSound,
  playLeadChangeSound,
  playTensionBeep,
  playVictorySound,
  playTickSound,
} from '@/lib/soundFx';

interface PickItem {
  id?: number;
  symbol: string;
  name?: string;
  asset_type?: string;
  buy_price: number | string;
  quantity: number | string;
  allocated_amount: number | string;
  currentPrice?: number;
  currentValue?: number;
  profit?: number;
  profitPct?: number;
}

interface Participant {
  id: number;
  user_id: number;
  user_name?: string;
  team: 'TEAM_A' | 'TEAM_B';
  slot_number: number;
  is_ready: boolean;
  profitPercentage?: number;
  currentCapital?: number;
  profitAmount?: number;
  picks?: PickItem[];
}

interface BattleLivePortfolioTrackerProps {
  battle: any;
  currentUserId?: number;
  teamA: {
    players: Participant[];
    avgProfitPct: number;
  };
  teamB: {
    players: Participant[];
    avgProfitPct: number;
  };
  onSelectChartSymbol: (symbol: string) => void;
  selectedChartSymbol?: string;
  secondsRemaining?: number | null;
}

interface TimelinePoint {
  time: string;
  elapsedSecs: number;
  myTeamPct: number;
  oppTeamPct: number;
  delta: number;
}

interface CommentaryItem {
  id: string;
  timestamp: string;
  text: string;
  type: 'LEAD_CHANGE' | 'STOCK_SURGE' | 'TENSION' | 'START' | 'FINISH';
  badge: string;
}

export function BattleLivePortfolioTracker({
  battle,
  currentUserId,
  teamA,
  teamB,
  onSelectChartSymbol,
  selectedChartSymbol,
  secondsRemaining,
}: BattleLivePortfolioTrackerProps) {
  const [timelineData, setTimelineData] = useState<TimelinePoint[]>([]);
  const [activeViewTab, setActiveViewTab] = useState<'both' | 'chart' | 'stocks'>('both');
  const [filterTeam, setFilterTeam] = useState<'ALL' | 'MINE' | 'OPPONENT'>('ALL');
  const [soundActive, setSoundActive] = useState<boolean>(true);
  const [showAllCommentary, setShowAllCommentary] = useState<boolean>(false);
  const [commentaryList, setCommentaryList] = useState<CommentaryItem[]>([]);

  // Price flashes tracker: { symbol: 'up' | 'down' }
  const [priceFlashes, setPriceFlashes] = useState<Record<string, 'up' | 'down'>>({});
  const prevPricesRef = useRef<Record<string, number>>({});
  const prevLeadRef = useRef<number>(0);
  const hasTriggeredVictorySound = useRef<boolean>(false);

  // Initialize sound state
  useEffect(() => {
    setSoundActive(isSoundEnabled());
  }, []);

  const handleToggleSound = () => {
    const next = toggleSound();
    setSoundActive(next);
  };

  // Identify Current User & Teams
  const allPlayers = useMemo(
    () => [...(teamA?.players || []), ...(teamB?.players || [])],
    [teamA?.players, teamB?.players]
  );
  const myPlayer = allPlayers.find((p) => p.user_id === currentUserId);
  const myTeam = myPlayer?.team || 'TEAM_A';
  const isTeamA = myTeam === 'TEAM_A';

  const myTeamData = isTeamA ? teamA : teamB;
  const oppTeamData = isTeamA ? teamB : teamA;
  const myTeamName = isTeamA ? 'Team Alpha (You)' : 'Team Beta (You)';
  const oppTeamName = isTeamA ? 'Team Beta (Opponent)' : 'Team Alpha (Opponent)';

  const myTeamAvgPct = myTeamData?.avgProfitPct || 0;
  const oppTeamAvgPct = oppTeamData?.avgProfitPct || 0;
  const leadDelta = Number((myTeamAvgPct - oppTeamAvgPct).toFixed(2));
  const isWinning = leadDelta > 0;
  const isTied = leadDelta === 0;

  // Match timing - Synchronized directly with authoritative secondsRemaining prop
  const totalDurationMinutes = battle?.duration_minutes || 5;
  const totalDurationSecs = totalDurationMinutes * 60;

  // Single authoritative source of truth for remaining seconds
  const currentSeconds =
    secondsRemaining !== undefined && secondsRemaining !== null
      ? secondsRemaining
      : (battle?.seconds_remaining !== undefined && battle?.seconds_remaining !== null
          ? battle.seconds_remaining
          : totalDurationSecs);
  const safeRemaining = Math.min(totalDurationSecs, Math.max(0, currentSeconds));
  const elapsedSeconds = Math.min(totalDurationSecs, Math.max(0, totalDurationSecs - safeRemaining));
  const progressPercent = Math.min(100, Math.max(0, (elapsedSeconds / totalDurationSecs) * 100));

  // Tension heartbeat audio alert in final 30 seconds
  useEffect(() => {
    if (battle?.status === 'ACTIVE' && safeRemaining > 0 && safeRemaining <= 30 && safeRemaining % 5 === 0) {
      playTensionBeep();
    }
  }, [safeRemaining, battle?.status]);

  const formatSecs = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // AI Win Probability Simulation
  const winOdds = useMemo(() => {
    if (battle?.status !== 'ACTIVE' && battle?.status !== 'COMPLETED') {
      return { myOdds: 50, oppOdds: 50, status: 'Pre-Match Ready' };
    }

    if (battle?.status === 'COMPLETED') {
      const iWon = myTeamAvgPct > oppTeamAvgPct;
      return {
        myOdds: iWon ? 100 : myTeamAvgPct === oppTeamAvgPct ? 50 : 0,
        oppOdds: iWon ? 0 : myTeamAvgPct === oppTeamAvgPct ? 50 : 100,
        status: iWon ? 'Match Victory' : 'Match Concluded',
      };
    }

    // Time factor: as remaining time shrinks, current lead becomes exponentially decisive
    const timeDecay = Math.max(0.1, safeRemaining / totalDurationSecs);
    const leverage = (1 / timeDecay) * 8; // scaling factor
    const rawSpread = leadDelta * leverage;
    const probabilityMyTeam = 1 / (1 + Math.exp(-rawSpread / 10)); // logistic sigmoid

    const myOdds = Math.round(Math.min(98, Math.max(2, probabilityMyTeam * 100)));
    const oppOdds = 100 - myOdds;

    let status = 'Dead Heat Clash';
    if (myOdds >= 75) status = 'Dominant Lead';
    else if (myOdds <= 25) status = 'Underdog Rally Needed';
    else if (myOdds > 55) status = 'Slight Tactical Edge';
    else if (oppOdds > 55) status = 'Opponent Pressuring';

    return { myOdds, oppOdds, status };
  }, [battle?.status, safeRemaining, totalDurationSecs, leadDelta, myTeamAvgPct, oppTeamAvgPct]);

  // Track Lead Changes and Play Sound & Post AI Commentary
  useEffect(() => {
    if (battle?.status === 'COMPLETED' && !hasTriggeredVictorySound.current) {
      hasTriggeredVictorySound.current = true;
      playVictorySound();

      const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const winner = myTeamAvgPct > oppTeamAvgPct ? myTeamName : oppTeamName;
      setCommentaryList((prev) => [
        {
          id: `conclude-${Date.now()}`,
          timestamp: timeNow,
          text: `🏁 Match Concluded! Winner: ${winner} with ${Math.max(myTeamAvgPct, oppTeamAvgPct)}% return!`,
          type: 'FINISH',
          badge: 'WINNER',
        },
        ...prev.slice(0, 9),
      ]);
      return;
    }

    if (battle?.status !== 'ACTIVE') return;

    const prevLead = prevLeadRef.current;
    if ((prevLead <= 0 && leadDelta > 0) || (prevLead >= 0 && leadDelta < 0)) {
      playLeadChangeSound(leadDelta > 0);
      const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const leaderName = leadDelta > 0 ? myTeamName : oppTeamName;
      setCommentaryList((prev) => [
        {
          id: `lead-${Date.now()}`,
          timestamp: timeNow,
          text: `⚡ Lead Flip! ${leaderName} surged into the lead (${leadDelta > 0 ? `+${leadDelta}%` : `${leadDelta}%`})!`,
          type: 'LEAD_CHANGE',
          badge: 'LEAD FLIP',
        },
        ...prev.slice(0, 9),
      ]);
    }
    prevLeadRef.current = leadDelta;
  }, [leadDelta, battle?.status, myTeamAvgPct, oppTeamAvgPct, myTeamName, oppTeamName]);

  // Append Time-Series Data for Duel Chart
  useEffect(() => {
    if (!battle) return;

    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    setTimelineData((prev) => {
      const nextElapsed = prev.length === 0 ? 0 : prev[prev.length - 1].elapsedSecs + 3;
      const newPoint: TimelinePoint = {
        time: timeLabel,
        elapsedSecs: nextElapsed,
        myTeamPct: myTeamAvgPct,
        oppTeamPct: oppTeamAvgPct,
        delta: leadDelta,
      };

      const updated = [...prev, newPoint];
      if (updated.length > 50) return updated.slice(updated.length - 50);
      return updated;
    });
  }, [myTeamAvgPct, oppTeamAvgPct, leadDelta, battle?.status]);

  // Extract Picks & Detect Price Flashes
  const myPicks = myPlayer?.picks || [];
  const opponentPlayers = oppTeamData?.players || [];
  const opponentPicks = opponentPlayers.flatMap((p) =>
    (p.picks || []).map((pick) => ({ ...pick, ownerName: p.user_name || 'Opponent' }))
  );

  const allActivePicks = useMemo(() => {
    return [
      ...myPicks.map((p) => ({ ...p, isMyTeam: true, owner: 'You' })),
      ...opponentPicks.map((p) => ({ ...p, isMyTeam: false, owner: (p as any).ownerName })),
    ];
  }, [myPicks, opponentPicks]);

  useEffect(() => {
    const flashes: Record<string, 'up' | 'down'> = {};
    let hasFlash = false;

    allActivePicks.forEach((pick) => {
      const current = Number(pick.currentPrice || pick.buy_price);
      const prev = prevPricesRef.current[pick.symbol];

      if (prev !== undefined && prev !== current) {
        flashes[pick.symbol] = current > prev ? 'up' : 'down';
        hasFlash = true;
      }
      prevPricesRef.current[pick.symbol] = current;
    });

    if (hasFlash) {
      setPriceFlashes(flashes);
      playTickSound();
      const t = setTimeout(() => setPriceFlashes({}), 900);
      return () => clearTimeout(t);
    }
  }, [allActivePicks]);

  return (
    <div className="rounded-2xl sm:rounded-3xl bg-white border border-slate-200 p-3.5 sm:p-6 shadow-xs space-y-5 sm:space-y-6 overflow-hidden">
      {/* 1. Command Header: AI Radar Title & Sound Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black tracking-wider uppercase border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              AI Match Telemetry Active
            </span>
            <span className="text-[10px] font-mono font-bold text-slate-400">
              {battle?.room_code}
            </span>
          </div>

          <h2 className="text-base sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>Live Portfolio Clash Radar</span>
          </h2>
        </div>

        {/* Action Controls & Sound Toggle */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          {/* Sound FX Toggle */}
          <button
            type="button"
            onClick={handleToggleSound}
            className={`p-2 rounded-xl text-xs font-bold border transition-all touch-manipulation flex items-center gap-1.5 ${
              soundActive
                ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
            }`}
            title={soundActive ? 'Mute match sound effects' : 'Enable live match audio alerts'}
          >
            {soundActive ? <Volume2 className="w-4 h-4 text-blue-600" /> : <VolumeX className="w-4 h-4" />}
            <span className="text-[11px] hidden xs:inline">{soundActive ? 'Sound On' : 'Muted'}</span>
          </button>

          {/* Segmented View Switcher */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveViewTab('both')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                activeViewTab === 'both' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveViewTab('chart')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                activeViewTab === 'chart' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Timeline
            </button>
            <button
              onClick={() => setActiveViewTab('stocks')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                activeViewTab === 'stocks' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Stocks
            </button>
          </div>
        </div>
      </div>

      {/* 2. AI Win Probability Predictor Bar */}
      <div className="p-3 sm:p-4 rounded-2xl bg-gradient-to-r from-blue-50/60 via-slate-50/60 to-purple-50/60 border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 font-bold text-slate-800">
            <Bot className="w-4 h-4 text-blue-600" />
            <span className="text-[11px] uppercase tracking-wider font-extrabold text-slate-700">
              AI Win Probability Engine
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-mono font-bold">
              {winOdds.status}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono font-bold">
            <span className="text-blue-700">You: {winOdds.myOdds}%</span>
            <span className="text-slate-300">|</span>
            <span className="text-purple-700">Opp: {winOdds.oppOdds}%</span>
          </div>
        </div>

        {/* Animated Odds Split Bar */}
        <div className="h-3 w-full bg-slate-200/80 rounded-full overflow-hidden flex p-0.5 border border-slate-200">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-l-full transition-all duration-700 shadow-sm"
            style={{ width: `${winOdds.myOdds}%` }}
          />
          <div className="w-0.5 h-full bg-white shadow-xs" />
          <div
            className="h-full bg-gradient-to-r from-purple-500 to-purple-600 rounded-r-full flex-1 transition-all duration-700 shadow-sm"
          />
        </div>

        {/* Lead Summary Ticker */}
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-0.5">
          <span>{myTeamName}: <strong className={myTeamAvgPct >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{myTeamAvgPct >= 0 ? '+' : ''}{myTeamAvgPct}%</strong></span>
          <span className="font-sans font-bold text-slate-700">
            {isTied ? '⚖️ Tied Deadlock' : isWinning ? `🏆 You lead by +${leadDelta}%` : `⚡ Opponent leads by +${Math.abs(leadDelta)}%`}
          </span>
          <span>{oppTeamName}: <strong className={oppTeamAvgPct >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{oppTeamAvgPct >= 0 ? '+' : ''}{oppTeamAvgPct}%</strong></span>
        </div>
      </div>

      {/* 3. Multi-Asset Instant Candlestick Switcher Strip */}
      {allActivePicks.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            <span>Direct Candlestick Stream (Click to Analyze Asset)</span>
            <span className="text-blue-600">Active: {selectedChartSymbol}</span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x flex-nowrap pb-1">
            {allActivePicks.map((pick, idx) => {
              const sym = pick?.symbol || (pick as any)?.asset_symbol || '';
              const cleanSym = sym ? sym.replace('/', '') : '';
              const isSelected = selectedChartSymbol === cleanSym;
              const profitPct = Number(pick.profitPct || 0);
              const isUp = profitPct >= 0;

              return (
                <button
                  key={`${sym}-${idx}`}
                  type="button"
                  onClick={() => onSelectChartSymbol(cleanSym)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-2 border touch-manipulation ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm ring-2 ring-blue-500/20'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      pick.isMyTeam ? 'bg-blue-500' : 'bg-purple-500'
                    }`}
                    title={pick.isMyTeam ? 'My Stock' : "Opponent's Stock"}
                  />
                  <span>{pick.symbol}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      isSelected
                        ? isUp ? 'text-emerald-400' : 'text-rose-400'
                        : isUp ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {isUp ? '+' : ''}{profitPct}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Live Timeline Duel Area Chart */}
      {(activeViewTab === 'both' || activeViewTab === 'chart') && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                Real-Time Duel Return Curve (% Progression)
              </h3>
            </div>

            {/* Time Remaining & Round Duration Counter */}
            {battle?.status === 'ACTIVE' && (
              <div className="inline-flex items-center gap-2 font-mono text-xs font-bold text-slate-700 bg-slate-50 px-3 py-1 rounded-xl border border-slate-200/90 shadow-2xs">
                <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin-slow" />
                <span>Time Left: <strong className="text-amber-700 font-black">{formatSecs(safeRemaining)}</strong></span>
                <span className="text-slate-300">|</span>
                <span className="text-slate-500 font-normal">Round: {totalDurationMinutes}m</span>
              </div>
            )}
          </div>

          <div className="h-56 sm:h-64 w-full bg-slate-50/70 border border-slate-200/80 rounded-2xl p-2 sm:p-3 relative">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData.length > 0 ? timelineData : [{ time: '00:00', myTeamPct: 0, oppTeamPct: 0 }]}>
                <defs>
                  <linearGradient id="duelBlueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="duelPurpleGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9333EA" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#9333EA" stopOpacity={0.0} />
                  </linearGradient>
                </defs>

                <XAxis
                  dataKey="time"
                  stroke="#94A3B8"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${v}%`}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as TimelinePoint;
                      return (
                        <div className="p-3 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-xl text-xs space-y-1.5 font-sans">
                          <p className="font-mono text-[10px] text-slate-400 font-semibold border-b border-slate-100 pb-1">
                            ⏱️ Match Time: {data.time} ({formatSecs(data.elapsedSecs)})
                          </p>
                          <div className="flex items-center justify-between gap-4">
                            <span className="font-bold text-blue-600">{myTeamName}:</span>
                            <span className={`font-mono font-bold ${data.myTeamPct >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {data.myTeamPct >= 0 ? '+' : ''}{data.myTeamPct}%
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="font-bold text-purple-600">{oppTeamName}:</span>
                            <span className={`font-mono font-bold ${data.oppTeamPct >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {data.oppTeamPct >= 0 ? '+' : ''}{data.oppTeamPct}%
                            </span>
                          </div>
                          <div className="pt-1 border-t border-slate-100 text-[10px] font-bold text-slate-500">
                            Lead Delta: <span className="text-slate-900 font-mono">{data.delta > 0 ? `+${data.delta}% (You)` : `${data.delta}% (Opponent)`}</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="myTeamPct"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#duelBlueGradient)"
                  name={myTeamName}
                />
                <Area
                  type="monotone"
                  dataKey="oppTeamPct"
                  stroke="#9333EA"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#duelPurpleGradient)"
                  name={oppTeamName}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 5. Live Tactical Match Commentary Stream */}
      {commentaryList.length > 0 && (
        <div className="p-3 rounded-2xl bg-slate-900 text-white space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                Live AI Match Commentary
              </span>
            </div>
            {commentaryList.length > 1 && (
              <button
                type="button"
                onClick={() => setShowAllCommentary(!showAllCommentary)}
                className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
              >
                <span>{showAllCommentary ? 'Collapse' : `View All (${commentaryList.length})`}</span>
                {showAllCommentary ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            )}
          </div>

          <div className="space-y-1.5 font-mono text-xs">
            {(showAllCommentary ? commentaryList : commentaryList.slice(0, 1)).map((c) => (
              <div key={c.id} className="flex items-start gap-2 bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-slate-700/60 animate-in fade-in">
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold shrink-0">
                  {c.badge}
                </span>
                <span className="text-slate-200 text-xs flex-1">{c.text}</span>
                <span className="text-[10px] text-slate-400 shrink-0">{c.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Head-to-Head Marked Stocks Radar */}
      {(activeViewTab === 'both' || activeViewTab === 'stocks') && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                Marked Stocks Telemetry Matrix
              </h3>
            </div>

            {/* Filter buttons */}
            <div className="flex items-center gap-1">
              {(['ALL', 'MINE', 'OPPONENT'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterTeam(t)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all touch-manipulation ${
                    filterTeam === t
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t === 'ALL' ? 'All Picks' : t === 'MINE' ? 'My Stocks' : 'Opponent'}
                </button>
              ))}
            </div>
          </div>

          {/* Dual Columns: My Stocks vs Opponent's Stocks */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Card: My Marked Stocks */}
            {(filterTeam === 'ALL' || filterTeam === 'MINE') && (
              <div className="rounded-2xl bg-blue-50/40 border border-blue-200 p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-blue-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shadow-xs" />
                    <h4 className="text-xs font-black text-blue-900 uppercase tracking-wide">
                      My Marked Stocks
                    </h4>
                  </div>
                  <span
                    className={`text-xs font-mono font-black ${
                      myTeamAvgPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {myTeamAvgPct >= 0 ? '+' : ''}{myTeamAvgPct}%
                  </span>
                </div>

                {myPicks.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-xs">
                    No portfolio locked yet. Click &quot;Pick Trading Portfolio&quot; to choose your stocks.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {myPicks.map((pick, i) => {
                      const sym = pick?.symbol || (pick as any)?.asset_symbol || '';
                      const cleanSym = sym ? sym.replace('/', '') : '';
                      const isCurrentChart = selectedChartSymbol === cleanSym;
                      const profitPct = Number(pick.profitPct || 0);
                      const isUp = profitPct >= 0;
                      const flash = sym ? priceFlashes[sym] : undefined;

                      return (
                        <div
                          key={i}
                          onClick={() => onSelectChartSymbol(cleanSym)}
                          className={`p-3 rounded-xl bg-white border cursor-pointer transition-all hover:shadow-xs relative overflow-hidden ${
                            isCurrentChart
                              ? 'border-blue-500 shadow-xs ring-1 ring-blue-500'
                              : 'border-slate-200 hover:border-blue-300'
                          } ${
                            flash === 'up'
                              ? 'bg-emerald-50/60 border-emerald-400'
                              : flash === 'down'
                              ? 'bg-rose-50/60 border-rose-400'
                              : ''
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-black text-xs text-slate-900">{pick.symbol}</span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                {Math.round((Number(pick.allocated_amount) / 100000) * 100)}%
                              </span>
                            </div>

                            <div className="flex items-center gap-1 font-mono font-bold text-xs">
                              {isUp ? (
                                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
                              )}
                              <span className={isUp ? 'text-emerald-600' : 'text-rose-600'}>
                                {isUp ? '+' : ''}{profitPct}%
                              </span>
                            </div>
                          </div>

                          {/* Entry vs Live Price */}
                          <div className="mt-2 grid grid-cols-2 gap-2 text-[10px] text-slate-500 pt-1.5 border-t border-slate-100">
                            <div>
                              <span className="block text-slate-400 flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" />
                                Locked Entry:
                              </span>
                              <span className="font-mono font-bold text-slate-700">
                                {formatINR(Number(pick.buy_price))}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="block text-slate-400">Current Market:</span>
                              <span
                                className={`font-mono font-bold transition-colors ${
                                  flash === 'up'
                                    ? 'text-emerald-600'
                                    : flash === 'down'
                                    ? 'text-rose-600'
                                    : 'text-slate-900'
                                }`}
                              >
                                {formatINR(Number(pick.currentPrice || pick.buy_price))}
                              </span>
                            </div>
                          </div>

                          <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                            <span>Contribution: <strong className={isUp ? 'text-emerald-600' : 'text-rose-600'}>{formatINR(Number(pick.profit || 0))}</strong></span>
                            <span className="text-blue-600 font-bold hover:underline">
                              {isCurrentChart ? '● Active in Chart' : 'Load Candlestick →'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Right Card: Opponent's Marked Stocks */}
            {(filterTeam === 'ALL' || filterTeam === 'OPPONENT') && (
              <div className="rounded-2xl bg-purple-50/40 border border-purple-200 p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-purple-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-600 shadow-xs" />
                    <h4 className="text-xs font-black text-purple-900 uppercase tracking-wide">
                      Opponent&apos;s Marked Stocks
                    </h4>
                  </div>
                  <span
                    className={`text-xs font-mono font-black ${
                      oppTeamAvgPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {oppTeamAvgPct >= 0 ? '+' : ''}{oppTeamAvgPct}%
                  </span>
                </div>

                {opponentPicks.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-xs">
                    Opponent is picking their portfolio combination...
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {opponentPicks.map((pick: any, i) => {
                      const sym = pick?.symbol || pick?.asset_symbol || '';
                      const cleanSym = sym ? sym.replace('/', '') : '';
                      const isCurrentChart = selectedChartSymbol === cleanSym;
                      const profitPct = Number(pick.profitPct || 0);
                      const isUp = profitPct >= 0;
                      const flash = sym ? priceFlashes[sym] : undefined;

                      return (
                        <div
                          key={i}
                          onClick={() => onSelectChartSymbol(cleanSym)}
                          className={`p-3 rounded-xl bg-white border cursor-pointer transition-all hover:shadow-xs relative overflow-hidden ${
                            isCurrentChart
                              ? 'border-purple-500 shadow-xs ring-1 ring-purple-500'
                              : 'border-slate-200 hover:border-purple-300'
                          } ${
                            flash === 'up'
                              ? 'bg-emerald-50/60 border-emerald-400'
                              : flash === 'down'
                              ? 'bg-rose-50/60 border-rose-400'
                              : ''
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-black text-xs text-slate-900">{pick.symbol}</span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700">
                                {pick.ownerName}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 font-mono font-bold text-xs">
                              {isUp ? (
                                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
                              )}
                              <span className={isUp ? 'text-emerald-600' : 'text-rose-600'}>
                                {isUp ? '+' : ''}{profitPct}%
                              </span>
                            </div>
                          </div>

                          {/* Entry vs Live Price */}
                          <div className="mt-2 grid grid-cols-2 gap-2 text-[10px] text-slate-500 pt-1.5 border-t border-slate-100">
                            <div>
                              <span className="block text-slate-400 flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" />
                                Locked Entry:
                              </span>
                              <span className="font-mono font-bold text-slate-700">
                                {formatINR(Number(pick.buy_price))}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="block text-slate-400">Current Market:</span>
                              <span
                                className={`font-mono font-bold transition-colors ${
                                  flash === 'up'
                                    ? 'text-emerald-600'
                                    : flash === 'down'
                                    ? 'text-rose-600'
                                    : 'text-slate-900'
                                }`}
                              >
                                {formatINR(Number(pick.currentPrice || pick.buy_price))}
                              </span>
                            </div>
                          </div>

                          <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                            <span>Contribution: <strong className={isUp ? 'text-emerald-600' : 'text-rose-600'}>{formatINR(Number(pick.profit || 0))}</strong></span>
                            <span className="text-purple-600 font-bold hover:underline">
                              {isCurrentChart ? '● Active in Chart' : 'Load Candlestick →'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
