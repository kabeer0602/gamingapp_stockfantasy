import fs from 'fs';

const text = fs.readFileSync('./scripts/ipl_2026_wikitext.txt', 'utf8');

const soldIdx = text.indexOf('=== Sold players ===');
const nextSection = text.indexOf('== Support staff changes ==');
const soldText = text.substring(soldIdx, nextSection);

console.log('Sold section length:', soldText.length);
const rows = soldText.split('|-');
console.log('Sold table rows count:', rows.length);
if (rows.length > 2) {
  console.log('Sample row 1:', rows[1]);
  console.log('Sample row 2:', rows[2]);
}
