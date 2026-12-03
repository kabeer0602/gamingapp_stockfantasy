async function analyze() {
  const url = 'https://wassets.hscicdn.com/_next/static/chunks/pages/auction/CiAuctionAllPlayersPage-a6ce268c3a6bfc96.js';
  const res = await fetch(url);
  const text = await res.text();
  console.log('Size:', text.length);

  // Look for URL patterns or API query params
  const regex = /"([^"]*?(?:api|auction|player|hs-consumer)[^"]*?)"/gi;
  let m;
  const tokens = new Set();
  while ((m = regex.exec(text)) !== null) {
    if (m[1].length < 100) tokens.add(m[1]);
  }
  console.log('Tokens found:', Array.from(tokens).slice(0, 50));
}

analyze().catch(console.error);
