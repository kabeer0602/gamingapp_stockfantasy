'use client';

import React from 'react';
import { Trophy, Award, Medal, Sparkles, Shield, ArrowRight } from 'lucide-react';

interface CricketStandingsProps {
  standings: any[];
  tournament: any;
}

export function CricketStandings({ standings, tournament }: CricketStandingsProps) {
  const leader = standings[0];

  return (
    <div className="space-y-6">
      {/* Winner Podium Banner */}
      {leader && (
        <div className="relative overflow-hidden bg-gradient-to-r from-amber-500/20 via-amber-600/10 to-slate-900 border border-amber-500/40 rounded-3xl p-6 sm:p-8 text-center shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-amber-400 mx-auto mb-3 shadow-lg shadow-amber-500/20">
            <Trophy className="w-8 h-8" />
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-500 text-slate-950 uppercase tracking-wider">
            TOURNAMENT CHAMPION
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-white mt-2 tracking-tight">
            {leader.team_name}
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Owned by <strong className="text-white">{leader.user_name || 'Champion Player'}</strong> • {leader.points} Tournament Points
          </p>

          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-slate-950/60 border border-slate-800 text-slate-400">
            <Shield className="w-3.5 h-3.5 text-amber-400" />
            <span>Awarded Non-Purchasable Virtual Trophy & Leaderboard Honor</span>
          </div>
        </div>
      )}

      {/* Points Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Official Tournament Standings</h3>
            <p className="text-xs text-slate-400">Rankings determined by Points followed by Net Run Rate (NRR).</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800 uppercase text-[11px] tracking-wider">
                <th className="py-3 px-2">Rank</th>
                <th>Team & Manager</th>
                <th className="text-center">P</th>
                <th className="text-center">W</th>
                <th className="text-center">L</th>
                <th className="text-center">NRR</th>
                <th className="text-right px-3">PTS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {standings.map((team, idx) => (
                <tr key={team.id || idx} className="text-slate-300 hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 px-2 font-bold text-white">
                    {idx === 0 ? (
                      <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center text-xs">
                        1
                      </span>
                    ) : (
                      idx + 1
                    )}
                  </td>
                  <td className="font-sans">
                    <span className="font-bold text-white block">{team.team_name}</span>
                    <span className="text-xs text-slate-500">{team.user_name}</span>
                  </td>
                  <td className="text-center text-slate-400">{team.matches_played || 0}</td>
                  <td className="text-center text-emerald-400 font-bold">{team.matches_won || 0}</td>
                  <td className="text-center text-rose-400">{team.matches_lost || 0}</td>
                  <td className="text-center text-slate-300">{team.net_run_rate || '0.000'}</td>
                  <td className="text-right px-3 font-black text-amber-400 text-base">{team.points || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
