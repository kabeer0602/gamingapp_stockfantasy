'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Trophy,
  Swords,
  Play,
  Pause,
  FastForward,
  RotateCcw,
  Volume2,
  VolumeX,
  TrendingUp,
  Shield,
  Activity,
  Flame,
  Award,
  ChevronRight,
  Sparkles,
  Users,
} from 'lucide-react';
import { getSocket } from '@/lib/socket';
import { CricketPlayerAvatar } from './CricketPlayerAvatar';

interface CricketMatchCenter2DProps {
  tournament: any;
  matchId: number;
  onMatchFinished?: () => void;
}

export function CricketMatchCenter2D({
  tournament,
  matchId,
  onMatchFinished,
}: CricketMatchCenter2DProps) {
  const [matchData, setMatchData] = useState<any>(null);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [currentBallIdx, setCurrentBallIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1); // 1x, 2x, 4x
  const [activeTab, setActiveTab] = useState<'COMMENTARY' | 'SCORECARD' | 'PARTNERSHIPS'>('COMMENTARY');
  const [loading, setLoading] = useState(true);

  // Pitch 2D ball animation state
  const [ballPosition, setBallPosition] = useState<{ x: number; y: number; active: boolean; outcome: string }>({
    x: 50,
    y: 50,
    active: false,
    outcome: '',
  });

  // Sound effects toggle
  const [soundEnabled, setSoundEnabled] = useState(true);

  async function loadFullMatchState() {
    try {
      const res = await fetch(`/api/cricket/matches/${matchId}`);
      const json = await res.json();
      if (json.success && json.data) {
        setMatchData(json.data);
        const delivs = json.data.deliveries || [];
        setDeliveries(delivs);
        // Start simulation playback from current position or all if completed
        if (json.data.match?.status === 'COMPLETED') {
          setCurrentBallIdx(delivs.length - 1);
        }
      }
    } catch (err) {
      console.error('Failed to load match state', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFullMatchState();

    const socket = getSocket();
    socket.emit('cricket:join_tournament', tournament.room_code);

    socket.on('cricket:match_completed', (data: any) => {
      if (data.matchId === matchId) {
        loadFullMatchState();
        if (onMatchFinished) onMatchFinished();
      }
    });

    return () => {
      socket.off('cricket:match_completed');
    };
  }, [matchId, tournament.room_code]);

  // Step simulation ticker
  useEffect(() => {
    if (!isPlaying || deliveries.length === 0) return;
    if (currentBallIdx >= deliveries.length - 1) {
      setIsPlaying(false);
      return;
    }

    const intervalTime = Math.max(250, 1500 / playbackSpeed);
    const timer = setInterval(() => {
      setCurrentBallIdx((prev) => {
        const next = prev + 1;
        if (next < deliveries.length) {
          triggerBall2DAnimation(deliveries[next]);
        }
        return next < deliveries.length ? next : prev;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isPlaying, currentBallIdx, deliveries.length, playbackSpeed]);

  // Trigger 2D pitch animation
  function triggerBall2DAnimation(deliv: any) {
    if (!deliv) return;
    let targetX = 50;
    let targetY = 30;

    if (deliv.runs_batter === 4) {
      targetX = Math.random() > 0.5 ? 92 : 8;
      targetY = 20 + Math.random() * 40;
    } else if (deliv.runs_batter === 6) {
      targetX = Math.random() > 0.5 ? 96 : 4;
      targetY = 10 + Math.random() * 20;
    } else if (deliv.is_wicket) {
      targetX = 50;
      targetY = 75; // Wicket stumps
    } else if (deliv.runs_batter === 1 || deliv.runs_batter === 2) {
      targetX = 30 + Math.random() * 40;
      targetY = 40 + Math.random() * 30;
    } else {
      // Dot ball
      targetX = 48 + Math.random() * 4;
      targetY = 65 + Math.random() * 5;
    }

    setBallPosition({
      x: targetX,
      y: targetY,
      active: true,
      outcome: deliv.is_wicket ? 'W' : deliv.runs_batter === 6 ? '6' : deliv.runs_batter === 4 ? '4' : `${deliv.runs_batter || 0}`,
    });

    setTimeout(() => {
      setBallPosition((prev) => ({ ...prev, active: false }));
    }, 700);
  }

  const currentDelivery = deliveries[currentBallIdx] || deliveries[0];
  const match = matchData?.match;
  const innings = matchData?.innings || [];
  const currentInnings = innings.find((i: any) => i.id === currentDelivery?.innings_id) || innings[0];

  // Recent 6 deliveries strip
  const recentBalls = deliveries.slice(Math.max(0, currentBallIdx - 5), currentBallIdx + 1);

  if (loading || !match) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
        <div className="w-10 h-10 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mx-auto" />
        <p className="font-semibold text-white">Initializing 2D Cricket Match Simulator...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Match Header HUD */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800 rounded-3xl p-6 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Teams & Score Display */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
                LIVE T20 MATCH
              </span>
              <span className="text-xs text-slate-400 font-medium">
                {match.pitch_type?.replace('_', ' ') || 'BALANCED'} Pitch • 20 Overs
              </span>
            </div>

            {/* Live Score Counter */}
            <div className="flex items-baseline space-x-3">
              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                {currentInnings?.batting_team_name || 'Batting Team'}
              </h1>
              <div className="text-3xl sm:text-5xl font-black text-amber-400 font-mono">
                {currentDelivery?.score_after ?? currentInnings?.total_runs ?? 0}
                <span className="text-slate-400 font-normal">/</span>
                {currentDelivery?.wickets_after ?? currentInnings?.total_wickets ?? 0}
              </div>
              <span className="text-lg font-bold text-slate-400 font-mono">
                ({currentDelivery ? `${Math.floor(currentDelivery.legal_ball_number / 6)}.${currentDelivery.legal_ball_number % 6}` : '0.0'} ov)
              </span>
            </div>

            {/* Target / Required Rate during chase */}
            {match.target_runs && (
              <p className="text-xs sm:text-sm font-semibold text-amber-300">
                Target: {match.target_runs} runs • Needs {Math.max(0, match.target_runs - (currentDelivery?.score_after || 0))} runs in {120 - (currentDelivery?.legal_ball_number || 0)} balls
              </p>
            )}
          </div>

          {/* Playback Controls & Speed Toggle */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-950/80 p-2.5 rounded-2xl border border-slate-800">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-all shadow-md active:scale-95"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            </button>

            <button
              onClick={() => setPlaybackSpeed(playbackSpeed === 1 ? 2 : playbackSpeed === 2 ? 4 : 1)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-200 border border-slate-700 transition-all"
            >
              {playbackSpeed}x Speed
            </button>

            <button
              onClick={() => {
                setCurrentBallIdx(deliveries.length - 1);
                setIsPlaying(false);
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
              title="Jump to End"
            >
              <FastForward className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setCurrentBallIdx(0);
                setIsPlaying(true);
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
              title="Restart"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Recent Balls Strip */}
        <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">This Over:</span>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {recentBalls.map((b, idx) => {
              const isWicket = b.is_wicket;
              const isFour = b.runs_batter === 4;
              const isSix = b.runs_batter === 6;
              const isDot = b.runs_batter === 0 && b.runs_extras === 0;

              return (
                <div
                  key={idx}
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-mono font-black text-xs shadow-sm transition-all ${
                    isWicket
                      ? 'bg-rose-500 text-white animate-pulse'
                      : isSix
                      ? 'bg-purple-500 text-white'
                      : isFour
                      ? 'bg-blue-500 text-white'
                      : isDot
                      ? 'bg-slate-800 text-slate-400'
                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  }`}
                >
                  {isWicket ? 'W' : isDot ? '•' : b.runs_batter + (b.runs_extras || 0)}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2D Animated Cricket Pitch Graphic */}
      <div className="relative overflow-hidden bg-gradient-to-b from-emerald-950/40 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 shadow-2xl">
        {/* Pitch Graphic Background (SVG) */}
        <div className="relative w-full h-64 sm:h-80 rounded-2xl bg-emerald-900/20 border border-emerald-500/20 overflow-hidden flex items-center justify-center">
          {/* Cricket Ground Oval */}
          <div className="absolute inset-2 sm:inset-4 rounded-full border border-dashed border-emerald-500/30" />

          {/* Central Pitch Strip */}
          <div className="relative w-28 sm:w-36 h-48 sm:h-56 bg-amber-900/30 border border-amber-600/40 rounded-lg flex flex-col justify-between py-3 items-center">
            {/* Bowler Crease */}
            <div className="w-16 h-1 bg-amber-400/50 rounded" />

            {/* Pitch Text */}
            <span className="text-[10px] text-amber-500/60 font-mono uppercase tracking-widest">
              {match.pitch_type || 'PITCH'}
            </span>

            {/* Batter Crease & Stumps */}
            <div className="flex flex-col items-center gap-1">
              <div className="flex gap-1">
                <div className="w-1 h-3 bg-amber-400 rounded-t" />
                <div className="w-1 h-3 bg-amber-400 rounded-t" />
                <div className="w-1 h-3 bg-amber-400 rounded-t" />
              </div>
              <div className="w-16 h-1 bg-white/70 rounded" />
            </div>
          </div>

          {/* Animated Ball Tracer */}
          {ballPosition.active && (
            <div
              className="absolute w-4 h-4 bg-rose-500 rounded-full shadow-lg shadow-rose-500/50 transition-all duration-500 ease-out flex items-center justify-center text-[9px] font-bold text-white z-10"
              style={{
                left: `${ballPosition.x}%`,
                top: `${ballPosition.y}%`,
              }}
            >
              {ballPosition.outcome}
            </div>
          )}

          {/* In-pitch Live Commentary Bubble */}
          <div className="absolute bottom-3 inset-x-3 sm:inset-x-8 bg-slate-950/90 border border-slate-700/80 rounded-2xl p-3 shadow-xl backdrop-blur-md flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0 font-bold text-xs">
              {currentDelivery ? `${Math.floor(currentDelivery.legal_ball_number / 6)}.${currentDelivery.legal_ball_number % 6}` : '0.1'}
            </div>
            <p className="text-xs sm:text-sm text-slate-200 font-medium line-clamp-2">
              {currentDelivery?.commentary || 'Bowler runs in to start the over...'}
            </p>
          </div>
        </div>
      </div>

      {/* Batter & Bowler Current Figures Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Current Batters */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Current Batters in Crease
          </span>
          <div className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between font-bold text-white bg-slate-950/60 p-2 rounded-xl border border-slate-800">
              <div className="flex items-center gap-2.5">
                <CricketPlayerAvatar
                  name={currentDelivery?.striker_name || 'Striker'}
                  role="BATSMAN"
                  size="xs"
                  showBadge={false}
                />
                <span className="flex items-center gap-1.5">
                  <span className="text-amber-400">🏏</span>
                  {currentDelivery?.striker_name || 'Striker'} *
                </span>
              </div>
              <span className="font-mono text-amber-400 font-black">{currentDelivery?.runs_batter || 0} runs</span>
            </div>

            <div className="flex items-center justify-between text-slate-400 px-2 py-1">
              <div className="flex items-center gap-2.5">
                <CricketPlayerAvatar
                  name={currentDelivery?.non_striker_name || 'Non-Striker'}
                  role="BATSMAN"
                  size="xs"
                  showBadge={false}
                />
                <span>{currentDelivery?.non_striker_name || 'Non-Striker'}</span>
              </div>
              <span className="font-mono text-xs">In-crease</span>
            </div>
          </div>
        </div>

        {/* Current Bowler */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Active Bowler at Crease
          </span>
          <div className="flex items-center justify-between bg-slate-950/60 p-2 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2.5">
              <CricketPlayerAvatar
                name={currentDelivery?.bowler_name || 'Bowler'}
                role="BOWLER"
                size="xs"
                showBadge={false}
              />
              <div>
                <span className="font-bold text-white text-xs sm:text-sm block">
                  {currentDelivery?.bowler_name || 'Bowler'}
                </span>
                <span className="text-[10px] text-slate-400">Pace / Spin Attack</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-purple-400 bg-purple-500/10 border border-purple-500/30 px-2.5 py-1 rounded-lg">
              Over #{currentDelivery?.over_number || 1}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs: Live Commentary / Full Scorecard / Partnerships */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex gap-2 border-b border-slate-800 pb-4">
          {[
            { id: 'COMMENTARY', label: 'Ball-by-Ball Commentary' },
            { id: 'SCORECARD', label: 'Full Interactive Scorecard' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Commentary Stream */}
        {activeTab === 'COMMENTARY' && (
          <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
            {deliveries.slice(0, currentBallIdx + 1).reverse().map((d, idx) => (
              <div
                key={d.id || idx}
                className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-start gap-3 text-xs sm:text-sm"
              >
                <span className="font-mono font-bold text-amber-400 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700 text-xs">
                  {Math.floor(d.legal_ball_number / 6)}.{d.legal_ball_number % 6}
                </span>
                <div className="flex-1">
                  <p className="text-slate-300">{d.commentary}</p>
                </div>
                {d.is_wicket ? (
                  <span className="px-2 py-0.5 rounded bg-rose-500 text-white font-black text-xs">W</span>
                ) : d.runs_batter === 6 ? (
                  <span className="px-2 py-0.5 rounded bg-purple-500 text-white font-black text-xs">6</span>
                ) : d.runs_batter === 4 ? (
                  <span className="px-2 py-0.5 rounded bg-blue-500 text-white font-black text-xs">4</span>
                ) : null}
              </div>
            ))}
          </div>
        )}

        {/* Scorecard Table */}
        {activeTab === 'SCORECARD' && (
          <div className="space-y-6">
            {innings.map((inn: any) => (
              <div key={inn.id} className="space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <h4 className="font-bold text-white text-sm">
                    Innings {inn.innings_number}: {inn.batting_team_name}
                  </h4>
                  <span className="text-sm font-mono font-bold text-amber-400">
                    {inn.total_runs}/{inn.total_wickets} ({inn.total_overs} ov)
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-800">
                        <th className="py-2">Batter</th>
                        <th>Dismissal</th>
                        <th className="text-right">R</th>
                        <th className="text-right">B</th>
                        <th className="text-right">4s</th>
                        <th className="text-right">6s</th>
                        <th className="text-right">SR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {(matchData?.playerStats || [])
                        .filter((ps: any) => ps.innings_id === inn.id && ps.runs_scored !== undefined)
                        .map((ps: any) => (
                          <tr key={ps.id} className="text-slate-300">
                            <td className="py-2 font-sans font-bold text-white">{ps.short_name || `Player #${ps.player_id}`}</td>
                            <td className="text-slate-500 font-sans">{ps.dismissal_desc || 'not out'}</td>
                            <td className="text-right font-bold text-white">{ps.runs_scored}</td>
                            <td className="text-right text-slate-400">{ps.balls_faced}</td>
                            <td className="text-right text-slate-400">{ps.fours}</td>
                            <td className="text-right text-slate-400">{ps.sixes}</td>
                            <td className="text-right text-amber-400">{ps.strike_rate}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Match Conclusion Banner */}
      {match.status === 'COMPLETED' && (
        <div className="bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-transparent border border-amber-500/40 rounded-3xl p-6 text-center space-y-2 shadow-2xl">
          <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
          <h2 className="text-2xl font-black text-white">Match Completed!</h2>
          <p className="text-base font-bold text-amber-300">{match.win_margin}</p>
        </div>
      )}
    </div>
  );
}
