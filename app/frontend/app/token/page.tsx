"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  TOKEN_SYMBOL,
  TOKEN_LAUNCHED,
  PUMPFUN_URL,
  DEXSCREENER_TOKEN_URL,
} from "@/lib/config";

// Shape returned by /api/token-price (proxies Dexscreener).
type PriceResponse =
  | { available: false; reason?: string }
  | {
      available: true;
      price: number | null;
      marketCap: number | null;
      volume24h: number | null;
      priceChange24h: number | null;
      liquidityUsd: number | null;
      url: string | null;
    };

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: PriceResponse };

// ---- formatting helpers ----
function formatPrice(price: number | null): string {
  if (price === null || !Number.isFinite(price)) return "—";
  // Up to 6 significant figures, never scientific notation for small values.
  const sig = price.toPrecision(6);
  // Trim trailing zeros introduced by toPrecision.
  const trimmed = Number(sig).toString();
  return `$${trimmed}`;
}

function formatCompactUsd(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `$${new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value)}`;
}

function formatChange(change: number | null): {
  text: string;
  className: string;
} {
  if (change === null || !Number.isFinite(change)) {
    return { text: "—", className: "text-foreground" };
  }
  const sign = change > 0 ? "+" : "";
  return {
    text: `${sign}${change.toFixed(2)}%`,
    className: change < 0 ? "text-red-400" : "text-accent",
  };
}

// ---- small presentational pieces ----
function StatTile({
  label,
  value,
  valueClassName = "text-foreground",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col gap-1.5">
      <span className="text-xs text-muted uppercase tracking-wide">{label}</span>
      <span
        className={`font-mono text-2xl sm:text-3xl font-semibold tabular-nums ${valueClassName}`}
      >
        {value}
      </span>
    </div>
  );
}

export default function TokenPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/token-price")
      .then((res) => res.json())
      .then((data: PriceResponse) => {
        if (!cancelled) setState({ status: "ready", data });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Treat as "no live market" unless the token is launched AND the API has a pair.
  const liveData =
    TOKEN_LAUNCHED &&
    state.status === "ready" &&
    state.data.available === true
      ? state.data
      : null;

  const change = liveData ? formatChange(liveData.priceChange24h) : null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <header className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-semibold text-foreground">
          {TOKEN_SYMBOL} — community token on pump.fun
        </h1>
        <p className="mt-2 text-muted text-sm sm:text-base">
          A community coin, not a utility token. AgentVault works fully without
          it.
        </p>
      </header>

      {/* Live market stats */}
      <section className="mb-10">
        <h2 className="text-sm font-medium text-muted uppercase tracking-wide mb-3">
          Market
        </h2>

        {state.status === "loading" && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-surface border border-border rounded-2xl p-5 flex flex-col gap-1.5"
              >
                <div className="h-3 w-16 bg-surface-2 rounded animate-pulse" />
                <div className="h-8 w-24 bg-surface-2 rounded animate-pulse" />
              </div>
            ))}
          </div>
        )}

        {state.status === "error" && (
          <div className="bg-surface border border-border rounded-2xl p-5">
            <p className="text-muted text-sm">
              Couldn&apos;t load market data right now. Please try again later.
            </p>
          </div>
        )}

        {state.status === "ready" && liveData && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatTile
              label="Price"
              value={formatPrice(liveData.price)}
              valueClassName="text-accent"
            />
            <StatTile
              label="Market Cap"
              value={formatCompactUsd(liveData.marketCap)}
            />
            <StatTile
              label="24h Volume"
              value={formatCompactUsd(liveData.volume24h)}
            />
            <StatTile
              label="24h Change"
              value={change!.text}
              valueClassName={change!.className}
            />
          </div>
        )}

        {state.status === "ready" && !liveData && (
          <div className="bg-surface border border-border rounded-2xl p-6">
            <p className="text-muted text-sm">
              Not trading yet — no Dexscreener pair found for this token. Check
              back after launch.
            </p>
          </div>
        )}
      </section>

      {/* Actions */}
      <section className="mb-12 flex flex-wrap gap-3">
        {TOKEN_LAUNCHED ? (
          <a
            href={PUMPFUN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-black hover:opacity-90 transition-opacity"
          >
            Buy on pump.fun
          </a>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex items-center justify-center rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-muted cursor-not-allowed select-none"
          >
            Not launched yet
          </span>
        )}

        <Link
          href="/analytics"
          className="inline-flex items-center justify-center rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-foreground hover:border-accent/50 transition-colors"
        >
          View Analytics →
        </Link>

        {DEXSCREENER_TOKEN_URL && (
          <a
            href={DEXSCREENER_TOKEN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-foreground hover:border-accent/50 transition-colors"
          >
            View on Dexscreener →
          </a>
        )}
      </section>

      {/* What it is NOT */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-foreground mb-3">
          What {TOKEN_SYMBOL} is NOT
        </h2>
        <div className="bg-surface border border-border rounded-2xl p-6">
          <ul className="space-y-3 text-sm text-muted">
            <li className="flex gap-2">
              <span className="text-red-400 shrink-0">✕</span>
              <span>
                It is{" "}
                <span className="text-foreground font-medium">not</span> a credit
                you spend on the protocol.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-red-400 shrink-0">✕</span>
              <span>
                Vaults are funded in{" "}
                <span className="text-foreground font-medium">USDC</span>, not in{" "}
                {TOKEN_SYMBOL}.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-red-400 shrink-0">✕</span>
              <span>
                You do{" "}
                <span className="text-foreground font-medium">not</span> need to
                hold {TOKEN_SYMBOL} to use AgentVault.
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* What it is */}
      <section>
        <h2 className="text-lg font-semibold text-foreground mb-3">
          What {TOKEN_SYMBOL} is
        </h2>
        <div className="bg-surface border border-border rounded-2xl p-6 space-y-4 text-sm text-muted leading-relaxed">
          <p>
            {TOKEN_SYMBOL} is a{" "}
            <span className="text-foreground font-medium">
              community token launched on pump.fun
            </span>
            . All token mechanics — supply, the bonding curve, and trading — are
            handled entirely by pump.fun.
          </p>
          <p>
            It&apos;s how the community rallies around the protocol as it grows
            — and how value flows back as we ship more.
          </p>
        </div>

        {/* Roadmap — coming soon */}
        <div className="mt-4 bg-surface border border-border rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 text-accent text-xs font-medium px-3 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              Coming soon
            </span>
            <h3 className="text-sm font-semibold text-foreground">
              Value accrual on the roadmap
            </h3>
          </div>
          <ul className="space-y-3 text-sm text-muted">
            <li className="flex gap-3">
              <span className="text-accent shrink-0 font-mono">01</span>
              <span>
                <span className="text-foreground font-medium">Fee capture</span>{" "}
                — a small fee on every vault payment flows to a protocol
                treasury.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="text-accent shrink-0 font-mono">02</span>
              <span>
                <span className="text-foreground font-medium">
                  Buyback &amp; burn
                </span>{" "}
                — part of the treasury buys back {TOKEN_SYMBOL} and burns it, so
                supply tightens as usage grows.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="text-accent shrink-0 font-mono">03</span>
              <span>
                <span className="text-foreground font-medium">
                  Staking rewards
                </span>{" "}
                — the rest is shared with {TOKEN_SYMBOL} stakers.
              </span>
            </li>
          </ul>
          <p className="mt-4 text-xs text-muted/80">
            Each ships as auditable on-chain code and goes live here as it lands.
          </p>
        </div>
      </section>
    </div>
  );
}
