import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency amount into Indian Rupee (INR) representation
 */
export function formatINR(amount: number | string | null | undefined): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : (amount ?? 0);
  if (isNaN(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Mask mobile numbers for security (e.g. +91 98765 43201 -> +91 98•••••201)
 */
export function maskMobile(mobile: string | null | undefined): string {
  if (!mobile) return '••••••••••';
  const clean = String(mobile || '').replace(/\s+/g, '');
  if (clean.length < 8) return clean;
  const start = clean.slice(0, 5);
  const end = clean.slice(-3);
  return `${start}•••••${end}`;
}

/**
 * Mask bank account numbers (e.g. 50100456789123 -> ••••••••••9123)
 */
export function maskBankAccount(acc: string | null | undefined): string {
  if (!acc) return '••••••••••••';
  if (acc.length <= 4) return acc;
  return '•'.repeat(Math.max(acc.length - 4, 6)) + acc.slice(-4);
}

/**
 * Format dates cleanly
 */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '—';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Generate unique business reference numbers
 */
export function generateReference(prefix: 'ORD' | 'DEP' | 'WTH' | 'TXN' | 'TCK'): string {
  const year = new Date().getFullYear();
  const random = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${year}-${random}`;
}

/**
 * Generate unique referral codes
 */
export function generateReferralCode(name: string): string {
  const cleanName = String(name || '').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 4) || 'USER';
  const random = Math.floor(1000 + Math.random() * 9000);
  return `FIN-${cleanName}${random}`;
}

/**
 * Default profile avatar image URL used across the platform
 */
export const DEFAULT_AVATAR = '/default-avatar.svg';

