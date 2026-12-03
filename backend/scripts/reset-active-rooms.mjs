import { execute, query } from '../dist/config/db.js';

async function resetActiveRooms() {
  const now = new Date();
  const ends5 = new Date(now.getTime() + 5 * 60 * 1000);

  // Update BAT-BTC1V1 (id 1) to ACTIVE with exact 5 minutes
  await execute(
    "UPDATE trading_battles SET status = 'ACTIVE', duration_minutes = 5, started_at = ?, ends_at = ?, winner_team = NULL, winner_user_ids = NULL, win_reason = 'REGULAR' WHERE id = 1",
    [now, ends5]
  );

  // Update BAT-TECH2V2 (id 2) to ACTIVE with exact 5 minutes
  await execute(
    "UPDATE trading_battles SET status = 'ACTIVE', duration_minutes = 5, started_at = ?, ends_at = ?, winner_team = NULL, winner_user_ids = NULL, win_reason = 'REGULAR' WHERE id = 2",
    [now, ends5]
  );

  const battles = await query("SELECT id, room_code, title, mode, duration_minutes, status, started_at, ends_at FROM trading_battles WHERE id IN (1, 2)");
  for (const b of battles) {
    const diff = Math.floor((new Date(b.ends_at).getTime() - Date.now()) / 1000);
    console.log(`Battle ${b.room_code} [${b.mode}]: duration=${b.duration_minutes}m, diff=${diff}s (~05:00 exact!)`);
  }
  process.exit(0);
}

resetActiveRooms().catch(console.error);
