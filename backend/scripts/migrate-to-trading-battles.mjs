import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const {
  DB_HOST = '127.0.0.1',
  DB_PORT = 3306,
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'invest_platform_db',
} = process.env;

async function migrate() {
  console.log(`Connecting to ${DB_NAME} to migrate to Trading Battle Game platform...`);
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });

  // 1. Drop old investment tables if present
  console.log('Removing old investment-specific tables...');
  await conn.query('SET FOREIGN_KEY_CHECKS = 0;');
  await conn.query('DROP TABLE IF EXISTS investment_orders;');
  await conn.query('DROP TABLE IF EXISTS plan_versions;');
  await conn.query('DROP TABLE IF EXISTS investment_plans;');
  await conn.query('SET FOREIGN_KEY_CHECKS = 1;');

  // 2. Modify financial_ledger enum if needed
  try {
    await conn.query(`
      ALTER TABLE financial_ledger MODIFY COLUMN entry_type ENUM(
        'DEPOSIT_CREDIT',
        'WITHDRAWAL_HOLD',
        'WITHDRAWAL_DEBIT',
        'WITHDRAWAL_RESTORE',
        'BATTLE_ENTRY_FEE',
        'BATTLE_WINNINGS_PAYOUT',
        'STRIPE_DEPOSIT',
        'STRIPE_WITHDRAWAL',
        'INVESTMENT_DEBIT',
        'INVESTMENT_PAYOUT',
        'REFERRAL_CREDIT',
        'ADMIN_ADJUSTMENT'
      ) NOT NULL;
    `);
    console.log('Updated financial_ledger entry_type ENUM.');
  } catch (e) {
    console.log('financial_ledger alteration note:', e.message);
  }

  // 3. Create Trading Battles
  console.log('Creating trading_battles table...');
  await conn.query(`
    CREATE TABLE IF NOT EXISTS trading_battles (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(36) NOT NULL UNIQUE,
      room_code VARCHAR(20) NOT NULL UNIQUE,
      title VARCHAR(120) NOT NULL,
      mode ENUM('1v1', '2v2', '4v4') NOT NULL DEFAULT '1v1',
      entry_fee DECIMAL(18, 4) NOT NULL DEFAULT 500.0000,
      prize_pool DECIMAL(18, 4) NOT NULL DEFAULT 950.0000,
      market_type ENUM('ALL', 'STOCKS', 'CRYPTO') NOT NULL DEFAULT 'ALL',
      duration_minutes INT NOT NULL DEFAULT 5,
      status ENUM('WAITING', 'ACTIVE', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'WAITING',
      created_by_user_id INT NOT NULL,
      winner_team ENUM('TEAM_A', 'TEAM_B', 'DRAW') NULL,
      winner_user_ids JSON NULL,
      started_at TIMESTAMP NULL,
      ends_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_battle_status (status),
      INDEX idx_battle_mode (mode),
      INDEX idx_battle_room_code (room_code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 4. Create Battle Participants
  console.log('Creating battle_participants table...');
  await conn.query(`
    CREATE TABLE IF NOT EXISTS battle_participants (
      id INT AUTO_INCREMENT PRIMARY KEY,
      battle_id INT NOT NULL,
      user_id INT NOT NULL,
      team ENUM('TEAM_A', 'TEAM_B') NOT NULL DEFAULT 'TEAM_A',
      slot_number INT NOT NULL DEFAULT 1,
      initial_capital DECIMAL(18, 4) NOT NULL DEFAULT 100000.0000,
      current_capital DECIMAL(18, 4) NOT NULL DEFAULT 100000.0000,
      profit_percentage DECIMAL(10, 4) NOT NULL DEFAULT 0.0000,
      profit_amount DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
      is_winner BOOLEAN NOT NULL DEFAULT FALSE,
      winnings_amount DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
      is_ready BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (battle_id) REFERENCES trading_battles(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE KEY uk_battle_user (battle_id, user_id),
      INDEX idx_part_user (user_id),
      INDEX idx_part_battle (battle_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 5. Create Battle Portfolio Items
  console.log('Creating battle_portfolio_items table...');
  await conn.query(`
    CREATE TABLE IF NOT EXISTS battle_portfolio_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      battle_id INT NOT NULL,
      participant_id INT NOT NULL,
      user_id INT NOT NULL,
      symbol VARCHAR(30) NOT NULL,
      name VARCHAR(100) NOT NULL,
      asset_type ENUM('STOCK', 'CRYPTO') NOT NULL,
      side ENUM('BUY', 'SELL') NOT NULL DEFAULT 'BUY',
      buy_price DECIMAL(18, 4) NOT NULL,
      current_price DECIMAL(18, 4) NOT NULL,
      quantity DECIMAL(18, 6) NOT NULL,
      allocated_amount DECIMAL(18, 4) NOT NULL,
      profit_amount DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
      profit_percentage DECIMAL(10, 4) NOT NULL DEFAULT 0.0000,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (battle_id) REFERENCES trading_battles(id) ON DELETE CASCADE,
      FOREIGN KEY (participant_id) REFERENCES battle_participants(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_port_battle (battle_id),
      INDEX idx_port_participant (participant_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 6. Create Watchlists
  console.log('Creating user_watchlists table...');
  await conn.query(`
    CREATE TABLE IF NOT EXISTS user_watchlists (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      symbol VARCHAR(30) NOT NULL,
      name VARCHAR(100) NOT NULL,
      asset_type ENUM('STOCK', 'CRYPTO') NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE KEY uk_user_symbol (user_id, symbol),
      INDEX idx_watch_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 7. Create Friendships
  console.log('Creating friendships table...');
  await conn.query(`
    CREATE TABLE IF NOT EXISTS friendships (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      friend_id INT NOT NULL,
      status ENUM('PENDING', 'ACCEPTED', 'DECLINED', 'BLOCKED') NOT NULL DEFAULT 'PENDING',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE KEY uk_friend_pair (user_id, friend_id),
      INDEX idx_friend_user (user_id),
      INDEX idx_friend_friend (friend_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 8. Create Chat Messages
  console.log('Creating chat_messages table...');
  await conn.query(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(36) NOT NULL UNIQUE,
      conversation_type ENUM('DIRECT', 'BATTLE_ROOM') NOT NULL,
      room_id VARCHAR(64) NOT NULL,
      sender_id INT NOT NULL,
      recipient_id INT NULL,
      message TEXT NOT NULL,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_chat_room (room_id, created_at),
      INDEX idx_chat_sender (sender_id),
      INDEX idx_chat_recipient (recipient_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // 9. Create Stripe Transactions
  console.log('Creating stripe_transactions table...');
  await conn.query(`
    CREATE TABLE IF NOT EXISTS stripe_transactions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(36) NOT NULL UNIQUE,
      user_id INT NOT NULL,
      stripe_session_id VARCHAR(255) NOT NULL UNIQUE,
      payment_intent_id VARCHAR(255) NULL,
      amount DECIMAL(18, 4) NOT NULL,
      currency VARCHAR(10) NOT NULL DEFAULT 'INR',
      type ENUM('DEPOSIT', 'WITHDRAWAL') NOT NULL DEFAULT 'DEPOSIT',
      status ENUM('PENDING', 'COMPLETED', 'FAILED', 'EXPIRED') NOT NULL DEFAULT 'PENDING',
      metadata_json JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_stripe_user (user_id),
      INDEX idx_stripe_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  console.log('✅ Migration to Trading Battle Game database completed successfully!');
  await conn.end();
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
