'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Swords,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Lock,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Users2,
  Trophy,
  Zap,
  Sparkles,
  Shield,
  Activity,
  Flame,
  ChevronDown,
  ChevronUp,
  Coins,
  BarChart3,
  Gamepad2,
  Radio,
  HelpCircle,
  Check,
  ExternalLink,
  Layers,
  Globe,
  Clock,
  UserCheck,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';

export default function HomePage() {
  const [activeModeTab, setActiveModeTab] = useState<'1v1' | '2v2' | '4v4'>('1v1');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  const tickerAssets = [
    { symbol: 'BTC/USDT', price: '$73,243.71', change: '+8.59%', isUp: true },
    { symbol: 'ETH/USDT', price: '$2,803.08', change: '+6.99%', isUp: true },
    { symbol: 'NVDA', price: '$142.59', change: '+1.70%', isUp: true },
    { symbol: 'SOL/USDT', price: '$168.42', change: '-2.37%', isUp: false },
    { symbol: 'RELIANCE', price: '₹2,694.31', change: '-0.76%', isUp: false },
    { symbol: 'TSLA', price: '$214.28', change: '-2.82%', isUp: false },
    { symbol: 'AAPL', price: '$230.18', change: '-0.78%', isUp: false },
    { symbol: 'MSFT', price: '$436.17', change: '+1.91%', isUp: true },
    { symbol: 'TATAMOTORS', price: '₹914.48', change: '+2.75%', isUp: true },
    { symbol: 'TCS', price: '₹4,055.35', change: '-1.57%', isUp: false },
  ];

  const faqs = [
    {
      q: 'How do CreativeAi Trading Battles work?',
      a: 'Players join a room by depositing identical match stakes (e.g. ₹500 each). Every player receives an equal ₹1,00,000 in virtual capital to pick their basket of stocks and cryptocurrencies. Once the battle begins, live real-time price ticks from Binance, NASDAQ, and BSE determine portfolio returns. When the clock runs out, the player or team with the highest ROI wins the entire prize pool!',
    },
    {
      q: 'Are market prices real and synchronized?',
      a: 'Yes, 100%. All market asset prices stream directly through low-latency WebSockets connected to live institutional data feeds. Every participant trades on identical prices down to the millisecond, ensuring complete fairness.',
    },
    {
      q: 'How do deposits and withdrawals work?',
      a: 'We support instant deposits and payouts via official Stripe card payments, international cards, and Indian UPI rails. Winnings are automatically credited to your wallet upon match completion, and you can withdraw anytime directly to your bank account or card.',
    },
    {
      q: 'Can I create private rooms and invite friends?',
      a: 'Absolutely! You can generate a private room code, choose the match duration (e.g., 5 min blitz, 15 min sprint, or 1 hour rally), set custom stakes, and invite friends directly or share the link via WhatsApp and direct message.',
    },
    {
      q: 'What happens if a match ends in an exact tie?',
      a: 'In the extremely rare event of an identical percentage return down to 4 decimal places, the total prize pool is refunded equally back into each player’s wallet with zero platform fee deduction.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans">
      {/* 1. TOP LIVE TICKER RIBBON */}
      <div className="bg-slate-900 text-white text-[11px] font-mono border-b border-slate-800 py-2 px-4 overflow-hidden relative">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-extrabold text-cyan-400">LIVE FEED</span>
            <span className="text-slate-600 hidden sm:inline">|</span>
            <span className="text-slate-300 hidden sm:inline">2,410+ Traders Online</span>
          </div>

          <div className="flex items-center gap-5 overflow-x-auto no-scrollbar shrink-0 text-slate-300">
            {tickerAssets.slice(0, 5).map((t) => (
              <div key={t.symbol} className="flex items-center gap-1.5 shrink-0">
                <span className="font-bold text-white">{t.symbol}</span>
                <span className="text-slate-400">{t.price}</span>
                <span className={`font-bold ${t.isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {t.change}
                </span>
              </div>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-2 shrink-0 text-[10px] text-amber-300 font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
            <Trophy className="w-3 h-3 text-amber-400" />
            <span>₹48.2L Distributed Today</span>
          </div>
        </div>
      </div>

      {/* 2. MAIN NAVBAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Brand */}
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-2xl overflow-hidden shadow-md bg-white border border-slate-200 p-0.5 flex items-center justify-center">
              <Image
                src="/apple-touch-icon.png"
                alt="CreativeAi Logo"
                width={36}
                height={36}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-slate-900 flex items-center gap-1.5 leading-none">
                CreativeAi
                <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                  Arena
                </span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono tracking-wider font-semibold">
                TRADING ESPORTS
              </span>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 text-xs font-bold text-slate-700">
            <Link
              href="/battles"
              className="px-3.5 py-2 rounded-xl hover:bg-slate-100 hover:text-blue-600 transition-colors flex items-center gap-1.5"
            >
              <Swords className="w-3.5 h-3.5 text-blue-600" />
              <span>Battle Arenas</span>
            </Link>
            <Link
              href="/market"
              className="px-3.5 py-2 rounded-xl hover:bg-slate-100 hover:text-blue-600 transition-colors flex items-center gap-1.5"
            >
              <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Live Markets</span>
            </Link>
            <Link
              href="/rewards"
              className="px-3.5 py-2 rounded-xl hover:bg-slate-100 hover:text-blue-600 transition-colors flex items-center gap-1.5"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Daily Rewards</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </Link>
            <Link
              href="#how-it-works"
              className="px-3.5 py-2 rounded-xl hover:bg-slate-100 hover:text-blue-600 transition-colors"
            >
              How It Works
            </Link>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-blue-600 hover:bg-slate-50 rounded-xl transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-4 sm:px-5 py-2.5 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/20 active:scale-95 transition-all flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Launch Arena</span>
            </Link>
          </div>
        </div>
      </header>

      {/* 3. HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24 bg-gradient-to-b from-blue-50/60 via-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            {/* Live Operational Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold shadow-xs">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
              <span>COMPETITIVE ESPORTS TRADING // 100% FINANCIAL SKILL</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-slate-900 leading-[1.08]">
              Where Wall Street Meets{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700">
                Competitive Esports.
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Deposit identical match stakes, receive equal ₹1,00,000 virtual capital, and battle traders worldwide in live{' '}
              <strong className="text-slate-900 font-extrabold">1v1 duels, 2v2 team clashes, and 4v4 squad wars</strong>. Highest portfolio return sweeps the prize pool!
            </p>

            {/* Dual Hero CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-2">
              <Link
                href="/register"
                className="w-full sm:w-auto px-8 py-3.5 text-sm font-black text-white bg-blue-600 hover:bg-blue-700 rounded-2xl shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2.5 transition-all active:scale-95 group"
              >
                <Swords className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                <span>Enter Battle Arena Now</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                href="/market"
                className="w-full sm:w-auto px-7 py-3.5 text-sm font-bold text-slate-700 bg-white hover:bg-slate-50 rounded-2xl border border-slate-300 shadow-xs flex items-center justify-center gap-2 transition-colors"
              >
                <BarChart3 className="w-4 h-4 text-blue-600" />
                <span>Explore Live Markets</span>
              </Link>
            </div>

            {/* Platform Credibility Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 pt-8 text-left">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <span className="text-[10px] uppercase font-bold text-slate-500 block tracking-wider">Total Prize Pools</span>
                <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono">₹2.48 Cr+</span>
                <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">● 100% Instant Payout</span>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <span className="text-[10px] uppercase font-bold text-slate-500 block tracking-wider">Active Traders</span>
                <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono">18,500+</span>
                <span className="text-[10px] text-blue-600 font-bold block mt-0.5">Global Competitors</span>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <span className="text-[10px] uppercase font-bold text-slate-500 block tracking-wider">Tick Latency</span>
                <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono">&lt; 80ms</span>
                <span className="text-[10px] text-indigo-600 font-bold block mt-0.5">Sub-second WebSockets</span>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <span className="text-[10px] uppercase font-bold text-slate-500 block tracking-wider">Fair Settlement</span>
                <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono">Provably Fair</span>
                <span className="text-[10px] text-purple-600 font-bold block mt-0.5">Deterministic Hashes</span>
              </div>
            </div>
          </div>

          {/* 4. HERO VISUAL: LIVE BATTLE SIMULATION TERMINAL IN CRISP LIGHT FINTECH STYLE */}
          <div className="mt-12 max-w-4xl mx-auto rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-8 shadow-xl shadow-slate-200/50 text-slate-900 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span className="font-mono font-bold text-xs text-blue-600">MATCH ROOM #CB-9824</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  1v1 DUEL BLITZ
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs text-slate-500">
                <span>
                  <strong className="text-slate-400 font-sans font-medium">PRIZE POOL:</strong>{' '}
                  <span className="text-slate-900 font-black text-sm">₹2,000</span>
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-rose-600 font-bold flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>03:42 LEFT</span>
                </span>
              </div>
            </div>

            {/* Duelists Head-to-Head Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-5">
              {/* Player 1 */}
              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
                      ⚡
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-slate-900">@arjun_sharma</span>
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                          👑 LEADER
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500">Rank #1 • 142 Victories</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block font-mono">PORTFOLIO ROI</span>
                    <span className="text-lg font-black font-mono text-emerald-600">+14.82%</span>
                  </div>
                </div>

                {/* Asset Basket Tags */}
                <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">BTC +8.59%</span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">NVDA +3.20%</span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">SOL +5.14%</span>
                </div>
              </div>

              {/* Player 2 */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
                      📈
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-slate-900">@priya_patel</span>
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">
                          CHALLENGER
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500">Rank #4 • 88 Victories</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block font-mono">PORTFOLIO ROI</span>
                    <span className="text-lg font-black font-mono text-blue-600">+11.35%</span>
                  </div>
                </div>

                {/* Asset Basket Tags */}
                <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">ETH +6.99%</span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">AAPL -0.78%</span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">TSLA +1.10%</span>
                </div>
              </div>
            </div>

            {/* Live Tug-Of-War Progress Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-emerald-600 font-bold">@arjun_sharma (Leading by +3.47%)</span>
                <span className="text-blue-600 font-bold">@priya_patel</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden flex border border-slate-200">
                <div className="h-full bg-emerald-500 w-[57%] transition-all duration-500" />
                <div className="h-full bg-blue-600 w-[43%] transition-all duration-500" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS (TACTICAL 4-STEP BLUEPRINT) */}
      <section id="how-it-works" className="py-20 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="text-xs uppercase font-extrabold tracking-widest text-blue-600">
              TACTICAL ENGINE ARCHITECTURE
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              How Live Trading Battles Work
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              No complex options Greeks or margin calls. Pure market conviction, identical virtual starting capital, and transparent real-time settlement.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Select Arena & Stakes',
                desc: 'Pick your match format from 1v1 Duel, 2v2 Squad Clash, or 4v4 War. Deposit identical stakes from ₹100 to ₹10,000.',
                icon: Coins,
                badge: 'Instant Matchmaking',
              },
              {
                step: '02',
                title: 'Build Asset Basket',
                desc: 'Allocate your ₹1,00,000 equal virtual capital into 3-5 assets across Bitcoin, Nvidia, Reliance, Apple, and Solana.',
                icon: Layers,
                badge: 'Equal Capital',
              },
              {
                step: '03',
                title: 'Real-Time Combat',
                desc: 'Watch the live ticker move via WebSockets. Your portfolio PnL updates every millisecond on the match leaderboard.',
                icon: Swords,
                badge: 'Live Streaming',
              },
              {
                step: '04',
                title: 'Instant Winner Payout',
                desc: 'Highest percentage profit takes the prize pool! Winnings are credited immediately into your wallet for instant withdrawal.',
                icon: Trophy,
                badge: 'Instant Bank Transfer',
              },
            ].map((s) => (
              <div
                key={s.step}
                className="p-6 rounded-3xl bg-slate-50 border border-slate-200 shadow-xs space-y-4 hover:border-blue-500/50 hover:shadow-md transition-all duration-300"
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-black font-mono text-blue-600">
                    {s.step}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                    <s.icon className="w-5 h-5" />
                  </div>
                </div>
                <h3 className="text-base font-bold text-slate-900">{s.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
                <div className="pt-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">
                    {s.badge}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. GAME MODES ARENA SHOWCASE */}
      <section className="py-20 bg-slate-50/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs uppercase font-extrabold tracking-widest text-blue-600">
                MATCH FORMATS
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Choose Your Battle Intensity
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-xl">
                Whether you prefer quick 5-minute 1v1 duels or coordinated 8-player squad rallies, CreativeAi has the arena for you.
              </p>
            </div>

            <div className="p-1 rounded-2xl bg-white border border-slate-200 shadow-xs flex gap-1 self-start">
              {(['1v1', '2v2', '4v4'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setActiveModeTab(m)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeModeTab === m
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m === '1v1' ? '1v1 Duel' : m === '2v2' ? '2v2 Team Clash' : '4v4 Squad War'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1v1 Card */}
            <div
              className={`p-6 sm:p-8 rounded-3xl bg-white border transition-all duration-300 space-y-6 ${
                activeModeTab === '1v1'
                  ? 'border-blue-500 shadow-lg shadow-blue-500/10 ring-2 ring-blue-500/20'
                  : 'border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xl border border-blue-200">
                  ⚡
                </div>
                <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  2 Players • High Speed
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-black text-slate-900">1v1 Blitz Duel</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Head-to-head tactical combat. Match against a friend or random trader. Highest single portfolio ROI sweeps the entire match bounty.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Match Stakes:</span>
                  <span className="text-slate-900 font-bold">₹500 / player</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Virtual Capital:</span>
                  <span className="text-slate-900 font-bold">₹1,00,000</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200">
                  <span className="text-emerald-700 font-sans font-bold">Winner Take All:</span>
                  <span className="text-emerald-600 font-bold text-sm">₹950 Prize</span>
                </div>
              </div>

              <Link
                href="/battles"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all active:scale-95"
              >
                <span>Find 1v1 Match</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* 2v2 Card */}
            <div
              className={`p-6 sm:p-8 rounded-3xl bg-white border transition-all duration-300 space-y-6 ${
                activeModeTab === '2v2'
                  ? 'border-indigo-500 shadow-lg shadow-indigo-500/10 ring-2 ring-indigo-500/20'
                  : 'border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xl border border-indigo-200">
                  🔥
                </div>
                <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  4 Players • Team Strategy
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-black text-slate-900">2v2 Squad Clash</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Duo warfare. Team Alpha vs Team Beta. Partner up, diversify across crypto and equities, and combine returns to defeat the rival duo.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Match Stakes:</span>
                  <span className="text-slate-900 font-bold">₹1,000 / player</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Team Capital:</span>
                  <span className="text-slate-900 font-bold">₹2,00,000 Total</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200">
                  <span className="text-indigo-700 font-sans font-bold">Winning Team Split:</span>
                  <span className="text-indigo-600 font-bold text-sm">₹3,800 Prize</span>
                </div>
              </div>

              <Link
                href="/battles"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-500/20 transition-all active:scale-95"
              >
                <span>Join 2v2 Squad</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* 4v4 Card */}
            <div
              className={`p-6 sm:p-8 rounded-3xl bg-white border transition-all duration-300 space-y-6 ${
                activeModeTab === '4v4'
                  ? 'border-purple-500 shadow-lg shadow-purple-500/10 ring-2 ring-purple-500/20'
                  : 'border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-xl border border-purple-200">
                  🏆
                </div>
                <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                  8 Players • Mega Tourney
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-black text-slate-900">4v4 Guild War</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Full guild brawl with massive stakes. Coordinate asset allocations with 3 teammates across international blue chips and altcoins.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Match Stakes:</span>
                  <span className="text-slate-900 font-bold">₹2,500 / player</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Guild Capital:</span>
                  <span className="text-slate-900 font-bold">₹4,00,000 Total</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200">
                  <span className="text-purple-700 font-sans font-bold">Guild Mega Pool:</span>
                  <span className="text-purple-600 font-bold text-sm">₹19,000 Prize</span>
                </div>
              </div>

              <Link
                href="/battles"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-500/20 transition-all active:scale-95"
              >
                <span>Enter 4v4 Arena</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. INSTITUTIONAL PLATFORM HIGHLIGHTS */}
      <section className="py-20 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="text-xs uppercase font-extrabold tracking-widest text-blue-600">
              ENGINEERED FOR ELITE EXECUTION
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Institutional-Grade Platform Infrastructure
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Built on battle-tested distributed architecture ensuring sub-second socket latency, tamper-proof audit trails, and instant settlement.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-7 rounded-3xl bg-slate-50 border border-slate-200 space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <Radio className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Ultra Low-Latency Sockets
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Bi-directional WebSocket streaming pipeline pushing price ticks from global stock and crypto liquidity pools directly to your browser with zero refresh.
              </p>
            </div>

            <div className="p-7 rounded-3xl bg-slate-50 border border-slate-200 space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Provably Fair Price Settlement
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Matches are settled purely against verified institutional exchange rates. Every participant begins with identical starting capital and timestamped portfolio snapshots.
              </p>
            </div>

            <div className="p-7 rounded-3xl bg-slate-50 border border-slate-200 space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CreditCard className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Stripe & UPI Instant Rails
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Integrated with Stripe hosted checkout and fast Indian UPI payment rails. Deposit stakes effortlessly and withdraw your match bounty in minutes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. TOP TRADERS LEADERBOARD PREVIEW */}
      <section className="py-20 bg-slate-50/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs uppercase font-extrabold tracking-widest text-blue-600">
                HALL OF FAME
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                Top Battle Champions This Week
              </h2>
            </div>
            <Link
              href="/battles"
              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
            >
              <span>View Live Match Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                rank: '🥇 Rank #1',
                username: '@arjun_sharma',
                name: 'Arjun Sharma',
                wins: '142 Wins',
                earnings: '₹3,84,500',
                color: 'bg-amber-100 text-amber-900 border-amber-300',
              },
              {
                rank: '🥈 Rank #2',
                username: '@sneha_roy',
                name: 'Sneha Roy',
                wins: '98 Wins',
                earnings: '₹2,12,000',
                color: 'bg-slate-100 text-slate-800 border-slate-300',
              },
              {
                rank: '🥉 Rank #3',
                username: '@karan_mehra',
                name: 'Karan Mehra',
                wins: '85 Wins',
                earnings: '₹1,78,000',
                color: 'bg-orange-100 text-orange-900 border-orange-300',
              },
            ].map((p) => (
              <div
                key={p.username}
                className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4 hover:border-blue-500/50 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-black px-2.5 py-1 rounded-lg border ${p.color}`}>
                    {p.rank}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">{p.wins}</span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white font-black flex items-center justify-center text-sm shadow-xs">
                    {p.name.charAt(0)}
                  </div>
                  <div>
                    <span className="font-black text-sm text-slate-900 block">
                      {p.name}
                    </span>
                    <span className="text-xs text-blue-600 font-mono font-bold block">
                      {p.username}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                  <span className="text-slate-500">Total Bounties Won:</span>
                  <span className="font-black font-mono text-emerald-600 text-sm">{p.earnings}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQ ACCORDION */}
      <section className="py-20 bg-white border-t border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center space-y-3">
            <span className="text-xs uppercase font-extrabold tracking-widest text-blue-600">
              FREQUENTLY ASKED QUESTIONS
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Everything You Need to Know
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-slate-50 border border-slate-200 overflow-hidden transition-all shadow-xs"
                >
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-bold text-sm text-slate-900 select-none"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-blue-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-5 text-xs text-slate-600 leading-relaxed border-t border-slate-200 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. CALL TO ACTION BANNER */}
      <section className="py-20 bg-blue-600 text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 text-white text-xs font-bold border border-white/20">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>JOIN 18,500+ TRADERS WORLDWIDE</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white max-w-2xl mx-auto">
            Ready to Prove Your Market Alpha?
          </h2>

          <p className="text-xs sm:text-sm text-blue-100 max-w-xl mx-auto leading-relaxed">
            Create your account in under 60 seconds with your custom username and email. Experience competitive trading esports today.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
            <Link
              href="/register"
              className="w-full sm:w-auto px-8 py-3.5 text-sm font-black text-blue-600 bg-white hover:bg-slate-50 rounded-2xl shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <span>Get Started Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto px-7 py-3.5 text-sm font-bold text-white bg-blue-700/60 hover:bg-blue-700 rounded-2xl border border-blue-400/40 transition-colors flex items-center justify-center"
            >
              <span>Sign In to Existing Account</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 11. FOOTER */}
      <footer className="bg-white border-t border-slate-200 py-12 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-slate-100">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl overflow-hidden shadow-xs bg-white p-0.5 border border-slate-200 flex items-center justify-center">
                <Image
                  src="/apple-touch-icon.png"
                  alt="CreativeAi Logo"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <span className="text-base font-black tracking-tight text-slate-900">
                  CreativeAi Arena
                </span>
                <span className="text-[10px] text-slate-500 block font-mono">
                  Real-Time Esports Trading Protocol
                </span>
              </div>
            </Link>

            <div className="flex items-center gap-6 text-slate-600 font-medium">
              <Link href="/battles" className="hover:text-blue-600">Battles</Link>
              <Link href="/market" className="hover:text-blue-600">Markets</Link>
              <Link href="/rewards" className="hover:text-blue-600">Daily Rewards</Link>
              <Link href="/legal/terms" className="hover:text-blue-600">Terms of Play</Link>
              <Link href="/legal/privacy" className="hover:text-blue-600">Privacy</Link>
              <Link href="/support" className="hover:text-blue-600">Support</Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500 text-[11px]">
            <p>© {new Date().getFullYear()} CreativeAi Arena. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-emerald-600 font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                All Systems Operational
              </span>
              <Link href="/admin/login" className="hover:text-slate-800 text-slate-500">
                Staff Portal
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
