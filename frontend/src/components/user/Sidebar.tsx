'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Swords,
  TrendingUp,
  Users2,
  Bookmark,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  FileText,
  User,
  Settings,
  LifeBuoy,
  X,
  CreditCard,
  Building2,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export function UserSidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();

  const navGroups = [
    {
      title: 'Trading Arena & Gaming',
      items: [
        { label: 'Battle Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { label: '⚔️ Trading Battles (1v1, 2v2, 4v4)', href: '/battles', icon: Swords },
        { label: '🏏 Cricket Auction Arena', href: '/cricket', icon: ShieldCheck },
        { label: '📈 Live Market & Charts', href: '/market', icon: TrendingUp },
        { label: '👥 Friends & Live Chat', href: '/friends', icon: Users2 },
      ],
    },
    {
      title: 'Wallet & Transfers',
      items: [
        { label: 'Deposit (Stripe Instant)', href: '/deposit', icon: CreditCard },
        { label: 'Deposit History', href: '/deposit/history', icon: History },
        { label: 'Withdrawal & Payout', href: '/withdrawal', icon: ArrowUpRight },
        { label: 'Financial Ledger', href: '/transactions', icon: FileText },
      ],
    },
    {
      title: 'Social & Profile',
      items: [
        { label: 'Refer & Earn (₹100/ref)', href: '/referral', icon: Users2 },
        { label: 'Bank Accounts', href: '/bank-accounts', icon: Building2 },
        { label: 'Profile Overview', href: '/profile', icon: User },
        { label: 'Security & PIN', href: '/security', icon: KeyRound },
        { label: 'Settings', href: '/settings', icon: Settings },
        { label: 'Support Desk', href: '/support', icon: LifeBuoy },
      ],
    },
  ];

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80 text-xs select-none shadow-xs">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between p-4 border-b border-slate-200">
        <span className="font-bold text-slate-900 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Navigation
        </span>
        <button
          onClick={onClose}
          className="p-1 rounded-md text-slate-500 hover:text-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((group) => (
          <div key={group.title}>
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              {group.title}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/dashboard' && pathname?.startsWith(item.href));
                const Icon = item.icon;
                const isCricket = item.href === '/cricket';
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl font-medium transition-all ${
                      isActive
                        ? isCricket
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                          : 'bg-blue-600 text-white shadow-xs font-semibold'
                        : isCricket
                        ? 'bg-amber-50/70 border border-amber-200/80 text-amber-900 font-bold hover:bg-amber-100/90'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? (isCricket ? 'text-slate-950' : 'text-white') : (isCricket ? 'text-amber-600' : 'text-slate-400')}`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {isCricket && (
                      <span className="px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md bg-amber-500 text-slate-950 shrink-0">
                        350
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Banner */}
      <div className="p-3 border-t border-slate-100">
        <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100 text-slate-700">
          <div className="flex items-center gap-2 mb-1">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-[11px] font-bold text-blue-900">Live Battle Arena</span>
          </div>
          <p className="text-[10px] text-slate-500 leading-snug">
            Realtime 1v1, 2v2 & 4v4 matches powered by Socket.IO
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 h-[calc(100vh-4rem)] sticky top-16 shrink-0">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={onClose}
          />
          <div className="relative w-72 max-w-[80vw] h-full shadow-2xl">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
