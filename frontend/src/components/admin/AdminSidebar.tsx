'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Swords,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  ShieldAlert,
  Users2,
  FileText,
  LifeBuoy,
  Settings,
  ClipboardList,
  Gamepad2,
  Megaphone,
  X,
} from 'lucide-react';

interface AdminSidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export function AdminSidebar({ mobileOpen = false, onClose }: AdminSidebarProps) {
  const pathname = usePathname();

  const navGroups = [
    {
      title: 'Analytics & Controls',
      items: [
        { label: 'Admin Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'User Directory', href: '/admin/users', icon: Users },
        { label: '⚔️ Trading Battles', href: '/admin/battles', icon: Swords },
      ],
    },
    {
      title: 'Security & Intelligence',
      items: [
        { label: 'Cyber Sentinel AI Bot', href: '/admin/sentinel', icon: ShieldAlert },
        { label: 'Audit Trail Logs', href: '/admin/audit-logs', icon: ClipboardList },
      ],
    },
    {
      title: 'Financial Review',
      items: [
        { label: 'Deposit Review Queue', href: '/admin/deposits', icon: ArrowDownLeft },
        { label: 'Withdrawal Approvals', href: '/admin/withdrawals', icon: ArrowUpRight },
        { label: 'Financial Ledger', href: '/admin/ledger', icon: FileText },
      ],
    },
    {
      title: 'Gaming & Growth',
      items: [
        { label: '🏏 Cricket Auction Arena', href: '/admin/cricket', icon: Gamepad2 },
        { label: 'Game Rewards Engine', href: '/admin/settings?tab=games', icon: Gamepad2 },
        { label: 'Referral Campaigns', href: '/admin/referrals', icon: Users2 },
      ],
    },
    {
      title: 'System & Support',
      items: [
        { label: 'Announcements & Popups', href: '/admin/announcements', icon: Megaphone },
        { label: 'Support Desk', href: '/admin/support', icon: LifeBuoy },
        { label: 'Application Settings', href: '/admin/settings', icon: Settings },
      ],
    },
  ];

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800 text-xs select-none">
      <div className="lg:hidden flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
        <span className="font-bold text-slate-900 dark:text-white">Admin Menu</span>
        <button onClick={onClose} className="p-1 rounded-md text-slate-500">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((group) => (
          <div key={group.title}>
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
              {group.title}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium transition-colors ${
                      isActive
                        ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-[calc(100vh-4rem)] sticky top-16 z-30">
        {content}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
