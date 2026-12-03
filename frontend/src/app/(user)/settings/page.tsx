'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  ShieldCheck,
  Building2,
  KeyRound,
  Layers,
  ShoppingBag,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  FileText,
  Users2,
  Gift,
  LifeBuoy,
  Moon,
  Sun,
  Bell,
  ChevronRight,
  LogOut,
  ExternalLink,
  Copy,
  Check,
  Smartphone,
  Mail,
  Wallet,
  Tag,
  Edit3,
  Camera,
} from 'lucide-react';
import { useTheme } from '@/components/ui/ThemeContext';
import { useToast } from '@/components/ui/Toast';
import { formatINR, formatDate, maskMobile, DEFAULT_AVATAR } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import DualImageUploader from '@/components/ui/DualImageUploader';

export default function AccountSettingsHubPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();

  const [userData, setUserData] = useState<any>(null);
  const [balanceData, setBalanceData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

  // Edit Profile state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [saving, setSaving] = useState(false);

  // Preference switches
  const [inAppAlerts, setInAppAlerts] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/user/profile');
        const json = await res.json();
        if (json.success && json.data) {
          setUserData(json.data.user);
          setBalanceData(json.data.balance);
          setEditName(json.data.user.name || '');
          setEditEmail(json.data.user.email || '');
          setEditAvatarUrl(json.data.user.avatarUrl || json.data.user.avatar_url || '');
        } else {
          // Fallback to /api/auth/me
          const meRes = await fetch('/api/auth/me');
          const meJson = await meRes.json();
          if (meJson.success && meJson.data) {
            setUserData(meJson.data.user);
            setBalanceData(meJson.data.balance);
            setEditName(meJson.data.user.name || '');
            setEditEmail(meJson.data.user.email || '');
            setEditAvatarUrl(meJson.data.user.avatarUrl || meJson.data.user.avatar_url || '');
          }
        }
      } catch (err) {
        console.error('Failed to load settings user data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCopyCode = () => {
    if (userData?.referralCode) {
      navigator.clipboard.writeText(userData.referralCode);
      setCopiedCode(true);
      toast('Referral code copied to clipboard!', 'info');
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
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
      if (!res.ok || !json.success) throw new Error(json.message || 'Update failed');
      toast('Profile details & avatar updated successfully!', 'success');
      setUserData((prev: any) => ({
        ...prev,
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

      setIsEditing(false);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
    } finally {
      try {
        localStorage.removeItem('finvest_token');
        localStorage.removeItem('finvest_user_session');
        sessionStorage.removeItem('finvest_user_session');
      } catch {}
      router.push('/login');
    }
  };

  if (loading) {
    return (
      <div className="max-w-xl mx-auto space-y-3 animate-pulse">
        <div className="h-44 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        <div className="h-36 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="h-36 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  const kycApproved = userData?.kycStatus === 'APPROVED';

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-6">
      {/* 1. Header */}
      <div className="flex items-center justify-between px-0.5">
        <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings & Account
        </h1>
        <span className="text-xs text-slate-400 font-mono">
          UID #{String(userData?.id || '0').padStart(5, '0')}
        </span>
      </div>

      {/* 2. Comprehensive User Account Card */}
      <div className="rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 p-4 sm:p-5 shadow-xs space-y-3.5">
        {/* Profile Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative group shrink-0 w-14 h-14 sm:w-16 sm:h-16">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden ring-2 ring-blue-500/25 shadow-md shadow-blue-500/10 border border-slate-200 dark:border-slate-700 bg-blue-600 flex items-center justify-center">
                <img
                  src={editAvatarUrl || userData?.avatarUrl || userData?.avatar_url || DEFAULT_AVATAR}
                  alt={userData?.name || 'Investor'}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_AVATAR;
                  }}
                  className="w-full h-full aspect-square object-cover"
                />
              </div>
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="absolute -bottom-1 -right-1 p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md transition-all scale-90 group-hover:scale-100 flex items-center justify-center z-10"
                title="Change Profile Photo"
              >
                <Camera className="w-3 h-3" />
              </button>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg truncate">
                  {userData?.name || 'Investor'}
                </h2>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${
                    kycApproved
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  {kycApproved ? 'Verified Account' : 'KYC Pending'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Member since {formatDate(userData?.createdAt)}
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsEditing(!isEditing)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors shrink-0 flex items-center gap-1"
          >
            <Edit3 className="w-3 h-3" />
            {isEditing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        {/* Quick Edit Profile Inline Form */}
        {isEditing && (
          <form
            onSubmit={handleSaveProfile}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-3.5 text-xs animate-in fade-in duration-150"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-white">Edit Profile & Avatar</span>
              <span className="text-[10px] text-slate-400">Mobile is verified & locked</span>
            </div>

            {/* Profile Picture Uploader */}
            <DualImageUploader
              label="Profile Photo (Upload from System or Enter URL)"
              value={editAvatarUrl}
              onChange={(url) => setEditAvatarUrl(url)}
              helperText="Upload any personal photo (PNG, JPG, WEBP) from your system or enter image URL"
              previewAspect="square"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                  Full Legal Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-medium text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}

        {/* Account Details 2x2 Clean Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
          {/* Phone */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <div className="flex items-center gap-2">
              <Smartphone className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-500">Mobile</span>
            </div>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {userData?.mobile || 'N/A'}
            </span>
          </div>

          {/* Email */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-500">Email</span>
            </div>
            <span className="font-medium text-slate-900 dark:text-white truncate max-w-[150px]">
              {userData?.email || 'Not Linked'}
            </span>
          </div>

          {/* Wallet Balance */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <div className="flex items-center gap-2">
              <Wallet className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-500">Balance</span>
            </div>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {formatINR(balanceData?.available || balanceData?.availableBalance || 0)}
            </span>
          </div>

          {/* Referral Code */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <div className="flex items-center gap-2">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-500">Invite Code</span>
            </div>
            <button
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline"
              title="Copy code"
            >
              <span>{userData?.referralCode || 'N/A'}</span>
              {copiedCode ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 opacity-60" />}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Group: Portfolio & Investments */}
      <div className="space-y-1">
        <h3 className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Portfolio & Trading
        </h3>
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 divide-y divide-slate-100 dark:divide-slate-800/80 shadow-xs overflow-hidden text-xs">
          <Link
            href="/orders"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                My Orders
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            href="/plans"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Investment Plans
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            href="/transactions"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Ledger Statement
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* 4. Group: Funds & Banking */}
      <div className="space-y-1">
        <h3 className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Funds & Banking
        </h3>
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 divide-y divide-slate-100 dark:divide-slate-800/80 shadow-xs overflow-hidden text-xs">
          <Link
            href="/deposit"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <ArrowDownLeft className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Deposit Funds
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            href="/deposit/history"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <History className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Deposit History
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            href="/withdrawal"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Withdraw Funds
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            href="/withdrawal/history"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <History className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Withdrawal History
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            href="/bank-accounts"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Building2 className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Linked Bank Accounts
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* 5. Group: Security & Authentication */}
      <div className="space-y-1">
        <h3 className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Security & Access
        </h3>
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 divide-y divide-slate-100 dark:divide-slate-800/80 shadow-xs overflow-hidden text-xs">
          <Link
            href="/security"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <KeyRound className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Security & PIN
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            href="/profile"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <User className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Profile Overview
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* 6. Group: Growth & Support */}
      <div className="space-y-1">
        <h3 className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Growth & Support
        </h3>
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 divide-y divide-slate-100 dark:divide-slate-800/80 shadow-xs overflow-hidden text-xs">
          <Link
            href="/referral"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Users2 className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Invite Friends
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-blue-600 text-[11px]">
                {userData?.referralCode}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </Link>

          <Link
            href="/rewards"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Gift className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Rewards Hub
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            href="/support"
            className="flex items-center justify-between py-3 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <LifeBuoy className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Customer Support
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* 7. Group: Preferences */}
      <div className="space-y-1">
        <h3 className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Preferences
        </h3>
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 divide-y divide-slate-100 dark:divide-slate-800/80 shadow-xs overflow-hidden text-xs">
          {/* Appearance / Theme info */}
          <div className="flex items-center justify-between py-2.5 px-3.5">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <span className="font-semibold text-slate-800 text-xs sm:text-[13px]">
                Platform Theme
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
              Expert Light
            </span>
          </div>

          {/* In-app alerts */}
          <div className="flex items-center justify-between py-2.5 px-3.5">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Bell className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs sm:text-[13px]">
                Transaction Alerts
              </span>
            </div>
            <button
              onClick={() => {
                setInAppAlerts(!inAppAlerts);
                toast(`Transaction alerts ${!inAppAlerts ? 'enabled' : 'disabled'}`, 'info');
              }}
              className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                inAppAlerts ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
              aria-label="Toggle alerts"
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  inAppAlerts ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* 8. Group: Legal Links */}
      <div className="space-y-1">
        <h3 className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Legal
        </h3>
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800/90 divide-y divide-slate-100 dark:divide-slate-800/80 shadow-xs overflow-hidden text-xs">
          <Link
            href="/legal/terms"
            className="flex items-center justify-between py-2.5 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <span className="font-medium text-slate-700 dark:text-slate-300">Terms of Service</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </Link>
          <Link
            href="/legal/privacy"
            className="flex items-center justify-between py-2.5 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <span className="font-medium text-slate-700 dark:text-slate-300">Privacy Policy</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </Link>
          <Link
            href="/legal/risk-disclosure"
            className="flex items-center justify-between py-2.5 px-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <span className="font-medium text-slate-700 dark:text-slate-300">Risk Disclosure</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* 9. Compact Log Out Button */}
      <div className="pt-1">
        <button
          onClick={handleLogout}
          className="w-full py-3 px-4 rounded-2xl bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-bold text-xs flex items-center justify-center gap-2 transition-colors active:scale-98 shadow-xs"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>

      <div className="text-center text-[10px] text-slate-400 pt-1 font-mono">
        CreativeAi • v2.4.0
      </div>
    </div>
  );
}
