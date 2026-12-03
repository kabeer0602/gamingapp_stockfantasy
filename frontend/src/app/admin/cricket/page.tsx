'use client';

import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Users,
  Shield,
  Activity,
  Plus,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Unlock,
  ClipboardList,
  Search,
  Filter,
  ArrowRight,
  Gavel,
} from 'lucide-react';

export default function AdminCricketPage() {
  const [activeTab, setActiveTab] = useState<'TOURNAMENTS' | 'PLAYERS' | 'SETTINGS' | 'AUDIT'>('TOURNAMENTS');
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [players, setPlayers] = useState<any[]>([]);
  const [settings, setSettings] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Settings update modal / legal approval requirement
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [legalReason, setLegalReason] = useState('');
  const [togglingKey, setTogglingKey] = useState<string>('');
  const [togglingVal, setTogglingVal] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Add player modal
  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerShortName, setNewPlayerShortName] = useState('');
  const [newPlayerCountry, setNewPlayerCountry] = useState('India');
  const [newPlayerRole, setNewPlayerRole] = useState('BATSMAN');
  const [newPlayerBasePrice, setNewPlayerBasePrice] = useState(50);
  const [addingPlayer, setAddingPlayer] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [tRes, pRes, sRes, aRes] = await Promise.all([
        fetch('/api/admin/cricket/tournaments'),
        fetch('/api/admin/cricket/players'),
        fetch('/api/admin/cricket/settings'),
        fetch('/api/admin/cricket/audit-logs'),
      ]);

      const [tJson, pJson, sJson, aJson] = await Promise.all([
        tRes.json(),
        pRes.json(),
        sRes.json(),
        aRes.json(),
      ]);

      if (tJson.success) setTournaments(tJson.data || []);
      if (pJson.success) setPlayers(pJson.data || []);
      if (sJson.success) setSettings(sJson.data || []);
      if (aJson.success) setAuditLogs(aJson.data || []);
    } catch (err) {
      console.error('Failed to load admin cricket data', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [activeTab]);

  // Update tournament status (moderation)
  async function handleUpdateStatus(tournId: number, newStatus: string) {
    const reason = prompt(`Enter moderation reason for updating status to ${newStatus}:`);
    if (reason === null) return;

    try {
      const res = await fetch(`/api/admin/cricket/tournaments/${tournId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, reason }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedbackMsg({ text: `Tournament #${tournId} updated to ${newStatus}`, type: 'success' });
        loadData();
      } else {
        setFeedbackMsg({ text: json.message || 'Status update failed', type: 'error' });
      }
    } catch {
      setFeedbackMsg({ text: 'Network error updating tournament status', type: 'error' });
    }
  }

  // Refresh player Cricbuzz form
  async function handleRefreshForm(playerId: number) {
    try {
      const res = await fetch(`/api/admin/cricket/players/${playerId}/refresh-form`, {
        method: 'POST',
      });
      const json = await res.json();
      if (json.success) {
        setFeedbackMsg({ text: 'Player form statistics refreshed via Cricbuzz adapter', type: 'success' });
        loadData();
      } else {
        setFeedbackMsg({ text: json.message || 'Refresh failed', type: 'error' });
      }
    } catch {
      setFeedbackMsg({ text: 'Network error refreshing form', type: 'error' });
    }
  }

  // Toggle feature flag (e.g. cricket_paid_contributions_enabled)
  async function handleToggleSetting(key: string, currentVal: string) {
    const newVal = currentVal === 'true' ? 'false' : 'true';
    if (key === 'cricket_paid_contributions_enabled' && newVal === 'true') {
      // Require documented legal approval prompt
      setTogglingKey(key);
      setTogglingVal(newVal);
      setShowLegalModal(true);
      return;
    }

    await executeSettingUpdate(key, newVal, 'Admin setting toggle');
  }

  async function executeSettingUpdate(key: string, val: string, reason?: string) {
    try {
      const res = await fetch('/api/admin/cricket/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settingKey: key, settingValue: val, reason }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedbackMsg({ text: `Setting ${key} updated to ${val}`, type: 'success' });
        setShowLegalModal(false);
        setLegalReason('');
        loadData();
      } else {
        setFeedbackMsg({ text: json.message || 'Failed to update setting', type: 'error' });
      }
    } catch {
      setFeedbackMsg({ text: 'Network error updating setting', type: 'error' });
    }
  }

  // Add new player to catalogue
  async function handleCreatePlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!newPlayerName.trim()) return;

    setAddingPlayer(true);
    try {
      const res = await fetch('/api/admin/cricket/players', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newPlayerName.trim(),
          shortName: newPlayerShortName.trim() || newPlayerName.trim(),
          country: newPlayerCountry,
          role: newPlayerRole,
          basePriceCredits: newPlayerBasePrice,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedbackMsg({ text: `Player ${newPlayerName} added to catalogue successfully!`, type: 'success' });
        setShowAddPlayerModal(false);
        setNewPlayerName('');
        setNewPlayerShortName('');
        loadData();
      } else {
        setFeedbackMsg({ text: json.message || 'Failed to add player', type: 'error' });
      }
    } catch {
      setFeedbackMsg({ text: 'Network error adding player', type: 'error' });
    } finally {
      setAddingPlayer(false);
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              ADMIN CONTROL CENTER
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
            Cricket Auction Arena Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Moderate multiplayer tournaments, manage the cricketer catalogue, review Cricbuzz form data, and configure legal compliance flags.
          </p>
        </div>

        {/* Global Cricbuzz Adapter Status */}
        <div className="flex items-center gap-3 bg-slate-950 p-3 rounded-2xl border border-slate-800">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase font-bold block">Data Adapter</span>
            <span className="text-xs font-bold text-emerald-400">Cricbuzz Active</span>
          </div>
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-2 text-xs sm:text-sm ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedbackMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-slate-800 pb-2">
        {[
          { id: 'TOURNAMENTS', label: 'Tournaments & Rooms', icon: Trophy, count: tournaments.length },
          { id: 'PLAYERS', label: 'Cricketer Catalogue', icon: Users, count: players.length },
          { id: 'SETTINGS', label: 'Compliance & Settings', icon: Lock, count: settings.length },
          { id: 'AUDIT', label: 'Audit Trail Logs', icon: ClipboardList, count: auditLogs.length },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === tab.id ? 'bg-slate-950/30 text-slate-950' : 'bg-slate-950 text-slate-500'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Tournaments Management */}
      {activeTab === 'TOURNAMENTS' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-base font-bold text-white">Active & Past Tournaments</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800 uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-2">ID</th>
                  <th>Room Code</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Participants</th>
                  <th>Created By</th>
                  <th className="text-right px-2">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {tournaments.map((t) => (
                  <tr key={t.id} className="text-slate-300 hover:bg-slate-800/40">
                    <td className="py-3 px-2 font-bold text-white">#{t.id}</td>
                    <td className="text-amber-400 font-bold">{t.room_code}</td>
                    <td className="font-sans font-bold text-white max-w-xs truncate">{t.title}</td>
                    <td>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 border border-slate-700 text-slate-300">
                        {t.status}
                      </span>
                    </td>
                    <td className="text-slate-400">
                      {t.participant_count || 1} / {t.max_participants}
                    </td>
                    <td className="font-sans text-slate-400">{t.creator_name || `User #${t.created_by_user_id}`}</td>
                    <td className="text-right px-2 space-x-1">
                      {t.status !== 'CANCELLED' && (
                        <button
                          onClick={() => handleUpdateStatus(t.id, 'CANCELLED')}
                          className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 border border-rose-500/30 text-[10px] font-bold"
                        >
                          Cancel
                        </button>
                      )}
                      {t.status === 'AUCTION' && (
                        <button
                          onClick={() => handleUpdateStatus(t.id, 'WAITING')}
                          className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30 text-[10px] font-bold"
                        >
                          Pause
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Cricketer Catalogue Management */}
      {activeTab === 'PLAYERS' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white">Player Catalogue & Cricbuzz Form Engine</h3>
              <p className="text-xs text-slate-400">
                Trigger on-demand Cricbuzz performance recalculations or introduce new international cricketers.
              </p>
            </div>
            <button
              onClick={() => setShowAddPlayerModal(true)}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" /> Add Cricketer
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800 uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-2">Player</th>
                  <th>Role</th>
                  <th>Country</th>
                  <th>Form Rating</th>
                  <th>Last 5 Matches</th>
                  <th>Base Price</th>
                  <th className="text-right px-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {players.map((p) => (
                  <tr key={p.id} className="text-slate-300 hover:bg-slate-800/40">
                    <td className="py-3 px-2 font-sans font-bold text-white">
                      {p.name}
                      <span className="block text-[10px] text-slate-500 font-normal">{p.batting_style}</span>
                    </td>
                    <td>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                        {p.role}
                      </span>
                    </td>
                    <td className="font-sans text-slate-400">{p.country}</td>
                    <td className="font-bold text-emerald-400">
                      {p.form?.recent_form_rating || 7.5} / 10
                    </td>
                    <td className="text-slate-400">
                      {p.form?.runs_last_5 || 0} runs • {p.form?.wickets_last_5 || 0} wkts
                    </td>
                    <td className="text-amber-400 font-bold">{p.base_price_credits} cr</td>
                    <td className="text-right px-2">
                      <button
                        onClick={() => handleRefreshForm(p.id)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-semibold flex items-center gap-1 ml-auto"
                      >
                        <RefreshCw className="w-3 h-3 text-emerald-400" />
                        Refresh Form
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Compliance & Feature Flags */}
      {activeTab === 'SETTINGS' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-amber-400" />
              Game Feature Flags & Legal Compliance Guards
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Per strict legal requirements, paid entry contributions must remain disabled by default. Enabling paid participation requires documented legal approval reference.
            </p>
          </div>

          <div className="space-y-4">
            {settings.map((s) => {
              const isPaidFlag = s.setting_key === 'cricket_paid_contributions_enabled';
              const isEnabled = s.setting_value === 'true';

              return (
                <div
                  key={s.setting_key}
                  className="p-5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-mono text-sm font-bold text-white">{s.setting_key}</h4>
                      {isPaidFlag && (
                        <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          MANDATORY LEGAL GUARD
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 max-w-xl">
                      {isPaidFlag
                        ? 'Enables ₹50 monetary contribution tournaments. Kept disabled until qualified legal opinion is supplied.'
                        : 'Default entry amount configuration stored in application settings.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs font-mono font-bold px-3 py-1 rounded-xl border ${
                        isEnabled
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {s.setting_value}
                    </span>

                    {isPaidFlag && (
                      <button
                        onClick={() => handleToggleSetting(s.setting_key, s.setting_value)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                          isEnabled
                            ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40'
                            : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
                        }`}
                      >
                        {isEnabled ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                        {isEnabled ? 'Disable' : 'Enable (Requires Justification)'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: Audit Trail */}
      {activeTab === 'AUDIT' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-base font-bold text-white">Immutable Game Audit Trail</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800 uppercase text-[10px]">
                  <th className="py-2.5 px-2">Timestamp</th>
                  <th>Action</th>
                  <th>Tournament ID</th>
                  <th>Role</th>
                  <th>Details / Justification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40">
                    <td className="py-2 px-2 text-slate-400">{log.created_at}</td>
                    <td className="text-amber-400 font-bold">{log.action}</td>
                    <td>{log.tournament_id ? `#${log.tournament_id}` : 'GLOBAL'}</td>
                    <td>{log.performed_by_role}</td>
                    <td className="text-slate-400 max-w-md truncate">
                      {log.reason || (log.details_json ? JSON.stringify(log.details_json) : '-')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LEGAL APPROVAL MANDATORY JUSTIFICATION MODAL */}
      {showLegalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800 text-rose-400 font-bold">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <span>Mandatory Legal Compliance Verification</span>
            </div>

            <p className="text-xs text-slate-300">
              Activating paid entry contributions (₹50) requires documenting a verified legal opinion reference from qualified counsel. This justification will be immutably recorded in the security audit ledger.
            </p>

            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">
                Legal Documentation Reference & Justification (Min 10 characters)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Authorized under Legal Opinion Ref #IND-GAMING-2026-04..."
                value={legalReason}
                onChange={(e) => setLegalReason(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="pt-3 flex justify-end gap-2">
              <button
                onClick={() => setShowLegalModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                disabled={!legalReason || legalReason.trim().length < 10}
                onClick={() => executeSettingUpdate(togglingKey, togglingVal, legalReason.trim())}
                className="px-5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white text-xs font-bold transition-all"
              >
                Authorize & Enable
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD CRICKETER MODAL */}
      {showAddPlayerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <form
            onSubmit={handleCreatePlayer}
            className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800">
              <Users className="w-5 h-5 text-amber-400" />
              Add Cricketer to Catalogue
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jasprit Bumrah"
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Short Name</label>
                <input
                  type="text"
                  placeholder="e.g. J. Bumrah"
                  value={newPlayerShortName}
                  onChange={(e) => setNewPlayerShortName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Role</label>
                  <select
                    value={newPlayerRole}
                    onChange={(e) => setNewPlayerRole(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="BATSMAN">Batsman</option>
                    <option value="BOWLER">Bowler</option>
                    <option value="ALL_ROUNDER">All-Rounder</option>
                    <option value="WICKET_KEEPER">Wicket-Keeper</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Base Price (cr)</label>
                  <input
                    type="number"
                    min={20}
                    max={200}
                    value={newPlayerBasePrice}
                    onChange={(e) => setNewPlayerBasePrice(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Country</label>
                <input
                  type="text"
                  value={newPlayerCountry}
                  onChange={(e) => setNewPlayerCountry(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddPlayerModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addingPlayer}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
              >
                {addingPlayer ? 'Saving...' : 'Add Cricketer'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
