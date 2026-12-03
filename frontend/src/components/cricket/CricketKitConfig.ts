export interface KitPreset {
  id: string;
  name: string;
  color: string;
  accent: string;
  bg: string;
  border: string;
  text: string;
  badgeBg: string;
  jerseyCss: string;
}

export interface LogoPreset {
  id: string;
  emoji: string;
  name: string;
  theme: string;
}

export interface HomeGround {
  id: string;
  name: string;
  city: string;
  capacity: string;
  pitchType: string;
  pitchDescription: string;
  icon: string;
}

export const KIT_PRESETS: KitPreset[] = [
  {
    id: 'mumbai_blue',
    name: 'Mumbai Navy & Gold',
    color: '#1e3a8a',
    accent: '#f59e0b',
    bg: 'from-blue-950 via-blue-900 to-slate-950',
    border: 'border-blue-500/70',
    text: 'text-blue-400',
    badgeBg: 'bg-blue-600',
    jerseyCss: 'linear-gradient(135deg, #1e3a8a 0%, #172554 60%, #f59e0b 100%)',
  },
  {
    id: 'chennai_yellow',
    name: 'Chennai Yellow & Blue',
    color: '#eab308',
    accent: '#1e40af',
    bg: 'from-amber-950 via-yellow-950 to-slate-950',
    border: 'border-yellow-500/70',
    text: 'text-yellow-400',
    badgeBg: 'bg-yellow-500',
    jerseyCss: 'linear-gradient(135deg, #eab308 0%, #ca8a04 60%, #1e40af 100%)',
  },
  {
    id: 'bangalore_red',
    name: 'Bangalore Crimson & Gold',
    color: '#991b1b',
    accent: '#fbbf24',
    bg: 'from-red-950 via-rose-950 to-slate-950',
    border: 'border-red-500/70',
    text: 'text-red-400',
    badgeBg: 'bg-red-600',
    jerseyCss: 'linear-gradient(135deg, #991b1b 0%, #450a0a 60%, #fbbf24 100%)',
  },
  {
    id: 'kolkata_purple',
    name: 'Kolkata Purple & Gold',
    color: '#581c87',
    accent: '#f59e0b',
    bg: 'from-purple-950 via-fuchsia-950 to-slate-950',
    border: 'border-purple-500/70',
    text: 'text-purple-400',
    badgeBg: 'bg-purple-600',
    jerseyCss: 'linear-gradient(135deg, #581c87 0%, #3b0764 60%, #f59e0b 100%)',
  },
  {
    id: 'hyderabad_orange',
    name: 'Hyderabad Sunfire & Black',
    color: '#c2410c',
    accent: '#fb923c',
    bg: 'from-orange-950 via-amber-950 to-slate-950',
    border: 'border-orange-500/70',
    text: 'text-orange-400',
    badgeBg: 'bg-orange-600',
    jerseyCss: 'linear-gradient(135deg, #c2410c 0%, #431407 60%, #fb923c 100%)',
  },
  {
    id: 'delhi_teal',
    name: 'Delhi Teal & Crimson',
    color: '#0f766e',
    accent: '#ef4444',
    bg: 'from-teal-950 via-slate-900 to-slate-950',
    border: 'border-teal-500/70',
    text: 'text-teal-400',
    badgeBg: 'bg-teal-600',
    jerseyCss: 'linear-gradient(135deg, #0f766e 0%, #134e4a 60%, #ef4444 100%)',
  },
  {
    id: 'rajasthan_pink',
    name: 'Rajasthan Royal Pink & Blue',
    color: '#be185d',
    accent: '#2563eb',
    bg: 'from-pink-950 via-rose-950 to-slate-950',
    border: 'border-pink-500/70',
    text: 'text-pink-400',
    badgeBg: 'bg-pink-600',
    jerseyCss: 'linear-gradient(135deg, #be185d 0%, #500724 60%, #2563eb 100%)',
  },
  {
    id: 'gujarat_midnight',
    name: 'Gujarat Midnight & Platinum',
    color: '#1e293b',
    accent: '#38bdf8',
    bg: 'from-slate-900 via-sky-950 to-slate-950',
    border: 'border-sky-500/70',
    text: 'text-sky-400',
    badgeBg: 'bg-sky-600',
    jerseyCss: 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #38bdf8 100%)',
  },
];

export const LOGO_PRESETS: LogoPreset[] = [
  { id: 'lion', emoji: '🦁', name: 'Royal Lion', theme: 'Regal, Fierce' },
  { id: 'tiger', emoji: '🐯', name: 'Bengal Tiger', theme: 'Aggressive, Powerful' },
  { id: 'eagle', emoji: '🦅', name: 'Deccan Eagle', theme: 'Speed, Vision' },
  { id: 'bull', emoji: '🐂', name: 'Capital Bull', theme: 'Strength, Unstoppable' },
  { id: 'dragon', emoji: '🐲', name: 'Gujarat Dragon', theme: 'Mythic, Dominant' },
  { id: 'phoenix', emoji: '🔥', name: 'Rising Phoenix', theme: 'Resilient, Fiery' },
  { id: 'crown', emoji: '👑', name: 'Kings Crown', theme: 'Prestige, Elite' },
  { id: 'sword', emoji: '⚔️', name: 'Knight Sword', theme: 'Warrior Spirit' },
  { id: 'lightning', emoji: '⚡', name: 'Thunder Bolt', theme: 'Electrifying, Fast' },
  { id: 'star', emoji: '⭐', name: 'Superstar', theme: 'All-Star, Dazzling' },
  { id: 'cricket', emoji: '🏏', name: 'Cricket XI', theme: 'Pure Cricket Passion' },
  { id: 'trophy', emoji: '🏆', name: 'Champions Cup', theme: 'Victorious, Glory' },
];

export const HOME_GROUNDS: HomeGround[] = [
  {
    id: 'wankhede',
    name: 'Wankhede Stadium',
    city: 'Mumbai',
    capacity: '33,000',
    pitchType: 'Batting Friendly',
    pitchDescription: 'Red soil with true bounce, short square boundaries, evening dew favor chases.',
    icon: '🌊',
  },
  {
    id: 'eden',
    name: 'Eden Gardens',
    city: 'Kolkata',
    capacity: '66,000',
    pitchType: 'Balanced / Spin',
    pitchDescription: 'Historic colossal arena with reliable pace early on and sharp turn late.',
    icon: '🏟️',
  },
  {
    id: 'chidambaram',
    name: 'MA Chidambaram Stadium (Chepauk)',
    city: 'Chennai',
    capacity: '38,000',
    pitchType: 'Spin Paradise',
    pitchDescription: 'Dry, abrasive surface with grip and variable bounce. Fortress for spin bowling.',
    icon: '🏰',
  },
  {
    id: 'narendra_modi',
    name: 'Narendra Modi Stadium',
    city: 'Ahmedabad',
    capacity: '1,32,000',
    pitchType: 'Pace & Bounce',
    pitchDescription: 'World\'s largest cricket arena. Massive outfields, high carry and red/black soil.',
    icon: '🏛️',
  },
  {
    id: 'chinnaswamy',
    name: 'M Chinnaswamy Stadium',
    city: 'Bengaluru',
    capacity: '35,000',
    pitchType: 'Six-Hitting Heaven',
    pitchDescription: 'High altitude, short straight boundaries, lightning outfield. High 200+ totals.',
    icon: '🚀',
  },
  {
    id: 'arun_jaitley',
    name: 'Arun Jaitley Stadium (Kotla)',
    city: 'Delhi',
    capacity: '41,000',
    pitchType: 'Batting / Dew Factor',
    pitchDescription: 'Compact ground with fast outfield. Toss is vital with substantial second-innings dew.',
    icon: '⚡',
  },
  {
    id: 'rajiv_gandhi',
    name: 'Rajiv Gandhi Intl. Stadium',
    city: 'Hyderabad',
    capacity: '55,000',
    pitchType: 'Hard Surface',
    pitchDescription: 'Hard flat track where fast bowlers who hit the deck hard and power-hitters thrive.',
    icon: '🦅',
  },
  {
    id: 'sawai',
    name: 'Sawai Mansingh Stadium',
    city: 'Jaipur',
    capacity: '30,000',
    pitchType: 'Large Outfield',
    pitchDescription: 'Generous boundaries rewarding running between wickets and tactical spin craft.',
    icon: '👑',
  },
  {
    id: 'pca',
    name: 'PCA IS Bindra Stadium',
    city: 'Mohali',
    capacity: '26,000',
    pitchType: 'Fast & Green',
    pitchDescription: 'Pacy pitch offering early movement to swing bowlers under light evening breeze.',
    icon: '🦁',
  },
  {
    id: 'dy_patil',
    name: 'DY Patil Sports Stadium',
    city: 'Navi Mumbai',
    capacity: '55,000',
    pitchType: 'True Bounce T20',
    pitchDescription: 'World-class surface with consistent carry, ideal for thrilling strokeplay.',
    icon: '🌟',
  },
];
