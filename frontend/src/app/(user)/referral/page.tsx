'use client';

import React, { useEffect, useState } from 'react';
import {
  Users2,
  Copy,
  Check,
  Share2,
  Gift,
  Clock,
  ShieldCheck,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';
import { formatINR, formatDate, maskMobile } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function ReferralPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadReferrals() {
      try {
        const res = await fetch('/api/referrals');
        const json = await res.json();
        if (json.success) {
          setData(json.data);
        }
      } catch (err) {
        console.error('Failed to load referrals', err);
      } finally {
        setLoading(false);
      }
    }
    loadReferrals();
  }, []);

  const handleCopyLink = () => {
    if (data?.referralLink) {
      navigator.clipboard.writeText(data.referralLink);
      setCopied(true);
      toast('Referral link copied to clipboard!', 'info');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShareWhatsapp = () => {
    if (!data?.referralLink) return;
    const msg = encodeURIComponent(
      `Join me on CreativeAi to compete in real-time trading battles and win cash prizes! Register with my code ${data.referralCode}: ${data.referralLink}`
    );
    window.open(`https://api.whatsapp.com/send?text=${msg}`, '_blank');
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-400">Loading referral hub...</div>;
  }

  const {
    referralCode,
    referralLink,
    rewardPerReferral = 100,
    totalReferred = 0,
    creditedRewards = 0,
    pendingRewards = 0,
    referralHistory = [],
    terms,
  } = data || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          <Users2 className="w-4 h-4" />
          <span>Promotional Growth Program</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
          Invite Friends & Community
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
          Share your trusted experience. Receive {formatINR(rewardPerReferral)} promotional bonus for every qualified peer who completes account verification.
        </p>
      </div>

      {/* Share Box */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white shadow-xl space-y-6">
        <div className="max-w-xl space-y-2">
          <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-white/10 text-blue-100">
            Your Dedicated Link
          </span>
          <h2 className="text-xl sm:text-2xl font-black">
            Earn {formatINR(rewardPerReferral)} per Qualified Referral
          </h2>
          <p className="text-xs text-blue-100">
            Invite friends, colleagues, or family. Rewards are audited and credited strictly after identity compliance checks.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-white/20 text-xs font-mono">
            <span className="truncate mr-2">{referralLink}</span>
            <button
              onClick={handleCopyLink}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-1.5 transition-colors shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <button
            onClick={handleShareWhatsapp}
            className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            Share via WhatsApp
          </button>
        </div>

        <div className="flex items-center gap-3 pt-2 text-xs">
          <span className="text-blue-200">Your Invitation Code:</span>
          <span className="font-mono font-black text-lg text-white bg-white/10 px-3 py-1 rounded-xl">
            {referralCode}
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs text-slate-500">Total Referred Peers</span>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {totalReferred}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Invited users</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs text-slate-500">Credited Rewards</span>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {formatINR(creditedRewards)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Credited to available balance</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs text-slate-500">Pending Verification</span>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
            {formatINR(pendingRewards)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Awaiting referee KYC approval</p>
        </div>
      </div>

      {/* Referral History Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden space-y-3 p-6">
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            Referral Network Log
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Peers registered via your invitation link and their qualification status
          </p>
        </div>

        {/* Mobile View: High-Polish Referral Cards */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800 -mx-6">
          {referralHistory && referralHistory.length > 0 ? (
            referralHistory.map((r: any) => (
              <div key={r.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {r.referee_name}
                  </span>
                  <StatusBadge status={r.status} />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>Mobile: {maskMobile(r.referee_mobile)}</span>
                  <span>KYC: {r.referee_kyc || 'PENDING'}</span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  <span className="text-[11px] text-slate-400">
                    {formatDate(r.created_at)}
                  </span>
                  <span className="font-black text-emerald-600 dark:text-emerald-400">
                    +{formatINR(r.reward_amount)}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-xs text-slate-400 px-4">
              No friends have signed up with your invite code yet. Share your link above to begin!
            </div>
          )}
        </div>

        {/* Desktop View: Full Responsive Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-y border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Invited Friend</th>
                <th className="py-3 px-4">Masked Mobile</th>
                <th className="py-3 px-4">KYC Status</th>
                <th className="py-3 px-4 text-right">Reward Value</th>
                <th className="py-3 px-4">Reward Status</th>
                <th className="py-3 px-4">Joined Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {referralHistory && referralHistory.length > 0 ? (
                referralHistory.map((r: any) => (
                  <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-bold text-slate-800 dark:text-slate-200">
                      {r.referee_name}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">
                      {maskMobile(r.referee_mobile)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={r.referee_kyc || 'PENDING'} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-black text-slate-900 dark:text-white">
                      {formatINR(r.reward_amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {formatDate(r.created_at)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No friends have signed up with your invite code yet. Share your link above to begin!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Program Disclaimer */}
      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 space-y-1">
        <p className="font-bold text-slate-700 dark:text-slate-300">Compliance & Regulatory Note:</p>
        <p className="text-[11px] leading-relaxed">
          {terms || 'This promotional referral program is governed by platform fair-use policies. Rewards are non-transferable, single-tier bonuses credited upon verified account activation. We do not support recruitment-dependent investment returns.'}
        </p>
      </div>
    </div>
  );
}
