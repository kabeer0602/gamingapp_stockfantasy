'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { TrendingUp, Smartphone, Lock, AlertCircle, ArrowLeft } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import PhoneInputWithCountry, { parsePhoneInput } from '@/components/ui/PhoneInputWithCountry';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [mobile, setMobile] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSendOtp = () => {
    const parsedPhone = parsePhoneInput(mobile);
    if (!parsedPhone.nationalNumber || parsedPhone.nationalNumber.length < parsedPhone.country.maxDigits) {
      toast(
        `Please enter a complete ${parsedPhone.country.maxDigits}-digit mobile number for ${parsedPhone.country.name}`,
        'error'
      );
      return;
    }
    setOtpSent(true);
    toast('Development reset OTP is 123456', 'info');
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobile: mobile.trim(),
          otp: otpCode.trim(),
          newPassword,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Password reset failed');
      }

      toast('Password reset successfully! Please sign in with your new password.', 'success');
      router.push('/login');
    } catch (err: any) {
      setErrorMsg(err.message);
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FF] dark:bg-[#090D16] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-4">
          <div className="w-11 h-11 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 p-0.5 shadow-md shadow-blue-500/10 border border-slate-200/80 dark:border-slate-800 flex items-center justify-center">
            <Image
              src="/apple-touch-icon.png"
              alt="CreativeAi Logo"
              width={44}
              height={44}
              className="w-full h-full object-contain rounded-xl"
              priority
            />
          </div>
          <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            CreativeAi
          </span>
        </Link>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Reset Your Password
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Verify mobile number ownership to recover login access
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white dark:bg-slate-900 py-8 px-6 sm:px-10 shadow-xl border border-slate-200 dark:border-slate-800 rounded-2xl">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleReset} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Registered Mobile Number
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1">
                  <PhoneInputWithCountry
                    value={mobile}
                    onChange={(fullE164) => setMobile(fullE164)}
                    placeholder="Enter mobile number"
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0 text-xs transition-colors"
                >
                  {otpSent ? 'Resend' : 'Send OTP'}
                </button>
              </div>
            </div>

            {otpSent && (
              <>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    6-digit Verification Code (Mock: 123456)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    New Password (Min 8 characters)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-md transition-all disabled:opacity-50"
                >
                  {loading ? 'Updating Password...' : 'Save New Password'}
                </button>
              </>
            )}
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
