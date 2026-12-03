import fs from 'fs';

const text = fs.readFileSync('./scripts/ipl_2026_wikitext.txt', 'utf8');

const retIdx = text.indexOf('=== Retained players ===');
const auctionIdx = text.indexOf('== Auction ==');
const retText = text.substring(retIdx, auctionIdx);

console.log('Retained section length:', retText.length);
const rows = retText.split('|-');
console.log('Retained table rows count:', rows.length);
if (rows.length > 2) {
  console.log('Sample row 1:', rows[1]);
  console.log('Sample row 2:', rows[2]);
  console.log('Sample row 3:', rows[3]);
}
