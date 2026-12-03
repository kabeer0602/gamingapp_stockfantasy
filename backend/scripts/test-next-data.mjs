async function test() {
  const urls = [
    'https://www.espncricinfo.com/_next/data/-RvmnfSTE_vEtK5FGQGOW/auction/ipl-2026-auction-1515016/all-players.json',
    'https://www.espncricinfo.com/_next/data/-RvmnfSTE_vEtK5FGQGOW/en/auction/ipl-2026-auction-1515016/all-players.json',
    'https://www.espncricinfo.com/_next/data/-RvmnfSTE_vEtK5FGQGOW/auction/ipl-2026-auction-1515016/all-players.json?page=2',
    'https://www.espncricinfo.com/_next/data/-RvmnfSTE_vEtK5FGQGOW/auction/ipl-2026-auction-1515016/all-players.json?page=2&slug=ipl-2026-auction-1515016'
  ];
  for (const u of urls) {
    try {
      const res = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      console.log(u, '=>', res.status);
      if (res.ok) {
        const json = await res.json();
        const players = json?.pageProps?.data?.content?.players || json?.pageProps?.appPageProps?.data?.content?.players;
        console.log('Players count:', players?.length, 'first:', players?.[0]?.player?.longName);
      }
    } catch (e) {
      console.log(u, '=> Error:', e.message);
    }
  }
}
test();
