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

const schemaStatements = [
  // 1. Users table
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    mobile VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(100) NULL,
    name VARCHAR(100) NOT NULL,
    avatar_url VARCHAR(500) NULL,
    password_hash VARCHAR(255) NOT NULL,
    pin_hash VARCHAR(255) NOT NULL,
    referral_code VARCHAR(20) NOT NULL UNIQUE,
    referred_by_id INT NULL,
    kyc_status ENUM('NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED') DEFAULT 'NOT_SUBMITTED',
    account_status ENUM('ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION') DEFAULT 'ACTIVE',
    role ENUM('USER') DEFAULT 'USER',
    failed_logins INT DEFAULT 0,
    is_2fa_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_mobile (mobile),
    INDEX idx_user_referral_code (referral_code),
    INDEX idx_user_status (account_status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 2. Admin users table
  `CREATE TABLE IF NOT EXISTS admin_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    mobile VARCHAR(20) NULL,
    name VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('SUPER_ADMIN', 'FINANCE_ADMIN', 'KYC_REVIEWER', 'SUPPORT_AGENT', 'READONLY_ANALYST') NOT NULL DEFAULT 'SUPER_ADMIN',
    is_active BOOLEAN DEFAULT TRUE,
    mfa_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_admin_email (email),
    INDEX idx_admin_role (role)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 3. User Financial Balances
  `CREATE TABLE IF NOT EXISTS user_balances (
    user_id INT PRIMARY KEY,
    available_balance DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    reserved_balance DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    pending_deposit_balance DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    total_deposited DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    total_withdrawn DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    realized_earnings DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    referral_earnings DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    game_earnings DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 4. Bank Accounts
  `CREATE TABLE IF NOT EXISTS bank_accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    account_holder_name VARCHAR(100) NOT NULL,
    account_number VARCHAR(50) NOT NULL,
    masked_account VARCHAR(20) NOT NULL,
    ifsc_code VARCHAR(20) NOT NULL,
    bank_name VARCHAR(100) NOT NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    is_primary BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_bank_user (user_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 5. Trading Battles
  `CREATE TABLE IF NOT EXISTS trading_battles (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 6. Battle Participants
  `CREATE TABLE IF NOT EXISTS battle_participants (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 7. Battle Portfolio Items
  `CREATE TABLE IF NOT EXISTS battle_portfolio_items (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 8. User Watchlists
  `CREATE TABLE IF NOT EXISTS user_watchlists (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    symbol VARCHAR(30) NOT NULL,
    name VARCHAR(100) NOT NULL,
    asset_type ENUM('STOCK', 'CRYPTO') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uk_user_symbol (user_id, symbol),
    INDEX idx_watch_user (user_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 9. Friendships
  `CREATE TABLE IF NOT EXISTS friendships (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 10. Chat Messages
  `CREATE TABLE IF NOT EXISTS chat_messages (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 11. Stripe Transactions
  `CREATE TABLE IF NOT EXISTS stripe_transactions (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 12. Deposit Requests (Manual UPI)
  `CREATE TABLE IF NOT EXISTS deposit_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    request_number VARCHAR(30) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    amount DECIMAL(18, 4) NOT NULL,
    payment_method VARCHAR(50) DEFAULT 'UPI',
    upi_transaction_id VARCHAR(100) NOT NULL,
    screenshot_path VARCHAR(255) NULL,
    status ENUM('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'FAILED') DEFAULT 'SUBMITTED',
    reviewed_by_admin_id INT NULL,
    rejection_reason TEXT NULL,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL,
    INDEX idx_dep_user (user_id),
    INDEX idx_dep_status (status),
    INDEX idx_dep_upi (upi_transaction_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 13. Withdrawal Requests
  `CREATE TABLE IF NOT EXISTS withdrawal_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    request_number VARCHAR(30) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    bank_account_id INT NOT NULL,
    requested_amount DECIMAL(18, 4) NOT NULL,
    fee_amount DECIMAL(18, 4) NOT NULL DEFAULT 0.0000,
    payable_amount DECIMAL(18, 4) NOT NULL,
    payout_reference VARCHAR(100) NULL,
    status ENUM('PENDING', 'UNDER_REVIEW', 'APPROVED', 'PROCESSING', 'PAID', 'REJECTED', 'FAILED') DEFAULT 'PENDING',
    reviewed_by_admin_id INT NULL,
    rejection_reason TEXT NULL,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (bank_account_id) REFERENCES bank_accounts(id) ON DELETE RESTRICT,
    FOREIGN KEY (reviewed_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL,
    INDEX idx_with_user (user_id),
    INDEX idx_with_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 14. Financial Ledger
  `CREATE TABLE IF NOT EXISTS financial_ledger (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    transaction_number VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    entry_type ENUM(
      'DEPOSIT_CREDIT',
      'WITHDRAWAL_HOLD',
      'WITHDRAWAL_DEBIT',
      'WITHDRAWAL_RESTORE',
      'BATTLE_ENTRY_FEE',
      'BATTLE_WINNINGS_PAYOUT',
      'STRIPE_DEPOSIT',
      'STRIPE_WITHDRAWAL',
      'REFERRAL_CREDIT',
      'ADMIN_ADJUSTMENT'
    ) NOT NULL,
    category ENUM('AVAILABLE', 'RESERVED', 'PENDING', 'EARNINGS') NOT NULL,
    amount DECIMAL(18, 4) NOT NULL,
    balance_after DECIMAL(18, 4) NOT NULL,
    reference_id INT NULL,
    reference_type VARCHAR(50) NULL,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_ledger_user (user_id),
    INDEX idx_ledger_type (entry_type)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 15. Referral Campaigns
  `CREATE TABLE IF NOT EXISTS referral_campaigns (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    reward_amount DECIMAL(18, 4) NOT NULL DEFAULT 100.0000,
    start_date DATE NULL,
    end_date DATE NULL,
    max_referrals_per_user INT DEFAULT 50,
    is_active BOOLEAN DEFAULT TRUE,
    is_published BOOLEAN DEFAULT FALSE,
    terms TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 16. Referral Rewards
  `CREATE TABLE IF NOT EXISTS referral_rewards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    referrer_id INT NOT NULL,
    referee_id INT NOT NULL,
    campaign_id INT NULL,
    reward_amount DECIMAL(18, 4) NOT NULL,
    status ENUM('PENDING', 'CREDITED', 'CANCELLED') DEFAULT 'PENDING',
    credited_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (referrer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (referee_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (campaign_id) REFERENCES referral_campaigns(id) ON DELETE SET NULL,
    UNIQUE KEY uk_referral_pair (referrer_id, referee_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 17. KYC Verifications
  `CREATE TABLE IF NOT EXISTS kyc_verifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    dob DATE NULL,
    address TEXT NULL,
    doc_type ENUM('PASSPORT', 'NATIONAL_ID', 'DRIVING_LICENSE', 'OTHER') NOT NULL,
    doc_number VARCHAR(50) NOT NULL,
    front_image_url VARCHAR(255) NULL,
    back_image_url VARCHAR(255) NULL,
    status ENUM('NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
    rejection_reason TEXT NULL,
    reviewed_by_admin_id INT NULL,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 18. Support Tickets
  `CREATE TABLE IF NOT EXISTS support_tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    ticket_number VARCHAR(30) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    category ENUM('GENERAL', 'DEPOSIT', 'WITHDRAWAL', 'TRADING', 'KYC', 'SECURITY') NOT NULL,
    subject VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('OPEN', 'IN_PROGRESS', 'AWAITING_USER', 'RESOLVED', 'CLOSED') DEFAULT 'OPEN',
    priority ENUM('LOW', 'MEDIUM', 'HIGH') DEFAULT 'MEDIUM',
    attachment_url VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_ticket_user (user_id),
    INDEX idx_ticket_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 19. Ticket Replies
  `CREATE TABLE IF NOT EXISTS ticket_replies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ticket_id INT NOT NULL,
    sender_type ENUM('USER', 'ADMIN') NOT NULL,
    sender_id INT NOT NULL,
    sender_name VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 20. Notifications
  `CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    user_id INT NULL,
    admin_id INT NULL,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'INFO',
    is_read BOOLEAN DEFAULT FALSE,
    link VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notif_user (user_id, is_read)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 21. Announcements
  `CREATE TABLE IF NOT EXISTS announcements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'INFO',
    image_url VARCHAR(500) NULL,
    action_label VARCHAR(100) NULL,
    action_url VARCHAR(255) NULL,
    show_popup BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN DEFAULT TRUE,
    target_audience VARCHAR(50) DEFAULT 'ALL',
    created_by_admin_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_announcement_active (is_active, show_popup)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 22. Application Settings
  `CREATE TABLE IF NOT EXISTS application_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value LONGTEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    description VARCHAR(255) NULL,
    is_public BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 23. Admin Audit Logs
  `CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT NULL,
    admin_name VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    target_entity VARCHAR(50) NOT NULL,
    target_id VARCHAR(50) NULL,
    details_json JSON NULL,
    ip_address VARCHAR(45) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_admin (admin_id),
    INDEX idx_audit_created (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 24. User Sessions
  `CREATE TABLE IF NOT EXISTS user_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
];

async function run() {
  console.log(`Connecting to MySQL on ${DB_HOST}:${DB_PORT} as ${DB_USER}...`);
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
  });

  console.log(`Ensuring database ${DB_NAME} exists...`);
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
  await conn.query(`USE \`${DB_NAME}\`;`);

  console.log('Creating database tables with raw SQL...');
  for (const sql of schemaStatements) {
    try {
      await conn.query(sql);
    } catch (err) {
      console.error('Error executing SQL statement:', err.message);
      throw err;
    }
  }

  console.log('✅ All database tables successfully initialized!');
  await conn.end();
}

run().catch((err) => {
  console.error('Database initialization failed:', err);
  process.exit(1);
});
