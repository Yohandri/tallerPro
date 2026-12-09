import { useEffect, useState } from 'react';

export interface CurrencySettings {
  exchangeRate: number | null;
  showVes: boolean;
  ivaRate: number;
  updatedAt: string | null;
}

const CURRENCY_KEY = 'tallerpro_currency_settings_v1';
const CURRENCY_EVENT = 'tallerpro:currency-changed';

const DEFAULT_SETTINGS: CurrencySettings = {
  exchangeRate: null,
  showVes: true,
  ivaRate: 0.16,
  updatedAt: null,
};

export function getCurrencySettings(): CurrencySettings {
  try {
    const raw = window.localStorage.getItem(CURRENCY_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<CurrencySettings>;
    const rate =
      typeof parsed.exchangeRate === 'number' && parsed.exchangeRate > 0
        ? parsed.exchangeRate
        : null;
    return {
      exchangeRate: rate,
      showVes: typeof parsed.showVes === 'boolean' ? parsed.showVes : true,
      ivaRate:
        typeof parsed.ivaRate === 'number' && parsed.ivaRate >= 0 && parsed.ivaRate <= 1
          ? parsed.ivaRate
          : 0.16,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveCurrencySettings(next: {
  exchangeRate: number | null;
  showVes: boolean;
  ivaRate: number;
}): CurrencySettings {
  const normalizedRate =
    next.exchangeRate !== null && Number.isFinite(next.exchangeRate) && next.exchangeRate > 0
      ? Number(next.exchangeRate.toFixed(4))
      : null;

  const saved: CurrencySettings = {
    exchangeRate: normalizedRate,
    showVes: next.showVes,
    ivaRate: Math.max(0, Math.min(1, next.ivaRate)),
    updatedAt: normalizedRate ? new Date().toISOString() : null,
  };

  try {
    window.localStorage.setItem(CURRENCY_KEY, JSON.stringify(saved));
  } catch {
    // Ignore storage quota errors
  }

  window.dispatchEvent(new CustomEvent(CURRENCY_EVENT, { detail: saved }));
  return saved;
}

export function hasActiveVesRate(settings: CurrencySettings): boolean {
  return Boolean(settings.showVes && settings.exchangeRate && settings.exchangeRate > 0);
}

export function formatUSD(amount: number, decimals = 2): string {
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatVES(amountUsd: number, rate: number): string {
  const ves = amountUsd * rate;
  return `Bs. ${ves.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDualText(
  amountUsd: number,
  settings: CurrencySettings = getCurrencySettings(),
  decimals = 2
): string {
  const usd = `${formatUSD(amountUsd, decimals)} USD`;
  if (!hasActiveVesRate(settings) || !settings.exchangeRate) {
    return usd;
  }
  return `${usd} (${formatVES(amountUsd, settings.exchangeRate)})`;
}

export function useCurrencySettings(): CurrencySettings {
  const [settings, setSettings] = useState<CurrencySettings>(() => getCurrencySettings());

  useEffect(() => {
    const sync = () => setSettings(getCurrencySettings());
    window.addEventListener(CURRENCY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CURRENCY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return settings;
}
