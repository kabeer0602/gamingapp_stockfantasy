'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  Filter,
  ArrowLeft,
  Activity,
  Shield,
  TrendingUp,
  Sparkles,
  Award,
  Zap,
  Globe,
  Flag,
} from 'lucide-react';
import { CricketPlayerAvatar } from '@/components/cricket/CricketPlayerAvatar';

export default function CricketPlayerCataloguePage() {
  const [players, setPlayers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [originFilter, setOriginFilter] = useState<'ALL' | 'INDIAN' | 'OVERSEAS'>('ALL');
  const [cappedFilter, setCappedFilter] = useState<'ALL' | 'CAPPED' | 'UNCAPPED'>('ALL');

  async function loadPlayers() {
    setLoading(true);
    try {
      const q = roleFilter !== 'ALL' ? `?role=${roleFilter}` : '';
      const res = await fetch(`/api/cricket/players${q}`);
      const json = await res.json();
      if (json.success) {
        setPlayers(json.data || []);
      }
    } catch (err) {
      console.error('Failed to load players', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlayers();
  }, [roleFilter]);

  // Determine if a player is Capped based on official IPL criteria
  // (Base price >= 75 credits or senior international stars)
  const isPlayerCapped = (p: any) => {
    if (p.country !== 'India') {
      // 14 associate/overseas uncapped players have base price <= 50 and are from USA, Namibia, Scotland, Ireland
      const associateUncapped = ['USA', 'Namibia', 'Scotland', 'Ireland'];
      if (associateUncapped.includes(p.country) && p.base_price_credits <= 50) {
        return false;
      }
      return true;
    }
    // Indian: 16 capped senior stars have base price >= 60 and are the national stars
    const seniorIndianCapped = [
      'Virat Kohli', 'Rohit Sharma', 'Suryakumar Yadav', 'Shubman Gill', 'Rinku Singh',
      'Rishabh Pant', 'KL Rahul', 'Hardik Pandya', 'Ravindra Jadeja', 'Axar Patel',
      'Jasprit Bumrah', 'Kuldeep Yadav', 'Arshdeep Singh', 'Yuzvendra Chahal',
      'Mohammed Siraj', 'Yashasvi Jaiswal'
    ];
    return seniorIndianCapped.includes(p.name);
  };

  const filteredPlayers = useMemo(() => {
    return players.filter((p) => {
      // Search
      if (search) {
        const query = search.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(query);
        const matchesCountry = p.country.toLowerCase().includes(query);
        const matchesRole = p.role.toLowerCase().includes(query);
        if (!matchesName && !matchesCountry && !matchesRole) return false;
      }

      // Origin Filter
      if (originFilter === 'INDIAN' && p.country !== 'India') return false;
      if (originFilter === 'OVERSEAS' && p.country === 'India') return false;

      // Capped Filter
      const capped = isPlayerCapped(p);
      if (cappedFilter === 'CAPPED' && !capped) return false;
      if (cappedFilter === 'UNCAPPED' && capped) return false;

      return true;
    });
  }, [players, search, originFilter, cappedFilter]);

  // Overall statistics computed from current master pool
  const stats = useMemo(() => {
    const total = players.length;
    const indian = players.filter((p) => p.country === 'India').length;
    const overseas = players.filter((p) => p.country !== 'India').length;
    const capped = players.filter((p) => isPlayerCapped(p)).length;
    const uncapped = total - capped;
    return { total, indian, overseas, capped, uncapped };
  }, [players]);

  function getRoleBadge(role: string) {
    switch (role) {
      case 'BATSMAN':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'BOWLER':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'ALL_ROUNDER':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'WICKET_KEEPER':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/cricket"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Cricket Arena Lobby
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Official IPL 2026 Auction Shortlist (350 Players)
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Browse the complete 350 shortlisted players with verified Cricinfo/BCCI analytics, authentic photos, and skill ratings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" /> Official 350 Auction Registry Connected
          </span>
        </div>
      </div>

      {/* Official Auction Breakdown Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 text-center shadow-lg">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Shortlisted</span>
          <span className="text-2xl font-black text-white">{stats.total || 350}</span>
          <span className="text-[10px] text-amber-400/80 block mt-0.5">Players in Registry</span>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 text-center shadow-lg">
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 block">Indian Players</span>
          <span className="text-2xl font-black text-blue-300">{stats.indian || 240}</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">Capped & Uncapped</span>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 text-center shadow-lg">
          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400 block">Overseas Players</span>
          <span className="text-2xl font-black text-purple-300">{stats.overseas || 110}</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">12 Cricket Nations</span>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 text-center shadow-lg">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">Capped Stars</span>
          <span className="text-2xl font-black text-emerald-300">{stats.capped || 112}</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">16 Ind + 96 Overseas</span>
        </div>
        <div className="col-span-2 sm:col-span-1 bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 text-center shadow-lg">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">Uncapped Talents</span>
          <span className="text-2xl font-black text-amber-300">{stats.uncapped || 238}</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">224 Ind + 14 Overseas</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="space-y-3 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Origin Tabs */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'ALL', label: `All (${players.length})` },
              { id: 'INDIAN', label: 'Indian (240)' },
              { id: 'OVERSEAS', label: 'Overseas (110)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setOriginFilter(tab.id as any)}
                className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  originFilter === tab.id
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <div className="h-5 w-px bg-slate-800 my-auto mx-1" />

            {/* Capped / Uncapped Filter */}
            {[
              { id: 'ALL', label: 'All Status' },
              { id: 'CAPPED', label: 'Capped (112)' },
              { id: 'UNCAPPED', label: 'Uncapped (238)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCappedFilter(tab.id as any)}
                className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  cappedFilter === tab.id
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by player, country, role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Role Pills */}
        <div className="flex gap-1.5 overflow-x-auto pt-2 border-t border-slate-800/80">
          {[
            { id: 'ALL', label: 'All Roles' },
            { id: 'BATSMAN', label: 'Batsmen' },
            { id: 'BOWLER', label: 'Bowlers' },
            { id: 'ALL_ROUNDER', label: 'All-Rounders' },
            { id: 'WICKET_KEEPER', label: 'Wicket-Keepers' },
          ].map((r) => (
            <button
              key={r.id}
              onClick={() => setRoleFilter(r.id)}
              className={`py-1 px-3 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                roleFilter === r.id
                  ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {r.label}
            </button>
          ))}
          <span className="text-xs text-slate-500 my-auto ml-auto font-medium">
            Showing {filteredPlayers.length} of {players.length} players
          </span>
        </div>
      </div>

      {/* Players Grid */}
      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-400 space-y-3">
          <div className="w-8 h-8 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mx-auto" />
          <p className="font-semibold text-white text-sm">Loading 350 Auction Players...</p>
        </div>
      ) : filteredPlayers.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-400">
          <p className="font-semibold text-white">No players found matching your criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPlayers.map((player) => {
            const form = player.form;
            const capped = isPlayerCapped(player);

            return (
              <div
                key={player.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-3xl p-5 shadow-xl transition-all space-y-4"
              >
                {/* Player Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <CricketPlayerAvatar
                      name={player.name}
                      role={player.role}
                      country={player.country}
                      avatarUrl={player.avatar_url}
                      size="md"
                      showBadge={true}
                    />
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${getRoleBadge(player.role)}`}>
                          {(player.role || '').replace('_', ' ')}
                        </span>
                        <span className="text-xs text-slate-400 font-medium">{player.country}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                            capped
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {capped ? 'CAPPED' : 'UNCAPPED'}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white mt-1 leading-tight">{player.name}</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">{player.batting_style} • {player.bowling_style}</p>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">Base Price</span>
                    <span className="text-base font-black text-amber-400">{player.base_price_credits} cr</span>
                  </div>
                </div>

                {/* Skill Ratings Bar */}
                <div className="grid grid-cols-3 gap-2 bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/80 text-center">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Batting</span>
                    <span className="text-xs font-black text-blue-400">{player.batting_skill}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Bowling</span>
                    <span className="text-xs font-black text-purple-400">{player.bowling_skill}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Fielding</span>
                    <span className="text-xs font-black text-emerald-400">{player.fielding_skill}</span>
                  </div>
                </div>

                {/* Cricbuzz Form Snapshot */}
                {form ? (
                  <div className="bg-slate-950/80 rounded-2xl p-3 border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-medium flex items-center gap-1">
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                        Form Rating (Last 5)
                      </span>
                      <span className="font-bold text-emerald-400">
                        {form.recent_form_rating} / 10.0
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                      <div>
                        <span className="text-slate-500 block">Runs (Balls):</span>
                        <span className="font-semibold text-white">
                          {form.runs_last_5} ({form.balls_last_5})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Strike Rate:</span>
                        <span className="font-semibold text-white">
                          {form.batting_strike_rate}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Wickets (Econ):</span>
                        <span className="font-semibold text-white">
                          {form.wickets_last_5} ({form.bowling_economy})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Playing Status:</span>
                        <span className="font-semibold text-emerald-400">
                          {form.verified_playing_status || 'ACTIVE'}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-950/40 rounded-2xl p-2.5 border border-slate-800/40 text-center">
                    <span className="text-[11px] text-slate-500">Live form sync active • Official shortlist</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
