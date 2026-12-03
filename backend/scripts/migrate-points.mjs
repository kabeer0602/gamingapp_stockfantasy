import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'invest_platform_db',
  });

  // 1. user_balances: reward_points & total_points_earned
  try {
    await conn.query('ALTER TABLE user_balances ADD COLUMN reward_points INT NOT NULL DEFAULT 0 AFTER game_earnings');
    console.log('✅ Added reward_points to user_balances');
  } catch (err) {
    if (!err.message.includes('Duplicate column')) console.log('reward_points note:', err.message);
  }

  try {
    await conn.query('ALTER TABLE user_balances ADD COLUMN total_points_earned INT NOT NULL DEFAULT 0 AFTER reward_points');
    console.log('✅ Added total_points_earned to user_balances');
  } catch (err) {
    if (!err.message.includes('Duplicate column')) console.log('total_points_earned note:', err.message);
  }

  // 2. user_game_logs: points_awarded
  try {
    await conn.query('ALTER TABLE user_game_logs ADD COLUMN points_awarded INT NOT NULL DEFAULT 0 AFTER reward_amount');
    console.log('✅ Added points_awarded to user_game_logs');
  } catch (err) {
    if (!err.message.includes('Duplicate column')) console.log('points_awarded note:', err.message);
  }

  // 3. candy_crush_user_progress: total_points_earned
  try {
    await conn.query('ALTER TABLE candy_crush_user_progress ADD COLUMN total_points_earned INT NOT NULL DEFAULT 0 AFTER total_rewards_earned');
    console.log('✅ Added total_points_earned to candy_crush_user_progress');
  } catch (err) {
    if (!err.message.includes('Duplicate column')) console.log('CC total_points_earned note:', err.message);
  }

  // 4. Create points_conversions table for tracking point redemptions
  await conn.query(`
    CREATE TABLE IF NOT EXISTS points_conversions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(36) NOT NULL UNIQUE,
      user_id INT NOT NULL,
      points_converted INT NOT NULL,
      cash_credited DECIMAL(18, 4) NOT NULL,
      conversion_rate INT NOT NULL DEFAULT 100,
      points_balance_after INT NOT NULL,
      cash_balance_after DECIMAL(18, 4) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_points_user (user_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  console.log('✅ Verified points_conversions table');

  await conn.end();
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
