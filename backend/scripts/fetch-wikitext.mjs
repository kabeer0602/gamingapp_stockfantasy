import fs from 'fs';

async function fetchWikitext() {
  const url = 'https://en.wikipedia.org/w/api.php?action=parse&page=List_of_2026_Indian_Premier_League_personnel_changes&prop=wikitext&format=json';
  console.log('Fetching wikitext from Wikipedia API...');
  const res = await fetch(url, { headers: { 'User-Agent': 'AntigravityCricketBot/1.0' } });
  const data = await res.json();
  const wikitext = data.parse?.wikitext?.['*'];
  console.log('Wikitext length:', wikitext?.length);
  if (wikitext) {
    fs.writeFileSync('./scripts/ipl_2026_wikitext.txt', wikitext);
    console.log('Saved to ./scripts/ipl_2026_wikitext.txt');
  }
}

fetchWikitext().catch(console.error);
