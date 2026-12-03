'use client';

import React, { useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ShieldCheck,
  Lock,
  CreditCard,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';

export default function StripeCheckoutRedirectPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id') || 'cs_test_sample';
  const amount = Number(searchParams.get('amount') || 1000);
  const currency = searchParams.get('currency') || 'INR';

  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvc, setCvc] = useState('123');
  const [name, setName] = useState('Arjun Sharma');
  const [processing, setProcessing] = useState(false);

  function handlePay(e: React.FormEvent) {
    e.preventDefault();
    setProcessing(true);
    setTimeout(() => {
      // Redirect to Stripe success callback
      router.push(`/deposit/stripe-success?session_id=${sessionId}`);
    }, 1500);
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 bg-slate-950/40">
      <div className="w-full max-w-md bg-white dark:bg-[#0F172A] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Stripe Header Badge */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="px-2.5 py-1 rounded-lg bg-[#635BFF] text-white font-extrabold text-xs tracking-wider">
              stripe
            </div>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Checkout Redirection
            </span>
          </div>
          <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">
            <Lock className="w-3 h-3" />
            256-Bit Secure
          </span>
        </div>

        {/* Order Details */}
        <div className="space-y-1">
          <span className="text-[10px] uppercase font-bold text-slate-400">Paying CreativeAi</span>
          <div className="flex items-baseline justify-between">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">
              {formatINR(amount)}
            </h2>
            <span className="text-xs font-mono font-semibold text-slate-400">
              Session: {sessionId.slice(0, 15)}...
            </span>
          </div>
        </div>

        {/* Card Form */}
        <form onSubmit={handlePay} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 dark:text-slate-300">Cardholder Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold text-slate-900 dark:text-white outline-none focus:border-[#635BFF]"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 dark:text-slate-300">Card Number</label>
            <div className="relative">
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-[#635BFF]"
                required
              />
              <CreditCard className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 dark:text-slate-300">Expiry</label>
              <input
                type="text"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-[#635BFF]"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 dark:text-slate-300">CVC</label>
              <input
                type="password"
                maxLength={4}
                value={cvc}
                onChange={(e) => setCvc(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-[#635BFF]"
                required
              />
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <button
              type="submit"
              disabled={processing}
              className="w-full py-3.5 rounded-2xl bg-[#635BFF] hover:bg-[#5349e8] text-white font-extrabold text-xs shadow-lg shadow-[#635BFF]/30 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            >
              {processing ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Processing Payment with Stripe...</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Pay {formatINR(amount)}</span>
                </>
              )}
            </button>

            <Link
              href="/deposit?cancelled=true"
              className="block text-center text-[11px] text-slate-400 hover:text-slate-300 py-1"
            >
              Cancel and return to CreativeAi
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
