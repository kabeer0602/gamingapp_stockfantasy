import { createServer } from 'http';
import { app } from './app.js';
import { ENV } from './config/env.js';
import { checkDatabaseConnection, getPool } from './config/db.js';
import { CyberSentinelService } from './services/cyber-sentinel.service.js';
import { MarketService } from './services/market.service.js';
import { initSocketIO } from './socket.js';

async function bootstrap() {
  try {
    console.log('----------------------------------------------------');
    console.log('🚀 Starting CreativeAi Trading Battle Game Platform API...');
    console.log(`📡 Environment: ${ENV.NODE_ENV}`);
    console.log(`⚙️ Target Port: ${ENV.PORT}`);
    console.log('----------------------------------------------------');

    // Verify Database Connectivity
    process.stdout.write('🔍 Verifying MySQL database connection... ');
    await checkDatabaseConnection();
    console.log('✅ Connected successfully to MySQL database [' + ENV.DB_NAME + ']!');

    // Initialize real-time Market Data engine
    MarketService.initialize();
    console.log('📈 Market Data Engine initialized with live Stocks & Crypto tickers!');

    // Initialize and activate CreativeAi Cyber Sentinel AI Guardian Bot
    await CyberSentinelService.initialize();
    CyberSentinelService.startSentinelDaemon();

    // Create HTTP Server & attach Socket.IO
    const httpServer = createServer(app);
    initSocketIO(httpServer);

    const server = httpServer.listen(ENV.PORT, '0.0.0.0', () => {
      console.log('====================================================');
      console.log(`🌟 CreativeAi Node.js API Server is LIVE on port ${ENV.PORT}!`);
      console.log(`🔗 Local Base URL:   http://localhost:${ENV.PORT}/api`);
      console.log(`🌐 Network Base URL: http://192.168.1.84:${ENV.PORT}/api`);
      console.log(`🏥 Health Check:     http://localhost:${ENV.PORT}/api/health`);
      console.log('====================================================');
    });

    // Graceful Shutdown
    const shutdown = async (signal: string) => {
      console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
      server.close(async () => {
        console.log('🔌 HTTP server closed.');
        try {
          const pool = getPool();
          await pool.end();
          console.log('🗄️ MySQL connection pool closed.');
          process.exit(0);
        } catch (err) {
          console.error('❌ Error closing MySQL pool:', err);
          process.exit(1);
        }
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    console.error('💥 Fatal error starting backend server:', error);
    process.exit(1);
  }
}

bootstrap();
