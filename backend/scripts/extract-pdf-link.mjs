async function extractPdf() {
  const url = 'https://www.iplt20.com/news/article/tata-ipl-2026-player-auction-list-announced';
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  console.log('Status:', res.status);
  const html = await res.text();

  const regex = /href="([^"]+)"/g;
  let m;
  const links = [];
  while ((m = regex.exec(html)) !== null) {
    links.push(m[1]);
  }
  const filtered = links.filter(l => l.includes('.pdf') || l.includes('document') || l.includes('auction'));
  console.log('Filtered links:', filtered);
  const pdfMatch = html.match(/https?:\/\/[^\s"]+\.pdf/i);
  console.log('Direct PDF match:', pdfMatch ? pdfMatch[0] : 'None');
}

extractPdf().catch(console.error);
