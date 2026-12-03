'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Shield, LogOut, Menu } from 'lucide-react';
import { ThemeToggle } from '../ui/ThemeToggle';

interface AdminNavbarProps {
  admin?: {
    name: string;
    username: string;
    role: string;
  };
  onMobileMenuToggle?: () => void;
}

export function AdminNavbar({ admin, onMobileMenuToggle }: AdminNavbarProps) {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' });
    } catch (e) {
      // Ignore network errors
    } finally {
      try {
        localStorage.removeItem('finvest_admin_token');
        localStorage.removeItem('finvest_admin_session');
        sessionStorage.removeItem('finvest_admin_session');
      } catch {}
      router.push('/admin/login');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={onMobileMenuToggle}
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 touch-target flex items-center justify-center"
            aria-label="Toggle Admin Drawer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link href="/admin/dashboard" className="flex items-center gap-2 sm:gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden shadow-sm shrink-0 bg-white dark:bg-slate-900 flex items-center justify-center p-0.5 border border-slate-200/80 dark:border-slate-800">
              <Image
                src="/apple-touch-icon.png"
                alt="CreativeAi Admin Logo"
                width={36}
                height={36}
                className="w-full h-full object-contain rounded-lg"
                priority
              />
            </div>
            <div>
              <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                CreativeAi Admin
                <span className="hidden min-[380px]:inline-block text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  {admin?.role || 'SUPER_ADMIN'}
                </span>
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />

          <div className="hidden sm:block text-right text-xs">
            <p className="font-semibold text-slate-900 dark:text-white">{admin?.name || 'Administrator'}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">@{admin?.username || 'admin'}</p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
