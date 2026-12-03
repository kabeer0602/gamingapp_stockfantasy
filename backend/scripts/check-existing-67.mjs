import { query } from '../dist/config/db.js';

async function checkCurrent() {
  const players = await query('SELECT id, name, country, role, base_price_credits FROM cricket_players ORDER BY id ASC');
  console.log(`Current players count: ${players.length}`);
  
  const ind = players.filter(p => p.country === 'India');
  const overseas = players.filter(p => p.country !== 'India');
  console.log(`Indian: ${ind.length}, Overseas: ${overseas.length}`);
  
  // High base price >= 100 or known capped
  console.log('Sample Indian:', ind.slice(0, 5).map(p => `${p.name} (${p.base_price_credits})`));
  console.log('Sample Overseas:', overseas.slice(0, 5).map(p => `${p.name} (${p.country}, ${p.base_price_credits})`));
  process.exit(0);
}

checkCurrent().catch(console.error);
