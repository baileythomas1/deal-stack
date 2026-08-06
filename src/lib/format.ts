/** Presentation-only number/date formatting — no calculation happens here. */

const currencyFormatter = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "short",
  day: "numeric",
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

export function formatPercent(fraction: number, fractionDigits = 2): string {
  return `${(fraction * 100).toFixed(fractionDigits)}%`;
}

export function formatRatio(value: number, fractionDigits = 2): string {
  return `${value.toFixed(fractionDigits)}×`;
}

export function formatScore(value: number): string {
  return `${Math.round(value)} / 100`;
}

export function formatDate(date: Date): string {
  return dateFormatter.format(date);
}

export function formatMonths(months: number): string {
  const years = Math.floor(months / 12);
  const remainder = months % 12;
  if (years === 0) return `${remainder} mo`;
  if (remainder === 0) return `${years} yr`;
  return `${years} yr ${remainder} mo`;
}
