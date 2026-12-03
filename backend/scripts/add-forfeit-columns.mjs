import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config({ path: 'backend/.env' });

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'invest_platform_db',
});
const execute = (sql, params) => pool.execute(sql, params);


async function run() {
  try {
    await execute("ALTER TABLE trading_battles ADD COLUMN win_reason ENUM('REGULAR', 'FORFEIT') NOT NULL DEFAULT 'REGULAR'");
    console.log('Added win_reason to trading_battles');
  } catch (err) {
    console.log('win_reason column error/exists:', err.message);
  }

  try {
    await execute("ALTER TABLE battle_participants ADD COLUMN ready_at TIMESTAMP NULL");
    console.log('Added ready_at to battle_participants');
  } catch (err) {
    console.log('ready_at column error/exists:', err.message);
  }

  // Update existing participants who are ready with ready_at = updated_at
  await execute("UPDATE battle_participants SET ready_at = updated_at WHERE is_ready = TRUE AND ready_at IS NULL");
  console.log('Migration complete');
  process.exit(0);
}

run();
