import React from 'react';
import Link from 'next/link';
import { ArrowLeft, AlertTriangle } from 'lucide-react';

export default function RiskDisclosurePage() {
  return (
    <div className="min-h-screen bg-[#F5F8FF] dark:bg-[#090D16] py-12 px-4 sm:px-6 lg:px-8 text-slate-800 dark:text-slate-200">
      <div className="max-w-3xl mx-auto space-y-8 bg-white dark:bg-slate-900 p-8 sm:p-12 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm text-xs leading-relaxed">
        <Link href="/" className="inline-flex items-center gap-1.5 text-blue-600 font-semibold mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Platform
        </Link>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Statutory Notice</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Mandatory Risk Disclosures & Disclaimer
          </h1>
          <p className="text-slate-400 mt-1">Regulatory Standard Compliance Notice</p>
        </div>

        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200 space-y-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            General Investment Risk Warning
          </div>
          <p>
            Investments in financial assets, bonds, debt baskets, and equity portfolios carry risk of capital variance. Past returns, simulated models, and target benchmarks do not guarantee future profitability.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">1. No Guaranteed Returns</h2>
          <p>
            No plan published on this platform represents a guaranteed financial return or protected fixed deposit unless explicitly backed by sovereign instruments specified in the contractual terms.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">2. Liquidity and Lock-in Tenures</h2>
          <p>
            Each plan defines an explicit investment duration. Premature redemptions are governed strictly by the scheme provisions and may attract administrative charges where permitted.
          </p>
        </section>
      </div>
    </div>
  );
}
