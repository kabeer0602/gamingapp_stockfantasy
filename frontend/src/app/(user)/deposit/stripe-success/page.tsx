'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Swords,
  LayoutDashboard,
  Coins,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';

export default function StripeSuccessCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id') || '';

  const [verifying, setVerifying] = useState(true);
  const [successData, setSuccessData] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function verifyDeposit() {
      if (!sessionId) {
        setErrorMsg('Missing Stripe Session ID in callback');
        setVerifying(false);
        return;
      }

      try {
        const res = await fetch('/api/stripe/verify-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || 'Failed to verify Stripe deposit');
        }

        setSuccessData(json.data);
      } catch (err: any) {
        setErrorMsg(err.message || 'Verification failed');
      } finally {
        setVerifying(false);
      }
    }

    verifyDeposit();
  }, [sessionId]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-[#0F172A] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 text-center space-y-6">
        {verifying ? (
          <div className="py-8 space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Verifying Stripe Payment...
            </h3>
            <p className="text-xs text-slate-400">
              Securing transaction and crediting your wallet balance...
            </p>
          </div>
        ) : errorMsg ? (
          <div className="py-8 space-y-4">
            <div className="w-16 h-16 mx-auto rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <span className="text-2xl font-bold">✕</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Payment Verification Failed
            </h3>
            <p className="text-xs text-rose-500">{errorMsg}</p>
            <Link
              href="/deposit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              Back to Deposit
            </Link>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            {/* Green Success Badge */}
            <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-500">
                Payment Confirmed
              </span>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                Deposit Successful!
              </h2>
              <p className="text-xs text-slate-400">
                Your wallet balance has been credited via Stripe instant gateway.
              </p>
            </div>

            {/* Credited Amount Card */}
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                Amount Credited
              </span>
              <p className="text-2xl font-black text-emerald-500">
                {formatINR(Number(successData?.amount || 0))}
              </p>
              {successData?.balanceAfter && (
                <span className="text-[11px] text-slate-500 block">
                  New Available Balance: {formatINR(Number(successData.balanceAfter))}
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="pt-2 grid grid-cols-2 gap-3">
              <Link
                href="/battles"
                className="py-3 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-blue-500/25 flex items-center justify-center gap-1.5"
              >
                <Swords className="w-4 h-4" />
                <span>Join Battle</span>
              </Link>
              <Link
                href="/dashboard"
                className="py-3 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
