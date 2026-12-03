'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  User,
  ShieldCheck,
  Smartphone,
  Mail,
  Calendar,
  Wallet,
  Tag,
  KeyRound,
  Building2,
  AlertCircle,
  CheckCircle2,
  Camera,
} from 'lucide-react';
import { formatINR, formatDate, maskMobile, DEFAULT_AVATAR } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import DualImageUploader from '@/components/ui/DualImageUploader';

export default function UserProfilePage() {
  const { toast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [balance, setBalance] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch('/api/user/profile');
        const json = await res.json();
        if (json.success) {
          setProfile(json.data.user);
          setBalance(json.data.balance);
          setEditName(json.data.user.name || '');
          setEditEmail(json.data.user.email || '');
          setEditAvatarUrl(json.data.user.avatarUrl || json.data.user.avatar_url || '');
        }
      } catch (err) {
        console.error('Failed to load profile', err);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          email: editEmail,
          avatarUrl: editAvatarUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);
      toast('Profile & avatar updated successfully!', 'success');
      setProfile((p: any) => ({
        ...p,
        name: editName,
        email: editEmail,
        avatarUrl: editAvatarUrl,
        avatar_url: editAvatarUrl,
      }));

      // Update localStorage so navbar and pages update immediately
      try {
        const cached = localStorage.getItem('finvest_user_session') || sessionStorage.getItem('finvest_user_session');
        if (cached) {
          const parsed = JSON.parse(cached);
          parsed.user = {
            ...parsed.user,
            name: editName,
            email: editEmail,
            avatarUrl: editAvatarUrl,
            avatar_url: editAvatarUrl,
          };
          const payload = JSON.stringify(parsed);
          localStorage.setItem('finvest_user_session', payload);
          sessionStorage.setItem('finvest_user_session', payload);
        }
      } catch {}
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="space-y-1.5">
          <div className="h-7 w-56 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-4 w-80 bg-slate-200 dark:bg-slate-800 rounded-full" />
        </div>
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="space-y-2">
              <div className="h-5 w-36 bg-slate-200 dark:bg-slate-800 rounded-lg" />
              <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded-md" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="h-20 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
            <div className="h-20 bg-slate-100 dark:bg-slate-800/60 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  const currentAvatar = editAvatarUrl || profile?.avatarUrl || profile?.avatar_url || DEFAULT_AVATAR;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Account Profile & Verification
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Review your verified identity, financial summary, and profile avatar
        </p>
      </div>

      {/* Profile Overview Card */}
      <div className="bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/90 dark:border-slate-800/90 p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="relative group shrink-0 w-16 h-16 sm:w-20 sm:h-20">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden ring-2 ring-blue-500/25 shadow-md border border-slate-200 dark:border-slate-700 bg-blue-600 flex items-center justify-center">
              <img
                src={currentAvatar}
                alt={profile?.name || 'Profile Avatar'}
                onError={(e) => {
                  e.currentTarget.src = DEFAULT_AVATAR;
                }}
                className="w-full h-full aspect-square object-cover"
              />
            </div>
            <a
              href="#avatar-uploader-section"
              className="absolute -bottom-1.5 -right-1.5 p-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-md transition-all scale-95 group-hover:scale-105 flex items-center justify-center z-10"
              title="Change Profile Picture"
            >
              <Camera className="w-3.5 h-3.5" />
            </a>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{profile?.name}</h2>
              <StatusBadge status={profile?.accountStatus || 'ACTIVE'} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Member since {formatDate(profile?.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 self-stretch sm:self-auto">
          <Link
            href="/security"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm transition-colors text-center"
          >
            Security & PIN
          </Link>
          <Link
            href="/bank-accounts"
            className="px-4 py-2 rounded-xl border border-slate-200/90 dark:border-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-colors text-center"
          >
            Bank Accounts
          </Link>
        </div>
      </div>

      {/* Financial Summary */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Account Financial Balances
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 shadow-xs">
            <span className="text-slate-400 text-[11px]">Available Liquid</span>
            <p className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
              {formatINR(balance?.available_balance)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 shadow-xs">
            <span className="text-slate-400 text-[11px]">Total Deposited</span>
            <p className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
              {formatINR(balance?.total_deposited)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 shadow-xs">
            <span className="text-slate-400 text-[11px]">Total Withdrawn</span>
            <p className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
              {formatINR(balance?.total_withdrawn)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 shadow-xs">
            <span className="text-slate-400 text-[11px]">Realized Earnings</span>
            <p className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">
              {formatINR(balance?.realized_earnings)}
            </p>
          </div>
        </div>
      </div>

      {/* Edit Personal Information Form */}
      <div id="avatar-uploader-section" className="bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/90 dark:border-slate-800/90 p-6 sm:p-8 shadow-xs space-y-5 text-xs">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Personal Information & Profile Photo
          </h3>
          <p className="text-slate-500 mt-0.5">
            Update your profile picture, display name, and communication email
          </p>
        </div>

        <form onSubmit={handleUpdate} className="space-y-4 max-w-lg">
          {/* Dual Profile Image Uploader */}
          <DualImageUploader
            label="Profile Picture (Upload from System or Enter URL)"
            value={editAvatarUrl}
            onChange={(url) => setEditAvatarUrl(url)}
            helperText="Upload any personal picture from your computer/mobile (PNG, JPG, WEBP, SVG up to 10MB) or enter an image URL"
            previewAspect="square"
          />

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Full Legal Name *
            </label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Registered Mobile Number (Immutable)
            </label>
            <input
              type="text"
              disabled
              value={maskMobile(profile?.mobile)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono cursor-not-allowed"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Contact compliance support to request a mobile number change.
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Communication Email Address
            </label>
            <input
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              placeholder="e.g. arjun@example.com"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              My Referral Code
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                disabled
                value={profile?.referralCode}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 font-mono font-bold text-blue-600"
              />
              <Link
                href="/referral"
                className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 font-semibold shrink-0"
              >
                Share
              </Link>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
