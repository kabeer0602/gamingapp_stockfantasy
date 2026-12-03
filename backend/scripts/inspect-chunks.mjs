async function check() {
  const res = await fetch('https://www.espncricinfo.com/auction/ipl-2026-auction-1515016/all-players', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const html = await res.text();
  const scriptRegex = /src="([^"]+\.js)"/g;
  let m;
  const scriptUrls = [];
  while ((m = scriptRegex.exec(html)) !== null) {
    scriptUrls.push(m[1]);
  }
  console.log('Total scripts found:', scriptUrls.length);

  for (const s of scriptUrls) {
    const fullUrl = s.startsWith('http') ? s : 'https://www.espncricinfo.com' + s;
    if (fullUrl.includes('all-players') || fullUrl.includes('auction')) {
      console.log('Fetching JS chunk:', fullUrl);
      const jsRes = await fetch(fullUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const js = await jsRes.text();
      // Search for API endpoint patterns in JS
      const apiMatches = js.match(/https?:\/\/[a-zA-Z0-9.-]+\/v1\/pages\/[a-zA-Z0-9_/?&=.-]+/g) ||
                         js.match(/\/v1\/pages\/[a-zA-Z0-9_/?&=.-]+/g);
      if (apiMatches) {
        console.log('Found API endpoints in chunk:', apiMatches);
      }
    }
  }
}

check().catch(console.error);
