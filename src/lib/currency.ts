export interface CurrencyOption {
  code: string;
  symbol: string;
  label: string;
  approxUsdRate: number;
}

export interface CountryOption {
  code: string;
  name: string;
  defaultCurrency: string;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'USD', symbol: '$', label: 'US Dollar (USD)', approxUsdRate: 1 },
  { code: 'BDT', symbol: '৳', label: 'Bangladeshi Taka (BDT)', approxUsdRate: 120 },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR)', approxUsdRate: 0.92 },
  { code: 'GBP', symbol: '£', label: 'British Pound (GBP)', approxUsdRate: 0.79 },
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (INR)', approxUsdRate: 84 },
  { code: 'PKR', symbol: 'Rs', label: 'Pakistani Rupee (PKR)', approxUsdRate: 278 },
  { code: 'PHP', symbol: '₱', label: 'Philippine Peso (PHP)', approxUsdRate: 57 },
  { code: 'NGN', symbol: '₦', label: 'Nigerian Naira (NGN)', approxUsdRate: 1600 },
  { code: 'IDR', symbol: 'Rp', label: 'Indonesian Rupiah (IDR)', approxUsdRate: 15800 },
  { code: 'AED', symbol: 'AED', label: 'UAE Dirham (AED)', approxUsdRate: 3.67 },
  { code: 'SAR', symbol: 'SAR', label: 'Saudi Riyal (SAR)', approxUsdRate: 3.75 },
  { code: 'CAD', symbol: 'C$', label: 'Canadian Dollar (CAD)', approxUsdRate: 1.38 },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar (AUD)', approxUsdRate: 1.52 },
];

export const COUNTRIES: CountryOption[] = [
  { code: 'GLOBAL', name: 'Worldwide / Global', defaultCurrency: 'USD' },
  { code: 'BD', name: 'Bangladesh', defaultCurrency: 'BDT' },
  { code: 'US', name: 'United States', defaultCurrency: 'USD' },
  { code: 'GB', name: 'United Kingdom', defaultCurrency: 'GBP' },
  { code: 'IN', name: 'India', defaultCurrency: 'INR' },
  { code: 'PK', name: 'Pakistan', defaultCurrency: 'PKR' },
  { code: 'PH', name: 'Philippines', defaultCurrency: 'PHP' },
  { code: 'NG', name: 'Nigeria', defaultCurrency: 'NGN' },
  { code: 'ID', name: 'Indonesia', defaultCurrency: 'IDR' },
  { code: 'AE', name: 'United Arab Emirates', defaultCurrency: 'AED' },
  { code: 'SA', name: 'Saudi Arabia', defaultCurrency: 'SAR' },
  { code: 'CA', name: 'Canada', defaultCurrency: 'CAD' },
  { code: 'AU', name: 'Australia', defaultCurrency: 'AUD' },
  { code: 'DE', name: 'Germany', defaultCurrency: 'EUR' },
  { code: 'MY', name: 'Malaysia', defaultCurrency: 'USD' },
];

export function formatApproxCurrency(
  usdAmount: number | undefined,
  currencyCode: string,
  locale: 'en' | 'bn' = 'en'
): string {
  if (typeof usdAmount !== 'number' || !Number.isFinite(usdAmount)) return '—';
  const entry = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  const converted = usdAmount * entry.approxUsdRate;
  try {
    return new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-US', {
      style: 'currency',
      currency: entry.code,
      maximumFractionDigits: converted >= 100 ? 0 : 2,
    }).format(converted);
  } catch {
    return `${entry.symbol}${converted.toFixed(2)}`;
  }
}

export function formatNumber(value: number, locale: 'en' | 'bn' = 'en'): string {
  try {
    return new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-US').format(value);
  } catch {
    return String(value);
  }
}

export function formatDate(
  msOrIso: number | string | undefined,
  locale: 'en' | 'bn' = 'en'
): string {
  if (!msOrIso) return '—';
  const date = typeof msOrIso === 'number' ? new Date(msOrIso) : new Date(msOrIso);
  if (Number.isNaN(date.getTime())) return String(msOrIso);
  try {
    return new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getCountryName(code: string): string {
  return COUNTRIES.find((c) => c.code === code)?.name || code;
}
