import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'invest_platform_db',
  port: Number(process.env.DB_PORT) || 3306,
  timezone: '+00:00',
});

async function main() {
  await pool.query("SET time_zone = '+00:00'");
  const now = new Date();
  const endsAt5m = new Date(now.getTime() + 5 * 60 * 1000); // exactly 5 minutes from now

  console.log(`Resetting active rooms at ${now.toISOString()} with ends_at ${endsAt5m.toISOString()} (300s)...`);

  // 1. Reset BAT-BTC1V1 (id: 1)
  await pool.query(
    `UPDATE trading_battles
     SET status = 'ACTIVE',
         duration_minutes = 5,
         started_at = ?,
         ends_at = ?,
         winner_team = NULL,
         winner_user_ids = NULL,
         win_reason = 'REGULAR'
     WHERE id = 1`,
    [now, endsAt5m]
  );

  await pool.query(
    `UPDATE battle_participants
     SET is_winner = 0, winnings_amount = 0, is_ready = 1
     WHERE battle_id = 1`
  );

  // 2. Reset BAT-TECH2V2 (id: 2)
  await pool.query(
    `UPDATE trading_battles
     SET status = 'ACTIVE',
         duration_minutes = 5,
         started_at = ?,
         ends_at = ?,
         winner_team = NULL,
         winner_user_ids = NULL,
         win_reason = 'REGULAR'
     WHERE id = 2`,
    [now, endsAt5m]
  );

  await pool.query(
    `UPDATE battle_participants
     SET is_winner = 0, winnings_amount = 0, is_ready = 1
     WHERE battle_id = 2`
  );

  // Seed picks for participants in battle 2 if missing
  const [b2Parts] = await pool.query('SELECT * FROM battle_participants WHERE battle_id = 2');
  for (const part of b2Parts) {
    const [existing] = await pool.query(
      'SELECT id FROM battle_portfolio_items WHERE participant_id = ?',
      [part.id]
    );
    if (existing.length === 0) {
      if (part.team === 'TEAM_A') {
        // AAPL & MSFT
        await pool.query(
          `INSERT INTO battle_portfolio_items (
            battle_id, participant_id, user_id, symbol, name, asset_type,
            buy_price, current_price, quantity, allocated_amount, profit_amount, profit_percentage
          ) VALUES (?, ?, ?, 'AAPL', 'Apple Inc', 'STOCK', 225.00, 227.50, 222.2222, 50000.00, 555.55, 1.11),
                   (?, ?, ?, 'MSFT', 'Microsoft Corp', 'STOCK', 415.00, 420.00, 120.4819, 50000.00, 602.41, 1.20)`,
          [2, part.id, part.user_id, 2, part.id, part.user_id]
        );
      } else {
        // GOOGL & AMZN
        await pool.query(
          `INSERT INTO battle_portfolio_items (
            battle_id, participant_id, user_id, symbol, name, asset_type,
            buy_price, current_price, quantity, allocated_amount, profit_amount, profit_percentage
          ) VALUES (?, ?, ?, 'GOOGL', 'Alphabet Inc', 'STOCK', 165.00, 166.80, 303.0303, 50000.00, 545.45, 1.09),
                   (?, ?, ?, 'AMZN', 'Amazon.com Inc', 'STOCK', 185.00, 187.00, 270.2702, 50000.00, 540.54, 1.08)`,
          [2, part.id, part.user_id, 2, part.id, part.user_id]
        );
      }
      console.log(`Seeded default picks for participant ${part.id} (user ${part.user_id}, team ${part.team}) in battle 2`);
    }
  }

  // Verify
  const [activeBattles] = await pool.query(
    `SELECT id, room_code, title, mode, duration_minutes, status, started_at, ends_at,
            TIMESTAMPDIFF(SECOND, NOW(), ends_at) as remaining_db_sec
     FROM trading_battles
     WHERE status = 'ACTIVE'`
  );

  console.log('✅ Active Battles now running:');
  for (const b of activeBattles) {
    const sec = b.remaining_db_sec;
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    console.log(`• [${b.room_code}] ${b.title}: ${b.duration_minutes}m round, remaining: ${m}m ${s}s (${sec}s exact)`);
  }

  await pool.end();
}

main().catch(console.error);
