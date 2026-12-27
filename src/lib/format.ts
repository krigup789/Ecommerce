const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats integer paise (BigInt | number | string) into Indian Rupee format (e.g. ₹18,500).
 */
export function formatINR(
  paise: bigint | number | string,
  showDecimals = false
): string {
  const num = Number(BigInt(paise)) / 100;
  return showDecimals
    ? inrDecimalFormatter.format(num)
    : inrFormatter.format(Math.round(num));
}

export function paiseToRupees(paise: bigint | number | string): number {
  return Number(BigInt(paise)) / 100;
}

export function rupeesToPaise(rupees: number | string): bigint {
  const value = typeof rupees === "string" ? Number(rupees) : rupees;
  if (!Number.isFinite(value) || value < 0) return BigInt(0);
  return BigInt(Math.round(value * 100));
}

export function calcDiscountPercent(
  sellingPaise: bigint | number | string,
  originalPaise: bigint | number | string
): number {
  const s = Number(BigInt(sellingPaise));
  const o = Number(BigInt(originalPaise));
  if (o <= 0 || s >= o) return 0;
  return Math.round(((o - s) / o) * 100);
}

const dateFormatterIN = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

const dateTimeFormatterIN = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

/**
 * Timezone-locked date formatting so SSR (UTC) and browser hydration always match.
 */
export function formatDateIN(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return dateFormatterIN.format(d);
}

export function formatDateTimeIN(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return dateTimeFormatterIN.format(d);
}
