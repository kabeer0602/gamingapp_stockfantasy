'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Gift,
  Rocket,
  AlertCircle,
  Megaphone,
  X,
  ArrowRight,
  Sparkles,
  Bell,
  CheckCircle2,
} from 'lucide-react';

interface Announcement {
  id: number;
  uuid: string;
  title: string;
  message: string;
  type: 'OFFER' | 'UPDATE' | 'ALERT' | 'INFO';
  image_url: string | null;
  action_label: string | null;
  action_url: string | null;
  show_popup: boolean | number;
  is_active: boolean | number;
}

const STORAGE_KEY = 'finvest_dismissed_announcements';

export default function AnnouncementPopupModal() {
  const [activePopup, setActivePopup] = useState<Announcement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    async function checkPopups() {
      try {
        const res = await fetch('/api/user/announcements/popups');
        if (!res.ok) return;
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          // Read dismissed list from localStorage
          let dismissed: number[] = [];
          try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) dismissed = JSON.parse(raw);
          } catch {}

          // Find the first active popup not dismissed yet
          const candidate = json.data.find(
            (item: Announcement) => !dismissed.includes(item.id)
          );

          if (candidate) {
            setActivePopup(candidate);
            // Slight delay for smooth entrance animation after page load
            const timer = setTimeout(() => setIsOpen(true), 600);
            return () => clearTimeout(timer);
          }
        }
      } catch (e) {
        // Silent fail
      }
    }

    checkPopups();
  }, []);

  const handleDismiss = () => {
    if (activePopup) {
      try {
        let dismissed: number[] = [];
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) dismissed = JSON.parse(raw);
        if (!dismissed.includes(activePopup.id)) {
          dismissed.push(activePopup.id);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(dismissed));
        }
      } catch {}
    }
    setIsOpen(false);
  };

  if (!isOpen || !activePopup) return null;

  const isOffer = activePopup.type === 'OFFER';
  const isUpdate = activePopup.type === 'UPDATE';
  const isAlert = activePopup.type === 'ALERT';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/90 dark:border-slate-800/90 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
        role="dialog"
        aria-modal="true"
      >
        {/* Top Floating Close Button */}
        <button
          onClick={handleDismiss}
          className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white backdrop-blur-md flex items-center justify-center transition-colors shadow-sm"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Banner Graphic if available, or vibrant header gradient */}
        {activePopup.image_url ? (
          <div className="relative w-full h-44 sm:h-52 bg-slate-900 shrink-0 overflow-hidden">
            <img
              src={activePopup.image_url}
              alt={activePopup.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111827] via-transparent to-black/30" />
            <div className="absolute bottom-3 left-4">
              {isOffer && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-500 text-slate-950 shadow-md">
                  <Gift className="w-3.5 h-3.5" />
                  SPECIAL OFFER
                </span>
              )}
              {isUpdate && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-blue-500 text-white shadow-md">
                  <Rocket className="w-3.5 h-3.5" />
                  SYSTEM UPDATE
                </span>
              )}
              {isAlert && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-500 text-white shadow-md">
                  <AlertCircle className="w-3.5 h-3.5" />
                  IMPORTANT NOTICE
                </span>
              )}
              {!isOffer && !isUpdate && !isAlert && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-purple-500 text-white shadow-md">
                  <Megaphone className="w-3.5 h-3.5" />
                  ANNOUNCEMENT
                </span>
              )}
            </div>
          </div>
        ) : (
          <div
            className={`p-6 pb-4 flex items-center gap-3 shrink-0 ${
              isOffer
                ? 'bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-amber-500/15 border-b border-amber-500/20'
                : isUpdate
                ? 'bg-gradient-to-r from-blue-500/15 via-indigo-500/15 to-blue-500/15 border-b border-blue-500/20'
                : isAlert
                ? 'bg-gradient-to-r from-rose-500/15 via-red-500/15 to-rose-500/15 border-b border-rose-500/20'
                : 'bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-purple-500/15 border-b border-purple-500/20'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-md shrink-0 ${
                isOffer
                  ? 'bg-gradient-to-tr from-amber-500 to-orange-500'
                  : isUpdate
                  ? 'bg-gradient-to-tr from-blue-600 to-indigo-600'
                  : isAlert
                  ? 'bg-gradient-to-tr from-rose-600 to-red-600'
                  : 'bg-gradient-to-tr from-purple-600 to-pink-600'
              }`}
            >
              {isOffer ? (
                <Gift className="w-6 h-6" />
              ) : isUpdate ? (
                <Rocket className="w-6 h-6" />
              ) : isAlert ? (
                <AlertCircle className="w-6 h-6" />
              ) : (
                <Megaphone className="w-6 h-6" />
              )}
            </div>
            <div>
              <span
                className={`text-[11px] font-extrabold uppercase tracking-wider block ${
                  isOffer
                    ? 'text-amber-600 dark:text-amber-400'
                    : isUpdate
                    ? 'text-blue-600 dark:text-blue-400'
                    : isAlert
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-purple-600 dark:text-purple-400'
                }`}
              >
                {isOffer
                  ? '🎁 Exclusive Platform Offer'
                  : isUpdate
                  ? '🚀 Feature Release & Upgrade'
                  : isAlert
                  ? '⚠️ Important Advisory'
                  : '📢 Platform Notice'}
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Official announcement from CreativeAi
              </p>
            </div>
          </div>
        )}

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight">
              {activePopup.title}
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 mt-2 leading-relaxed whitespace-pre-line">
              {activePopup.message}
            </p>
          </div>

          {/* Action Button & Dismiss Controls */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {activePopup.action_url ? (
              <Link
                href={activePopup.action_url}
                onClick={handleDismiss}
                className={`w-full py-3 px-4 rounded-xl font-black text-xs sm:text-sm text-center flex items-center justify-center gap-2 shadow-md transition-all hover:scale-[1.01] active:scale-95 ${
                  isOffer
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-amber-500/25'
                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/25'
                }`}
              >
                <span>{activePopup.action_label || 'Check Details & Claim'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : null}

            <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 pt-1">
              <span className="flex items-center gap-1">
                <Bell className="w-3 h-3 text-blue-500" />
                Saved to your Notifications
              </span>
              <button
                type="button"
                onClick={handleDismiss}
                className="font-bold text-slate-600 dark:text-slate-300 hover:underline p-1"
              >
                Got It, Don&apos;t Show Again
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
