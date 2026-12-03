import { query } from '../dist/config/db.js';

async function check() {
  const activeBattles = await query("SELECT id, room_code, title, mode, duration_minutes, status, started_at, ends_at FROM trading_battles WHERE status = 'ACTIVE'");
  console.log('Active battles:', JSON.stringify(activeBattles, null, 2));

  const allBattles = await query("SELECT id, room_code, title, mode, duration_minutes, status, started_at, ends_at FROM trading_battles ORDER BY id DESC LIMIT 5");
  console.log('Recent 5 battles:', JSON.stringify(allBattles, null, 2));

  console.log('Current Date.now():', new Date().toISOString());

  for (const b of activeBattles) {
    const endsMs = new Date(b.ends_at).getTime();
    const diff = Math.floor((endsMs - Date.now()) / 1000);
    console.log(`Battle ${b.room_code} diff seconds:`, diff, `ends_at:`, b.ends_at);
  }
  process.exit(0);
}

check().catch(console.error);
