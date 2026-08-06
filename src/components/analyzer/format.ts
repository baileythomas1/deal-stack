/** Presentation-only number formatting — no calculation happens here. */

const currencyFormatter = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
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
