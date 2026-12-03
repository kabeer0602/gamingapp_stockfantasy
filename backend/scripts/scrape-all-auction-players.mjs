import fs from 'fs';

async function fetchPage(page) {
  const url = `https://www.espncricinfo.com/auction/ipl-2026-auction-1515016/all-players?page=${page}`;
  console.log(`Fetching page ${page}...`);
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
  });
  if (!res.ok) {
    console.error(`Page ${page} failed with ${res.status}`);
    return null;
  }
  const html = await res.text();
  const startIdx = html.indexOf('<script id="__NEXT_DATA__" type="application/json">');
  if (startIdx === -1) return null;
  const jsonStart = html.indexOf('>', startIdx) + 1;
  const jsonEnd = html.indexOf('</script>', jsonStart);
  const jsonStr = html.substring(jsonStart, jsonEnd);
  try {
    const data = JSON.parse(jsonStr);
    return data?.props?.appPageProps?.data?.content?.players || [];
  } catch (err) {
    console.error(`Failed to parse json on page ${page}:`, err.message);
    return null;
  }
}

async function run() {
  const allPlayersMap = new Map();
  for (let page = 1; page <= 25; page++) {
    const players = await fetchPage(page);
    if (!players || players.length === 0) {
      console.log(`No more players at page ${page}`);
      break;
    }
    let addedCount = 0;
    for (const p of players) {
      const id = p.player?.objectId || p.player?.id || p.player?.slug;
      if (id && !allPlayersMap.has(id)) {
        allPlayersMap.set(id, p);
        addedCount++;
      }
    }
    console.log(`Page ${page}: got ${players.length} players, ${addedCount} new. Total unique: ${allPlayersMap.size}`);
    // If page returns players that were all duplicates, we might have hit end or pagination isn't changing
    if (addedCount === 0 && page > 1) {
      console.log(`No new players added on page ${page}, stopping.`);
      break;
    }
    await new Promise(r => setTimeout(r, 600));
  }
  
  console.log(`Total collected: ${allPlayersMap.size}`);
  const list = Array.from(allPlayersMap.values());
  fs.writeFileSync('./scripts/cricinfo_all_players.json', JSON.stringify(list, null, 2));
  console.log('Saved to ./scripts/cricinfo_all_players.json');
}

run().catch(console.error);
