'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  TrendingUp,
  Eye,
  EyeOff,
  ShieldCheck,
  Lock,
  User,
  Mail,
  KeyRound,
  Tag,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  AtSign,
  Sparkles,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import VisualCaptcha from '@/components/ui/VisualCaptcha';
import PhoneInputWithCountry, { parsePhoneInput } from '@/components/ui/PhoneInputWithCountry';

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [form, setForm] = useState({
    username: '',
    name: '',
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    pin: '',
    confirmPin: '',
    referralCode: '',
    captchaResponse: '',
    acceptTerms: false,
  });

  // Username live availability state
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<{
    checked: boolean;
    available: boolean;
    message: string;
    suggestions: string[];
  }>({
    checked: false,
    available: false,
    message: '',
    suggestions: [],
  });

  const [activeCaptcha, setActiveCaptcha] = useState('');
  const [captchaError, setCaptchaError] = useState(false);
  const [captchaRefreshTrigger, setCaptchaRefreshTrigger] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-redirect if already logged in
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('finvest_token');
      const session = localStorage.getItem('finvest_user_session');
      if (token || session) {
        router.replace('/dashboard');
      }
    }
  }, [router]);

  // Live Debounced Username Availability Checker
  const checkUsername = useCallback(async (rawUsername: string) => {
    const clean = rawUsername.trim().toLowerCase();
    if (!clean || clean.length < 3) {
      setUsernameStatus({
        checked: false,
        available: false,
        message: clean ? 'Minimum 3 characters required' : '',
        suggestions: [],
      });
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(clean)) {
      setUsernameStatus({
        checked: true,
        available: false,
        message: 'Only letters, numbers, and underscores allowed',
        suggestions: [],
      });
      return;
    }

    setCheckingUsername(true);
    try {
      const res = await fetch(`/api/auth/check-username?username=${encodeURIComponent(clean)}`);
      const json = await res.json();
      if (json.success && json.data) {
        setUsernameStatus({
          checked: true,
          available: json.data.available,
          message: json.data.message,
          suggestions: json.data.suggestions || [],
        });
      }
    } catch (err) {
      console.error('Username check error:', err);
    } finally {
      setCheckingUsername(false);
    }
  }, []);

  const handleUsernameChange = (val: string) => {
    const formatted = val.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setForm((prev) => ({ ...prev, username: formatted }));

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      checkUsername(formatted);
    }, 350);
  };

  const applyUsernameSuggestion = (suggested: string) => {
    setForm((prev) => ({ ...prev, username: suggested }));
    setUsernameStatus({
      checked: true,
      available: true,
      message: `Username '@${suggested}' selected!`,
      suggestions: [],
    });
    toast(`Applied suggestion @${suggested}`, 'success');
  };

  const handleCaptchaGenerated = useCallback((code: string) => {
    setActiveCaptcha(code);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg('');
    setCaptchaError(false);

    // Validate Username
    if (!form.username.trim() || form.username.length < 3) {
      setErrorMsg('Please choose a valid username (min 3 characters)');
      return;
    }

    if (usernameStatus.checked && !usernameStatus.available) {
      setErrorMsg(`Username '@${form.username}' is already taken. Please pick one of the suggestions or try another.`);
      return;
    }

    // Validate Email
    if (!form.email.trim() || !form.email.includes('@')) {
      setErrorMsg('Please provide a valid email address');
      return;
    }

    // Validate Mobile
    const parsedPhone = parsePhoneInput(form.mobile);
    if (!parsedPhone.nationalNumber || parsedPhone.nationalNumber.length < parsedPhone.country.maxDigits) {
      setErrorMsg(
        `Please enter a complete ${parsedPhone.country.maxDigits}-digit mobile number for ${parsedPhone.country.name} (${parsedPhone.country.dialCode})`
      );
      return;
    }

    if (form.password !== form.confirmPassword) {
      setErrorMsg('Passwords do not match');
      return;
    }

    if (form.pin !== form.confirmPin) {
      setErrorMsg('Financial PINs do not match');
      return;
    }

    // Authentic Visual CAPTCHA validation (case-insensitive)
    if (!form.captchaResponse.trim()) {
      setErrorMsg('Please enter the security verification code shown in the image');
      setCaptchaError(true);
      return;
    }

    if (form.captchaResponse.trim().toUpperCase() !== activeCaptcha.toUpperCase()) {
      setErrorMsg('Incorrect CAPTCHA code. Please enter the characters shown in the security image.');
      setCaptchaError(true);
      setCaptchaRefreshTrigger((prev) => prev + 1);
      setForm((prev) => ({ ...prev, captchaResponse: '' }));
      return;
    }

    if (!form.acceptTerms) {
      setErrorMsg('You must accept the Terms and Conditions and Privacy Policy');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.username.trim().toLowerCase(),
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          mobile: form.mobile.trim(),
          password: form.password,
          confirmPassword: form.confirmPassword,
          pin: form.pin,
          confirmPin: form.confirmPin,
          referralCode: form.referralCode.trim() || undefined,
          captchaResponse: form.captchaResponse,
          acceptTerms: form.acceptTerms,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        // If username was already taken, show backend suggestions
        if (json.data?.usernameTaken && Array.isArray(json.data.suggestions)) {
          setUsernameStatus({
            checked: true,
            available: false,
            message: json.message,
            suggestions: json.data.suggestions,
          });
        }
        throw new Error(json.message || 'Registration failed');
      }

      // Persist auth token in localStorage for cross-device & mobile compatibility
      if (json.data?.token) {
        localStorage.setItem('finvest_token', json.data.token);
      }
      if (json.data?.user) {
        const sessionPayload = JSON.stringify({
          user: json.data.user,
          balance: { availableBalance: 0, available: 0 },
        });
        localStorage.setItem('finvest_user_session', sessionPayload);
        sessionStorage.setItem('finvest_user_session', sessionPayload);
      }

      toast(`Registration successful! Welcome @${json.data.user.username || form.username}.`, 'success');
      router.push('/dashboard');
    } catch (err: any) {
      setErrorMsg(err.message);
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-4 group">
          <div className="w-11 h-11 rounded-2xl overflow-hidden bg-white p-0.5 shadow-sm shadow-blue-500/10 border border-slate-200 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Image
              src="/apple-touch-icon.png"
              alt="CreativeAi Logo"
              width={44}
              height={44}
              className="w-full h-full object-contain rounded-xl"
              priority
            />
          </div>
          <span className="text-2xl font-bold tracking-tight text-slate-900">
            CreativeAi
          </span>
        </Link>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Create Your Player Account
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Already registered?{' '}
          <Link href="/login" className="font-semibold text-blue-600 hover:underline">
            Sign in here
          </Link>
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-xl px-3 sm:px-0">
        <div className="relative overflow-hidden bg-white py-6 sm:py-8 px-4 sm:px-10 shadow-sm border border-slate-200 rounded-3xl">
          {/* Active Registration Loading Overlay */}
          {loading && (
            <div className="absolute inset-0 bg-white/90 backdrop-blur-[2px] rounded-3xl flex flex-col items-center justify-center z-20 transition-all duration-300">
              <div className="flex flex-col items-center gap-3 bg-white p-6 rounded-2xl shadow-xl border border-slate-200 max-w-[300px] text-center">
                <div className="relative">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/30">
                    <TrendingUp className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <div className="absolute -inset-1.5 border-2 border-blue-500/30 border-t-blue-600 rounded-2xl animate-spin" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Creating Your Account
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Configuring username, wallet & trading arena access...
                  </p>
                </div>
                <div className="w-40 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                  <div className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 rounded-full w-3/4 animate-[pulse_1s_ease-in-out_infinite]" />
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mb-6 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5 text-xs">
            {/* 1. Unique Username Field with Live Availability & Suggestions */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-medium text-slate-700">
                  Unique Username *
                </label>
                {checkingUsername ? (
                  <span className="text-[11px] text-blue-600 font-medium animate-pulse flex items-center gap-1">
                    <span className="w-2.5 h-2.5 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
                    Checking...
                  </span>
                ) : usernameStatus.checked ? (
                  usernameStatus.available ? (
                    <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Available
                    </span>
                  ) : (
                    <span className="text-[11px] text-rose-600 font-bold flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5" />
                      Already taken
                    </span>
                  )
                ) : null}
              </div>

              <div className="relative">
                <AtSign className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  maxLength={30}
                  placeholder="e.g. arjun_sharma"
                  value={form.username}
                  onChange={(e) => handleUsernameChange(e.target.value)}
                  className={`w-full pl-9 pr-3 py-2.5 rounded-xl border bg-white text-slate-900 focus:outline-none focus:ring-2 font-mono text-xs ${
                    usernameStatus.checked
                      ? usernameStatus.available
                        ? 'border-emerald-500/60 focus:ring-emerald-500/20'
                        : 'border-rose-500/60 focus:ring-rose-500/20'
                      : 'border-slate-200 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
              </div>

              {/* Suggestions Box if Taken */}
              {usernameStatus.checked && !usernameStatus.available && usernameStatus.suggestions.length > 0 && (
                <div className="mt-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                  <div className="flex items-center gap-1.5 text-amber-900 font-bold text-[11px]">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>Username taken. Try one of these available handles:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {usernameStatus.suggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => applyUsernameSuggestion(sug)}
                        className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-white text-blue-600 hover:bg-blue-600 hover:text-white border border-amber-300 transition-all shadow-xs active:scale-95 flex items-center gap-1"
                      >
                        <span>@{sug}</span>
                        <span className="text-[10px] text-emerald-600">✓</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Full Legal Name */}
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Full Legal Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Arjun Sharma"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs"
                />
              </div>
            </div>

            {/* 3. Email Address (Mandatory) */}
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs"
                />
              </div>
            </div>

            {/* 4. Mobile Number with Country Code */}
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Mobile Number *
              </label>
              <PhoneInputWithCountry
                value={form.mobile}
                onChange={(fullE164) => setForm({ ...form, mobile: fullE164 })}
                placeholder="Enter 10-digit mobile number"
                required
              />
            </div>

            {/* 5. Login Password & Confirm */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Login Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Min 8 characters"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* 6. Financial Password / Transaction PIN */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-3">
              <div className="flex items-center gap-1.5 text-blue-900 font-semibold text-xs">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Financial PIN (Used for battle entry & withdrawals)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Financial PIN (4-6 digits) *
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showPin ? 'text' : 'password'}
                      required
                      maxLength={6}
                      placeholder="e.g. 112233"
                      value={form.pin}
                      onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '') })}
                      className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Confirm Financial PIN *
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showPin ? 'text' : 'password'}
                      required
                      maxLength={6}
                      placeholder="Re-enter PIN"
                      value={form.confirmPin}
                      onChange={(e) => setForm({ ...form, confirmPin: e.target.value.replace(/\D/g, '') })}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 7. Referral Code */}
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Invitation / Referral Code (Optional)
              </label>
              <div className="relative">
                <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="e.g. FIN-ARJUN7"
                  value={form.referralCode}
                  onChange={(e) => setForm({ ...form, referralCode: e.target.value.toUpperCase() })}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 uppercase tracking-wider text-xs"
                />
              </div>
            </div>

            {/* 8. Authentic Visual Security CAPTCHA */}
            <div className="pt-1">
              <VisualCaptcha
                value={form.captchaResponse}
                onChange={(val) => {
                  setForm({ ...form, captchaResponse: val });
                  if (captchaError) setCaptchaError(false);
                }}
                onCodeGenerated={handleCaptchaGenerated}
                hasError={captchaError}
                refreshTrigger={captchaRefreshTrigger}
              />
            </div>

            {/* 9. Terms and Privacy Checkbox */}
            <div className="flex items-start gap-2 pt-2">
              <input
                type="checkbox"
                id="terms"
                required
                checked={form.acceptTerms}
                onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                className="mt-1 rounded text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="terms" className="text-slate-600 leading-snug">
                I accept the{' '}
                <Link href="/legal/terms" target="_blank" className="text-blue-600 hover:underline">
                  Terms and Conditions
                </Link>
                ,{' '}
                <Link href="/legal/privacy" target="_blank" className="text-blue-600 hover:underline">
                  Privacy Policy
                </Link>
                , and acknowledge the game rules & applicable financial risks.
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all disabled:opacity-80 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                  <span>Creating Account & Setting Up...</span>
                </>
              ) : (
                <>
                  <span>Complete Registration</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
