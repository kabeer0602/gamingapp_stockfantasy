'use client';

import React, { useEffect, useState } from 'react';
import {
  Sliders,
  Save,
  RefreshCw,
  CreditCard,
  ArrowUpRight,
  ShieldAlert,
  Users2,
  Settings as SettingsIcon,
  Bell,
  CheckCircle2,
  Gamepad2,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import DualImageUploader from '@/components/ui/DualImageUploader';

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<
    'general' | 'payment' | 'withdrawal' | 'referral' | 'security' | 'games'
  >('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [settings, setSettings] = useState<Record<string, string>>({
    game_system_enabled: 'true',
    game_daily_reward_pct: '3.0',
    game_free_daily_reward: '5.0',
    game_probability_mode: 'BALANCED',
    game_prob_low_pct: '60',
    game_prob_mid_pct: '28',
    game_prob_jackpot_pct: '12',
    game_multi_low: '0.95',
    game_multi_mid: '1.25',
    game_multi_jackpot: '1.85',
    game_max_daily_cap: '5000.00',
    game_spin_enabled: 'true',
    game_scratch_enabled: 'true',
    game_chest_enabled: 'true',
    game_tap_enabled: 'true',
    app_name: 'CreativeAi',
    support_email: 'support@creativeai.com',
    support_phone: '+91 98765 43210',
    maintenance_mode: 'false',
    announcement_banner: '⚔️ Welcome to CreativeAi Trading Battles! Compete in real-time matches & win.',
    upi_id: 'merchant@upi',
    upi_payee_name: 'CreativeAi Technologies Pvt Ltd',
    upi_display_name: 'CreativeAi Technologies Pvt Ltd',
    upi_qr_url: '',
    qr_code_url: '',
    app_logo_url: '/apple-touch-icon.png',
    min_deposit: '500',
    max_deposit: '100000',
    min_withdrawal: '200',
    max_withdrawal: '50000',
    withdrawal_fee_flat: '10',
    withdrawal_fee_percent: '2.5',
    daily_withdrawal_limit: '100000',
    referral_reward_amount: '100',
    referral_campaign_enabled: 'true',
    referral_max_per_user: '50',
    session_timeout_minutes: '60',
    max_login_attempts: '5',
    require_kyc_for_withdrawal: 'true',
  });

  useEffect(() => {
    loadSettings();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (
        tabParam &&
        ['general', 'payment', 'withdrawal', 'referral', 'security', 'games'].includes(tabParam)
      ) {
        setActiveTab(tabParam as any);
      }
    }
  }, []);

  async function loadSettings() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/settings');
      const json = await res.json();
      if (json.success && json.data) {
        if (Array.isArray(json.data)) {
          const map: Record<string, string> = {};
          for (const item of json.data) {
            if (item.setting_key) map[item.setting_key] = item.setting_value;
          }
          setSettings((prev) => ({ ...prev, ...map }));
        } else {
          setSettings((prev) => ({
            ...prev,
            ...json.data,
          }));
        }
      }
    } catch (err) {
      toast('Failed to load application settings', 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleChange(key: string, value: string) {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...settings,
        qr_code_url: settings.upi_qr_url || settings.qr_code_url || '',
        upi_qr_url: settings.upi_qr_url || settings.qr_code_url || '',
        upi_display_name: settings.upi_payee_name || settings.upi_display_name || '',
        upi_payee_name: settings.upi_payee_name || settings.upi_display_name || '',
      };
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success) {
        toast('Global application settings updated successfully', 'success');
      } else {
        toast(json.error || 'Failed to update settings', 'error');
      }
    } catch (err: any) {
      toast(err.message || 'Error saving settings', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Sliders className="w-7 h-7 text-blue-600" />
            Global Application Settings
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configure system parameters, payment gateway identifiers, withdrawal fees, referral rules, and security controls.
          </p>
        </div>

        <button
          onClick={loadSettings}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-sm self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Reload
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-700 flex gap-2 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'general'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <SettingsIcon className="w-4 h-4" />
          General & Brand
        </button>

        <button
          onClick={() => setActiveTab('payment')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'payment'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          UPI & Deposit Gateway
        </button>

        <button
          onClick={() => setActiveTab('withdrawal')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'withdrawal'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <ArrowUpRight className="w-4 h-4" />
          Withdrawal Rules & Fees
        </button>

        <button
          onClick={() => setActiveTab('referral')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'referral'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Users2 className="w-4 h-4" />
          Referrals & Promotions
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'security'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Security & Access Limits
        </button>

        <button
          onClick={() => setActiveTab('games')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'games'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Gamepad2 className="w-4 h-4" />
          Daily Games & Rewards
        </button>
      </div>

      {/* Settings Form */}
      <form onSubmit={handleSave} className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
            Loading system parameters...
          </div>
        ) : (
          <div className="space-y-6">
            {/* GENERAL TAB */}
            {activeTab === 'general' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Platform Brand Name
                    </label>
                    <input
                      type="text"
                      value={settings.app_name || ''}
                      onChange={(e) => handleChange('app_name', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Support Email Address
                    </label>
                    <input
                      type="email"
                      value={settings.support_email || ''}
                      onChange={(e) => handleChange('support_email', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Support Phone Number
                    </label>
                    <input
                      type="text"
                      value={settings.support_phone || ''}
                      onChange={(e) => handleChange('support_phone', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Platform Maintenance Mode
                    </label>
                    <select
                      value={settings.maintenance_mode || 'false'}
                      onChange={(e) => handleChange('maintenance_mode', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="false">Live (Operations Normal)</option>
                      <option value="true">Active Maintenance (Block User Transactions)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Public Announcement Banner Text
                  </label>
                  <textarea
                    rows={2}
                    value={settings.announcement_banner || ''}
                    onChange={(e) => handleChange('announcement_banner', e.target.value)}
                    placeholder="Notice displayed at the top of the user dashboard..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  <DualImageUploader
                    label="Platform Brand Logo / App Icon"
                    value={settings.app_logo_url || ''}
                    onChange={(url) => handleChange('app_logo_url', url)}
                    helperText="Upload your platform brand logo (PNG, JPG, WEBP, SVG) from your system or enter an image URL."
                    previewAspect="video"
                  />
                </div>
              </div>
            )}

            {/* PAYMENT TAB */}
            {activeTab === 'payment' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Active Business UPI ID
                    </label>
                    <input
                      type="text"
                      value={settings.upi_id || ''}
                      onChange={(e) => handleChange('upi_id', e.target.value)}
                      placeholder="e.g. merchant@icici"
                      className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Beneficiary / Payee Display Name
                    </label>
                    <input
                      type="text"
                      value={settings.upi_payee_name || ''}
                      onChange={(e) => {
                        handleChange('upi_payee_name', e.target.value);
                        handleChange('upi_display_name', e.target.value);
                      }}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Minimum Deposit Amount (₹)
                    </label>
                    <input
                      type="number"
                      value={settings.min_deposit || ''}
                      onChange={(e) => handleChange('min_deposit', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Maximum Deposit Per Transaction (₹)
                    </label>
                    <input
                      type="number"
                      value={settings.max_deposit || ''}
                      onChange={(e) => handleChange('max_deposit', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  <DualImageUploader
                    label="Official UPI QR Code for User Deposits"
                    value={settings.upi_qr_url || settings.qr_code_url || ''}
                    onChange={(url) => {
                      handleChange('upi_qr_url', url);
                      handleChange('qr_code_url', url);
                    }}
                    helperText="Upload your official GooglePay, PhonePe, Paytm, or BHIM UPI QR Code image directly from your system or enter a direct URL. Users will scan this code to make deposits."
                    placeholder="https://... or /uploads/qr.png"
                    previewAspect="square"
                  />
                </div>
              </div>
            )}

            {/* WITHDRAWAL TAB */}
            {activeTab === 'withdrawal' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Minimum Withdrawal Request (₹)
                    </label>
                    <input
                      type="number"
                      value={settings.min_withdrawal || ''}
                      onChange={(e) => handleChange('min_withdrawal', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Maximum Single Payout (₹)
                    </label>
                    <input
                      type="number"
                      value={settings.max_withdrawal || ''}
                      onChange={(e) => handleChange('max_withdrawal', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Fixed Flat Fee (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={settings.withdrawal_fee_flat || ''}
                      onChange={(e) => handleChange('withdrawal_fee_flat', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Percentage Fee (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={settings.withdrawal_fee_percent || ''}
                      onChange={(e) => handleChange('withdrawal_fee_percent', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Daily Max Payout Limit per User (₹)
                    </label>
                    <input
                      type="number"
                      value={settings.daily_withdrawal_limit || ''}
                      onChange={(e) => handleChange('daily_withdrawal_limit', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* REFERRAL TAB */}
            {activeTab === 'referral' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Promotional Reward Amount per Referrer (₹)
                    </label>
                    <input
                      type="number"
                      value={settings.referral_reward_amount || ''}
                      onChange={(e) => handleChange('referral_reward_amount', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Campaign Live Status
                    </label>
                    <select
                      value={settings.referral_campaign_enabled || 'true'}
                      onChange={(e) => handleChange('referral_campaign_enabled', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="true">Active & Rewarding</option>
                      <option value="false">Paused / Inactive</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Max Referrals Rewarded Per User
                    </label>
                    <input
                      type="number"
                      value={settings.referral_max_per_user || ''}
                      onChange={(e) => handleChange('referral_max_per_user', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SECURITY TAB */}
            {activeTab === 'security' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Session Expiration (Minutes)
                    </label>
                    <input
                      type="number"
                      value={settings.session_timeout_minutes || ''}
                      onChange={(e) => handleChange('session_timeout_minutes', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Max Failed Login Attempts before Lockout
                    </label>
                    <input
                      type="number"
                      value={settings.max_login_attempts || ''}
                      onChange={(e) => handleChange('max_login_attempts', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                    Cryptographic & Secret Keys Isolation:
                  </p>
                  Database connection credentials, JWT secrets, and SMS OTP gateway API keys are managed exclusively via environment variables and cannot be modified or exposed via frontend forms.
                </div>
              </div>
            )}

            {/* GAMES & REWARDS TAB */}
            {activeTab === 'games' && (
              <div className="space-y-5">
                <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/40 text-xs text-blue-900 dark:text-blue-200">
                  <p className="font-bold text-sm mb-1">Investor Plan-Proportional Gaming Reward System</p>
                  <p className="leading-relaxed">
                    Users complete 4 simple daily games (Spin Wheel, Scratch Card, Treasure Chest, Coin Tap). Each game can be played once per day and unlocks fresh daily at 12:00 AM (midnight). Profit payouts scale directly based on each user's active investment plan.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Daily Game Reward System Status
                    </label>
                    <select
                      value={settings.game_system_enabled || 'true'}
                      onChange={(e) => handleChange('game_system_enabled', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="true">Enabled (Active)</option>
                      <option value="false">Disabled (Maintenance)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Daily Reward Rate (% of Active Plan Capital)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.1"
                        value={settings.game_daily_reward_pct || '3.0'}
                        onChange={(e) => handleChange('game_daily_reward_pct', e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-semibold">%</span>
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      E.g., 3.0% on ₹1,000 plan = ₹30/day split across games (~₹7.50/game).
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Free User Daily Test Reward (INR)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={settings.game_free_daily_reward || '5.0'}
                      onChange={(e) => handleChange('game_free_daily_reward', e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      Given to users who haven't subscribed to an active plan yet.
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Daily Reset Time
                    </label>
                    <input
                      type="text"
                      readOnly
                      value="12:00 AM (Midnight IST) - Automatic"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Individual Game Modules Status (4 Games)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
                      <div>
                        <span className="font-semibold text-xs text-slate-900 dark:text-white block">1. Lucky Spin Wheel</span>
                        <span className="text-[11px] text-slate-400">Fortune wheel with multiplier slices</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.game_spin_enabled !== 'false'}
                        onChange={(e) => handleChange('game_spin_enabled', e.target.checked ? 'true' : 'false')}
                        className="rounded text-blue-600 w-4 h-4"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
                      <div>
                        <span className="font-semibold text-xs text-slate-900 dark:text-white block">2. Golden Scratch Card</span>
                        <span className="text-[11px] text-slate-400">Scratch to reveal 3 matching gold coins</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.game_scratch_enabled !== 'false'}
                        onChange={(e) => handleChange('game_scratch_enabled', e.target.checked ? 'true' : 'false')}
                        className="rounded text-blue-600 w-4 h-4"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
                      <div>
                        <span className="font-semibold text-xs text-slate-900 dark:text-white block">3. Mystery Treasure Chest</span>
                        <span className="text-[11px] text-slate-400">Pick 1 of 3 lucky treasure boxes</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.game_chest_enabled !== 'false'}
                        onChange={(e) => handleChange('game_chest_enabled', e.target.checked ? 'true' : 'false')}
                        className="rounded text-blue-600 w-4 h-4"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
                      <div>
                        <span className="font-semibold text-xs text-slate-900 dark:text-white block">4. Tap the Gold Coin</span>
                        <span className="text-[11px] text-slate-400">5-tap speed burst for quick coin grab</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.game_tap_enabled !== 'false'}
                        onChange={(e) => handleChange('game_tap_enabled', e.target.checked ? 'true' : 'false')}
                        className="rounded text-blue-600 w-4 h-4"
                      />
                    </label>
                  </div>
                </div>

                {/* PROBABILITY & WIN RATE CONTROLS */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-amber-500" />
                        Reward Probability & Multiplier Control Engine
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Admin controls how frequently users win Normal, Super, or Mega Jackpot multipliers.
                      </p>
                    </div>

                    {/* Preset Picker */}
                    <div className="flex items-center gap-1.5 self-start sm:self-auto">
                      <span className="text-xs text-slate-500 font-medium">Preset:</span>
                      <select
                        value={settings.game_probability_mode || 'BALANCED'}
                        onChange={(e) => {
                          const mode = e.target.value;
                          if (mode === 'BALANCED') {
                            setSettings((p) => ({
                              ...p,
                              game_probability_mode: 'BALANCED',
                              game_prob_low_pct: '60',
                              game_prob_mid_pct: '28',
                              game_prob_jackpot_pct: '12',
                              game_multi_low: '0.95',
                              game_multi_mid: '1.25',
                              game_multi_jackpot: '1.85',
                            }));
                          } else if (mode === 'GENEROUS') {
                            setSettings((p) => ({
                              ...p,
                              game_probability_mode: 'GENEROUS',
                              game_prob_low_pct: '40',
                              game_prob_mid_pct: '40',
                              game_prob_jackpot_pct: '20',
                              game_multi_low: '1.05',
                              game_multi_mid: '1.35',
                              game_multi_jackpot: '2.20',
                            }));
                          } else if (mode === 'CONSERVATIVE') {
                            setSettings((p) => ({
                              ...p,
                              game_probability_mode: 'CONSERVATIVE',
                              game_prob_low_pct: '75',
                              game_prob_mid_pct: '20',
                              game_prob_jackpot_pct: '5',
                              game_multi_low: '0.85',
                              game_multi_mid: '1.10',
                              game_multi_jackpot: '1.40',
                            }));
                          } else {
                            handleChange('game_probability_mode', 'CUSTOM');
                          }
                        }}
                        className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      >
                        <option value="BALANCED">Balanced (Standard 60/28/12)</option>
                        <option value="GENEROUS">Generous (High Win 40/40/20)</option>
                        <option value="CONSERVATIVE">Conservative (Budget 75/20/5)</option>
                        <option value="CUSTOM">Custom Tuning</option>
                      </select>
                    </div>
                  </div>

                  {/* Visual Probability Distribution Bar */}
                  <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>Probability Distribution (Total: {Number(settings.game_prob_low_pct || 60) + Number(settings.game_prob_mid_pct || 28) + Number(settings.game_prob_jackpot_pct || 12)}%)</span>
                      <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                        Avg Yield: ~{(
                          (Number(settings.game_prob_low_pct || 60) * Number(settings.game_multi_low || 0.95) +
                            Number(settings.game_prob_mid_pct || 28) * Number(settings.game_multi_mid || 1.25) +
                            Number(settings.game_prob_jackpot_pct || 12) * Number(settings.game_multi_jackpot || 1.85)) /
                          100
                        ).toFixed(2)}x
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-700">
                      <div
                        style={{ width: `${settings.game_prob_low_pct || 60}%` }}
                        className="bg-blue-500 h-full transition-all"
                        title={`Regular: ${settings.game_prob_low_pct}%`}
                      />
                      <div
                        style={{ width: `${settings.game_prob_mid_pct || 28}%` }}
                        className="bg-purple-500 h-full transition-all"
                        title={`Super Win: ${settings.game_prob_mid_pct}%`}
                      />
                      <div
                        style={{ width: `${settings.game_prob_jackpot_pct || 12}%` }}
                        className="bg-amber-500 h-full transition-all"
                        title={`Jackpot: ${settings.game_prob_jackpot_pct}%`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" /> Regular: {settings.game_prob_low_pct}% ({settings.game_multi_low}x)
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-purple-500 inline-block" /> Super: {settings.game_prob_mid_pct}% ({settings.game_multi_mid}x)
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> Jackpot: {settings.game_prob_jackpot_pct}% ({settings.game_multi_jackpot}x)
                      </span>
                    </div>
                  </div>

                  {/* Probability Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/30 dark:bg-blue-950/20 space-y-2">
                      <span className="text-xs font-bold text-blue-900 dark:text-blue-300 block">
                        1. Regular Win Tier
                      </span>
                      <div>
                        <label className="text-[10px] text-slate-500 block font-medium">Win Chance (%)</label>
                        <input
                          type="number"
                          value={settings.game_prob_low_pct || '60'}
                          onChange={(e) => {
                            handleChange('game_probability_mode', 'CUSTOM');
                            handleChange('game_prob_low_pct', e.target.value);
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 block font-medium">Base Multiplier (x)</label>
                        <input
                          type="number"
                          step="0.05"
                          value={settings.game_multi_low || '0.95'}
                          onChange={(e) => {
                            handleChange('game_probability_mode', 'CUSTOM');
                            handleChange('game_multi_low', e.target.value);
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-purple-200 dark:border-purple-900/50 bg-purple-50/30 dark:bg-purple-950/20 space-y-2">
                      <span className="text-xs font-bold text-purple-900 dark:text-purple-300 block">
                        2. Super Win Tier (🌟)
                      </span>
                      <div>
                        <label className="text-[10px] text-slate-500 block font-medium">Win Chance (%)</label>
                        <input
                          type="number"
                          value={settings.game_prob_mid_pct || '28'}
                          onChange={(e) => {
                            handleChange('game_probability_mode', 'CUSTOM');
                            handleChange('game_prob_mid_pct', e.target.value);
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 block font-medium">Base Multiplier (x)</label>
                        <input
                          type="number"
                          step="0.05"
                          value={settings.game_multi_mid || '1.25'}
                          onChange={(e) => {
                            handleChange('game_probability_mode', 'CUSTOM');
                            handleChange('game_multi_mid', e.target.value);
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-950/20 space-y-2">
                      <span className="text-xs font-bold text-amber-900 dark:text-amber-300 block">
                        3. Mega Jackpot Tier (💥)
                      </span>
                      <div>
                        <label className="text-[10px] text-slate-500 block font-medium">Win Chance (%)</label>
                        <input
                          type="number"
                          value={settings.game_prob_jackpot_pct || '12'}
                          onChange={(e) => {
                            handleChange('game_probability_mode', 'CUSTOM');
                            handleChange('game_prob_jackpot_pct', e.target.value);
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 block font-medium">Base Multiplier (x)</label>
                        <input
                          type="number"
                          step="0.05"
                          value={settings.game_multi_jackpot || '1.85'}
                          onChange={(e) => {
                            handleChange('game_probability_mode', 'CUSTOM');
                            handleChange('game_multi_jackpot', e.target.value);
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Safety Cap */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Maximum Single Reward Payout Cap (INR)
                      </label>
                      <input
                        type="number"
                        value={settings.game_max_daily_cap || '5000'}
                        onChange={(e) => handleChange('game_max_daily_cap', e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                      <span className="text-[11px] text-slate-400 mt-0.5 block">
                        Protects platform liquidity against unexpectedly large plan multiplier spikes.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Bar */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
              >
                {saving ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Settings
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
