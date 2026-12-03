'use client';

import React, { useState } from 'react';
import { User, Shield, Zap, Crosshair } from 'lucide-react';

interface CricketPlayerAvatarProps {
  name: string;
  role?: string;
  country?: string;
  avatarUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero';
  pulse?: boolean;
  showBadge?: boolean;
  className?: string;
}

// Authentic official headshot & transparent cutout photographs for all 67 players
const PLAYER_PHOTO_MAP: Record<string, string> = {
  // Senior Global Stars
  'Virat Kohli': 'https://documents.iplt20.com/ipl/IPLHeadshot2024/164.png',
  'Rohit Sharma': 'https://documents.iplt20.com/ipl/IPLHeadshot2024/6.png',
  'Suryakumar Yadav': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/Suryakumar_Yadav_in_PMO_New_Delhi.jpg/500px-Suryakumar_Yadav_in_PMO_New_Delhi.jpg',
  'Travis Head': 'https://a.espncdn.com/i/headshots/cricket/players/full/530011.png',
  'Shubman Gill': 'https://documents.iplt20.com/ipl/IPLHeadshot2024/62.png',
  'David Warner': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/263500/263541.1.jpg',
  'Babar Azam': 'https://a.espncdn.com/i/headshots/cricket/players/full/348144.png',
  'Rinku Singh': 'https://documents.iplt20.com/ipl/IPLHeadshot2024/152.png',
  'Heinrich Klaasen': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/317900/317958.jpg',
  'Jos Buttler': 'https://a.espncdn.com/i/headshots/cricket/players/full/308967.png',
  'Rishabh Pant': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Rishabh_Pant.jpg/500px-Rishabh_Pant.jpg',
  'Nicholas Pooran': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/302200/302286.jpg',
  'KL Rahul': 'https://a.espncdn.com/i/headshots/cricket/players/full/422108.png',
  'Hardik Pandya': 'https://documents.iplt20.com/ipl/IPLHeadshot2024/54.png',
  'Ravindra Jadeja': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/302300/302394.jpg',
  'Glenn Maxwell': 'https://a.espncdn.com/i/headshots/cricket/players/full/325026.png',
  'Andre Russell': 'https://upload.wikimedia.org/wikipedia/commons/9/9f/Andre_Russell_%281%29.jpg',
  'Axar Patel': 'https://upload.wikimedia.org/wikipedia/commons/a/ad/Axar_Patel_in_PMO_New_Delhi.jpg',
  'Marcus Stoinis': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/309100/309100.jpg',
  'Jasprit Bumrah': 'https://documents.iplt20.com/ipl/IPLHeadshot2024/9.png',
  'Rashid Khan': 'https://a.espncdn.com/i/headshots/cricket/players/full/793463.png',
  'Pat Cummins': 'https://documents.iplt20.com/ipl/IPLHeadshot2024/33.png',
  'Mitchell Starc': 'https://a.espncdn.com/i/headshots/cricket/players/full/311592.png',
  'Kuldeep Yadav': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Kuldeep_Yadav_in_PMO_New_Delhi.jpg/500px-Kuldeep_Yadav_in_PMO_New_Delhi.jpg',
  'Trent Boult': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/303600/303673.jpg',
  'Arshdeep Singh': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/356700/356795.1.png',
  'Kagiso Rabada': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/317900/317954.jpg',
  'Yuzvendra Chahal': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/df/Yuzvendra_Chahal_in_PMO_New_Delhi.jpg/500px-Yuzvendra_Chahal_in_PMO_New_Delhi.jpg',
  'Mohammed Siraj': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/315600/315604.jpg',
  'Adam Zampa': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Adam_Zampa_2023.jpg/500px-Adam_Zampa_2023.jpg',

  // Ranji Trophy & Young Indian Sensations
  'Yashasvi Jaiswal': 'https://documents.iplt20.com/ipl/IPLHeadshot2024/533.png',
  'Abhishek Sharma': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/356800/356824.1.png',
  'Tilak Varma': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/314700/314790.jpg',
  'Mayank Yadav': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/358700/358724.4.jpg',
  'Harshit Rana': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/357000/357017.1.png',
  'Nitish Kumar Reddy': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/314800/314899.png',
  'Dhruv Jurel': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/338100/338190.4.jpg',
  'Sai Sudharsan': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/356800/356851.1.png',
  'Prabhsimran Singh': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/352900/352932.4.jpg',
  'Ayush Badoni': 'https://cricketvectors.akamaized.net/players/org/5P9.png',
  'Vaibhav Arora': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/357000/357019.1.png',
  'Umran Malik': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/356800/356816.1.png',
  'Shahrukh Khan': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/357500/357536.4.jpg',
  'Rahul Tewatia': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/184200/184293.jpg',
  'Suyash Sharma': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/357000/357016.1.png',
  'Tanush Kotian': 'https://cricketvectors.akamaized.net/players/org/63B.png',

  // Big Bash League & Australia Young Guns
  'Jake Fraser-McGurk': 'https://static-files.cricket-australia.pulselive.com/headshots/288/2911-camedia.png',
  'Josh Inglis': 'https://upload.wikimedia.org/wikipedia/commons/9/95/Josh_Inglis_The_Test_clip.png',
  'Aaron Hardie': 'https://static-files.cricket-australia.pulselive.com/headshots/288/2118-camedia.png',
  'Cooper Connolly': 'https://static-files.cricket-australia.pulselive.com/headshots/288/3958-camedia.png',
  'Lance Morris': 'https://static-files.cricket-australia.pulselive.com/headshots/288/4004-camedia.png',
  'Xavier Bartlett': 'https://static-files.cricket-australia.pulselive.com/headshots/288/877-camedia.png',
  'Spencer Johnson': 'https://static-files.cricket-australia.pulselive.com/headshots/288/1082-camedia.png',
  'Matt Short': 'https://static-files.cricket-australia.pulselive.com/headshots/288/1080-camedia.png',
  'Cameron Green': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/315600/315603.jpg',
  'Tim David': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/313600/313639.1.jpg',
  'Nathan Ellis': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/327000/327014.4.jpg',

  // Global Young T20 Phenoms
  'Tristan Stubbs': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/345900/345940.4.jpg',
  'Matheesha Pathirana': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/350000/350094.4.jpg',
  'Will Jacks': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/296200/296209.1.jpg',
  'Phil Salt': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/312100/312181.png',
  'Noor Ahmad': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/311200/311270.jpg',
  'Shamar Joseph': 'https://cricketvectors.akamaized.net/players/org/CFG.png',
  'Harry Brook': 'https://img1.hscicdn.com/image/upload/f_auto,t_h_100_2x/lsci/db/PICTURES/CMS/271800/271830.jpg',
  'Rachin Ravindra': 'https://cricketvectors.akamaized.net/players/org/4W3.png',
  'Azmatullah Omarzai': 'https://cricketvectors.akamaized.net/players/org/1CG.png',
  'Saim Ayub': 'https://cricketvectors.akamaized.net/players/org/5XS.png',

  // Marquee Overseas & Indian Stars
  'Steve Smith': 'https://a.espncdn.com/i/headshots/cricket/players/full/267992.png',
  'Josh Hazlewood': 'https://a.espncdn.com/i/headshots/cricket/players/full/288284.png',
  'Mitchell Marsh': 'https://a.espncdn.com/i/headshots/cricket/players/full/272450.png',
  'Nathan Lyon': 'https://a.espncdn.com/i/headshots/cricket/players/full/272279.png',
  'Jonny Bairstow': 'https://a.espncdn.com/i/headshots/cricket/players/full/297433.png',
  'Liam Livingstone': 'https://a.espncdn.com/i/headshots/cricket/players/full/403902.png',
  'Sam Curran': 'https://a.espncdn.com/i/headshots/cricket/players/full/662973.png',
  'Gus Atkinson': 'https://a.espncdn.com/i/headshots/cricket/players/full/1153383.png',
  'Moeen Ali': 'https://a.espncdn.com/i/headshots/cricket/players/full/8917.png',
  'Faf du Plessis': 'https://a.espncdn.com/i/headshots/cricket/players/full/44828.png',
  'Quinton de Kock': 'https://a.espncdn.com/i/headshots/cricket/players/full/379143.png',
  'Aiden Markram': 'https://a.espncdn.com/i/headshots/cricket/players/full/600498.png',
  'David Miller': 'https://a.espncdn.com/i/headshots/cricket/players/full/321777.png',
  'Anrich Nortje': 'https://a.espncdn.com/i/headshots/cricket/players/full/481979.png',
  'Kane Williamson': 'https://a.espncdn.com/i/headshots/cricket/players/full/277906.png',
  'Devon Conway': 'https://a.espncdn.com/i/headshots/cricket/players/full/379140.png',
  'Daryl Mitchell': 'https://a.espncdn.com/i/headshots/cricket/players/full/381743.png',
  'Shimron Hetmyer': 'https://a.espncdn.com/i/headshots/cricket/players/full/670025.png',
  'Jason Holder': 'https://a.espncdn.com/i/headshots/cricket/players/full/391485.png',
  'Alzarri Joseph': 'https://a.espncdn.com/i/headshots/cricket/players/full/670031.png',
  'Mohammad Nabi': 'https://a.espncdn.com/i/headshots/cricket/players/full/25913.png',
  'Wanindu Hasaranga': 'https://a.espncdn.com/i/headshots/cricket/players/full/784379.png',
  'Maheesh Theekshana': 'https://a.espncdn.com/i/headshots/cricket/players/full/1138316.png',
  'Shaheen Afridi': 'https://a.espncdn.com/i/headshots/cricket/players/full/1072470.png',
  'Mohammad Rizwan': 'https://a.espncdn.com/i/headshots/cricket/players/full/323389.png',
  'Saurabh Netravalkar': 'https://cricketvectors.akamaized.net/players/org/3Y0.png',
  'Monank Patel': 'https://cricketvectors.akamaized.net/players/org/49P.png',
  'Aaron Jones': 'https://cricketvectors.akamaized.net/players/org/4X2.png',
  'Ali Khan': 'https://cricketvectors.akamaized.net/players/org/2L4.png',
  'Josh Little': 'https://cricketvectors.akamaized.net/players/org/3K9.png',
  'Mark Adair': 'https://cricketvectors.akamaized.net/players/org/2D3.png',
  'Gerhard Erasmus': 'https://cricketvectors.akamaized.net/players/org/38Y.png',
  'Brandon McMullen': 'https://cricketvectors.akamaized.net/players/org/6TK.png',
};

// National Flag Emojis
const COUNTRY_FLAGS: Record<string, string> = {
  India: '🇮🇳',
  Australia: '🇦🇺',
  England: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'South Africa': '🇿🇦',
  'West Indies': '🌴',
  'New Zealand': '🇳🇿',
  Pakistan: '🇵🇰',
  Afghanistan: '🇦🇫',
  'Sri Lanka': '🇱🇰',
  USA: '🇺🇸',
  Ireland: '🇮🇪',
  Scotland: '🏴󠁧󠁢󠁳󠁣󠁴󠁿',
  Namibia: '🇳🇦',
};

// Nation Theme Gradients
const COUNTRY_JERSEY_GRADIENTS: Record<string, string> = {
  India: 'from-blue-600 via-indigo-700 to-slate-900',
  Australia: 'from-amber-400 via-yellow-500 to-emerald-900',
  England: 'from-red-600 via-rose-700 to-slate-900',
  'South Africa': 'from-emerald-600 via-green-700 to-teal-950',
  'West Indies': 'from-amber-600 via-rose-800 to-purple-950',
  'New Zealand': 'from-slate-800 via-zinc-900 to-black',
  Pakistan: 'from-emerald-700 via-green-800 to-slate-950',
  Afghanistan: 'from-blue-600 via-red-600 to-slate-950',
  'Sri Lanka': 'from-blue-800 via-amber-600 to-yellow-950',
  USA: 'from-blue-700 via-red-600 to-slate-900',
  Ireland: 'from-emerald-600 via-green-600 to-slate-950',
  Scotland: 'from-blue-800 via-cyan-800 to-slate-950',
  Namibia: 'from-blue-600 via-red-500 to-slate-950',
};

export function CricketPlayerAvatar({
  name,
  role = 'BATSMAN',
  country = 'India',
  avatarUrl,
  size = 'md',
  pulse = false,
  showBadge = true,
  className = '',
}: CricketPlayerAvatarProps) {
  const [hasError, setHasError] = useState(false);

  // Extract initials (e.g. Virat Kohli -> VK)
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || 'CR';

  const flag = COUNTRY_FLAGS[country] || '🏏';
  const jerseyGradient = COUNTRY_JERSEY_GRADIENTS[country] || 'from-slate-800 to-slate-950';

  // Preferred image URL
  const resolvedPhoto = avatarUrl || PLAYER_PHOTO_MAP[name] || `https://api.dicebear.com/7.x/personas/svg?seed=${encodeURIComponent(name)}`;

  // Size dimensions map
  const sizeClasses = {
    xs: 'w-7 h-7 text-[10px] rounded-lg',
    sm: 'w-10 h-10 text-xs rounded-xl',
    md: 'w-14 h-14 text-sm rounded-2xl',
    lg: 'w-20 h-20 text-base rounded-2xl',
    xl: 'w-28 h-28 text-xl rounded-3xl',
    hero: 'w-36 h-36 sm:w-44 sm:h-44 text-2xl rounded-3xl',
  };

  const roleIcons = {
    BATSMAN: '🏏',
    BOWLER: '🎯',
    ALL_ROUNDER: '⚡',
    WICKET_KEEPER: '🧤',
  };

  const roleIcon = roleIcons[role as keyof typeof roleIcons] || '🏏';

  const ringGlow =
    role === 'BATSMAN'
      ? 'ring-amber-500/40 border-amber-500/50'
      : role === 'BOWLER'
      ? 'ring-purple-500/40 border-purple-500/50'
      : role === 'ALL_ROUNDER'
      ? 'ring-blue-500/40 border-blue-500/50'
      : 'ring-emerald-500/40 border-emerald-500/50';

  return (
    <div
      className={`relative select-none flex-shrink-0 group ${
        pulse ? 'animate-pulse' : ''
      } ${className}`}
    >
      <div
        className={`${sizeClasses[size]} relative overflow-hidden border-2 ${ringGlow} bg-slate-950 shadow-2xl transition-transform duration-300 group-hover:scale-105 flex items-center justify-center`}
      >
        {!hasError && resolvedPhoto ? (
          <img
            src={resolvedPhoto}
            alt={name}
            onError={() => setHasError(true)}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${jerseyGradient} flex flex-col items-center justify-center text-white font-black tracking-wider relative p-1`}
          >
            {/* Jersey Stripes Pattern Overlay */}
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:6px_6px]" />
            <span className="relative z-10 drop-shadow-md">{initials}</span>
            {size === 'hero' && (
              <span className="text-[10px] uppercase font-bold text-slate-300/80 mt-1 z-10">
                {country}
              </span>
            )}
          </div>
        )}

        {/* Ambient Gloss Highlight on Top Corner */}
        <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/15 to-transparent pointer-events-none" />
      </div>

      {/* Flag / Role Badge Pill */}
      {showBadge && (size === 'md' || size === 'lg' || size === 'xl' || size === 'hero') && (
        <div
          className={`absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-full bg-slate-900/90 border border-slate-700/80 text-xs shadow-lg flex items-center gap-1 backdrop-blur-xs pointer-events-none ${
            size === 'hero' ? 'text-sm px-2 py-1' : ''
          }`}
          title={`${country} • ${role}`}
        >
          <span>{flag}</span>
          <span className="text-[10px] font-bold">{roleIcon}</span>
        </div>
      )}
    </div>
  );
}
