import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...args) {
  return twMerge(clsx(args));
}

const symbols = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'د.إ',
  SAR: '﷼',
  AUD: 'A$',
  CAD: 'C$',
  JPY: '¥',
  PKR: '₨',
};

export function formatMoney(value, currency = 'INR') {
  const n = Number(value || 0);
  const sym = symbols[currency] || currency + ' ';
  const formatted = Math.abs(n).toLocaleString(undefined, {
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${n < 0 ? '-' : ''}${sym}${formatted}`;
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function monthStr(d = new Date()) {
  return d.toISOString().slice(0, 7);
}

export function monthLabel(ym) {
  const [y, m] = ym.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

export const CATEGORY_COLORS = [
  '#6366f1', '#ec4899', '#22c55e', '#f59e0b', '#06b6d4',
  '#ef4444', '#a855f7', '#84cc16', '#f97316', '#0ea5e9',
];

export function colorFor(index) {
  return CATEGORY_COLORS[index % CATEGORY_COLORS.length];
}
