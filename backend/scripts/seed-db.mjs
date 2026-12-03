import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const {
  DB_HOST = '127.0.0.1',
  DB_PORT = 3306,
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'invest_platform_db',
} = process.env;

async function seed() {
  console.log(`Connecting to ${DB_NAME} to seed demo trading battle platform...`);
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });

  console.log('Clearing existing demo records...');
  await conn.query('SET FOREIGN_KEY_CHECKS = 0;');
  const tables = [
    'user_sessions', 'admin_audit_logs', 'notifications', 'ticket_replies',
    'support_tickets', 'kyc_verifications', 'referral_rewards', 'referral_campaigns',
    'financial_ledger', 'withdrawal_requests', 'deposit_requests', 'bank_accounts',
    'user_balances', 'admin_users', 'users', 'application_settings',
    'trading_battles', 'battle_participants', 'battle_portfolio_items',
    'user_watchlists', 'friendships', 'chat_messages', 'stripe_transactions'
  ];
  for (const t of tables) {
    try {
      await conn.query(`TRUNCATE TABLE \`${t}\`;`);
    } catch (e) {
      // Table may not exist yet or already clear
    }
  }
  await conn.query('SET FOREIGN_KEY_CHECKS = 1;');

  // 1. Seed Application Settings
  console.log('Seeding Application Settings...');
  const settings = [
    ['app_name', 'CreativeAi Battles', 'general', 'Platform Name', 1],
    ['support_email', 'support@creativeai.local', 'general', 'Support Email Address', 1],
    ['support_phone', '+91 1800 234 5678', 'general', 'Toll-free Support Number', 1],
    ['announcement_banner', '⚔️ Welcome to CreativeAi Trading Battles! Join 1v1, 2v2, & 4v4 matches, beat opponents on live profit %, and win real cash pools!', 'general', 'Global Announcement Banner', 1],
    ['min_deposit', '100', 'payment', 'Minimum Permitted Deposit (INR)', 1],
    ['max_deposit', '500000', 'payment', 'Maximum Permitted Deposit (INR)', 1],
    ['min_withdrawal', '500', 'withdrawal', 'Minimum Withdrawable Amount (INR)', 1],
    ['max_withdrawal', '100000', 'withdrawal', 'Maximum Single Withdrawal (INR)', 1],
    ['withdrawal_fee_flat', '10.00', 'withdrawal', 'Flat Fee per Withdrawal Request (INR)', 1],
    ['referral_reward_amount', '100.00', 'referral', 'Reward per Qualified Referral (INR)', 1],
  ];

  for (const s of settings) {
    await conn.query(
      `INSERT INTO application_settings (setting_key, setting_value, category, description, is_public) VALUES (?, ?, ?, ?, ?)`,
      s
    );
  }

  // 2. Seed Admin Users
  console.log('Seeding Admin Users...');
  const superPassHash = await bcrypt.hash('SuperAdmin@2026#', 10);
  const [adminRes] = await conn.query(
    `INSERT INTO admin_users (uuid, username, email, mobile, name, password_hash, role, is_active, mfa_enabled)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      randomUUID(), 'superadmin', 'superadmin@finvest.com', '+919876500001',
      'CreativeAi Arena Admin', superPassHash, 'SUPER_ADMIN', true, false
    ]
  );
  const superAdminId = adminRes.insertId;

  // 3. Seed Demo Users
  console.log('Seeding Demo Regular Users...');
  const userPassHash = await bcrypt.hash('UserSecure@2026', 10);
  const userPinHash = await bcrypt.hash('112233', 10);

  // User 1: Arjun Sharma (Main player)
  const [u1Res] = await conn.query(
    `INSERT INTO users (
      uuid, mobile, email, name, password_hash, pin_hash, referral_code,
      kyc_status, account_status, role
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      randomUUID(), '+919876543201', 'arjun.sharma@example.com', 'Arjun Sharma',
      userPassHash, userPinHash, 'FIN-ARJUN7', 'APPROVED', 'ACTIVE', 'USER'
    ]
  );
  const u1Id = u1Res.insertId;

  // Balance for User 1: ₹25,000 available
  await conn.query(
    `INSERT INTO user_balances (
      user_id, available_balance, reserved_balance, pending_deposit_balance,
      total_deposited, total_withdrawn, realized_earnings, referral_earnings, game_earnings
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [u1Id, 25000.00, 0.00, 0.00, 30000.00, 5000.00, 2450.00, 200.00, 0.00]
  );

  // Bank Account for User 1
  await conn.query(
    `INSERT INTO bank_accounts (
      uuid, user_id, account_holder_name, account_number, masked_account,
      ifsc_code, bank_name, is_verified, is_primary
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      randomUUID(), u1Id, 'Arjun Sharma', '50100456789123', '••••••••••9123',
      'HDFC0001234', 'HDFC Bank Ltd', true, true
    ]
  );

  // KYC record for User 1
  await conn.query(
    `INSERT INTO kyc_verifications (
      uuid, user_id, full_name, dob, address, doc_type, doc_number,
      status, reviewed_by_admin_id, reviewed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
    [
      randomUUID(), u1Id, 'Arjun Sharma', '1992-06-15',
      'Flat 402, Worli, Mumbai 400018',
      'PASSPORT', 'Z9876543', 'APPROVED', superAdminId
    ]
  );

  // Friends & Competitors
  const competitors = [
    { name: 'Priya Patel', mobile: '+919876543202', email: 'priya@example.com', code: 'FIN-PRIYA2' },
    { name: 'Rahul Verma', mobile: '+919876543203', email: 'rahul@example.com', code: 'FIN-RAHUL3' },
    { name: 'Amitabh Sen', mobile: '+919876543204', email: 'amitabh@example.com', code: 'FIN-AMIT4' },
    { name: 'Sneha Roy', mobile: '+919876543205', email: 'sneha@example.com', code: 'FIN-SNEHA5' },
    { name: 'Karan Mehra', mobile: '+919876543206', email: 'karan@example.com', code: 'FIN-KARAN6' },
  ];

  const friendIds = [];
  for (const c of competitors) {
    const [cRes] = await conn.query(
      `INSERT INTO users (
        uuid, mobile, email, name, password_hash, pin_hash, referral_code,
        kyc_status, account_status, role
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'APPROVED', 'ACTIVE', 'USER')`,
      [randomUUID(), c.mobile, c.email, c.name, userPassHash, userPinHash, c.code]
    );
    const cId = cRes.insertId;
    friendIds.push(cId);

    await conn.query(
      `INSERT INTO user_balances (user_id, available_balance, total_deposited) VALUES (?, 15000.00, 15000.00)`,
      [cId]
    );

    // Create friendship with Arjun
    await conn.query(
      `INSERT INTO friendships (user_id, friend_id, status) VALUES (?, ?, 'ACCEPTED')`,
      [u1Id, cId]
    );
  }

  // 4. Seed User Watchlist
  console.log('Seeding Watchlist...');
  const watchAssets = [
    ['BTC/USDT', 'Bitcoin', 'CRYPTO'],
    ['ETH/USDT', 'Ethereum', 'CRYPTO'],
    ['SOL/USDT', 'Solana', 'CRYPTO'],
    ['NVDA', 'NVIDIA Corp', 'STOCK'],
    ['TSLA', 'Tesla Inc', 'STOCK'],
    ['RELIANCE', 'Reliance Industries', 'STOCK'],
    ['TCS', 'Tata Consultancy Services', 'STOCK'],
  ];

  for (const w of watchAssets) {
    await conn.query(
      `INSERT INTO user_watchlists (user_id, symbol, name, asset_type) VALUES (?, ?, ?, ?)`,
      [u1Id, w[0], w[1], w[2]]
    );
  }

  // 5. Seed Direct Chat Messages
  console.log('Seeding Chat Messages...');
  const roomId = [u1Id, friendIds[0]].sort((a, b) => a - b).join('_');
  await conn.query(
    `INSERT INTO chat_messages (uuid, conversation_type, room_id, sender_id, recipient_id, message)
     VALUES (?, 'DIRECT', ?, ?, ?, ?)`,
    [randomUUID(), roomId, friendIds[0], u1Id, 'Hey Arjun! Ready for a 1v1 Crypto battle today? 🚀']
  );
  await conn.query(
    `INSERT INTO chat_messages (uuid, conversation_type, room_id, sender_id, recipient_id, message)
     VALUES (?, 'DIRECT', ?, ?, ?, ?)`,
    [randomUUID(), roomId, u1Id, friendIds[0], 'Always! I am picking SOL & BTC. Create the room! 🔥']
  );

  // 6. Seed Demo Battles (1v1, 2v2, 4v4)
  console.log('Seeding Trading Battles...');
  // Battle 1: 1v1 Waiting Room
  const [b1] = await conn.query(
    `INSERT INTO trading_battles (
      uuid, room_code, title, mode, entry_fee, prize_pool, market_type,
      duration_minutes, status, created_by_user_id
    ) VALUES (?, 'BAT-BTC1V1', '⚡ 1v1 Crypto Alpha Duel', '1v1', 500.00, 950.00, 'CRYPTO', 5, 'WAITING', ?)`,
    [randomUUID(), friendIds[0]]
  );
  const b1Id = b1.insertId;

  // Participant 1 in Battle 1 (Team A)
  await conn.query(
    `INSERT INTO battle_participants (battle_id, user_id, team, slot_number, initial_capital, current_capital, is_ready)
     VALUES (?, ?, 'TEAM_A', 1, 100000.00, 100000.00, TRUE)`,
    [b1Id, friendIds[0]]
  );

  // Battle 2: 2v2 Tech Giants Showdown (Active right now!)
  const [b2] = await conn.query(
    `INSERT INTO trading_battles (
      uuid, room_code, title, mode, entry_fee, prize_pool, market_type,
      duration_minutes, status, created_by_user_id, started_at, ends_at
    ) VALUES (?, 'BAT-TECH2V2', '🔥 2v2 Silicon Valley Tech Clash', '2v2', 1000.00, 3800.00, 'STOCKS', 10, 'ACTIVE', ?, NOW(), DATE_ADD(NOW(), INTERVAL 8 MINUTE))`,
    [randomUUID(), u1Id]
  );
  const b2Id = b2.insertId;

  // 4 Participants in Battle 2
  // Team A: Arjun + Priya
  const [p1] = await conn.query(
    `INSERT INTO battle_participants (battle_id, user_id, team, slot_number, initial_capital, current_capital, is_ready)
     VALUES (?, ?, 'TEAM_A', 1, 100000.00, 103400.00, TRUE)`,
    [b2Id, u1Id]
  );
  const [p2] = await conn.query(
    `INSERT INTO battle_participants (battle_id, user_id, team, slot_number, initial_capital, current_capital, is_ready)
     VALUES (?, ?, 'TEAM_A', 2, 100000.00, 101850.00, TRUE)`,
    [b2Id, friendIds[0]]
  );
  // Team B: Rahul + Sneha
  const [p3] = await conn.query(
    `INSERT INTO battle_participants (battle_id, user_id, team, slot_number, initial_capital, current_capital, is_ready)
     VALUES (?, ?, 'TEAM_B', 1, 100000.00, 100800.00, TRUE)`,
    [b2Id, friendIds[1]]
  );
  const [p4] = await conn.query(
    `INSERT INTO battle_participants (battle_id, user_id, team, slot_number, initial_capital, current_capital, is_ready)
     VALUES (?, ?, 'TEAM_B', 2, 100000.00, 99400.00, TRUE)`,
    [b2Id, friendIds[3]]
  );

  // Seed picks for Arjun (NVDA 60%, TSLA 40%)
  await conn.query(
    `INSERT INTO battle_portfolio_items (
      battle_id, participant_id, user_id, symbol, name, asset_type,
      buy_price, current_price, quantity, allocated_amount, profit_amount, profit_percentage
    ) VALUES (?, ?, ?, 'NVDA', 'NVIDIA Corp', 'STOCK', 138.00, 142.50, 434.7826, 60000.00, 1956.52, 3.26)`,
    [b2Id, p1.insertId, u1Id]
  );
  await conn.query(
    `INSERT INTO battle_portfolio_items (
      battle_id, participant_id, user_id, symbol, name, asset_type,
      buy_price, current_price, quantity, allocated_amount, profit_amount, profit_percentage
    ) VALUES (?, ?, ?, 'TSLA', 'Tesla Inc', 'STOCK', 218.00, 225.80, 183.4862, 40000.00, 1431.19, 3.58)`,
    [b2Id, p1.insertId, u1Id]
  );

  // Battle 2 in-game banter
  await conn.query(
    `INSERT INTO chat_messages (uuid, conversation_type, room_id, sender_id, message)
     VALUES (?, 'BATTLE_ROOM', 'BAT-TECH2V2', ?, 'Let us go Team A! NVDA is soaring! 📈')`,
    [randomUUID(), u1Id]
  );
  await conn.query(
    `INSERT INTO chat_messages (uuid, conversation_type, room_id, sender_id, message)
     VALUES (?, 'BATTLE_ROOM', 'BAT-TECH2V2', ?, 'Watch out, our Apple and Microsoft basket is about to rally!')`,
    [randomUUID(), friendIds[1]]
  );

  // Battle 3: 4v4 Squad Arena (Waiting for players)
  const [b3] = await conn.query(
    `INSERT INTO trading_battles (
      uuid, room_code, title, mode, entry_fee, prize_pool, market_type,
      duration_minutes, status, created_by_user_id
    ) VALUES (?, 'BAT-SQUAD4V4', '🏆 4v4 Global Markets Championship', '4v4', 2500.00, 19000.00, 'ALL', 30, 'WAITING', ?)`,
    [randomUUID(), friendIds[2]]
  );
  const b3Id = b3.insertId;

  await conn.query(
    `INSERT INTO battle_participants (battle_id, user_id, team, slot_number, initial_capital, current_capital, is_ready)
     VALUES (?, ?, 'TEAM_A', 1, 100000.00, 100000.00, TRUE)`,
    [b3Id, friendIds[2]]
  );

  // 7. Seed Financial Ledger for Arjun
  await conn.query(
    `INSERT INTO financial_ledger (uuid, transaction_number, user_id, entry_type, category, amount, balance_after, description)
     VALUES (?, 'TX-INIT-01', ?, 'STRIPE_DEPOSIT', 'AVAILABLE', 30000.00, 30000.00, 'Initial Stripe Deposit via Card')`,
    [randomUUID(), u1Id]
  );
  await conn.query(
    `INSERT INTO financial_ledger (uuid, transaction_number, user_id, entry_type, category, amount, balance_after, description)
     VALUES (?, 'TX-INIT-02', ?, 'BATTLE_ENTRY_FEE', 'AVAILABLE', 1000.00, 29000.00, 'Entry fee for Trading Battle [BAT-TECH2V2] (2v2)')`,
    [randomUUID(), u1Id]
  );
  await conn.query(
    `INSERT INTO financial_ledger (uuid, transaction_number, user_id, entry_type, category, amount, balance_after, description)
     VALUES (?, 'TX-INIT-03', ?, 'BATTLE_WINNINGS_PAYOUT', 'AVAILABLE', 1900.00, 30900.00, '🏆 Prize Payout for winning Trading Battle [BAT-ALPHA1] (TEAM_A)')`,
    [randomUUID(), u1Id]
  );

  console.log('✅ Demo trading battle platform seeded successfully!');
  await conn.end();
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
