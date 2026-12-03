'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { AdminNavbar } from '@/components/admin/AdminNavbar';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { AdminBottomNav } from '@/components/admin/AdminBottomNav';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(pathname !== '/admin/login');
  const [adminData, setAdminData] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // 1. Instant hydration from persistent cache if available to prevent layout flashes
  useEffect(() => {
    if (pathname === '/admin/login') {
      setLoading(false);
      return;
    }
    try {
      const cached =
        localStorage.getItem('finvest_admin_session') ||
        sessionStorage.getItem('finvest_admin_session');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed) {
          setAdminData(parsed);
          setLoading(false);
        }
      }
    } catch (e) {}
  }, [pathname]);

  // 2. Authoritative profile validation
  useEffect(() => {
    if (pathname === '/admin/login') {
      setLoading(false);
      return;
    }

    async function loadAdmin() {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('finvest_admin_token') : null;
        const cached = typeof window !== 'undefined'
          ? (localStorage.getItem('finvest_admin_session') || sessionStorage.getItem('finvest_admin_session'))
          : null;

        if (!token && !cached) {
          router.push('/admin/login');
          return;
        }

        const headers: Record<string, string> = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const res = await fetch('/api/admin/auth/me', {
          headers,
          credentials: 'include',
        });

        if (res.status === 401) {
          try {
            localStorage.removeItem('finvest_admin_token');
            localStorage.removeItem('finvest_admin_session');
            sessionStorage.removeItem('finvest_admin_session');
          } catch {}
          router.push('/admin/login');
          return;
        }

        if (!res.ok) {
          if (!token && !cached) {
            router.push('/admin/login');
          }
          return;
        }

        const json = await res.json();
        if (json.success && json.data) {
          setAdminData(json.data);
          try {
            const payload = JSON.stringify(json.data);
            localStorage.setItem('finvest_admin_session', payload);
            sessionStorage.setItem('finvest_admin_session', payload);
          } catch {}
        } else if (!token && !cached) {
          router.push('/admin/login');
        }
      } catch (err) {
        const token = typeof window !== 'undefined' ? localStorage.getItem('finvest_admin_token') : null;
        const cached = typeof window !== 'undefined'
          ? (localStorage.getItem('finvest_admin_session') || sessionStorage.getItem('finvest_admin_session'))
          : null;
        if (!token && !cached) {
          router.push('/admin/login');
        }
      } finally {
        setLoading(false);
      }
    }
    loadAdmin();
  }, [pathname, router]);

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-400">Verifying administrator access...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FF] dark:bg-[#090D16]">
      <AdminNavbar
        admin={adminData}
        onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
      />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <AdminSidebar
          mobileOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        />
        <main className="flex-1 min-w-0 px-3 py-4 sm:p-6 lg:p-8 pb-28 md:pb-8 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Admin Mobile Bottom Navigation Bar */}
      <AdminBottomNav />
    </div>
  );
}
