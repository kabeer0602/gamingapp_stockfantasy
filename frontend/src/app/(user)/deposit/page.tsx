'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CreditCard,
  ArrowRight,
  ShieldCheck,
  Zap,
  CheckCircle2,
  History,
  QrCode,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

export default function DepositFundsPage() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isCancelled = searchParams.get('cancelled') === 'true';

  const [paymentMode, setPaymentMode] = useState<'STRIPE' | 'UPI'>('STRIPE');
  const [amount, setAmount] = useState<number>(1000);
  const [redirecting, setRedirecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // UPI Manual fallback state
  const [upiTxnId, setUpiTxnId] = useState('');
  const [copied, setCopied] = useState(false);
  const [submittingUpi, setSubmittingUpi] = useState(false);

  // Handle Stripe Redirection Checkout
  async function handleStripeCheckout(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (!amount || amount < 100) {
      setErrorMsg('Minimum deposit amount is ₹100');
      return;
    }

    setRedirecting(true);
    try {
      const res = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(amount),
          currency: 'INR',
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        if (res.status === 401) {
          setErrorMsg('Session expired or account not found. Redirecting to login...');
          setTimeout(() => {
            window.location.href = '/login?redirect=/deposit';
          }, 1500);
          return;
        }
        throw new Error(json.message || 'Failed to initialize Stripe checkout');
      }

      const redirectUrl = json.data?.redirectUrl;
      if (redirectUrl) {
        // Redirection to Stripe Hosted Gateway
        window.location.href = redirectUrl;
      } else {
        throw new Error('No redirection URL returned from payment gateway');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Stripe redirection error');
      setRedirecting(false);
    }
  }

  // Handle Manual UPI fallback
  async function handleUpiSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!upiTxnId.trim()) return;
    setSubmittingUpi(true);
    try {
      const res = await fetch('/api/deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          upiTransactionId: upiTxnId.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);
      toast('UPI Deposit request submitted for admin review', 'success');
      setUpiTxnId('');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSubmittingUpi(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <span>Deposit Funds</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-bold">
              Instant Credit
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Deposit funds into your wallet to enter 1v1, 2v2, and 4v4 Trading Battles.
          </p>
        </div>

        <Link
          href="/deposit/history"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-white font-bold text-xs"
        >
          <History className="w-4 h-4" />
          <span>Deposit History</span>
        </Link>
      </div>

      {isCancelled && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Your previous Stripe deposit session was cancelled. You can try again below.</span>
        </div>
      )}

      {/* 2. Payment Method Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setPaymentMode('STRIPE')}
          className={`p-4 rounded-3xl border flex items-center gap-3 transition-all text-left ${
            paymentMode === 'STRIPE'
              ? 'bg-blue-600/10 border-blue-500 text-blue-600 dark:text-blue-400 ring-2 ring-blue-500/20'
              : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
          }`}
        >
          <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-md shadow-blue-500/30">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                Stripe Redirection
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-emerald-500 text-white font-bold">
                Instant
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Cards, Apple Pay, Google Pay with auto-redirection
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setPaymentMode('UPI')}
          className={`p-4 rounded-3xl border flex items-center gap-3 transition-all text-left ${
            paymentMode === 'UPI'
              ? 'bg-indigo-600/10 border-indigo-500 text-indigo-600 dark:text-indigo-400 ring-2 ring-indigo-500/20'
              : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
          }`}
        >
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-md">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-extrabold text-slate-900 dark:text-white block">
              Direct UPI / UTR
            </span>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Manual UPI QR payment & UTR verification
            </p>
          </div>
        </button>
      </div>

      {/* 3. Stripe Checkout Form */}
      {paymentMode === 'STRIPE' && (
        <div className="rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>Stripe Hosted Payment Gateway</span>
                <span className="text-xs text-blue-500 font-semibold">• Redirection Flow</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Select an amount and proceed to Stripe’s secure hosted checkout.
              </p>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-400 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>SSL 256-bit Encrypted</span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleStripeCheckout} className="space-y-6">
            {/* Quick Amount Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Select Deposit Amount (INR)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[500, 1000, 2500, 5000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(preset)}
                    className={`py-3 rounded-2xl border text-center transition-all ${
                      amount === preset
                        ? 'bg-blue-600 text-white border-blue-600 font-black shadow-md shadow-blue-500/20 scale-[1.02]'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 text-slate-700 dark:text-slate-300 font-bold text-xs bg-slate-50 dark:bg-slate-900/50'
                    }`}
                  >
                    {formatINR(preset)}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Amount Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Or Enter Custom Amount (₹)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-base">
                  ₹
                </span>
                <input
                  type="number"
                  min={100}
                  max={500000}
                  step={50}
                  value={amount || ''}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  placeholder="Enter amount (min ₹100)"
                  className="w-full pl-9 pr-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Minimum deposit: ₹100 • Maximum per transaction: ₹5,00,000
              </p>
            </div>

            {/* Redirection Summary Card */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Deposit Amount:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">
                  {formatINR(amount || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Processing Fee:</span>
                <span className="font-bold text-emerald-500">₹0.00 (Zero Fee)</span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-black">
                <span className="text-slate-900 dark:text-white">Total Charge:</span>
                <span className="text-base text-blue-600 dark:text-blue-400 font-extrabold">
                  {formatINR(amount || 0)}
                </span>
              </div>
            </div>

            {/* Submit & Redirect Button */}
            <button
              type="submit"
              disabled={redirecting || !amount || amount < 100}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-sm shadow-xl shadow-blue-500/25 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            >
              {redirecting ? (
                <>
                  <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Redirecting to Stripe Gateway...</span>
                </>
              ) : (
                <>
                  <span>Proceed to Stripe Checkout ({formatINR(amount || 0)})</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* 4. Manual UPI Option */}
      {paymentMode === 'UPI' && (
        <div className="rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              Direct UPI Transfer
            </h2>
            <p className="text-xs text-slate-400">
              Pay using any UPI app (GPay, PhonePe, Paytm) and submit your 12-digit UTR number.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Official Receiver UPI ID
              </span>
              <span className="text-xs sm:text-sm font-mono font-bold text-slate-900 dark:text-white">
                creativeai.capital@icici
              </span>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText('creativeai.capital@icici');
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold flex items-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <form onSubmit={handleUpiSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Deposit Amount (₹)
              </label>
              <input
                type="number"
                min={500}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-bold outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                12-Digit UTR / UPI Reference ID
              </label>
              <input
                type="text"
                placeholder="e.g. 428901234567"
                value={upiTxnId}
                onChange={(e) => setUpiTxnId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-mono outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingUpi || !upiTxnId.trim()}
              className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs disabled:opacity-50"
            >
              {submittingUpi ? 'Submitting...' : 'Submit UPI Request'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
