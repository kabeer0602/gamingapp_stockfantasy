'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Building2,
  Lock,
  History,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Zap,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

export default function WithdrawalPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [method, setMethod] = useState<'STRIPE_PAYOUT' | 'BANK'>('STRIPE_PAYOUT');
  const [balance, setBalance] = useState<number>(0);
  const [config, setConfig] = useState<any>(null);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [selectedBankId, setSelectedBankId] = useState<number | ''>('');
  const [amount, setAmount] = useState<number>(1000);
  const [destinationAccount, setDestinationAccount] = useState('Debit Card ending in •••• 4242');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<any | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [meRes, configRes, bankRes] = await Promise.all([
          fetch('/api/auth/me').then((r) => r.json()),
          fetch('/api/withdrawals/config').then((r) => r.json()),
          fetch('/api/user/bank-accounts').then((r) => r.json()),
        ]);

        if (meRes.success && meRes.data?.balance) {
          setBalance(meRes.data.balance.availableBalance ?? meRes.data.balance.available ?? 0);
        }
        if (configRes.success) {
          setConfig(configRes.data);
          setAmount(configRes.data.minWithdrawal || 500);
        }
        if (bankRes.success && bankRes.data.length > 0) {
          setBankAccounts(bankRes.data);
          setSelectedBankId(bankRes.data[0].id);
        }
      } catch (err) {
        console.error('Failed to load withdrawal data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleStripeWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (amount > balance) {
      toast(`Requested amount (₹${amount}) exceeds available balance (₹${balance}).`, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/stripe/withdraw-payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          destinationAccount,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      setSuccessData({
        requestNumber: json.data?.payoutId || 'PO-STRIPE',
        amount,
        payableAmount: amount,
        feeAmount: 0,
        status: 'PAID',
        accountName: destinationAccount,
      });
      setBalance((prev) => Math.max(0, prev - amount));
      toast('Stripe Instant Payout initiated successfully!', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBankSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!selectedBankId || !amount || !pin) return;

    if (amount > balance) {
      toast(`Requested amount (₹${amount}) exceeds available balance (₹${balance}).`, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bankAccountId: Number(selectedBankId),
          amount,
          pin,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message);

      setSuccessData(json.data);
      setBalance((prev) => Math.max(0, prev - amount));
      toast('Withdrawal request placed successfully!', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <span>Withdraw Funds</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20 font-bold">
              Instant Payouts
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Available Wallet Balance: <span className="text-emerald-500 font-black">{formatINR(balance)}</span>
          </p>
        </div>

        <Link
          href="/withdrawal/history"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-white font-bold text-xs"
        >
          <History className="w-4 h-4" />
          <span>Withdrawal History</span>
        </Link>
      </div>

      {successData ? (
        <div className="rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-8 shadow-sm text-center space-y-5 animate-fade-in">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              Withdrawal Dispatched!
            </h2>
            <p className="text-xs text-slate-400">
              Reference: <span className="font-mono font-bold text-slate-200">{successData.requestNumber}</span>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-w-sm mx-auto space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Amount:</span>
              <span className="font-extrabold text-slate-900 dark:text-white">{formatINR(successData.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Destination:</span>
              <span className="font-bold text-slate-300">{successData.accountName || destinationAccount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Status:</span>
              <span className="font-bold text-emerald-500">PAID / PROCESSED</span>
            </div>
          </div>

          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={() => setSuccessData(null)}
              className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs"
            >
              Make Another Withdrawal
            </button>
            <Link
              href="/dashboard"
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Method Selector */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMethod('STRIPE_PAYOUT')}
              className={`p-4 rounded-3xl border flex items-center gap-3 transition-all text-left ${
                method === 'STRIPE_PAYOUT'
                  ? 'bg-blue-600/10 border-blue-500 text-blue-600 dark:text-blue-400 ring-2 ring-blue-500/20'
                  : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-900 dark:text-white block">
                  Stripe Instant Payout
                </span>
                <p className="text-[11px] text-slate-400">Instant transfer to card or connected bank</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMethod('BANK')}
              className={`p-4 rounded-3xl border flex items-center gap-3 transition-all text-left ${
                method === 'BANK'
                  ? 'bg-indigo-600/10 border-indigo-500 text-indigo-600 dark:text-indigo-400 ring-2 ring-indigo-500/20'
                  : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-900 dark:text-white block">
                  Bank Account (NEFT/RTGS)
                </span>
                <p className="text-[11px] text-slate-400">Transfer to verified bank account</p>
              </div>
            </button>
          </div>

          {method === 'STRIPE_PAYOUT' ? (
            <div className="rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
              <form onSubmit={handleStripeWithdraw} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Withdrawal Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={500}
                    max={balance}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                  <p className="text-[11px] text-slate-400">Minimum withdrawal: ₹500</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Payout Destination (Card / Bank)
                  </label>
                  <input
                    type="text"
                    value={destinationAccount}
                    onChange={(e) => setDestinationAccount(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || amount < 500 || amount > balance}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-sm shadow-xl shadow-blue-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {submitting ? 'Initiating Stripe Payout...' : `Confirm Stripe Instant Payout (${formatINR(amount)})`}
                </button>
              </form>
            </div>
          ) : (
            <div className="rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
              <form onSubmit={handleBankSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Select Bank Account
                  </label>
                  <select
                    value={selectedBankId}
                    onChange={(e) => setSelectedBankId(Number(e.target.value))}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white outline-none"
                  >
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bank_name} — {b.masked_account} ({b.account_holder_name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Withdrawal Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={500}
                    max={balance}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Financial Security PIN
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="Enter 4 or 6-digit PIN"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || amount < 500 || amount > balance || !pin}
                  className="w-full py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm shadow-xl disabled:opacity-50"
                >
                  {submitting ? 'Processing...' : `Submit Bank Withdrawal (${formatINR(amount)})`}
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}
