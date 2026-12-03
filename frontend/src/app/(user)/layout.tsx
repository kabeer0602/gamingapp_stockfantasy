'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { UserNavbar } from '@/components/user/Navbar';
import { UserSidebar } from '@/components/user/Sidebar';
import { BottomNav } from '@/components/user/BottomNav';
import AnnouncementPopupModal from '@/components/user/AnnouncementPopupModal';

export default function UserLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<any>(null);
  const [balanceData, setBalanceData] = useState<any>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // 1. Instant hydration from persistent cache if available to prevent layout flashes
  useEffect(() => {
    try {
      const cached =
        localStorage.getItem('finvest_user_session') ||
        sessionStorage.getItem('finvest_user_session');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.user) {
          setUserData(parsed.user);
          setBalanceData(parsed.balance);
          setLoading(false);
        }
      }
    } catch (e) {
      // Ignore storage errors
    }
  }, []);

  // 2. Fetch authoritative profile from API in background or initial load
  useEffect(() => {
    let mounted = true;

    async function loadUser() {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('finvest_token') : null;
        const cached = typeof window !== 'undefined'
          ? (localStorage.getItem('finvest_user_session') || sessionStorage.getItem('finvest_user_session'))
          : null;

        // If neither token nor cached session exists, prompt login
        if (!token && !cached) {
          router.push('/login');
          return;
        }

        const headers: Record<string, string> = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const res = await fetch('/api/auth/me', {
          headers,
          credentials: 'include',
        });

        if (res.status === 401) {
          try {
            localStorage.removeItem('finvest_token');
            localStorage.removeItem('finvest_user_session');
            sessionStorage.removeItem('finvest_user_session');
          } catch {}
          router.push('/login');
          return;
        }

        if (!res.ok) {
          // Non-401 error (e.g. 500 or offline lag) - keep user logged in if token or cache exists
          if (!token && !cached) {
            router.push('/login');
          }
          return;
        }

        const json = await res.json();
        if (mounted && json.success && json.data) {
          setUserData(json.data.user);
          setBalanceData(json.data.balance);
          try {
            const sessionPayload = JSON.stringify({
              user: json.data.user,
              balance: json.data.balance,
            });
            localStorage.setItem('finvest_user_session', sessionPayload);
            sessionStorage.setItem('finvest_user_session', sessionPayload);
          } catch {}
          if (typeof json.data.user.unreadNotifications === 'number') {
            setUnreadNotifications(json.data.user.unreadNotifications);
          }
        } else if (!token && !cached) {
          router.push('/login');
        }
      } catch (err) {
        // Mobile reconnect / offline error: do NOT kick user out if token or cache exists
        const token = typeof window !== 'undefined' ? localStorage.getItem('finvest_token') : null;
        const cached = typeof window !== 'undefined'
          ? (localStorage.getItem('finvest_user_session') || sessionStorage.getItem('finvest_user_session'))
          : null;
        if (!token && !cached) {
          router.push('/login');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadUser();
    return () => { mounted = false; };
  }, [router]);

  if (loading && !userData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 p-2 flex items-center justify-center shadow-md shadow-blue-500/10">
            <Image
              src="/apple-touch-icon.png"
              alt="CreativeAi"
              width={40}
              height={40}
              className="w-10 h-10 object-contain rounded-xl animate-pulse"
              priority
            />
          </div>
          <p className="text-xs font-semibold tracking-wide uppercase text-slate-500">
            Initializing CreativeAi Workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <UserNavbar
        user={userData}
        balance={balanceData?.availableBalance ?? balanceData?.available ?? 0}
        unreadNotifications={unreadNotifications}
        onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
      />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <UserSidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        <main className="flex-1 min-w-0 px-3 py-4 sm:p-6 lg:p-8 pb-28 md:pb-8 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Mobile App Bottom Navigation Bar */}
      <BottomNav />

      {/* Screen Announcement Pop-up Modal */}
      <AnnouncementPopupModal />
    </div>
  );
}
