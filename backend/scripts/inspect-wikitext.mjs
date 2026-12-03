import fs from 'fs';

const text = fs.readFileSync('./scripts/ipl_2026_wikitext.txt', 'utf8');

// Find all headings
const headings = text.match(/==+[^=]+==+/g);
console.log('Headings:', headings);

// Find tables
const tables = text.split('{|');
console.log('Total tables:', tables.length - 1);

// Look for player rows in tables
const playerRows = [];
const lines = text.split('\n');
for (const line of lines) {
  if (line.includes('{{sortname|') || line.includes('{{Sortname|') || line.includes('{{player|')) {
    playerRows.push(line);
  }
}
console.log('Sortname / player rows:', playerRows.length);
console.log('Sample 10:', playerRows.slice(0, 10));
