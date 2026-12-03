'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Ban,
  RefreshCw,
  AlertTriangle,
  Terminal,
  UserX,
  Cpu,
  Search,
  Lock,
  Unlock,
  CheckCircle2,
  Clock,
  Radio,
  ExternalLink,
  Power,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface ThreatLog {
  id: number;
  uuid: string;
  ip_address: string;
  user_id: number | null;
  user_identifier: string | null;
  threat_type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  endpoint: string;
  method: string;
  offending_payload: string | null;
  user_agent: string | null;
  action_taken: 'FLAGGED' | 'BLOCKED_IP' | 'USER_SUSPENDED' | 'USER_TERMINATED';
  is_resolved: boolean;
  created_at: string;
}

interface SentinelStats {
  isEnabled?: boolean;
  status: string;
  totalThreats: number;
  criticalThreats: number;
  blockedIpsCount: number;
  suspendedUsersCount: number;
  threatsByType: { threat_type: string; count: number }[];
  activeBlacklist: string[];
}

export default function AdminSentinelPage() {
  const { toast } = useToast();

  const [stats, setStats] = useState<SentinelStats | null>(null);
  const [logs, setLogs] = useState<ThreatLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggleLoading, setToggleLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'logs' | 'blacklist'>('logs');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Manual IP block modal
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [newBlockIp, setNewBlockIp] = useState('');
  const [newBlockReason, setNewBlockReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Terminate User Modal
  const [terminateTarget, setTerminateTarget] = useState<{ id: number; name: string } | null>(null);

  const getAuthHeaders = (): Record<string, string> => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('finvest_admin_token') : null;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const headers = getAuthHeaders();

      const [statsRes, logsRes] = await Promise.all([
        fetch('/api/admin/sentinel/stats', { headers, credentials: 'include' }),
        fetch('/api/admin/sentinel/logs?limit=50', { headers, credentials: 'include' }),
      ]);

      if (statsRes.ok) {
        const statsJson = await statsRes.json();
        if (statsJson.success) setStats(statsJson.data);
      }

      if (logsRes.ok) {
        const logsJson = await logsRes.json();
        if (logsJson.success) setLogs(logsJson.data.logs || []);
      }
    } catch (err: any) {
      toast('Failed to load Sentinel metrics', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
    // Auto refresh every 15s
    const timer = setInterval(fetchData, 15000);
    return () => clearInterval(timer);
  }, [fetchData]);

  const handleToggleSentinel = async () => {
    const currentEnabled = stats?.isEnabled !== false;
    const nextState = !currentEnabled;
    try {
      setToggleLoading(true);
      const res = await fetch('/api/admin/sentinel/toggle', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ enabled: nextState }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to toggle Sentinel');

      setStats((prev) =>
        prev
          ? {
              ...prev,
              isEnabled: nextState,
              status: nextState ? 'ACTIVE_GUARDING' : 'OFFLINE',
            }
          : null
      );
      toast(
        json.message || (nextState ? 'Sentinel Bot is now Armed & Guarding' : 'Sentinel Bot is now Paused & Offline'),
        nextState ? 'success' : 'info'
      );
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setToggleLoading(false);
    }
  };

  const handleManualBlockIp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlockIp.trim()) return;
    try {
      setActionLoading(true);
      const res = await fetch('/api/admin/sentinel/block-ip', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ ip: newBlockIp.trim(), reason: newBlockReason || 'Manual administrator block' }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to block IP');

      toast(`IP ${newBlockIp} added to Sentinel blacklist`, 'success');
      setShowBlockModal(false);
      setNewBlockIp('');
      setNewBlockReason('');
      fetchData();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnblockIp = async (ip: string) => {
    try {
      const res = await fetch('/api/admin/sentinel/unblock-ip', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ ip }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to unblock IP');
      toast(`IP ${ip} removed from blacklist`, 'success');
      fetchData();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleTerminateUser = async (userId: number) => {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/admin/sentinel/user/${userId}/terminate`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Termination failed');

      toast(`Bad actor user ID ${userId} permanently purged & deleted.`, 'success');
      setTerminateTarget(null);
      fetchData();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFreezeUser = async (userId: number) => {
    try {
      const res = await fetch(`/api/admin/sentinel/user/${userId}/freeze`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Freeze failed');
      toast(`User ID ${userId} frozen & suspended`, 'info');
      fetchData();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleResolveThreat = async (threatId: number) => {
    try {
      await fetch(`/api/admin/sentinel/logs/${threatId}/resolve`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      toast('Threat marked as resolved', 'success');
      fetchData();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  // Filter logs
  const filteredLogs = logs.filter((log) => {
    const matchesFilter = filterType === 'ALL' || log.threat_type === filterType;
    const matchesSearch =
      !searchQuery ||
      log.ip_address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.user_identifier && log.user_identifier.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (log.offending_payload && log.offending_payload.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const isArmed = stats?.isEnabled !== false;

  return (
    <div className="space-y-6">
      {/* Top Banner: Cyber Sentinel Live Status with Master ON/OFF Switch */}
      <div
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-r ${
          isArmed
            ? 'from-slate-900 via-indigo-950 to-slate-900 border-indigo-500/30'
            : 'from-slate-900 via-slate-950 to-slate-900 border-amber-500/30'
        } border p-6 text-white shadow-xl transition-all duration-300`}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-2xl ${
                isArmed
                  ? 'bg-indigo-500/20 border-indigo-400/40 text-indigo-400 shadow-indigo-500/20'
                  : 'bg-slate-800 border-slate-700 text-slate-400 shadow-none'
              } border flex items-center justify-center shadow-lg shrink-0 transition-colors`}
            >
              <ShieldAlert className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-bold tracking-tight">CreativeAi Cyber Sentinel AI</h1>
                {isArmed ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    AUTONOMOUS GUARDIAN ACTIVE (ON)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    GUARDIAN PAUSED / STANDBY (OFF)
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-300 max-w-2xl leading-relaxed">
                {isArmed
                  ? 'Autonomous real-time WAF & Threat Intelligence daemon. Intercepts SQL injection, bot scrapers, rapid macro clicking, and suspicious cyber/investigative actors on sight.'
                  : 'Sentinel threat protection is currently disabled. Incoming HTTP requests bypass WAF inspection and background threat sweeping is paused.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            {/* Master ON/OFF Toggle Switch Button */}
            <button
              onClick={handleToggleSentinel}
              disabled={toggleLoading}
              className={`group relative px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-3 border shadow-lg ${
                isArmed
                  ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border-emerald-500/50 shadow-emerald-950/30'
                  : 'bg-slate-800 hover:bg-slate-750 text-slate-300 border-slate-700 shadow-black/20'
              } ${toggleLoading ? 'opacity-70 cursor-not-allowed' : 'active:scale-95'}`}
              title={isArmed ? 'Click to Turn OFF Sentinel Bot' : 'Click to Turn ON Sentinel Bot'}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                  isArmed ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30' : 'bg-slate-700 text-slate-400'
                }`}
              >
                <Power className={`w-3.5 h-3.5 stroke-[2.5] ${toggleLoading ? 'animate-spin' : ''}`} />
              </div>
              <div className="flex flex-col text-left">
                <span className="text-[10px] uppercase tracking-wider font-semibold opacity-70">Sentinel Bot</span>
                <span className="text-xs font-black tracking-wide flex items-center gap-1.5">
                  {toggleLoading ? (
                    'Updating...'
                  ) : isArmed ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                      ARMED (ON)
                    </>
                  ) : (
                    <>
                      <span className="w-2 h-2 rounded-full bg-slate-500 inline-block" />
                      PAUSED (OFF)
                    </>
                  )}
                </span>
              </div>
              {/* Sliding Pill Indicator */}
              <div
                className={`w-10 h-5 rounded-full p-0.5 transition-colors ml-1 border ${
                  isArmed ? 'bg-emerald-950 border-emerald-500/40' : 'bg-slate-900 border-slate-700'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full transition-transform ${
                    isArmed ? 'translate-x-5 bg-emerald-400 shadow-sm shadow-emerald-400' : 'translate-x-0 bg-slate-500'
                  }`}
                />
              </div>
            </button>

            <button
              onClick={() => setShowBlockModal(true)}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-all shadow-md shadow-rose-600/20 flex items-center gap-1.5"
            >
              <Ban className="w-3.5 h-3.5" />
              Manual Blacklist IP
            </button>
            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition-all"
              title="Refresh Sentinel"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Warning Alert if Sentinel is turned OFF */}
      {!isArmed && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4 text-amber-200">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <p className="text-xs font-bold text-amber-300">Guardian Inactive — Platform Security Bypassed</p>
              <p className="text-[11px] text-amber-400/80">
                Incoming traffic is NOT being inspected by the autonomous WAF. Known bot signatures and malicious scanners can reach backend endpoints unimpeded.
              </p>
            </div>
          </div>
          <button
            onClick={handleToggleSentinel}
            disabled={toggleLoading}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all shrink-0 shadow-md"
          >
            Turn Sentinel ON
          </button>
        </div>
      )}

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Intercepts</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {stats?.totalThreats || 0}
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> All neutralized
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Critical Attacks</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-rose-600 dark:text-rose-400">
            {stats?.criticalThreats || 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">SQLi / Scanners</div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Blacklisted IPs</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Ban className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {stats?.blockedIpsCount || 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">In dynamic memory cache</div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Suspended Bad Actors</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <UserX className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-purple-600 dark:text-purple-400">
            {stats?.suspendedUsersCount || 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Frozen accounts</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'logs'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Real-time Threat Stream ({filteredLogs.length})
          </button>
          <button
            onClick={() => setActiveTab('blacklist')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'blacklist'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            IP Blacklist Registry ({stats?.blockedIpsCount || 0})
          </button>
        </div>

        {activeTab === 'logs' && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search IP, payload, or user..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Threat Types</option>
              <option value="SQL_INJECTION">SQL Injection</option>
              <option value="XSS_ATTACK">XSS Payload</option>
              <option value="BOT_SCANNER">Bot Scanner</option>
              <option value="RAPID_CLICKING">Rapid Clicking / Macro</option>
              <option value="SUSPICIOUS_KEYWORD">Suspicious Keyword (Police/Cyber)</option>
              <option value="COMMAND_OR_PATH_INJECTION">Command / Path Injection</option>
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: Live Threat Stream */}
      {activeTab === 'logs' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Time / IP</th>
                  <th className="px-4 py-3">Threat Category</th>
                  <th className="px-4 py-3">Target Actor / User</th>
                  <th className="px-4 py-3">Offending Payload</th>
                  <th className="px-4 py-3">Auto Action</th>
                  <th className="px-4 py-3 text-right">Quick Admin Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <ShieldCheck className="w-8 h-8 text-emerald-500" />
                        <p className="font-semibold text-sm text-slate-700 dark:text-slate-300">
                          Zero Active Threats Detected
                        </p>
                        <p className="text-xs">
                          CreativeAi Cyber Sentinel AI is patrolling the perimeter. All traffic is secure.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => {
                    const isCritical = log.severity === 'CRITICAL';
                    const isHigh = log.severity === 'HIGH';

                    return (
                      <tr
                        key={log.uuid || log.id}
                        className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                          log.is_resolved ? 'opacity-60' : ''
                        }`}
                      >
                        {/* Time & IP */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-rose-500" />
                            {log.ip_address}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </div>
                        </td>

                        {/* Threat Category */}
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                              isCritical
                                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900'
                                : isHigh
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900'
                                : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900'
                            }`}
                          >
                            {log.threat_type}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-1 font-mono">
                            {log.method} {log.endpoint}
                          </div>
                        </td>

                        {/* Target Actor */}
                        <td className="px-4 py-3.5">
                          {log.user_identifier ? (
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {log.user_identifier}
                              {log.user_id && (
                                <span className="ml-1 text-[10px] font-mono text-slate-400">
                                  (ID: {log.user_id})
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Unauthenticated Visitor</span>
                          )}
                        </td>

                        {/* Payload */}
                        <td className="px-4 py-3.5 max-w-xs">
                          <div
                            className="font-mono text-[11px] bg-slate-100 dark:bg-slate-950 p-2 rounded-lg text-rose-700 dark:text-rose-300 truncate border border-slate-200 dark:border-slate-800"
                            title={log.offending_payload || ''}
                          >
                            {log.offending_payload || 'Threat signature in headers/frequency'}
                          </div>
                        </td>

                        {/* Action Taken */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-semibold text-[11px] text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {log.action_taken}
                          </span>
                        </td>

                        {/* Admin Action Buttons */}
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* 1-Click Terminate User if user_id is present */}
                            {log.user_id && (
                              <button
                                type="button"
                                onClick={() =>
                                  setTerminateTarget({
                                    id: log.user_id!,
                                    name: log.user_identifier || `User ${log.user_id}`,
                                  })
                                }
                                title="Permanently Terminate & Delete Malicious User"
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] flex items-center gap-1 shadow-sm"
                              >
                                <Trash2 className="w-3 h-3" />
                                Terminate
                              </button>
                            )}

                            {/* Freeze User */}
                            {log.user_id && (
                              <button
                                type="button"
                                onClick={() => handleFreezeUser(log.user_id!)}
                                title="Freeze / Suspend Account"
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-purple-600 dark:text-purple-400"
                              >
                                <Lock className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Block IP */}
                            <button
                              type="button"
                              onClick={() => handleManualBlockIp({ preventDefault: () => {} } as any)}
                              title="Block IP Address"
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>

                            {/* Mark Resolved */}
                            {!log.is_resolved && (
                              <button
                                type="button"
                                onClick={() => handleResolveThreat(log.id)}
                                title="Dismiss / Mark Resolved"
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-600"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Blacklist Registry */}
      {activeTab === 'blacklist' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active Blacklisted IP Addresses</h3>
              <p className="text-xs text-slate-500">
                These IPs are completely blocked at the network perimeter by Cyber Sentinel AI.
              </p>
            </div>
            <button
              onClick={() => setShowBlockModal(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
            >
              + Add IP to Blacklist
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {!stats?.activeBlacklist || stats.activeBlacklist.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">No external IPs currently blacklisted.</p>
            ) : (
              stats.activeBlacklist.map((ip) => (
                <div key={ip} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Ban className="w-4 h-4 text-rose-500" />
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{ip}</span>
                    <span className="text-[10px] text-slate-400">(Auto-Blocked by Sentinel AI)</span>
                  </div>
                  <button
                    onClick={() => handleUnblockIp(ip)}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-slate-700 dark:text-slate-300 hover:text-emerald-600 transition-colors flex items-center gap-1"
                  >
                    <Unlock className="w-3 h-3" />
                    Unblock IP
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODAL: Terminate & Delete User Confirmation */}
      {terminateTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center mb-4">
              <UserX className="w-6 h-6" />
            </div>

            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Permanent Account Termination
            </h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Are you sure you want to completely <strong>terminate and delete</strong> user{' '}
              <span className="font-bold text-rose-600">{terminateTarget.name}</span> (ID: {terminateTarget.id})?
            </p>
            <div className="mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-[11px] text-rose-800 dark:text-rose-300">
              ⚠️ This will purge their wallet, delete orders, terminate active sessions, and black-list their last known IP address.
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setTerminateTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleTerminateUser(terminateTarget.id)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/30 flex items-center gap-1.5"
              >
                {actionLoading ? 'Terminating...' : 'Yes, Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Manual Block IP */}
      {showBlockModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <form
            onSubmit={handleManualBlockIp}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Manual IP Blacklist</h3>
            <p className="text-xs text-slate-500 mt-1">
              Add an attacker IP address directly to the CreativeAi Sentinel firewall.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  IP Address *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 185.220.101.5"
                  value={newBlockIp}
                  onChange={(e) => setNewBlockIp(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Reason for Blacklisting
                </label>
                <input
                  type="text"
                  placeholder="e.g. Repeated malicious credential stuffing"
                  value={newBlockReason}
                  onChange={(e) => setNewBlockReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowBlockModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white"
              >
                {actionLoading ? 'Blacklisting...' : 'Blacklist IP'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
