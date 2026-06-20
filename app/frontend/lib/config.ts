import { PublicKey } from "@solana/web3.js";

/**
 * Single source of truth for all frontend configuration.
 * Change values here (or via env) — never hardcode them in components.
 */

// ---- Network ----
// Cluster is env-configurable for deployment. Defaults to the network the
// program is currently deployed on; override with NEXT_PUBLIC_SOLANA_CLUSTER.
export const CLUSTER = (process.env.NEXT_PUBLIC_SOLANA_CLUSTER ||
  "devnet") as "devnet" | "testnet" | "mainnet-beta";

export const RPC_URL =
  process.env.NEXT_PUBLIC_RPC_URL ||
  process.env.NEXT_PUBLIC_SOLANA_RPC ||
  "https://api.devnet.solana.com";

export const PROGRAM_ID = new PublicKey(
  process.env.NEXT_PUBLIC_PROGRAM_ID ||
    "8g5hMx6AwTUFCrKwuaCfDY468qE4bbHiw8BvdiepUJdo"
);

// USDC mint the vaults are funded in.
export const USDC_MINT = new PublicKey(
  process.env.NEXT_PUBLIC_USDC_MINT ||
    "2PoHEJR4wmF9zbeiUDobjo786F7ny3Vv6ivBX7FPJHZj"
);

export const USDC_DECIMALS = 6;

// ---- Token (pump.fun) ----
// Empty until the token is actually launched. The UI must degrade gracefully
// when this is unset — do NOT invent a contract address.
export const TOKEN_MINT = process.env.NEXT_PUBLIC_TOKEN_MINT || "";
export const TOKEN_SYMBOL = process.env.NEXT_PUBLIC_TOKEN_SYMBOL || "VAULT";
export const TOKEN_LAUNCHED = TOKEN_MINT.length > 0;

export const PUMPFUN_URL =
  process.env.NEXT_PUBLIC_PUMPDOTFUN_URL ||
  (TOKEN_MINT ? `https://pump.fun/coin/${TOKEN_MINT}` : "https://pump.fun");

export const DEXSCREENER_TOKEN_URL =
  process.env.NEXT_PUBLIC_DEXSCREENER_TOKEN_URL ||
  (TOKEN_MINT ? `https://dexscreener.com/solana/${TOKEN_MINT}` : "");

// ---- External links ----
export const LINKS = {
  github:
    process.env.NEXT_PUBLIC_GITHUB_URL ||
    "https://github.com/xiaohkk/agentvault",
  x: process.env.NEXT_PUBLIC_X_URL || "",
  telegram: process.env.NEXT_PUBLIC_TELEGRAM_URL || "",
  // In-app docs page. Override with NEXT_PUBLIC_DOCS_URL to point at an
  // external docs site instead.
  docs: process.env.NEXT_PUBLIC_DOCS_URL || "/docs",
  demo: "https://frontend-two-ebon-49.vercel.app",
};

// ---- Explorer helpers ----
// On mainnet-beta the explorer needs no cluster query param.
const clusterQuery = CLUSTER === "mainnet-beta" ? "" : `?cluster=${CLUSTER}`;

export const explorerAddress = (address: string) =>
  `https://explorer.solana.com/address/${address}${clusterQuery}`;

export const explorerTx = (sig: string) =>
  `https://explorer.solana.com/tx/${sig}${clusterQuery}`;

// ---- Nav ----
export const NAV_LINKS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Analytics", href: "/analytics" },
  { label: "Token", href: "/token" },
] as const;
