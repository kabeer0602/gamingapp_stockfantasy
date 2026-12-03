import fs from 'node:fs';

async function main() {
  console.log('Fetching Cricinfo auction page...');
  const res = await fetch('https://www.espncricinfo.com/auction/ipl-2026-auction-1515016/all-players', {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
    }
  });

  const html = await res.text();
  console.log('HTML size:', html.length);

  const startTag = '<script id="__NEXT_DATA__" type="application/json">';
  const startIndex = html.indexOf(startTag);
  if (startIndex === -1) {
    console.log('No __NEXT_DATA__ found. Checking other JSON scripts...');
    return;
  }

  const jsonStart = startIndex + startTag.length;
  const jsonEnd = html.indexOf('</script>', jsonStart);
  const jsonStr = html.slice(jsonStart, jsonEnd);
  const nextData = JSON.parse(jsonStr);

  console.log('nextData keys:', Object.keys(nextData));
  console.log('nextData.props keys:', Object.keys(nextData.props || {}));
  console.log('nextData.query:', nextData.query);
  fs.writeFileSync('./scripts/cricinfo_raw.json', JSON.stringify(nextData, null, 2));
  console.log('Successfully saved ./scripts/cricinfo_raw.json');
}

main().catch(console.error);
