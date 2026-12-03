'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  TrendingUp,
  Wallet,
  Bell,
  User,
  LogOut,
  ShieldCheck,
  ArrowDownLeft,
  ArrowUpRight,
  Settings,
  Gamepad2,
  Menu,
} from 'lucide-react';
import { ThemeToggle } from '../ui/ThemeToggle';
import { formatINR, DEFAULT_AVATAR } from '@/lib/utils';

interface UserNavbarProps {
  user?: {
    name: string;
    username?: string | null;
    email?: string | null;
    mobile: string;
    kycStatus: string;
    avatarUrl?: string | null;
    avatar_url?: string | null;
  };
  balance?: number;
  unreadNotifications?: number;
  onMobileMenuToggle?: () => void;
}

export function UserNavbar({
  user,
  balance = 0,
  unreadNotifications = 0,
  onMobileMenuToggle,
}: UserNavbarProps) {
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      // Ignore network errors
    } finally {
      try {
        localStorage.removeItem('finvest_token');
        localStorage.removeItem('finvest_user_session');
        sessionStorage.removeItem('finvest_user_session');
      } catch {}
      router.push('/login');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand / Logo + Mobile Drawer Toggle + Desktop Nav */}
        <div className="flex items-center gap-2 sm:gap-6 shrink-0">
          <button
            onClick={onMobileMenuToggle}
            className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 touch-target flex items-center justify-center active:scale-95 transition-transform"
            aria-label="Toggle Full Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl overflow-hidden shadow-sm shadow-blue-500/10 group-hover:scale-105 transition-transform shrink-0 bg-white flex items-center justify-center p-0.5 border border-slate-200/80">
              <Image
                src="/apple-touch-icon.png"
                alt="CreativeAi Logo"
                width={36}
                height={36}
                className="w-full h-full object-contain rounded-lg"
                priority
              />
            </div>
            <div>
              <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 flex items-center gap-1.5">
                CreativeAi
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden lg:flex items-center gap-1 text-xs font-semibold">
            <Link
              href="/dashboard"
              className="px-3 py-1.5 rounded-xl text-slate-600 hover:text-blue-600 hover:bg-blue-50/60 transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/cricket"
              className="px-3 py-1.5 rounded-xl text-slate-800 hover:text-amber-600 hover:bg-amber-50/70 transition-colors flex items-center gap-1.5 font-bold"
            >
              <span>🏏</span>
              <span>Cricket Auction</span>
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500/15 text-amber-600 text-[10px] font-extrabold border border-amber-500/30">
                350 LIVE
              </span>
            </Link>
            <Link
              href="/battles"
              className="px-3 py-1.5 rounded-xl text-slate-600 hover:text-blue-600 hover:bg-blue-50/60 transition-colors flex items-center gap-1.5"
            >
              <span>⚔️</span>
              <span>Battles</span>
            </Link>
            <Link
              href="/market"
              className="px-3 py-1.5 rounded-xl text-slate-600 hover:text-blue-600 hover:bg-blue-50/60 transition-colors"
            >
              Market & Charts
            </Link>
            <Link
              href="/friends"
              className="px-3 py-1.5 rounded-xl text-slate-600 hover:text-blue-600 hover:bg-blue-50/60 transition-colors"
            >
              Friends & Chat
            </Link>
          </nav>
        </div>

        {/* Center / Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Mobile Direct Cricket Auction Quick Pill */}
          <Link
            href="/cricket"
            className="flex sm:hidden items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/15 via-amber-500/25 to-amber-600/15 border border-amber-500/50 text-amber-800 font-black text-xs shadow-xs active:scale-95 transition-transform"
            title="Cricket Auction Arena (350 Players)"
          >
            <span>🏏</span>
            <span>Auction</span>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          </Link>

          {/* Desktop Cricket Auction Button */}
          <Link
            href="/cricket"
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-500/20 to-amber-600/15 border border-amber-500/40 hover:border-amber-500 text-amber-800 font-extrabold text-xs shadow-xs transition-all active:scale-95 shrink-0"
            title="IPL 2026 350 Player Auction Arena"
          >
            <span>🏏</span>
            <span className="font-black">Auction Arena</span>
            <span className="px-1.5 py-0.2 text-[9px] bg-amber-500 text-slate-950 font-black rounded-full">
              350
            </span>
          </Link>

          {/* Prominent Games Button */}
          <Link
            href="/rewards"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 hover:border-amber-300 text-amber-800 font-bold text-xs shadow-xs transition-all active:scale-95 shrink-0"
            title="Daily Games & Profit Rewards"
          >
            <Gamepad2 className="w-4 h-4 text-amber-600" />
            <span className="font-extrabold text-xs">Games</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </Link>

          {/* Desktop Available Balance Pill */}
          <Link
            href="/deposit"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium hover:border-blue-500/50 hover:bg-blue-50/30 transition-colors"
          >
            <Wallet className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="text-slate-500 font-medium">Available:</span>
            <span className="font-bold text-slate-900 font-mono">
              {formatINR(balance)}
            </span>
          </Link>

          {/* Quick Action Deposit & Withdraw */}
          <div className="hidden md:flex items-center gap-1.5">
            <Link
              href="/deposit"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors"
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Deposit
            </Link>
            <Link
              href="/withdrawal"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              Withdraw
            </Link>
          </div>

          {/* Theme Toggle - returns null now */}
          <ThemeToggle />

          {/* Notifications Shortcut */}
          <Link
            href="/notifications"
            className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors touch-target flex items-center justify-center"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white shadow-xs animate-pulse">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </Link>

          {/* User Profile Menu */}
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 transition-colors touch-target"
            >
              <img
                src={user?.avatarUrl || user?.avatar_url || DEFAULT_AVATAR}
                alt={user?.name || 'User'}
                onError={(e) => {
                  e.currentTarget.src = DEFAULT_AVATAR;
                }}
                className="w-8 h-8 rounded-full aspect-square object-cover ring-2 ring-blue-500/20 shadow-xs shrink-0 border border-slate-200 bg-blue-600"
              />
              <div className="hidden lg:block text-left text-xs leading-tight">
                <p className="font-semibold text-slate-900 max-w-[100px] truncate">
                  {user?.name || 'Investor'}
                </p>
                <p className="text-[10px] text-blue-600 font-mono font-bold truncate">
                  {user?.username ? `@${user.username}` : 'Verified Member'}
                </p>
              </div>
            </button>

            {dropdownOpen && (
              <div
                className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-24px)] bg-white rounded-xl shadow-xl border border-slate-200 py-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-100"
                onClick={() => setDropdownOpen(false)}
              >
                <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-3">
                  <img
                    src={user?.avatarUrl || user?.avatar_url || DEFAULT_AVATAR}
                    alt={user?.name || 'User'}
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_AVATAR;
                    }}
                    className="w-9 h-9 rounded-xl aspect-square object-cover ring-1 ring-slate-200 shrink-0 bg-blue-600"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{user?.name}</p>
                    <p className="text-blue-600 font-mono text-[11px] font-bold truncate">
                      {user?.username ? `@${user.username}` : user?.email || user?.mobile}
                    </p>
                  </div>
                </div>

                <Link
                  href="/profile"
                  className="flex items-center gap-2.5 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <User className="w-4 h-4 text-blue-600" />
                  My Profile
                </Link>

                <Link
                  href="/security"
                  className="flex items-center gap-2.5 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Security & PIN
                </Link>

                <Link
                  href="/settings"
                  className="flex items-center gap-2.5 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Settings className="w-4 h-4 text-slate-500" />
                  Settings & Hub
                </Link>

                <div className="border-t border-slate-100 my-1" />

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-rose-600 hover:bg-rose-50 text-left font-medium transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
