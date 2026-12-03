'use client';

import React, { useState, useEffect } from 'react';
import {
  Users,
  Shield,
  Award,
  Crown,
  ChevronUp,
  ChevronDown,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Sparkles,
  Flame,
  ArrowRight,
  TrendingUp,
  Check,
} from 'lucide-react';
import { CricketPlayerAvatar } from './CricketPlayerAvatar';

interface CricketSquadBuilderProps {
  tournament: any;
  currentParticipant?: any;
  onStrategySubmitted?: () => void;
}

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

export function CricketSquadBuilder({
  tournament,
  currentParticipant,
  onStrategySubmitted,
}: CricketSquadBuilderProps) {
  const [squad, setSquad] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'XI' | 'BATTING' | 'BOWLING'>('XI');

  // Selected Playing XI (array of player objects)
  const [playingXI, setPlayingXI] = useState<any[]>([]);
  const [captainId, setCaptainId] = useState<number | null>(null);
  const [viceCaptainId, setViceCaptainId] = useState<number | null>(null);
  const [wicketkeeperId, setWicketkeeperId] = useState<number | null>(null);

  // Batting Order: Array of 11 player IDs in order (index 0 = pos 1)
  const [battingOrder, setBattingOrder] = useState<number[]>([]);

  // Bowling Plan: 20 items: { overNumber: 1..20, bowlerPlayerId: number }
  const [bowlingPlan, setBowlingPlan] = useState<Array<{ overNumber: number; bowlerPlayerId: number }>>(
    Array.from({ length: 20 }, (_, i) => ({ overNumber: i + 1, bowlerPlayerId: 0 }))
  );

  const [submitting, setSubmitting] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Load user squad
  async function loadSquadAndStrategy() {
    if (!tournament?.id || !currentParticipant?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/cricket/tournaments/${tournament.id}/participants/${currentParticipant.id}/squad`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const json = await res.json();
      if (json.success && json.data) {
        setSquad(json.data);

        // Check if strategy already exists or is locked
        const stratRes = await fetch(`/api/cricket/tournaments/${tournament.id}/participants/${currentParticipant.id}/strategy`, {
          headers: getAuthHeaders(),
          credentials: 'include',
        });
        const stratJson = await stratRes.json();
        if (stratJson.success && stratJson.data?.lineup && stratJson.data.lineup.length === 11) {
          const loadedLineup = stratJson.data.lineup;
          const loadedPlayingXI = loadedLineup.map((l: any) => l.player || { id: l.player_id });
          setPlayingXI(loadedPlayingXI);

          const capt = loadedLineup.find((l: any) => l.is_captain);
          const vc = loadedLineup.find((l: any) => l.is_vice_captain);
          const wk = loadedLineup.find((l: any) => l.is_wicketkeeper);
          if (capt) setCaptainId(capt.player_id);
          if (vc) setViceCaptainId(vc.player_id);
          if (wk) setWicketkeeperId(wk.player_id);

          const orderedPids = [...loadedLineup]
            .sort((a: any, b: any) => a.batting_order_pos - b.batting_order_pos)
            .map((l: any) => l.player_id);
          setBattingOrder(orderedPids);

          if (stratJson.data.bowlingPlan && stratJson.data.bowlingPlan.length === 20) {
            setBowlingPlan(
              stratJson.data.bowlingPlan.map((b: any) => ({
                overNumber: b.over_number,
                bowlerPlayerId: b.bowler_player_id,
              }))
            );
          }

          if (currentParticipant?.is_ready || tournament?.status === 'LIVE_MATCH' || tournament?.status === 'COMPLETED') {
            setIsLocked(true);
          }
        } else {
          // Auto-select first 11 players as draft
          const draftXI = json.data.slice(0, 11).map((s: any) => s.player);
          setPlayingXI(draftXI);
          setBattingOrder(draftXI.map((p: any) => p.id));

          const wkCandidate = draftXI.find((p: any) => p.role === 'WICKET_KEEPER') || json.data.find((s: any) => s.player.role === 'WICKET_KEEPER')?.player;
          if (wkCandidate) setWicketkeeperId(wkCandidate.id);
          if (draftXI[0]) setCaptainId(draftXI[0].id);
          if (draftXI[1]) setViceCaptainId(draftXI[1].id);
        }
      }
    } catch (err) {
      console.error('Failed to load squad and strategy', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (tournament?.id && currentParticipant?.id) {
      loadSquadAndStrategy();
    } else if (!currentParticipant) {
      setLoading(false);
    }
  }, [tournament?.id, currentParticipant?.id]);

  // Toggle player in Playing XI
  function togglePlayerSelection(player: any) {
    if (isLocked) return;
    const exists = playingXI.some((p) => p.id === player.id);
    if (exists) {
      const next = playingXI.filter((p) => p.id !== player.id);
      setPlayingXI(next);
      setBattingOrder((prev) => prev.filter((id) => id !== player.id));
      if (captainId === player.id) setCaptainId(null);
      if (viceCaptainId === player.id) setViceCaptainId(null);
      if (wicketkeeperId === player.id) setWicketkeeperId(null);
    } else {
      if (playingXI.length >= 11) {
        alert('You can only select exactly 11 players for the Playing XI.');
        return;
      }
      const next = [...playingXI, player];
      setPlayingXI(next);
      setBattingOrder((prev) => [...prev, player.id]);

      // Auto-set Wicketkeeper if none selected
      if (!wicketkeeperId && player.role === 'WICKET_KEEPER') {
        setWicketkeeperId(player.id);
      }
    }
  }

  // Move batting order up/down
  function moveBattingPos(index: number, direction: 'UP' | 'DOWN') {
    if (isLocked) return;
    const newOrder = [...battingOrder];
    const targetIdx = direction === 'UP' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= newOrder.length) return;

    const temp = newOrder[index];
    newOrder[index] = newOrder[targetIdx];
    newOrder[targetIdx] = temp;
    setBattingOrder(newOrder);
  }

  // Assign bowler to an over
  function handleAssignBowler(overNumber: number, bowlerId: number) {
    if (isLocked) return;
    setBowlingPlan((prev) =>
      prev.map((item) => (item.overNumber === overNumber ? { ...item, bowlerPlayerId: bowlerId } : item))
    );
  }

  // Calculate allocated overs per bowler
  const bowlerOverCounts: Record<number, number> = {};
  for (const b of bowlingPlan) {
    if (b.bowlerPlayerId > 0) {
      bowlerOverCounts[b.bowlerPlayerId] = (bowlerOverCounts[b.bowlerPlayerId] || 0) + 1;
    }
  }

  // Validate entire strategy
  function runValidation(): string[] {
    const errors: string[] = [];

    // 1. Exactly 11 players
    if (playingXI.length !== 11) {
      errors.push(`Playing XI must contain exactly 11 players (currently ${playingXI.length} selected).`);
    }

    // 2. Captain & Vice-Captain
    if (!captainId) errors.push('Please select a Captain.');
    if (!viceCaptainId) errors.push('Please select a Vice-Captain.');
    if (captainId && viceCaptainId && captainId === viceCaptainId) {
      errors.push('Captain and Vice-Captain must be two different players.');
    }

    // 3. Wicketkeeper
    if (!wicketkeeperId) {
      errors.push('Please designate a Wicketkeeper.');
    } else {
      const wkPlayer = squad.find((s) => s.player_id === wicketkeeperId)?.player;
      if (wkPlayer && wkPlayer.role !== 'WICKET_KEEPER') {
        errors.push(`Selected wicketkeeper (${wkPlayer.name}) must have the WICKET_KEEPER role.`);
      }
    }

    // 4. Batting Order
    if (battingOrder.length !== 11) {
      errors.push('All 11 players must be ordered from position 1 to 11 in the Batting Order.');
    }

    // 5. Bowling Plan (20 overs)
    const unallocated = bowlingPlan.filter((b) => b.bowlerPlayerId <= 0);
    if (unallocated.length > 0) {
      errors.push(`${unallocated.length} overs in the bowling plan have not yet been assigned a bowler.`);
    }

    // Check consecutive overs
    for (let i = 1; i < bowlingPlan.length; i++) {
      const curr = bowlingPlan[i];
      const prev = bowlingPlan[i - 1];
      if (curr.bowlerPlayerId > 0 && curr.bowlerPlayerId === prev.bowlerPlayerId) {
        const bowlerName = squad.find((s) => s.player_id === curr.bowlerPlayerId)?.player?.name || 'Bowler';
        errors.push(`Consecutive overs rule violation: ${bowlerName} is assigned Over ${prev.overNumber} and Over ${curr.overNumber} back-to-back.`);
      }
    }

    // Check max 4 overs per bowler
    for (const [pidStr, count] of Object.entries(bowlerOverCounts)) {
      if (count > 4) {
        const bowlerName = squad.find((s) => s.player_id === Number(pidStr))?.player?.name || 'Bowler';
        errors.push(`${bowlerName} is assigned ${count} overs (Maximum allowed: 4 overs).`);
      }
    }

    // Check wicketkeeper is not bowling
    if (wicketkeeperId && bowlerOverCounts[wicketkeeperId] && bowlerOverCounts[wicketkeeperId] > 0) {
      errors.push('Designated Wicketkeeper cannot be assigned to bowl any overs.');
    }

    // Check minimum 5 bowlers used
    const distinctBowlers = Object.keys(bowlerOverCounts).filter((id) => bowlerOverCounts[Number(id)] > 0).length;
    if (distinctBowlers < 5 && unallocated.length === 0) {
      errors.push(`You must use at least 5 different bowlers across 20 overs (currently using ${distinctBowlers}).`);
    }

    return errors;
  }

  // Submit complete strategy
  async function handleSubmitStrategy() {
    if (!tournament?.id || !currentParticipant?.id) {
      setValidationErrors(['Participant profile not found. Please refresh or join the tournament.']);
      return;
    }
    const errors = runValidation();
    setValidationErrors(errors);
    if (errors.length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        strategy: {
          playingXI: battingOrder.map((pid, idx) => ({
            playerId: pid,
            battingOrderPos: idx + 1,
            isCaptain: pid === captainId,
            isViceCaptain: pid === viceCaptainId,
            isWicketkeeper: pid === wicketkeeperId,
          })),
          bowlingPlan: bowlingPlan.map((b) => ({
            overNumber: b.overNumber,
            bowlerPlayerId: b.bowlerPlayerId,
          })),
        },
      };

      const res = await fetch(`/api/cricket/tournaments/${tournament.id}/strategy`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setValidationErrors([json.message || 'Strategy submission rejected by server']);
      } else {
        setSubmitSuccess(true);
        setIsLocked(true);
        if (onStrategySubmitted) onStrategySubmitted();
      }
    } catch (err: any) {
      setValidationErrors(['Network error submitting strategy']);
    } finally {
      setSubmitting(false);
    }
  }

  // Helper for role tag in batting order
  function getBattingRoleTag(pos: number) {
    if (pos === 1 || pos === 2) return { label: 'Opener', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' };
    if (pos === 3 || pos === 4) return { label: 'Top Order', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' };
    if (pos === 5 || pos === 6) return { label: 'Middle Order', color: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30' };
    if (pos === 7 || pos === 8) return { label: 'Finisher / All-Rounder', color: 'bg-amber-500/20 text-amber-400 border-amber-500/30' };
    return { label: 'Lower Order', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30' };
  }

  // Eligible bowlers from Playing XI (excluding Wicketkeeper)
  const eligibleBowlers = playingXI.filter((p) => p.id !== wicketkeeperId);

  if (loading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
        <div className="w-10 h-10 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mx-auto" />
        <p className="font-semibold text-white">Loading Squad Management & Strategy Engine...</p>
      </div>
    );
  }

  if (!currentParticipant) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
        <Users className="w-10 h-10 text-slate-500 mx-auto" />
        <h3 className="font-bold text-white text-lg">Spectator Mode</h3>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          You are currently viewing this tournament as a spectator or your participant profile is loading.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Strategy Header & Tabs */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                TEAM STRATEGY PHASE
              </span>
              {isLocked ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> Strategy Locked
                </span>
              ) : (
                <span className="text-xs text-amber-400 font-semibold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Draft in Progress
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">Squad Builder & Match Strategy</h2>
            <p className="text-sm text-slate-400 mt-1">
              Select your Playing XI, configure your 1-11 batting order, and allocate all 20 bowling overs before match commencement.
            </p>
          </div>

          {/* Quick HUD Counters */}
          <div className="flex items-center gap-3">
            <div className="bg-slate-950 px-4 py-2.5 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Playing XI</span>
              <span className={`text-xl font-black ${playingXI.length === 11 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {playingXI.length} / 11
              </span>
            </div>

            <div className="bg-slate-950 px-4 py-2.5 rounded-2xl border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Bowling Overs</span>
              <span
                className={`text-xl font-black ${
                  bowlingPlan.filter((b) => b.bowlerPlayerId > 0).length === 20 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {bowlingPlan.filter((b) => b.bowlerPlayerId > 0).length} / 20
              </span>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 pt-5 overflow-x-auto">
          {[
            { id: 'XI', label: '1. Playing XI & Captains', count: `${playingXI.length}/11` },
            { id: 'BATTING', label: '2. Batting Order (1-11)', count: `${battingOrder.length}/11` },
            { id: 'BOWLING', label: '3. 20-Over Bowling Plan', count: `${bowlingPlan.filter((b) => b.bowlerPlayerId > 0).length}/20` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                  : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === tab.id ? 'bg-slate-950/30 text-slate-950' : 'bg-slate-900 text-slate-400'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Playing XI Selection */}
      {activeTab === 'XI' && (
        <div className="space-y-6">
          {/* Captain & WK Selector Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-400" />
              Leadership & Key Role Appointments
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Captain */}
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">
                  Captain (C) <span className="text-rose-400">*</span>
                </label>
                <select
                  disabled={isLocked || playingXI.length === 0}
                  value={captainId || ''}
                  onChange={(e) => setCaptainId(Number(e.target.value) || null)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500 disabled:opacity-50"
                >
                  <option value="">Select Captain</option>
                  {playingXI.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Vice-Captain */}
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">
                  Vice-Captain (VC) <span className="text-rose-400">*</span>
                </label>
                <select
                  disabled={isLocked || playingXI.length === 0}
                  value={viceCaptainId || ''}
                  onChange={(e) => setViceCaptainId(Number(e.target.value) || null)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500 disabled:opacity-50"
                >
                  <option value="">Select Vice-Captain</option>
                  {playingXI.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.id === captainId}>
                      {p.name} ({p.role}) {p.id === captainId ? '(Captain)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Wicketkeeper */}
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">
                  Wicketkeeper (WK) <span className="text-rose-400">*</span>
                </label>
                <select
                  disabled={isLocked || playingXI.length === 0}
                  value={wicketkeeperId || ''}
                  onChange={(e) => setWicketkeeperId(Number(e.target.value) || null)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500 disabled:opacity-50"
                >
                  <option value="">Select Wicketkeeper</option>
                  {playingXI
                    .filter((p) => p.role === 'WICKET_KEEPER')
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Verified WK)
                      </option>
                    ))}
                </select>
                {playingXI.filter((p) => p.role === 'WICKET_KEEPER').length === 0 && (
                  <p className="text-[11px] text-amber-400 mt-1">
                    ⚠️ You must select at least one player with WICKET_KEEPER role into your XI.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Squad Player Cards Grid */}
          <div>
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">
              Your Complete Auctioned Squad ({squad.length} Players)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {squad.map((item) => {
                const player = item.player;
                const isSelected = playingXI.some((p) => p.id === player.id);
                const isCaptain = captainId === player.id;
                const isVC = viceCaptainId === player.id;
                const isWK = wicketkeeperId === player.id;

                return (
                  <div
                    key={player.id}
                    onClick={() => togglePlayerSelection(player)}
                    className={`relative p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800/90 border-blue-500/70 shadow-lg shadow-blue-500/10'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <CricketPlayerAvatar
                          name={player.name}
                          role={player.role}
                          country={player.country}
                          avatarUrl={player.avatar_url}
                          size="sm"
                          showBadge={false}
                        />
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                              {player.role}
                            </span>
                            {isCaptain && <span className="text-[10px] font-black bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded">C</span>}
                            {isVC && <span className="text-[10px] font-black bg-blue-500 text-white px-1.5 py-0.5 rounded">VC</span>}
                            {isWK && <span className="text-[10px] font-black bg-emerald-500 text-slate-950 px-1.5 py-0.5 rounded">WK</span>}
                          </div>
                          <h4 className="font-bold text-white text-base mt-1.5">{player.name}</h4>
                          <p className="text-xs text-slate-400">{player.batting_style} • {player.bowling_style}</p>
                        </div>
                      </div>

                      {/* Selection Checkbox indicator */}
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all ${
                          isSelected ? 'bg-blue-500 border-blue-400 text-white' : 'border-slate-700 bg-slate-950'
                        }`}
                      >
                        {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                      </div>
                    </div>

                    {/* Stats & Form badge */}
                    <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                      <span>Form: <strong className="text-emerald-400">{player.form?.recent_form_rating || 7.5}</strong></span>
                      <span>Bat: <strong className="text-white">{player.batting_skill}</strong></span>
                      <span>Bowl: <strong className="text-white">{player.bowling_skill}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Batting Order 1 to 11 */}
      {activeTab === 'BATTING' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Batting Order Lineup (Positions 1 to 11)</h3>
              <p className="text-xs text-slate-400">
                Use the accessible Up and Down arrows to configure your exact opening pair, top order, and lower order.
              </p>
            </div>
          </div>

          {battingOrder.length !== 11 ? (
            <div className="p-8 text-center bg-slate-950/60 rounded-2xl border border-slate-800 text-slate-400">
              <p className="font-semibold text-white">Please select exactly 11 players in Tab 1 (Playing XI) first.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {battingOrder.map((pid, idx) => {
                const player = squad.find((s) => s.player_id === pid)?.player;
                const pos = idx + 1;
                const roleTag = getBattingRoleTag(pos);

                return (
                  <div
                    key={pid}
                    className="flex items-center justify-between bg-slate-950/70 border border-slate-800 rounded-2xl p-3 px-4 hover:border-slate-700 transition-all"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-black text-amber-400 text-sm">
                        {pos}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-white text-sm">{player?.name || `Player #${pid}`}</h4>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${roleTag.color}`}>
                            {roleTag.label}
                          </span>
                          {pid === captainId && <span className="text-[10px] font-black bg-amber-500 text-slate-950 px-1 rounded">C</span>}
                          {pid === viceCaptainId && <span className="text-[10px] font-black bg-blue-500 text-white px-1 rounded">VC</span>}
                          {pid === wicketkeeperId && <span className="text-[10px] font-black bg-emerald-500 text-slate-950 px-1 rounded">WK</span>}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{player?.role} • Strike Rate: {player?.form?.batting_strike_rate || 140}</p>
                      </div>
                    </div>

                    {/* Up & Down Accessible Ordering Controls */}
                    {!isLocked && (
                      <div className="flex items-center space-x-1">
                        <button
                          disabled={idx === 0}
                          onClick={() => moveBattingPos(idx, 'UP')}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-20 text-slate-200 transition-all"
                          title="Move Up"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          disabled={idx === 10}
                          onClick={() => moveBattingPos(idx, 'DOWN')}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-20 text-slate-200 transition-all"
                          title="Move Down"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: 20-Over Bowling Plan */}
      {activeTab === 'BOWLING' && (
        <div className="space-y-6">
          {/* Bowler Workload HUD */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
              Bowler Over Quotas (Max 4 Overs per Bowler)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {eligibleBowlers.map((b) => {
                const count = bowlerOverCounts[b.id] || 0;
                const isOverLimit = count > 4;
                return (
                  <div
                    key={b.id}
                    className={`p-3 rounded-2xl border text-center ${
                      isOverLimit
                        ? 'bg-rose-500/10 border-rose-500/50 text-rose-300'
                        : count === 4
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                        : count > 0
                        ? 'bg-blue-500/10 border-blue-500/40 text-blue-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <span className="text-xs font-bold block truncate">{b.short_name || b.name}</span>
                    <span className="text-lg font-black mt-0.5 block">
                      {count} <span className="text-xs font-normal text-slate-500">/ 4 ov</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 20-Over Grid Allocator */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">20-Over Bowling Allocation</h3>
                <p className="text-xs text-slate-400">
                  Assign one bowler to every over. Consecutive overs by the same bowler are strictly prohibited by T20 cricket rules.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {bowlingPlan.map((planItem, idx) => {
                const prev = idx > 0 ? bowlingPlan[idx - 1] : null;
                const isConsecutive = prev && prev.bowlerPlayerId > 0 && prev.bowlerPlayerId === planItem.bowlerPlayerId;

                return (
                  <div
                    key={planItem.overNumber}
                    className={`flex items-center justify-between p-3 rounded-2xl border ${
                      isConsecutive
                        ? 'bg-rose-500/10 border-rose-500/60'
                        : planItem.bowlerPlayerId > 0
                        ? 'bg-slate-950/80 border-slate-800'
                        : 'bg-slate-950/40 border-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-white">
                        {planItem.overNumber}
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-300 block">
                          Over #{planItem.overNumber}
                          {planItem.overNumber <= 6 && <span className="text-[10px] text-amber-400 ml-1.5">(Powerplay)</span>}
                          {planItem.overNumber >= 16 && <span className="text-[10px] text-rose-400 ml-1.5">(Death Overs)</span>}
                        </span>
                        {isConsecutive && (
                          <span className="text-[11px] text-rose-400 font-semibold block">
                            ⚠️ Consecutive over with #{prev?.overNumber}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bowler Dropdown */}
                    <select
                      disabled={isLocked || eligibleBowlers.length === 0}
                      value={planItem.bowlerPlayerId || 0}
                      onChange={(e) => handleAssignBowler(planItem.overNumber, Number(e.target.value))}
                      className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    >
                      <option value={0}>Assign Bowler</option>
                      {eligibleBowlers.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.role})
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Validation Errors Box */}
      {validationErrors.length > 0 && (
        <div className="bg-rose-500/10 border border-rose-500/40 rounded-2xl p-4 text-xs text-rose-300 space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-sm text-rose-400">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>Strategy Validation Issues Detected:</span>
          </div>
          <ul className="list-disc list-inside space-y-1 pl-1">
            {validationErrors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Submit / Locked Actions Footer */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          {isLocked ? (
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>Strategy Locked & Verified on Server. Ready for Match Simulation!</span>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Double-check your lineup and bowling allocations. Once locked, the strategy cannot be modified during live play.
            </p>
          )}
        </div>

        {!isLocked && (
          <button
            disabled={submitting}
            onClick={handleSubmitStrategy}
            className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:opacity-95 text-slate-950 font-black rounded-2xl shadow-xl shadow-amber-500/20 active:scale-95 transition-all text-sm flex items-center justify-center gap-2"
          >
            {submitting ? 'Validating & Locking...' : 'Lock & Submit Match Strategy'}
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        )}
      </div>
    </div>
  );
}
