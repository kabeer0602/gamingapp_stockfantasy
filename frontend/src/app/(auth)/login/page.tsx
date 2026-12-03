'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  TrendingUp,
  Eye,
  EyeOff,
  Lock,
  AlertCircle,
  Shield,
  ArrowRight,
  User,
  AtSign,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Auto-redirect if already logged in
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('finvest_token');
      const session = localStorage.getItem('finvest_user_session');
      if (token || session) {
        router.replace('/dashboard');
      }
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg('');

    const trimmed = usernameOrEmail.trim();
    if (!trimmed) {
      setErrorMsg('Please enter your username or email address');
      return;
    }

    if (!password) {
      setErrorMsg('Please enter your password');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usernameOrEmail: trimmed,
          password,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Invalid credentials');
      }

      // Persist auth token in localStorage for cross-device & mobile persistent login
      if (json.data?.token) {
        localStorage.setItem('finvest_token', json.data.token);
      }
      if (json.data?.user) {
        const sessionPayload = JSON.stringify({
          user: json.data.user,
          balance: json.data.balance || { availableBalance: 0, available: 0 },
        });
        localStorage.setItem('finvest_user_session', sessionPayload);
        sessionStorage.setItem('finvest_user_session', sessionPayload);
      }

      toast(`Welcome back, ${json.data.user.name}!`, 'success');
      router.push('/dashboard');
    } catch (err: any) {
      setErrorMsg(err.message);
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (demoIdentifier: string) => {
    setUsernameOrEmail(demoIdentifier);
    setPassword('UserSecure@2026');
    toast(`Loaded demo credentials for @${demoIdentifier}`, 'info');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-4 group">
          <div className="w-11 h-11 rounded-2xl overflow-hidden bg-white p-0.5 shadow-sm shadow-blue-500/10 border border-slate-200 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Image
              src="/apple-touch-icon.png"
              alt="CreativeAi Logo"
              width={44}
              height={44}
              className="w-full h-full object-contain rounded-xl"
              priority
            />
          </div>
          <span className="text-2xl font-bold tracking-tight text-slate-900">
            CreativeAi
          </span>
        </Link>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Sign In to Your Account
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Don&apos;t have an account yet?{' '}
          <Link href="/register" className="font-semibold text-blue-600 hover:underline">
            Register here
          </Link>
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-3 sm:px-0">
        <div className="relative overflow-hidden bg-white py-6 sm:py-8 px-4 sm:px-10 shadow-sm border border-slate-200 rounded-3xl">
          {/* Active Loading Overlay */}
          {loading && (
            <div className="absolute inset-0 bg-white/90 backdrop-blur-[2px] rounded-3xl flex flex-col items-center justify-center z-20 transition-all duration-300">
              <div className="flex flex-col items-center gap-3 bg-white p-6 rounded-2xl shadow-xl border border-slate-200 max-w-[280px] text-center">
                <div className="relative">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/30">
                    <TrendingUp className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <div className="absolute -inset-1.5 border-2 border-blue-500/30 border-t-blue-600 rounded-2xl animate-spin" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Authenticating Session
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Verifying credentials & launching trading hub...
                  </p>
                </div>
                <div className="w-36 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full w-2/3 animate-[pulse_1s_ease-in-out_infinite]" />
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mb-6 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Username or Email Address
              </label>
              <div className="relative">
                <div className="absolute left-3 top-3 text-slate-400">
                  {usernameOrEmail.includes('@') ? (
                    <AtSign className="w-4 h-4" />
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                </div>
                <input
                  type="text"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="e.g. arjun_sharma or arjun.sharma@example.com"
                  value={usernameOrEmail}
                  onChange={(e) => setUsernameOrEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="font-medium text-slate-700">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-blue-600 hover:underline text-[11px]"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all disabled:opacity-80 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                  <span>Signing In & Verifying...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Development Demo Logins Box */}
          <div className="mt-6 pt-6 border-t border-slate-100">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-center mb-3">
              One-Click Demo Accounts (Local Dev)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('arjun_sharma')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-[11px] text-left border border-slate-200 transition-colors"
              >
                <p className="font-bold text-slate-800">@arjun_sharma</p>
                <p className="text-[10px] text-emerald-600 font-medium">Arjun Sharma</p>
              </button>

              <button
                type="button"
                onClick={() => fillDemoAccount('priya_patel')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-[11px] text-left border border-slate-200 transition-colors"
              >
                <p className="font-bold text-slate-800">@priya_patel</p>
                <p className="text-[10px] text-blue-600 font-medium">Priya Patel</p>
              </button>
            </div>
          </div>

          <div className="mt-6 text-center">
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors"
            >
              <Shield className="w-3.5 h-3.5 text-slate-400" />
              Switch to Administrator Portal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
