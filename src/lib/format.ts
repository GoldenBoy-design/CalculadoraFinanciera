import type { Locale } from './i18n';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const currencyPreciseFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const currencyCompactFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const percentFormatter = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

const decimalFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const MONTH_LABELS: Record<Locale, readonly string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  es: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
};

export function formatCurrency(value: number, precise = false): string {
  if (!Number.isFinite(value)) return '$0';
  return precise
    ? currencyPreciseFormatter.format(value)
    : currencyFormatter.format(value);
}

export function formatCompactCurrency(value: number): string {
  if (!Number.isFinite(value)) return '$0';
  if (Math.abs(value) < 1000) return currencyFormatter.format(value);
  return currencyCompactFormatter.format(value);
}

export function formatPercent(value: number, showSign = false): string {
  if (!Number.isFinite(value)) return '0.0%';
  const formatted = percentFormatter.format(value);
  if (showSign && value > 0) return `+${formatted}`;
  return formatted;
}

export function formatRatio(value: number): string {
  if (!Number.isFinite(value)) return '0.00';
  return decimalFormatter.format(value);
}

export function formatYearMonth(ym: string, lang: Locale = 'en'): string {
  const [year, monthStr] = ym.split('-');
  const monthIdx = Number(monthStr) - 1;
  if (!year || Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return ym;
  }
  return `${MONTH_LABELS[lang][monthIdx]} ${year}`;
}
