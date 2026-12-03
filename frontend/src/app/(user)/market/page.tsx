'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  TrendingDown,
  Star,
  Search,
  Swords,
  Flame,
  Sparkles,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  BarChart2,
  BarChart3,
  Activity,
  Layers,
  Maximize2,
  Minimize2,
  Zap,
  Cpu,
  Radio,
  Sliders,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { formatINR } from '@/lib/utils';
import { getSocket } from '@/lib/socket';

function getTradingViewSymbol(rawSymbol: string): string {
  const sym = String(rawSymbol || '').toUpperCase().replace('/', '');
  if (sym.endsWith('USDT') || ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE'].includes(sym)) {
    return `BINANCE:${sym.endsWith('USDT') ? sym : sym + 'USDT'}`;
  }
  if (['NVDA', 'TSLA', 'AAPL', 'MSFT', 'AMZN', 'GOOGL', 'META'].includes(sym)) {
    return `NASDAQ:${sym}`;
  }
  if (['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'TATAMOTORS'].includes(sym)) {
    return `BSE:${sym}`;
  }
  return sym;
}

// Mini Sparkline SVG for Table & Mobile Cards
function MiniSparkline({
  changePercent,
  symbol,
}: {
  changePercent: number;
  symbol: string;
}) {
  const safeSym = String(symbol || 'DEFAULT');
  const isUp = changePercent >= 0;
  const seed = safeSym.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const mid1 = isUp ? 22 + (seed % 6) : 10 + (seed % 6);
  const mid2 = isUp ? 14 - (seed % 5) : 24 + (seed % 5);
  const mid3 = isUp ? 8 - (seed % 4) : 30 + (seed % 4);
  const endY = isUp ? 4 : 34;
  const startY = isUp ? 32 : 8;

  const pathD = `M 0,${startY} C 25,${mid1} 50,${mid2} 75,${mid3} 100,${endY}`;
  const areaD = `${pathD} L 100,40 L 0,40 Z`;
  const strokeColor = isUp ? '#10B981' : '#F43F5E';
  const gradId = `spark-${safeSym.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg className="w-20 sm:w-24 h-8 overflow-visible select-none shrink-0" viewBox="0 0 100 40">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity={0.3} />
          <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradId})`} />
      <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
      <circle cx="100" cy={endY} r="2.5" fill={strokeColor} className="animate-pulse" />
    </svg>
  );
}

export default function MarketAndWatchlistPage() {
  const [assets, setAssets] = useState<any[]>([]);
  const [watchlistSymbols, setWatchlistSymbols] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'WATCHLIST' | 'ALL' | 'CRYPTO' | 'STOCKS'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Fancy Chart Terminal State
  const [selectedAssetSymbol, setSelectedAssetSymbol] = useState('BTC/USDT');
  const [chartEngine, setChartEngine] = useState<'NEON' | 'TRADINGVIEW'>('NEON');
  const [interval, setIntervalTime] = useState<'1' | '5' | '15' | '60' | 'D'>('5');
  const [chartStyle, setChartStyle] = useState<'1' | '3' | '2'>('1'); // 1 = Candles, 3 = Area Wave, 2 = Line
  const [chartCollapsed, setChartCollapsed] = useState(false);
  const [chartFullscreen, setChartFullscreen] = useState(false);

  const [priceFlash, setPriceFlash] = useState<Record<string, 'up' | 'down'>>({});
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function loadData() {
    try {
      const [resMarket, resWatch] = await Promise.all([
        fetch('/api/market'),
        fetch('/api/watchlist'),
      ]);
      const mJson = await resMarket.json();
      const wJson = await resWatch.json();

      if (mJson.success) setAssets(mJson.data || []);
      if (wJson.success && Array.isArray(wJson.data)) {
        setWatchlistSymbols(new Set(wJson.data.map((item: any) => item.symbol)));
      }
    } catch (err) {
      console.error('Failed to load market assets', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();

    // Listen to real-time price ticks via Socket.IO
    const socket = getSocket();
    socket.on('market:tick', (updatedAssets: any[]) => {
      setAssets((prev) => {
        const flashes: Record<string, 'up' | 'down'> = {};
        const map = new Map(prev.map((a) => [a.symbol, a]));

        updatedAssets.forEach((item) => {
          const old = map.get(item.symbol);
          if (old && old.currentPrice !== item.currentPrice) {
            flashes[item.symbol] = item.currentPrice > old.currentPrice ? 'up' : 'down';
          }
          map.set(item.symbol, item);
        });

        if (Object.keys(flashes).length > 0) {
          setPriceFlash(flashes);
          setTimeout(() => setPriceFlash({}), 800);
        }

        return Array.from(map.values());
      });
    });

    return () => {
      socket.off('market:tick');
    };
  }, []);

  async function toggleWatchlist(asset: any) {
    try {
      const res = await fetch('/api/watchlist/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: asset.symbol,
          name: asset.name,
          assetType: asset.type,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setWatchlistSymbols((prev) => {
          const next = new Set(prev);
          if (next.has(asset.symbol)) {
            next.delete(asset.symbol);
          } else {
            next.add(asset.symbol);
          }
          return next;
        });
      }
    } catch (err) {
      console.error('Failed to toggle watchlist', err);
    }
  }

  const handleSelectAssetForChart = (symbol: string) => {
    setSelectedAssetSymbol(symbol);
    setChartCollapsed(false);
    setTimeout(() => {
      chartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  };

  const formatPrice = (asset: any) => {
    const isUSD =
      asset.type === 'CRYPTO' ||
      ['AAPL', 'NVDA', 'TSLA', 'MSFT', 'AMZN', 'GOOGL'].some((s) =>
        asset.symbol.startsWith(s)
      );
    const val = Number(asset.currentPrice);
    return isUSD
      ? `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Find currently active chart asset details
  const activeAsset =
    assets.find((a) => a.symbol === selectedAssetSymbol) ||
    assets[0] || {
      symbol: 'BTC/USDT',
      name: 'Bitcoin',
      type: 'CRYPTO',
      basePrice: 67450,
      currentPrice: 73243.71,
      changePercent: 8.59,
      high24h: 73844.19,
      low24h: 65200,
      volume: '$28.4B',
      category: 'Layer 1',
    };

  const tvSymbol = getTradingViewSymbol(activeAsset.symbol);
  const isUp = (activeAsset.changePercent ?? 0) >= 0;

  // Sentiment depth ratio (Simulated live order book pressure)
  const buyerPercent = Math.min(
    88,
    Math.max(25, Math.round(52 + (activeAsset.changePercent ?? 0) * 3.2))
  );
  const sellerPercent = 100 - buyerPercent;

  // AI Signal Engine
  const aiSignal = isUp
    ? (activeAsset.changePercent ?? 0) > 4
      ? { text: 'STRONG BUY • HIGH ACCELERATION', score: 91, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' }
      : { text: 'BULLISH TREND • ACCUMULATE', score: 76, color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30' }
    : (activeAsset.changePercent ?? 0) < -4
    ? { text: 'OVERSOLD • REVERSAL ZONE', score: 43, color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' }
    : { text: 'CONSOLIDATION • BREAKOUT PENDING', score: 58, color: 'text-slate-300 bg-slate-800/80 border-slate-700' };

  // Realistic Intraday Data Points for Neon Wave Engine
  const neonWaveData = useMemo(() => {
    const cur = Number(activeAsset.currentPrice) || 100;
    const base = Number(activeAsset.basePrice) || cur * 0.98;
    const high = Number(activeAsset.high24h) || cur * 1.02;
    const low = Number(activeAsset.low24h) || cur * 0.96;

    const count = 24;
    const points = [];
    const step = (cur - base) / count;

    for (let i = 0; i < count; i++) {
      const progress = i / (count - 1);
      // Realistic smooth wave noise with high/low bounds
      const noise =
        Math.sin(i * 0.7) * (high - low) * 0.18 +
        Math.cos(i * 1.3) * (high - low) * 0.08;
      let price = base + step * i + noise;

      if (i === count - 1) price = cur; // Last point is exact real-time current price
      if (price > high) price = high;
      if (price < low) price = low;

      const hour = (i + 1).toString().padStart(2, '0');
      points.push({
        time: `${hour}:00`,
        price: Number(price.toFixed(2)),
        volume: Math.round(1200 + Math.random() * 8500),
      });
    }
    return points;
  }, [activeAsset.symbol, activeAsset.currentPrice, activeAsset.basePrice]);

  // Filter assets
  const filteredAssets = assets.filter((a) => {
    if (activeTab === 'WATCHLIST' && !watchlistSymbols.has(a.symbol)) return false;
    if (activeTab === 'CRYPTO' && a.type !== 'CRYPTO') return false;
    if (activeTab === 'STOCKS' && a.type !== 'STOCK') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        a.symbol.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        (a.category && a.category.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-24">
      {/* 1. Header Banner */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 p-4 sm:p-7 text-white border border-blue-500/30 shadow-lg shadow-blue-500/10 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
        <div className="space-y-1.5 sm:space-y-2">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/20 border border-white/30 text-white text-[11px] font-bold backdrop-blur-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            Live Market Feed
          </div>
          <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight">
            Markets & Watchlist
          </h1>
          <p className="text-xs text-blue-100 max-w-xl leading-relaxed">
            Streaming prices for US stocks, Indian blue chips & cryptocurrencies. Star your favorites for real-time battle portfolio picks.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/battles"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-slate-50 text-blue-600 font-bold text-xs shadow-md shadow-blue-900/10 active:scale-95 transition-all"
          >
            <Swords className="w-4 h-4 text-blue-600" />
            <span>Battles Arena</span>
          </Link>
        </div>
      </div>

      {/* 2. THEME-MATCHED FANCY PRO TRADING TERMINAL CHART */}
      <div
        ref={chartRef}
        className={`rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 p-3.5 sm:p-6 shadow-md shadow-slate-200/50 relative overflow-hidden transition-all duration-300 ${
          chartFullscreen ? 'fixed inset-2 z-50 overflow-y-auto' : ''
        }`}
      >
        <div className="relative z-10 space-y-4">
          {/* Top Terminal HUD Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            {/* Asset Identity & Realtime Live Price */}
            <div className="flex items-center justify-between lg:justify-start gap-3 sm:gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-lg font-black shadow-xs shrink-0 text-blue-600">
                  {activeAsset.type === 'CRYPTO' ? '⚡' : '📈'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-lg sm:text-xl text-slate-900 tracking-tight">
                      {activeAsset.symbol}
                    </span>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                      {activeAsset.type}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 block truncate">
                    {activeAsset.name} • {activeAsset.category}
                  </span>
                </div>
              </div>

              {/* Live Ticker Price */}
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black font-mono text-slate-900 tracking-tight">
                  {formatPrice(activeAsset)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-black px-2.5 py-1 rounded-xl border ${
                    isUp
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {isUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                  <span>
                    {isUp ? '+' : ''}
                    {activeAsset.changePercent}%
                  </span>
                </span>
              </div>
            </div>

            {/* Terminal Controls: Dual Mode Toggle + Fullscreen + Minimize */}
            <div className="flex items-center justify-between lg:justify-end gap-2 flex-wrap">
              {/* Engine Switcher: Neon Wave vs TradingView */}
              <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-100 border border-slate-200 shadow-inner">
                <button
                  onClick={() => setChartEngine('NEON')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                    chartEngine === 'NEON'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Real-time Wave</span>
                </button>
                <button
                  onClick={() => setChartEngine('TRADINGVIEW')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                    chartEngine === 'TRADINGVIEW'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>TradingView Pro</span>
                </button>
              </div>

              {/* Timeframes */}
              <div className="flex items-center gap-0.5 sm:gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
                {(['1', '5', '15', '60', 'D'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setIntervalTime(t)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-extrabold transition-all ${
                      interval === t
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t === '60' ? '1H' : t === 'D' ? '1D' : `${t}m`}
                  </button>
                ))}
              </div>

              {/* Collapse/Expand and Fullscreen Controls */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setChartFullscreen(!chartFullscreen)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
                  title={chartFullscreen ? 'Exit Fullscreen' : 'Fullscreen Terminal'}
                >
                  {chartFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => setChartCollapsed(!chartCollapsed)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
                  title={chartCollapsed ? 'Expand Chart' : 'Minimize Chart'}
                >
                  {chartCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {!chartCollapsed && (
            <>
              {/* Secondary Metrics HUD & AI Signal & Sentiment Ratio */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs bg-slate-50 p-3 rounded-2xl border border-slate-200">
                {/* 24h Stats */}
                <div className="flex items-center gap-3 sm:gap-5 font-mono text-[11px] text-slate-700 flex-wrap">
                  <div>
                    <span className="text-slate-500 font-sans text-[10px] block font-bold uppercase">24h High</span>
                    <span className="font-bold text-slate-900">{activeAsset.high24h}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-sans text-[10px] block font-bold uppercase">24h Low</span>
                    <span className="font-bold text-slate-900">{activeAsset.low24h}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-sans text-[10px] block font-bold uppercase">Volume</span>
                    <span className="font-bold text-slate-900">{activeAsset.volume}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-sans text-[10px] block font-bold uppercase">Base Price</span>
                    <span className="font-bold text-slate-600">{activeAsset.basePrice}</span>
                  </div>
                </div>

                {/* AI Signal Badge & Sentiment Orderbook Pressure */}
                <div className="flex items-center gap-3 flex-wrap justify-between md:justify-end">
                  {/* Orderbook Sentiment Bar */}
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    <span className="text-emerald-700 font-bold">B: {buyerPercent}%</span>
                    <div className="w-20 sm:w-28 h-2 rounded-full bg-slate-200 overflow-hidden flex border border-slate-300">
                      <div
                        style={{ width: `${buyerPercent}%` }}
                        className="h-full bg-emerald-500"
                      />
                      <div
                        style={{ width: `${sellerPercent}%` }}
                        className="h-full bg-rose-500"
                      />
                    </div>
                    <span className="text-rose-700 font-bold">{sellerPercent}% :S</span>
                  </div>

                  {/* AI Signal Pill */}
                  <div className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 ${aiSignal.color}`}>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="font-mono font-black">{aiSignal.score}</span>
                    <span>{aiSignal.text}</span>
                  </div>
                </div>
              </div>

              {/* Quick Asset Selector Strip */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {[
                  { sym: 'BTC/USDT', icon: '⚡' },
                  { sym: 'ETH/USDT', icon: '⚡' },
                  { sym: 'SOL/USDT', icon: '⚡' },
                  { sym: 'BNB/USDT', icon: '⚡' },
                  { sym: 'XRP/USDT', icon: '⚡' },
                  { sym: 'NVDA', icon: '📈' },
                  { sym: 'TSLA', icon: '📈' },
                  { sym: 'AAPL', icon: '📈' },
                  { sym: 'MSFT', icon: '📈' },
                  { sym: 'RELIANCE', icon: '📈' },
                  { sym: 'TCS', icon: '📈' },
                  { sym: 'TATAMOTORS', icon: '📈' },
                ].map((item) => {
                  const isSelected = selectedAssetSymbol === item.sym;
                  const itemAsset = assets.find((a) => a.symbol === item.sym);
                  const itemChange = itemAsset?.changePercent ?? 0;
                  const itemIsUp = itemChange >= 0;

                  return (
                    <button
                      key={item.sym}
                      onClick={() => setSelectedAssetSymbol(item.sym)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-xs ring-1 ring-blue-500'
                          : 'bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      <span className="text-xs">{item.icon}</span>
                      <span>{item.sym}</span>
                      {itemAsset && (
                        <span
                          className={`text-[10px] font-mono px-1 py-0.2 rounded font-extrabold ${
                            itemIsUp ? 'text-emerald-700 bg-emerald-100' : 'text-rose-700 bg-rose-100'
                          }`}
                        >
                          {itemIsUp ? '+' : ''}
                          {itemChange}%
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Main Chart Canvas: Mode 1 (Real-time Wave) vs Mode 2 (TradingView Pro) */}
              {chartEngine === 'NEON' ? (
                <div className="h-72 sm:h-96 md:h-[460px] w-full rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-slate-50/50 p-2 sm:p-4 relative">
                  {/* Subtle Grid Coordinates overlay */}
                  <div className="absolute top-3 left-4 text-[10px] font-mono text-slate-400 flex items-center gap-2 pointer-events-none z-10">
                    <Radio className="w-3 h-3 text-blue-600 animate-pulse" />
                    <span>CREATIVEAI ENGINE // REALTIME STREAM</span>
                  </div>

                  {mounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={neonWaveData} margin={{ top: 25, right: 10, left: 10, bottom: 5 }}>
                        <defs>
                          <linearGradient id="neonGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop
                              offset="0%"
                              stopColor={isUp ? '#059669' : '#DC2626'}
                              stopOpacity={0.25}
                            />
                            <stop
                              offset="100%"
                              stopColor={isUp ? '#059669' : '#DC2626'}
                              stopOpacity={0.0}
                            />
                          </linearGradient>
                        </defs>
                        <XAxis
                          dataKey="time"
                          stroke="#94A3B8"
                          fontSize={10}
                          tickLine={false}
                          fontFamily="monospace"
                        />
                        <YAxis
                          domain={['auto', 'auto']}
                          stroke="#94A3B8"
                          fontSize={10}
                          tickLine={false}
                          fontFamily="monospace"
                          orientation="right"
                          tickFormatter={(v) => `$${v}`}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const d = payload[0].payload;
                              return (
                                <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-xl text-xs font-mono space-y-1">
                                  <div className="text-slate-500 text-[10px] font-sans font-bold flex items-center justify-between gap-4">
                                    <span>Time: {d.time}</span>
                                    <span className="text-blue-600 font-bold">Live Tick</span>
                                  </div>
                                  <div className="text-base font-black text-slate-900">
                                    ${d.price?.toLocaleString()}
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    Volume: {d.volume?.toLocaleString()} shares/coins
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="price"
                          stroke={isUp ? '#059669' : '#DC2626'}
                          strokeWidth={2.5}
                          fill="url(#neonGradient)"
                          activeDot={{
                            r: 5,
                            fill: isUp ? '#059669' : '#DC2626',
                            stroke: '#FFFFFF',
                            strokeWidth: 2,
                          }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-slate-400">
                      Loading chart telemetry...
                    </div>
                  )}
                </div>
              ) : (
                /* Mode 2: TradingView Pro Canvas */
                <div className="h-72 sm:h-96 md:h-[460px] w-full rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-white">
                  <iframe
                    key={`${tvSymbol}-${interval}-${chartStyle}`}
                    title="TradingView Pro Canvas"
                    src={`https://s.tradingview.com/widgetembed/?frameElementId=tv_pro_market&symbol=${tvSymbol}&interval=${interval}&hidesidetoolbar=0&symboledit=1&saveimage=1&toolbarbg=ffffff&studies=[%22MASimple@tv-basicstudies%22,%22RSI@tv-basicstudies%22]&theme=light&style=${chartStyle}&timezone=Asia%2FKolkata&withdateranges=1`}
                    className="w-full h-full border-0"
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 3. Search and Tabs Bar */}
      <div className="space-y-3">
        {/* Search Input */}
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search Bitcoin, Nvidia, Reliance, Apple, etc..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs sm:text-sm text-slate-900 outline-none focus:border-blue-500 shadow-xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700"
            >
              ✕
            </button>
          )}
        </div>

        {/* Modern Full-Width Segmented Tab Bar (No side scrolling) */}
        <div className="p-1 rounded-2xl bg-slate-100 border border-slate-200 grid grid-cols-4 gap-1 shadow-inner">
          {[
            { id: 'ALL', labelShort: 'All', labelLong: 'All Markets', icon: '🔥', count: assets.length },
            { id: 'WATCHLIST', labelShort: 'Watch', labelLong: 'Watchlist', icon: '⭐', count: watchlistSymbols.size },
            { id: 'CRYPTO', labelShort: 'Crypto', labelLong: 'Crypto', icon: '⚡', count: assets.filter((a) => a.type === 'CRYPTO').length },
            { id: 'STOCKS', labelShort: 'Stocks', labelLong: 'Stocks', icon: '📈', count: assets.filter((a) => a.type === 'STOCK').length },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-2 px-1 sm:px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 sm:gap-1.5 select-none active:scale-95 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs ring-1 ring-blue-500/50'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <span className="text-xs shrink-0">{tab.icon}</span>
                <span className="sm:hidden text-[11px] truncate">{tab.labelShort}</span>
                <span className="hidden sm:inline truncate">{tab.labelLong}</span>
                <span
                  className={`text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.2 rounded-full font-mono shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. ASSETS LIST - MOBILE CARD VIEW (< md) with MINI SPARKLINES */}
      <div className="block md:hidden space-y-2.5">
        {loading ? (
          <div className="space-y-2.5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-24 bg-slate-200 dark:bg-slate-800/80 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
            <Star className="w-8 h-8 text-slate-300 mx-auto" />
            <h4 className="font-bold text-slate-700 text-sm">No matching assets</h4>
            <p className="text-xs text-slate-500">
              {activeTab === 'WATCHLIST'
                ? 'Your watchlist is empty! Tap the star icon on any asset to add it here.'
                : 'No assets matched your search query.'}
            </p>
          </div>
        ) : (
          filteredAssets.map((asset) => {
            const isStarred = watchlistSymbols.has(asset.symbol);
            const isUpAsset = asset.changePercent >= 0;
            const flash = priceFlash[asset.symbol];
            const isSelected = selectedAssetSymbol === asset.symbol;

            return (
              <div
                key={asset.symbol}
                className={`p-3.5 rounded-2xl bg-white border shadow-xs space-y-2.5 transition-all active:scale-[0.99] ${
                  isSelected
                    ? 'border-blue-500 ring-2 ring-blue-500/20'
                    : 'border-slate-200'
                }`}
              >
                {/* Top Row: Icon + Symbol/Name and Live Price/Badge */}
                <div className="flex items-center justify-between gap-2">
                  {/* Left: Star + Icon + Name */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      onClick={() => toggleWatchlist(asset)}
                      className="p-1.5 -ml-1 rounded-lg text-slate-400 hover:text-amber-500 active:scale-125 transition-transform shrink-0"
                      title={isStarred ? 'Remove from Watchlist' : 'Add to Watchlist'}
                      aria-label="Toggle Watchlist"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          isStarred ? 'fill-amber-400 text-amber-500 drop-shadow-xs' : 'text-slate-300'
                        }`}
                      />
                    </button>

                    <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-sm shrink-0 shadow-inner">
                      {asset.type === 'CRYPTO' ? '⚡' : '📈'}
                    </div>

                    <div className="min-w-0">
                      <span className="font-black text-sm text-slate-900 block truncate leading-tight">
                        {asset.symbol}
                      </span>
                      <span className="text-[11px] text-slate-500 block truncate">
                        {asset.name}
                      </span>
                    </div>
                  </div>

                  {/* Right: Live Price & 24h Change Pill */}
                  <div className="text-right shrink-0">
                    <div
                      className={`font-mono font-black text-sm sm:text-base transition-all duration-300 ${
                        flash === 'up'
                          ? 'text-emerald-700 bg-emerald-100 px-1 rounded'
                          : flash === 'down'
                          ? 'text-rose-700 bg-rose-100 px-1 rounded'
                          : 'text-slate-900'
                      }`}
                    >
                      {formatPrice(asset)}
                    </div>
                    <div className="flex items-center justify-end gap-1 mt-0.5">
                      <span
                        className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${
                          isUpAsset
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {isUpAsset ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        <span>
                          {isUpAsset ? '+' : ''}
                          {asset.changePercent}%
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Middle Row: Mini Sparkline Trend preview */}
                <div className="flex items-center justify-between px-2 py-1 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[10px] text-slate-500 font-mono">
                    <span className="text-slate-400">Vol:</span> {asset.volume}
                  </div>
                  <MiniSparkline changePercent={asset.changePercent} symbol={asset.symbol} />
                </div>

                {/* Bottom Row: 24h High/Low + Quick Action Buttons */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px]">
                  <div className="text-slate-500 font-mono">
                    <span className="text-slate-400">H:</span> {asset.high24h} •{' '}
                    <span className="text-slate-400">L:</span> {asset.low24h}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleSelectAssetForChart(asset.symbol)}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1 ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      <BarChart2 className="w-3 h-3 text-blue-600" />
                      <span>Chart</span>
                    </button>

                    <Link
                      href="/battles"
                      className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-colors flex items-center gap-1 shadow-xs"
                    >
                      <Swords className="w-3 h-3" />
                      <span>Battle</span>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 5. ASSETS TABLE - DESKTOP VIEW (>= md) with MINI SPARKLINES */}
      <div className="hidden md:block rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-extrabold text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Watch</th>
                <th className="py-3.5 px-4">Asset</th>
                <th className="py-3.5 px-4 text-right">Price</th>
                <th className="py-3.5 px-4 text-right">24h Change</th>
                <th className="py-3.5 px-4 text-center">24h Trend</th>
                <th className="py-3.5 px-4 text-right">24h High / Low</th>
                <th className="py-3.5 px-4 text-right">Volume</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAssets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-xs font-semibold">
                    No matching assets in this view.
                  </td>
                </tr>
              ) : (
                filteredAssets.map((asset) => {
                  const isStarred = watchlistSymbols.has(asset.symbol);
                  const isUpAsset = asset.changePercent >= 0;
                  const flash = priceFlash[asset.symbol];
                  const isSelected = selectedAssetSymbol === asset.symbol;

                  return (
                    <tr
                      key={asset.symbol}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? 'bg-blue-50/60' : ''
                      }`}
                    >
                      {/* Star button */}
                      <td className="py-3 px-4">
                        <button
                          onClick={() => toggleWatchlist(asset)}
                          className="p-1 rounded-md text-slate-400 hover:text-amber-500 transition-colors"
                          title={isStarred ? 'Remove from Watchlist' : 'Add to Watchlist'}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              isStarred
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      </td>

                      {/* Asset Symbol & Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-[11px] text-slate-700 shrink-0">
                            {asset.type === 'CRYPTO' ? '⚡' : '📈'}
                          </div>
                          <div>
                            <span className="font-extrabold text-slate-900 block">
                              {asset.symbol}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {asset.name} • {asset.category}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Current Price (with flash animation) */}
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`font-mono font-bold text-sm transition-all duration-300 ${
                            flash === 'up'
                              ? 'text-emerald-700 bg-emerald-100 px-1 rounded'
                              : flash === 'down'
                              ? 'text-rose-700 bg-rose-100 px-1 rounded'
                              : 'text-slate-900'
                          }`}
                        >
                          {formatPrice(asset)}
                        </span>
                      </td>

                      {/* 24h Change */}
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            isUpAsset ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {isUpAsset ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                          <span>
                            {isUpAsset ? '+' : ''}
                            {asset.changePercent}%
                          </span>
                        </span>
                      </td>

                      {/* 24h Sparkline Trend */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex justify-center">
                          <MiniSparkline changePercent={asset.changePercent} symbol={asset.symbol} />
                        </div>
                      </td>

                      {/* High / Low */}
                      <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-600">
                        {asset.high24h} / {asset.low24h}
                      </td>

                      {/* Volume */}
                      <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-600">
                        {asset.volume}
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleSelectAssetForChart(asset.symbol)}
                            className={`px-2.5 py-1 rounded-lg font-bold text-[10px] flex items-center gap-1 transition-colors ${
                              isSelected
                                ? 'bg-blue-600 text-white shadow-xs'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                          >
                            <BarChart2 className="w-3 h-3 text-blue-600" />
                            <span>Pro Chart</span>
                          </button>
                          <Link
                            href="/battles"
                            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] flex items-center gap-1 shadow-xs"
                          >
                            <Swords className="w-3 h-3" />
                            <span>Battle</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
