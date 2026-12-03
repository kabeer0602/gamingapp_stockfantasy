async function testParams() {
  const tests = [
    'https://www.espncricinfo.com/auction/ipl-2026-auction-1515016/all-players?limit=350',
    'https://www.espncricinfo.com/auction/ipl-2026-auction-1515016/all-players?page=2',
    'https://www.espncricinfo.com/auction/ipl-2026-auction-1515016/all-players?offset=20'
  ];
  for (const u of tests) {
    const res = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
    const html = await res.text();
    const startTag = '<script id="__NEXT_DATA__" type="application/json">';
    const startIndex = html.indexOf(startTag);
    if (startIndex !== -1) {
      const jsonStart = startIndex + startTag.length;
      const jsonEnd = html.indexOf('</script>', jsonStart);
      const nextData = JSON.parse(html.slice(jsonStart, jsonEnd));
      const players = nextData?.props?.appPageProps?.data?.content?.players || [];
      console.log(u, '=> count:', players.length, 'first:', players[0]?.player?.longName, 'last:', players[players.length - 1]?.player?.longName);
    }
  }
}

testParams().catch(console.error);
