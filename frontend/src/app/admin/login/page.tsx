'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Shield,
  Lock,
  User,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export default function AdminLoginPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Auto-redirect if already logged in as admin
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('finvest_admin_token');
      const session = localStorage.getItem('finvest_admin_session');
      if (token || session) {
        router.replace('/admin/dashboard');
      }
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrUsername: emailOrUsername.trim(), password }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Authentication failed');
      }

      // Persist admin auth token in localStorage for reliable session keeping
      if (json.data?.token) {
        localStorage.setItem('finvest_admin_token', json.data.token);
      }
      if (json.data?.admin) {
        const payload = JSON.stringify(json.data.admin);
        localStorage.setItem('finvest_admin_session', payload);
        sessionStorage.setItem('finvest_admin_session', payload);
      }

      toast(`Authorized as ${json.data.admin.name} (${json.data.admin.role})`, 'success');
      router.push('/admin/dashboard');
    } catch (err: any) {
      setErrorMsg(err.message);
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const fillQuickRole = (roleUser: string, rolePass: string) => {
    setEmailOrUsername(roleUser);
    setPassword(rolePass);
    toast(`Loaded credentials for ${roleUser}`, 'info');
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/5 border border-slate-700/60 p-1.5 shadow-lg shadow-blue-600/10 mb-4">
          <Image
            src="/apple-touch-icon.png"
            alt="CreativeAi Admin Logo"
            width={48}
            height={48}
            className="w-full h-full object-contain rounded-xl"
            priority
          />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
          CreativeAi Administration
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Privileged access portal for platform governance & financial operations
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="relative overflow-hidden bg-[#111827] border border-slate-800 p-6 sm:p-8 rounded-3xl shadow-2xl space-y-5">
          {/* Active Admin Loading Overlay */}
          {loading && (
            <div className="absolute inset-0 bg-[#0B0F19]/90 backdrop-blur-[2px] rounded-3xl flex flex-col items-center justify-center z-20 transition-all duration-300">
              <div className="flex flex-col items-center gap-3 bg-[#111827] p-6 rounded-2xl shadow-2xl border border-slate-700 max-w-[280px] text-center">
                <div className="relative">
                  <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-600/30">
                    <Shield className="w-6 h-6" />
                  </div>
                  <div className="absolute -inset-1.5 border-2 border-blue-500/30 border-t-blue-500 rounded-2xl animate-spin" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Authorizing Admin Access
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Validating cryptographic credentials & roles...
                  </p>
                </div>
                <div className="w-36 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full w-2/3 animate-[pulse_1s_ease-in-out_infinite]" />
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold mb-1 text-slate-300">
                Admin Username or Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="admin@finvest.local"
                  value={emailOrUsername}
                  onChange={(e) => setEmailOrUsername(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1 text-slate-300">
                Administrator Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-all disabled:opacity-80 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                  <span>Authorizing Session...</span>
                </>
              ) : (
                <>
                  <span>Authenticate Privileged Session</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick-Fill Roles for local development */}
          <div className="pt-4 border-t border-slate-800 text-[11px] space-y-2">
            <span className="font-semibold text-slate-400 uppercase tracking-wider block text-[10px]">
              Active Administrator Staff Roles:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillQuickRole('superadmin', 'SuperAdmin@2026#')}
                className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-left transition-colors"
              >
                <p className="font-bold text-white">Super Admin</p>
                <p className="text-[9px] text-amber-400">Full Platform Control</p>
              </button>

              <button
                type="button"
                onClick={() => fillQuickRole('financeadmin', 'Finance@2026#')}
                className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-left transition-colors"
              >
                <p className="font-bold text-white">Finance Admin</p>
                <p className="text-[9px] text-emerald-400">Ledger & Payouts</p>
              </button>


              <button
                type="button"
                onClick={() => fillQuickRole('supportadmin', 'Support@2026#')}
                className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-left transition-colors"
              >
                <p className="font-bold text-white">Support Lead</p>
                <p className="text-[9px] text-purple-400">Tickets & Inquiries</p>
              </button>

              <button
                type="button"
                onClick={() => fillQuickRole('auditor', 'Auditor@2026#')}
                className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-left transition-colors col-span-2 sm:col-span-1"
              >
                <p className="font-bold text-white">Security Auditor</p>
                <p className="text-[9px] text-cyan-400">Read-Only Logs</p>
              </button>
            </div>
          </div>

          <div className="pt-2 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
            >
              <TrendingUp className="w-3.5 h-3.5" /> Return to User Portal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
