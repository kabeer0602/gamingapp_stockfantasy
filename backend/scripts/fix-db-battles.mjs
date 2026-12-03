import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config({ path: 'backend/.env' });

async function fix() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'invest_platform_db',
  });

  const [picks] = await conn.query('SELECT * FROM battle_portfolio_items WHERE participant_id = 1');
  if (picks.length === 0) {
    await conn.query(`
      INSERT INTO battle_portfolio_items (
        battle_id, participant_id, user_id, symbol, name, asset_type,
        buy_price, current_price, quantity, allocated_amount, profit_amount, profit_percentage
      ) VALUES 
       (1, 1, 2, 'ETH/USDT', 'Ethereum', 'CRYPTO', 2600.00, 2650.00, 19.230769, 50000.00, 961.54, 1.92),
       (1, 1, 2, 'SOL/USDT', 'Solana', 'CRYPTO', 180.00, 185.00, 277.777778, 50000.00, 1388.89, 2.78)
    `);
    console.log('Seeded picks for Priya Patel in Battle 1');
  }

  const now = new Date();
  const ends5 = new Date(now.getTime() + 5 * 60 * 1000);
  const ends10 = new Date(now.getTime() + 10 * 60 * 1000);

  await conn.query('UPDATE trading_battles SET started_at = ?, ends_at = ? WHERE id = 1', [now, ends5]);
  await conn.query('UPDATE trading_battles SET started_at = ?, ends_at = ? WHERE id = 2', [now, ends10]);
  console.log('Synchronized exact timer for battles 1 & 2');

  await conn.end();
  process.exit(0);
}

fix().catch(console.error);
