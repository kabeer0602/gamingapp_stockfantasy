export interface MarketAsset {
  symbol: string;
  name: string;
  type: 'STOCK' | 'CRYPTO';
  basePrice: number;
  currentPrice: number;
  change24h: number;
  changePercent: number;
  high24h: number;
  low24h: number;
  volume: string;
  category: string;
  iconUrl?: string;
}

// Initial master catalog of premium Stocks and Crypto assets
const INITIAL_ASSETS: MarketAsset[] = [
  // CRYPTO
  {
    symbol: 'BTC/USDT',
    name: 'Bitcoin',
    type: 'CRYPTO',
    basePrice: 67450.00,
    currentPrice: 67450.00,
    change24h: 1820.50,
    changePercent: 2.77,
    high24h: 68100.00,
    low24h: 65200.00,
    volume: '$28.4B',
    category: 'Layer 1',
  },
  {
    symbol: 'ETH/USDT',
    name: 'Ethereum',
    type: 'CRYPTO',
    basePrice: 2620.00,
    currentPrice: 2620.00,
    change24h: -45.20,
    changePercent: -1.70,
    high24h: 2690.00,
    low24h: 2580.00,
    volume: '$14.2B',
    category: 'Smart Contracts',
  },
  {
    symbol: 'SOL/USDT',
    name: 'Solana',
    type: 'CRYPTO',
    basePrice: 172.50,
    currentPrice: 172.50,
    change24h: 8.40,
    changePercent: 5.12,
    high24h: 176.80,
    low24h: 161.20,
    volume: '$4.9B',
    category: 'DeFi / High Speed',
  },
  {
    symbol: 'BNB/USDT',
    name: 'Binance Coin',
    type: 'CRYPTO',
    basePrice: 592.00,
    currentPrice: 592.00,
    change24h: 6.80,
    changePercent: 1.16,
    high24h: 598.00,
    low24h: 582.50,
    volume: '$1.1B',
    category: 'Exchange Token',
  },
  {
    symbol: 'XRP/USDT',
    name: 'Ripple XRP',
    type: 'CRYPTO',
    basePrice: 0.545,
    currentPrice: 0.545,
    change24h: 0.015,
    changePercent: 2.83,
    high24h: 0.562,
    low24h: 0.528,
    volume: '$890M',
    category: 'Payments',
  },
  {
    symbol: 'DOGE/USDT',
    name: 'Dogecoin',
    type: 'CRYPTO',
    basePrice: 0.142,
    currentPrice: 0.142,
    change24h: 0.009,
    changePercent: 6.76,
    high24h: 0.148,
    low24h: 0.131,
    volume: '$1.4B',
    category: 'Meme',
  },

  // GLOBAL & US TECH STOCKS
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corp',
    type: 'STOCK',
    basePrice: 140.20,
    currentPrice: 140.20,
    change24h: 4.80,
    changePercent: 3.54,
    high24h: 142.50,
    low24h: 136.20,
    volume: '$32.1B',
    category: 'AI & Semiconductors',
  },
  {
    symbol: 'TSLA',
    name: 'Tesla Inc',
    type: 'STOCK',
    basePrice: 220.50,
    currentPrice: 220.50,
    change24h: -3.20,
    changePercent: -1.43,
    high24h: 226.00,
    low24h: 218.40,
    volume: '$18.7B',
    category: 'EV & Clean Energy',
  },
  {
    symbol: 'AAPL',
    name: 'Apple Inc',
    type: 'STOCK',
    basePrice: 232.00,
    currentPrice: 232.00,
    change24h: 1.50,
    changePercent: 0.65,
    high24h: 234.20,
    low24h: 230.10,
    volume: '$11.3B',
    category: 'Consumer Tech',
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft Corp',
    type: 'STOCK',
    basePrice: 428.00,
    currentPrice: 428.00,
    change24h: 3.40,
    changePercent: 0.80,
    high24h: 431.50,
    low24h: 424.00,
    volume: '$9.8B',
    category: 'Cloud & AI',
  },

  // INDIAN BLUE CHIP STOCKS (INR converted to standard quote)
  {
    symbol: 'RELIANCE',
    name: 'Reliance Industries',
    type: 'STOCK',
    basePrice: 2715.00,
    currentPrice: 2715.00,
    change24h: 28.50,
    changePercent: 1.06,
    high24h: 2740.00,
    low24h: 2690.00,
    volume: '₹2,450 Cr',
    category: 'Energy & Telecom',
  },
  {
    symbol: 'TCS',
    name: 'Tata Consultancy Services',
    type: 'STOCK',
    basePrice: 4120.00,
    currentPrice: 4120.00,
    change24h: -15.00,
    changePercent: -0.36,
    high24h: 4160.00,
    low24h: 4095.00,
    volume: '₹1,280 Cr',
    category: 'IT Services',
  },
  {
    symbol: 'HDFCBANK',
    name: 'HDFC Bank Ltd',
    type: 'STOCK',
    basePrice: 1680.00,
    currentPrice: 1680.00,
    change24h: 12.00,
    changePercent: 0.72,
    high24h: 1695.00,
    low24h: 1665.00,
    volume: '₹1,890 Cr',
    category: 'Banking & Financials',
  },
  {
    symbol: 'TATAMOTORS',
    name: 'Tata Motors Passenger Vehicles',
    type: 'STOCK',
    basePrice: 890.00,
    currentPrice: 890.00,
    change24h: 16.50,
    changePercent: 1.89,
    high24h: 902.00,
    low24h: 875.00,
    volume: '₹950 Cr',
    category: 'Automotive',
  },
];

export class MarketService {
  private static assets: Map<string, MarketAsset> = new Map();
  private static tickInterval: NodeJS.Timeout | null = null;
  private static subscribers: Set<(assets: MarketAsset[]) => void> = new Set();

  static initialize() {
    INITIAL_ASSETS.forEach((a) => {
      this.assets.set(a.symbol, { ...a });
    });

    if (!this.tickInterval) {
      this.tickInterval = setInterval(() => {
        this.simulateMarketTicks();
      }, 2500);
    }
  }

  static getAssets(type?: 'STOCK' | 'CRYPTO'): MarketAsset[] {
    if (this.assets.size === 0) this.initialize();
    const all = Array.from(this.assets.values());
    if (type) return all.filter((a) => a.type === type);
    return all;
  }

  static getAsset(symbol: string): MarketAsset | undefined {
    if (this.assets.size === 0) this.initialize();
    return this.assets.get(symbol);
  }

  static onTick(callback: (assets: MarketAsset[]) => void) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  private static simulateMarketTicks() {
    const updated: MarketAsset[] = [];
    this.assets.forEach((asset) => {
      // Simulate realistic micro-volatility (+/- 0.15% to 0.45% per tick)
      const volatility = asset.type === 'CRYPTO' ? 0.004 : 0.0018;
      const deltaPercent = (Math.random() - 0.49) * 2 * volatility;
      const newPrice = Number((asset.currentPrice * (1 + deltaPercent)).toFixed(asset.currentPrice < 10 ? 4 : 2));
      
      const priceDiff = Number((newPrice - asset.basePrice).toFixed(2));
      const changePercent = Number(((priceDiff / asset.basePrice) * 100).toFixed(2));
      const high24h = Math.max(asset.high24h, newPrice);
      const low24h = Math.min(asset.low24h, newPrice);

      const modified: MarketAsset = {
        ...asset,
        currentPrice: newPrice,
        change24h: priceDiff,
        changePercent,
        high24h,
        low24h,
      };

      this.assets.set(asset.symbol, modified);
      updated.push(modified);
    });

    // Notify active socket / listeners
    this.subscribers.forEach((cb) => {
      try {
        cb(updated);
      } catch (err) {
        console.error('Market tick subscriber error:', err);
      }
    });
  }
}
