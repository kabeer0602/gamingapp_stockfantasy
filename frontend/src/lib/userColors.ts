// Deterministic distinctive user color palettes for professional multi-user chat

export interface UserColorTheme {
  name: string;
  avatarBg: string;
  avatarText: string;
  senderText: string;
  badgeBg: string;
  badgeBorder: string;
  bubbleBorder: string;
}

const PALETTES: UserColorTheme[] = [
  {
    name: 'Emerald',
    avatarBg: 'bg-emerald-500',
    avatarText: 'text-white',
    senderText: 'text-emerald-700',
    badgeBg: 'bg-emerald-50',
    badgeBorder: 'border-emerald-200',
    bubbleBorder: 'border-emerald-100',
  },
  {
    name: 'Purple',
    avatarBg: 'bg-purple-600',
    avatarText: 'text-white',
    senderText: 'text-purple-700',
    badgeBg: 'bg-purple-50',
    badgeBorder: 'border-purple-200',
    bubbleBorder: 'border-purple-100',
  },
  {
    name: 'Amber',
    avatarBg: 'bg-amber-500',
    avatarText: 'text-white',
    senderText: 'text-amber-700',
    badgeBg: 'bg-amber-50',
    badgeBorder: 'border-amber-200',
    bubbleBorder: 'border-amber-100',
  },
  {
    name: 'Rose',
    avatarBg: 'bg-rose-500',
    avatarText: 'text-white',
    senderText: 'text-rose-700',
    badgeBg: 'bg-rose-50',
    badgeBorder: 'border-rose-200',
    bubbleBorder: 'border-rose-100',
  },
  {
    name: 'Indigo',
    avatarBg: 'bg-indigo-600',
    avatarText: 'text-white',
    senderText: 'text-indigo-700',
    badgeBg: 'bg-indigo-50',
    badgeBorder: 'border-indigo-200',
    bubbleBorder: 'border-indigo-100',
  },
  {
    name: 'Cyan',
    avatarBg: 'bg-teal-500',
    avatarText: 'text-white',
    senderText: 'text-teal-700',
    badgeBg: 'bg-teal-50',
    badgeBorder: 'border-teal-200',
    bubbleBorder: 'border-teal-100',
  },
  {
    name: 'Violet',
    avatarBg: 'bg-violet-600',
    avatarText: 'text-white',
    senderText: 'text-violet-700',
    badgeBg: 'bg-violet-50',
    badgeBorder: 'border-violet-200',
    bubbleBorder: 'border-violet-100',
  },
  {
    name: 'Orange',
    avatarBg: 'bg-orange-500',
    avatarText: 'text-white',
    senderText: 'text-orange-700',
    badgeBg: 'bg-orange-50',
    badgeBorder: 'border-orange-200',
    bubbleBorder: 'border-orange-100',
  },
];

export function getUserColor(identifier: string | number | null | undefined): UserColorTheme {
  if (!identifier) return PALETTES[0];
  const str = String(identifier);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % PALETTES.length;
  return PALETTES[index];
}
