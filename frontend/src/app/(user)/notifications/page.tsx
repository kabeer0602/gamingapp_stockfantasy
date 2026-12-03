'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  Info,
  Clock,
  ArrowRight,
  CheckCheck,
  Gift,
  Rocket,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

export default function NotificationsPage() {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ALL' | 'OFFER' | 'UPDATE' | 'FINANCIAL'>('ALL');

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    try {
      const res = await fetch('/api/user/notifications');
      const json = await res.json();
      if (json.success) {
        setNotifications(json.data || []);
      }
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  }

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/user/notifications', { method: 'PUT' });
      const json = await res.json();
      if (json.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
        toast('All notifications marked as read', 'info');
      }
    } catch (e) {
      toast('Failed to mark read', 'error');
    }
  };

  const handleMarkSingleRead = async (id: number) => {
    try {
      await fetch(`/api/user/notifications/${id}/read`, { method: 'PUT' });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
      );
    } catch {}
  };

  // Filtered list based on active tab
  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'OFFER') return n.type === 'OFFER';
    if (activeTab === 'UPDATE') return n.type === 'UPDATE' || n.type === 'ALERT';
    if (activeTab === 'FINANCIAL') {
      return n.type === 'SUCCESS' || n.type === 'WARNING' || n.type === 'DANGER';
    }
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Bell className="w-5 h-5" />
            </div>
            Notification Center
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time updates on bonus offers, app updates, deposits, and financial payouts
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 self-start sm:self-auto transition-colors shadow-xs"
          >
            <CheckCheck className="w-4 h-4 text-blue-600" />
            Mark All Read ({unreadCount})
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
            activeTab === 'ALL'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800'
          }`}
        >
          All Notifications ({notifications.length})
        </button>

        <button
          onClick={() => setActiveTab('OFFER')}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1.5 ${
            activeTab === 'OFFER'
              ? 'bg-amber-500 text-slate-950 shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <Gift className="w-3.5 h-3.5 text-amber-500" />
          Special Offers ({notifications.filter((n) => n.type === 'OFFER').length})
        </button>

        <button
          onClick={() => setActiveTab('UPDATE')}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1.5 ${
            activeTab === 'UPDATE'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <Rocket className="w-3.5 h-3.5 text-blue-500" />
          Updates & Notices (
          {notifications.filter((n) => n.type === 'UPDATE' || n.type === 'ALERT').length})
        </button>

        <button
          onClick={() => setActiveTab('FINANCIAL')}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
            activeTab === 'FINANCIAL'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800'
          }`}
        >
          Financial Activity (
          {
            notifications.filter(
              (n) => n.type === 'SUCCESS' || n.type === 'WARNING' || n.type === 'DANGER'
            ).length
          }
          )
        </button>
      </div>

      {/* Notifications List Card */}
      <div className="bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/90 dark:border-slate-800/90 shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400 animate-pulse">
            Loading notifications...
          </div>
        ) : filteredNotifications.length > 0 ? (
          filteredNotifications.map((n) => {
            const isOffer = n.type === 'OFFER';
            const isUpdate = n.type === 'UPDATE';
            const isAlert = n.type === 'ALERT';

            return (
              <div
                key={n.id}
                onClick={() => !n.is_read && handleMarkSingleRead(n.id)}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row items-start gap-4 transition-colors ${
                  !n.is_read
                    ? isOffer
                      ? 'bg-amber-50/40 dark:bg-amber-950/15 border-l-4 border-amber-500'
                      : 'bg-blue-50/40 dark:bg-blue-950/20 border-l-4 border-blue-500'
                    : 'hover:bg-slate-50/60 dark:hover:bg-slate-900/40'
                }`}
              >
                {/* Icon or Thumbnail */}
                <div className="mt-0.5 shrink-0 flex items-center gap-3">
                  {n.image_url ? (
                    <img
                      src={n.image_url}
                      alt={n.title}
                      className="w-12 h-12 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
                    />
                  ) : (
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                        isOffer
                          ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400'
                          : isUpdate
                          ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400'
                          : isAlert
                          ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400'
                          : n.type === 'SUCCESS'
                          ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400'
                          : n.type === 'DANGER'
                          ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400'
                          : n.type === 'WARNING'
                          ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isOffer ? (
                        <Gift className="w-5 h-5" />
                      ) : isUpdate ? (
                        <Rocket className="w-5 h-5" />
                      ) : isAlert ? (
                        <AlertCircle className="w-5 h-5" />
                      ) : n.type === 'SUCCESS' ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : n.type === 'DANGER' ? (
                        <AlertCircle className="w-5 h-5" />
                      ) : n.type === 'WARNING' ? (
                        <Clock className="w-5 h-5" />
                      ) : (
                        <Bell className="w-5 h-5" />
                      )}
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 text-xs space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                        {n.title}
                      </h3>
                      {isOffer && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                          Special Offer
                        </span>
                      )}
                      {isUpdate && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                          Update
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {formatDate(n.created_at)}
                    </span>
                  </div>

                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line text-xs">
                    {n.message}
                  </p>

                  {n.link && (
                    <div className="pt-1">
                      <Link
                        href={n.link}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs ${
                          isOffer
                            ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                      >
                        <span>Check Offer / Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-16 text-center text-xs text-slate-400 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
              <Bell className="w-6 h-6" />
            </div>
            <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">
              No notifications in this category
            </p>
            <p className="text-slate-400 max-w-sm mx-auto text-xs">
              When bonuses, offers, system upgrades, or disbursements are processed, they will
              appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
