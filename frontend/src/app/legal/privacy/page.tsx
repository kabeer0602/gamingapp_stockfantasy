import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#F5F8FF] dark:bg-[#090D16] py-12 px-4 sm:px-6 lg:px-8 text-slate-800 dark:text-slate-200">
      <div className="max-w-3xl mx-auto space-y-8 bg-white dark:bg-slate-900 p-8 sm:p-12 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm text-xs leading-relaxed">
        <Link href="/" className="inline-flex items-center gap-1.5 text-blue-600 font-semibold mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Platform
        </Link>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Privacy & Data Governance</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Privacy Policy & Data Security
          </h1>
          <p className="text-slate-400 mt-1">Effective: 2026 • Enterprise Data Retention & Encryption Protocol</p>
        </div>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">1. Information Collection</h2>
          <p>
            We collect personal identification data, telephone numbers, and banking details solely for anti-money laundering (AML) compliance, user authorization, and financial settlement.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">2. Password and PIN Encryption</h2>
          <p>
            Passwords and transaction PINs are never saved in plaintext. They are salted and securely hashed using bcrypt encryption before insertion into the database.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">3. Third-Party Sharing</h2>
          <p>
            We never sell, rent, or trade customer identification or transaction records to marketing affiliates or unauthorized third parties.
          </p>
        </section>
      </div>
    </div>
  );
}
