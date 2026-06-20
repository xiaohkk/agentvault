import { USDC_DECIMALS } from "./config";

/** Truncate a base58 address for display: `7nYB…m2Qx`. */
export function shortAddr(address: string, lead = 4, tail = 4): string {
  if (!address) return "";
  if (address.length <= lead + tail) return address;
  return `${address.slice(0, lead)}…${address.slice(-tail)}`;
}

/** Raw USDC (6-decimal integer units) -> `$1,234.56`. */
export function formatUsdc(rawUnits: number): string {
  return `$${(rawUnits / 10 ** USDC_DECIMALS).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Raw USDC -> plain dollar number (float). */
export function usdcToDollars(rawUnits: number): number {
  return rawUnits / 10 ** USDC_DECIMALS;
}

/** Compact number: 1234 -> "1.2K", 1_500_000 -> "1.5M". */
export function compact(n: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}

/** Plain integer with thousands separators. */
export function formatInt(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

/** Unix seconds -> "3m ago", "2h ago", "5d ago". */
export function timeAgo(unixSeconds: number): string {
  const diff = Math.floor(Date.now() / 1000) - unixSeconds;
  if (diff < 0) return "just now";
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

/** Unix seconds -> short date `Jun 12`. */
export function shortDate(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/** Token amount (UI float) -> compact with symbol. */
export function formatToken(amount: number, symbol: string): string {
  return `${compact(amount)} ${symbol}`;
}
