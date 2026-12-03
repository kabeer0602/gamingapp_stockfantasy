import fs from 'fs';
import { randomUUID } from 'crypto';

// Load existing 67 players to preserve their IDs, uuids, names, and photos
const existing67 = JSON.parse(fs.readFileSync('./scripts/existing_67_players.json', 'utf8'));

console.log(`Loaded ${existing67.length} existing players from DB.`);

// Map of existing names to avoid collisions
const existingNames = new Set(existing67.map(p => p.name.trim().toLowerCase()));

// 16 Capped Indian players in existing 67:
const cappedIndianNames = new Set([
  'Virat Kohli', 'Rohit Sharma', 'Suryakumar Yadav', 'Shubman Gill', 'Rinku Singh',
  'Rishabh Pant', 'KL Rahul', 'Hardik Pandya', 'Ravindra Jadeja', 'Axar Patel',
  'Jasprit Bumrah', 'Kuldeep Yadav', 'Arshdeep Singh', 'Yuzvendra Chahal',
  'Mohammed Siraj', 'Yashasvi Jaiswal'
].map(s => s.toLowerCase()));

// Mark existing players with is_capped
for (const p of existing67) {
  if (p.country === 'India') {
    p.is_capped = cappedIndianNames.has(p.name.trim().toLowerCase());
  } else {
    // All 36 existing overseas players are internationally capped stars
    p.is_capped = true;
  }
}

const existingIndCapped = existing67.filter(p => p.country === 'India' && p.is_capped).length;
const existingIndUncapped = existing67.filter(p => p.country === 'India' && !p.is_capped).length;
const existingOvsCapped = existing67.filter(p => p.country !== 'India' && p.is_capped).length;
const existingOvsUncapped = existing67.filter(p => p.country !== 'India' && !p.is_capped).length;

console.log(`Existing Breakdown:
- Indian Capped: ${existingIndCapped} (Target: 16, Need: ${16 - existingIndCapped})
- Indian Uncapped: ${existingIndUncapped} (Target: 224, Need: ${224 - existingIndUncapped})
- Overseas Capped: ${existingOvsCapped} (Target: 96, Need: ${96 - existingOvsCapped})
- Overseas Uncapped: ${existingOvsUncapped} (Target: 14, Need: ${14 - existingOvsUncapped})
`);
