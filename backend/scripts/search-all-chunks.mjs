async function searchAllChunks() {
  const res = await fetch('https://www.espncricinfo.com/auction/ipl-2026-auction-1515016/all-players', {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  const html = await res.text();
  const scriptRegex = /src="([^"]+\.js)"/g;
  let m;
  const scriptUrls = [];
  while ((m = scriptRegex.exec(html)) !== null) {
    scriptUrls.push(m[1].startsWith('http') ? m[1] : 'https://www.espncricinfo.com' + m[1]);
  }
  console.log('Total scripts to inspect:', scriptUrls.length);

  for (const s of scriptUrls) {
    try {
      const jsRes = await fetch(s);
      const text = await jsRes.text();
      // Look for consumer API calls or endpoints
      const hits = text.match(/https:\/\/hs-consumer-api\.espncricinfo\.com\/[^\s"';)]+/g) ||
                   text.match(/\/v1\/pages\/[^\s"';)]+/g);
      if (hits) {
        console.log(`Script ${s.split('/').pop()} has hits:`, hits);
      }
    } catch(e) {}
  }
}

searchAllChunks().catch(console.error);
