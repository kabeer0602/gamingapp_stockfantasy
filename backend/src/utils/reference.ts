export function generateReference(prefix: 'ORD' | 'DEP' | 'WTH' | 'TXN' | 'TCK'): string {
  const year = new Date().getFullYear();
  const random = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${year}-${random}`;
}

export function generateReferralCode(name: string): string {
  const cleanName = name.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 4) || 'USER';
  const random = Math.floor(1000 + Math.random() * 9000);
  return `FIN-${cleanName}${random}`;
}

export function maskBankAccount(acc: string | null | undefined): string {
  if (!acc) return '••••••••••••';
  if (acc.length <= 4) return acc;
  return '•'.repeat(Math.max(acc.length - 4, 6)) + acc.slice(-4);
}
