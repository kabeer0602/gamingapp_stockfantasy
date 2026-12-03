import fs from 'fs';

const html = fs.readFileSync('C:\\Users\\kabee\\.gemini\\antigravity-ide\\brain\\d3d8251c-09b8-47df-9c57-5ef4ea4ff033\\.system_generated\\steps\\3343\\content.md', 'utf8');
console.log('Total characters in content.md:', html.length);
const soldIdx = html.indexOf('id="Sold_players"');
console.log('Sold players index:', soldIdx);
if (soldIdx !== -1) {
  console.log('Snippet around sold players:\n', html.slice(soldIdx, soldIdx + 2000));
}
