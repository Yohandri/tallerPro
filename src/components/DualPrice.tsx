import {
  formatUSD,
  formatVES,
  hasActiveVesRate,
  useCurrencySettings,
} from '../services/currency';

interface DualPriceProps {
  amountUsd: number;
  decimals?: number;
  usdClassName?: string;
  vesClassName?: string;
  layout?: 'inline' | 'stack';
  align?: 'left' | 'right';
  showUsdSuffix?: boolean;
}

export function DualPrice({
  amountUsd,
  decimals = 2,
  usdClassName = 'font-mono text-mono-md text-dark-on-surface tabular-nums',
  vesClassName = 'font-mono text-[12px] text-dark-on-surface-variant tabular-nums',
  layout = 'stack',
  align = 'left',
  showUsdSuffix = false,
}: DualPriceProps) {
  const settings = useCurrencySettings();
  const showVes = hasActiveVesRate(settings) && settings.exchangeRate !== null;
  const usdText = `${formatUSD(amountUsd, decimals)}${showUsdSuffix ? ' USD' : ''}`;

  if (!showVes || !settings.exchangeRate) {
    return <span className={usdClassName}>{usdText}</span>;
  }

  const vesText = formatVES(amountUsd, settings.exchangeRate);

  if (layout === 'inline') {
    return (
      <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className={usdClassName}>{usdText}</span>
        <span className={vesClassName}>({vesText})</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex flex-col ${
        align === 'right' ? 'items-end text-right' : 'items-start text-left'
      }`}
    >
      <span className={usdClassName}>{usdText}</span>
      <span className={vesClassName}>{vesText}</span>
    </span>
  );
}
