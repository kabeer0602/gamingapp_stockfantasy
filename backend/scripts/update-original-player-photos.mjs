import 'dotenv/config';
import mysql from 'mysql2/promise';

export const ORIGINAL_CRICKET_PHOTOS = {
  1: {
    name: 'Virat Kohli',
    url: 'https://documents.iplt20.com/ipl/IPLHeadshot2024/164.png',
  },
  2: {
    name: 'Rohit Sharma',
    url: 'https://documents.iplt20.com/ipl/IPLHeadshot2024/6.png',
  },
  3: {
    name: 'Suryakumar Yadav',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/Suryakumar_Yadav_in_PMO_New_Delhi.jpg/500px-Suryakumar_Yadav_in_PMO_New_Delhi.jpg',
  },
  4: {
    name: 'Travis Head',
    url: 'https://a.espncdn.com/i/headshots/cricket/players/full/530011.png',
  },
  5: {
    name: 'Shubman Gill',
    url: 'https://documents.iplt20.com/ipl/IPLHeadshot2024/62.png',
  },
  6: {
    name: 'David Warner',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/263500/263541.1.jpg',
  },
  7: {
    name: 'Babar Azam',
    url: 'https://a.espncdn.com/i/headshots/cricket/players/full/348144.png',
  },
  8: {
    name: 'Rinku Singh',
    url: 'https://documents.iplt20.com/ipl/IPLHeadshot2024/152.png',
  },
  9: {
    name: 'Heinrich Klaasen',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/317900/317958.jpg',
  },
  10: {
    name: 'Jos Buttler',
    url: 'https://a.espncdn.com/i/headshots/cricket/players/full/308967.png',
  },
  11: {
    name: 'Rishabh Pant',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Rishabh_Pant.jpg/500px-Rishabh_Pant.jpg',
  },
  12: {
    name: 'Nicholas Pooran',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/302200/302286.jpg',
  },
  13: {
    name: 'KL Rahul',
    url: 'https://a.espncdn.com/i/headshots/cricket/players/full/422108.png',
  },
  14: {
    name: 'Hardik Pandya',
    url: 'https://documents.iplt20.com/ipl/IPLHeadshot2024/54.png',
  },
  15: {
    name: 'Ravindra Jadeja',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/302300/302394.jpg',
  },
  16: {
    name: 'Glenn Maxwell',
    url: 'https://a.espncdn.com/i/headshots/cricket/players/full/325026.png',
  },
  17: {
    name: 'Andre Russell',
    url: 'https://upload.wikimedia.org/wikipedia/commons/9/9f/Andre_Russell_%281%29.jpg',
  },
  18: {
    name: 'Axar Patel',
    url: 'https://upload.wikimedia.org/wikipedia/commons/a/ad/Axar_Patel_in_PMO_New_Delhi.jpg',
  },
  19: {
    name: 'Marcus Stoinis',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/309100/309100.jpg',
  },
  20: {
    name: 'Jasprit Bumrah',
    url: 'https://documents.iplt20.com/ipl/IPLHeadshot2024/9.png',
  },
  21: {
    name: 'Rashid Khan',
    url: 'https://a.espncdn.com/i/headshots/cricket/players/full/793463.png',
  },
  22: {
    name: 'Pat Cummins',
    url: 'https://documents.iplt20.com/ipl/IPLHeadshot2024/33.png',
  },
  23: {
    name: 'Mitchell Starc',
    url: 'https://a.espncdn.com/i/headshots/cricket/players/full/311592.png',
  },
  24: {
    name: 'Kuldeep Yadav',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Kuldeep_Yadav_in_PMO_New_Delhi.jpg/500px-Kuldeep_Yadav_in_PMO_New_Delhi.jpg',
  },
  25: {
    name: 'Trent Boult',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/303600/303673.jpg',
  },
  26: {
    name: 'Arshdeep Singh',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/356700/356795.1.png',
  },
  27: {
    name: 'Kagiso Rabada',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/317900/317954.jpg',
  },
  28: {
    name: 'Yuzvendra Chahal',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/df/Yuzvendra_Chahal_in_PMO_New_Delhi.jpg/500px-Yuzvendra_Chahal_in_PMO_New_Delhi.jpg',
  },
  29: {
    name: 'Mohammed Siraj',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/315600/315604.jpg',
  },
  30: {
    name: 'Adam Zampa',
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Adam_Zampa_2023.jpg/500px-Adam_Zampa_2023.jpg',
  },
  31: {
    name: 'Yashasvi Jaiswal',
    url: 'https://documents.iplt20.com/ipl/IPLHeadshot2024/533.png',
  },
  32: {
    name: 'Abhishek Sharma',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/356800/356824.1.png',
  },
  33: {
    name: 'Tilak Varma',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/314700/314790.jpg',
  },
  34: {
    name: 'Mayank Yadav',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/358700/358724.4.jpg',
  },
  35: {
    name: 'Harshit Rana',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/357000/357017.1.png',
  },
  36: {
    name: 'Nitish Kumar Reddy',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/314800/314899.png',
  },
  37: {
    name: 'Dhruv Jurel',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/338100/338190.4.jpg',
  },
  38: {
    name: 'Sai Sudharsan',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/356800/356851.1.png',
  },
  39: {
    name: 'Prabhsimran Singh',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/352900/352932.4.jpg',
  },
  40: {
    name: 'Ayush Badoni',
    url: 'https://cricketvectors.akamaized.net/players/org/5P9.png',
  },
  41: {
    name: 'Vaibhav Arora',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/357000/357019.1.png',
  },
  42: {
    name: 'Umran Malik',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/356800/356816.1.png',
  },
  43: {
    name: 'Shahrukh Khan',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/357500/357536.4.jpg',
  },
  44: {
    name: 'Rahul Tewatia',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/184200/184293.jpg',
  },
  45: {
    name: 'Suyash Sharma',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/357000/357016.1.png',
  },
  46: {
    name: 'Tanush Kotian',
    url: 'https://cricketvectors.akamaized.net/players/org/63B.png',
  },
  47: {
    name: 'Jake Fraser-McGurk',
    url: 'https://static-files.cricket-australia.pulselive.com/headshots/288/2911-camedia.png',
  },
  48: {
    name: 'Josh Inglis',
    url: 'https://upload.wikimedia.org/wikipedia/commons/9/95/Josh_Inglis_The_Test_clip.png',
  },
  49: {
    name: 'Aaron Hardie',
    url: 'https://static-files.cricket-australia.pulselive.com/headshots/288/2118-camedia.png',
  },
  50: {
    name: 'Cooper Connolly',
    url: 'https://static-files.cricket-australia.pulselive.com/headshots/288/3958-camedia.png',
  },
  51: {
    name: 'Lance Morris',
    url: 'https://static-files.cricket-australia.pulselive.com/headshots/288/4004-camedia.png',
  },
  52: {
    name: 'Xavier Bartlett',
    url: 'https://static-files.cricket-australia.pulselive.com/headshots/288/877-camedia.png',
  },
  53: {
    name: 'Spencer Johnson',
    url: 'https://static-files.cricket-australia.pulselive.com/headshots/288/1082-camedia.png',
  },
  54: {
    name: 'Matt Short',
    url: 'https://static-files.cricket-australia.pulselive.com/headshots/288/1080-camedia.png',
  },
  55: {
    name: 'Cameron Green',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/315600/315603.jpg',
  },
  56: {
    name: 'Tim David',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/313600/313639.1.jpg',
  },
  57: {
    name: 'Nathan Ellis',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/327000/327014.4.jpg',
  },
  58: {
    name: 'Tristan Stubbs',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/345900/345940.4.jpg',
  },
  59: {
    name: 'Matheesha Pathirana',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/350000/350094.4.jpg',
  },
  60: {
    name: 'Will Jacks',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/296200/296209.1.jpg',
  },
  61: {
    name: 'Phil Salt',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/312100/312181.png',
  },
  62: {
    name: 'Noor Ahmad',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/311200/311270.jpg',
  },
  63: {
    name: 'Shamar Joseph',
    url: 'https://cricketvectors.akamaized.net/players/org/CFG.png',
  },
  64: {
    name: 'Harry Brook',
    url: 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/271800/271830.jpg',
  },
  65: {
    name: 'Rachin Ravindra',
    url: 'https://cricketvectors.akamaized.net/players/org/4W3.png',
  },
  66: {
    name: 'Azmatullah Omarzai',
    url: 'https://cricketvectors.akamaized.net/players/org/1CG.png',
  },
  67: {
    name: 'Saim Ayub',
    url: 'https://cricketvectors.akamaized.net/players/org/5XS.png',
  },
};

async function updatePlayerPhotos() {
  console.log('--- CRICKET PLAYER PHOTO UPDATE START ---');
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'invest_platform_db',
    port: Number(process.env.DB_PORT) || 3306,
  });

  let verifiedCount = 0;
  let updatedCount = 0;

  for (const [idStr, info] of Object.entries(ORIGINAL_CRICKET_PHOTOS)) {
    const id = Number(idStr);
    let status = 'UNKNOWN';
    try {
      const res = await fetch(info.url, { method: 'HEAD', headers: { 'User-Agent': 'Mozilla/5.0' } });
      status = res.status;
      if (res.ok) verifiedCount++;
    } catch(err) {
      status = 'ERR: ' + err.message;
    }

    console.log(`[${id}/67] ${info.name.padEnd(22)} -> HTTP ${status} | ${info.url.slice(0, 75)}...`);

    // Update player in database
    await pool.query('UPDATE cricket_players SET avatar_url = ? WHERE id = ?', [info.url, id]);
    updatedCount++;
  }

  console.log('--- SUMMARY ---');
  console.log(`Verified 200 OK: ${verifiedCount} / 67`);
  console.log(`Updated in DB:   ${updatedCount} / 67`);

  await pool.end();
}

updatePlayerPhotos().catch(console.error);
