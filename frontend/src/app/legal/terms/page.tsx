import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F5F8FF] dark:bg-[#090D16] py-12 px-4 sm:px-6 lg:px-8 text-slate-800 dark:text-slate-200">
      <div className="max-w-3xl mx-auto space-y-8 bg-white dark:bg-slate-900 p-8 sm:p-12 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm text-xs leading-relaxed">
        <Link href="/" className="inline-flex items-center gap-1.5 text-blue-600 font-semibold mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Platform
        </Link>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Compliance & Legal</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Terms of Service & Investor Agreement
          </h1>
          <p className="text-slate-400 mt-1">Version 2.4 (Updated 2026) • Corporate Registration CIN: U65999MH2024PTC987654</p>
        </div>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">1. Scope of Agreement</h2>
          <p>
            By accessing or creating an account on the CreativeAi platform, you agree to be bound by these Terms and Conditions. CreativeAi facilitates real-time competitive trading battles and financial simulation tournaments.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">2. KYC & Account Security</h2>
          <p>
            All registered members must complete identity verification (KYC) prior to accessing unrestricted withdrawal operations. You are solely responsible for maintaining the confidentiality of your financial transaction PIN.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">3. Contractual Snapshot of Orders</h2>
          <p>
            When an investment order is confirmed, the specific duration, target yield model, and covenants are permanently snapshotted in the database ledger. Terms cannot be retroactively modified by platform administrators.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">4. Withdrawals and Disbursals</h2>
          <p>
            Withdrawals are processed to verified bank accounts belonging strictly to the registered user. Standard centralized processing fees apply as defined in the platform schedule.
          </p>
        </section>
      </div>
    </div>
  );
}
