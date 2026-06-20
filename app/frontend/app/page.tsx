"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import LiveStat from "@/app/components/LiveStat";
import Reveal from "@/app/components/Reveal";
import { getProtocolData, type ProtocolStats } from "@/lib/chain";
import { formatUsdc } from "@/lib/format";
import { LINKS, PROGRAM_ID, explorerAddress } from "@/lib/config";

// WebGL hero accent — client-only, so it never runs during SSR/prerender.
const HeroCanvas = dynamic(() => import("@/app/components/HeroCanvas"), {
  ssr: false,
});

const EMPTY_STATS: ProtocolStats = {
  totalVaults: 0,
  totalAgents: 0,
  totalPayments: 0,
  totalUsdcFlowedRaw: 0,
  avgPaymentRaw: 0,
  killSwitches: 0,
};

const FEATURES = [
  {
    icon: "🏦",
    title: "Agent Treasury",
    desc: "A USDC vault on Solana. Fund it once, and your agents draw from it — no private keys handed to autonomous code, no surprise wallets to top up.",
  },
  {
    icon: "💸",
    title: "Per-Agent Budgets",
    desc: "Each agent gets a per-task spending limit that is checked before every payment. An agent simply cannot spend more than the cap you set for it.",
  },
  {
    icon: "🛑",
    title: "Kill Switch + On-Chain Receipts",
    desc: "Instantly revoke any single agent's spending access with deactivate. Every payment writes a verifiable PaymentRecord PDA — a permanent on-chain receipt.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Fund Vault",
    desc: "Deposit USDC into a vault PDA you own. One vault can back many agents.",
  },
  {
    num: "02",
    title: "Register Agents",
    desc: "Add each agent with a per-task budget cap and a role. You stay the authority.",
  },
  {
    num: "03",
    title: "Agents Pay On-Chain",
    desc: "Agents draw from the vault within their cap. Each payment is a real Solana transaction.",
  },
  {
    num: "04",
    title: "Audit Every Receipt",
    desc: "Every payment leaves a PaymentRecord PDA you can verify on Solana Explorer.",
  },
];

export default function Home() {
  const [stats, setStats] = useState<ProtocolStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getProtocolData();
        if (!cancelled) setStats(data.stats);
      } catch {
        // A fresh deployment may have no data yet — zeros are a valid
        // empty state, not an error worth shouting about.
        if (!cancelled) setStats(EMPTY_STATS);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="animate-fade-in bg-background text-foreground">
      {/* Hero */}
      <section className="relative overflow-hidden max-w-6xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-12">
        <div className="pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(circle_at_50%_38%,black,transparent_72%)]">
          <HeroCanvas />
        </div>
        <div className="relative z-10 flex flex-col items-center text-center gap-6">
        <div className="inline-flex items-center gap-2 bg-accent/10 text-accent text-xs font-medium px-4 py-1.5 rounded-full border border-accent/20">
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          Live on Solana
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1]">
          Treasuries for AI agents,
          <br />
          <span className="text-accent">with a kill switch.</span>
        </h1>

        <p className="text-lg sm:text-2xl font-medium max-w-2xl">
          The kill switch layer for autonomous AI agents on Solana.
        </p>

        <p className="text-muted text-sm sm:text-base max-w-2xl leading-relaxed">
          Give your AI agents a USDC treasury with per-agent budget caps, an
          instant kill switch, and an on-chain receipt for every payment.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-3 mt-2">
          <Link
            href="/dashboard"
            className="bg-accent text-black font-semibold px-8 py-3 rounded-xl hover:bg-accent-dim transition-colors text-sm"
          >
            Launch App
          </Link>
          <a
            href={LINKS.docs}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-border text-foreground font-medium px-8 py-3 rounded-xl hover:border-accent/40 hover:text-accent transition-colors text-sm"
          >
            Read Docs
          </a>
        </div>
        </div>
      </section>

      {/* Live stat bar */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <div
          className={`bg-surface border border-border rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y divide-x divide-border overflow-hidden transition-opacity ${
            loading ? "opacity-60" : "opacity-100"
          }`}
        >
          <StatCell label="Vaults Deployed">
            <LiveStat
              value={stats.totalVaults}
              className="font-mono text-3xl sm:text-4xl font-bold text-accent"
            />
          </StatCell>
          <StatCell label="USDC Flowed">
            <LiveStat
              value={stats.totalUsdcFlowedRaw}
              format={(n) => formatUsdc(Math.round(n))}
              className="font-mono text-3xl sm:text-4xl font-bold text-accent"
            />
          </StatCell>
          <StatCell label="Agents Registered">
            <LiveStat
              value={stats.totalAgents}
              className="font-mono text-3xl sm:text-4xl font-bold text-accent"
            />
          </StatCell>
          <StatCell label="Payments Made">
            <LiveStat
              value={stats.totalPayments}
              className="font-mono text-3xl sm:text-4xl font-bold text-accent"
            />
          </StatCell>
        </div>
      </section>

      {/* Feature blocks */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <Reveal>
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-12">
            Spending controls that live on-chain
          </h2>
        </Reveal>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="bg-surface border border-border rounded-2xl p-6 space-y-3 hover:border-accent/30 transition-colors"
            >
              <div className="text-3xl" aria-hidden>
                {f.icon}
              </div>
              <h3 className="font-semibold text-lg">{f.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <h2 className="text-2xl sm:text-3xl font-bold text-center mb-12">
          How it works
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="group relative bg-surface border border-border rounded-2xl p-6 hover:border-accent/30 transition-colors"
            >
              <div className="text-accent/30 text-5xl font-bold absolute top-4 right-5 group-hover:text-accent/50 transition-colors font-mono">
                {step.num}
              </div>
              <div className="mt-8 space-y-2">
                <h3 className="font-semibold text-lg">{step.title}</h3>
                <p className="text-sm text-muted leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Token */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-24">
        <div className="bg-surface-2 border border-border rounded-2xl p-8 sm:p-10 max-w-3xl mx-auto text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-bold">
            <span className="text-accent">$VAULT</span>
          </h2>
          <p className="text-muted text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
            $VAULT is the community token for AgentVault on pump.fun. Vaults are
            funded in USDC, so you don&apos;t need $VAULT to use the protocol —
            it&apos;s how the community backs the project as it grows. Value
            accrual — fee capture, buyback &amp; burn, and staking rewards — is
            on the roadmap and coming soon, shipping as auditable on-chain code.
          </p>
          <Link
            href="/token"
            className="inline-block text-sm text-accent hover:underline font-medium"
          >
            View Token →
          </Link>
        </div>

        <p className="text-center text-xs text-muted font-mono mt-8 break-all">
          Program:{" "}
          <a
            href={explorerAddress(PROGRAM_ID.toBase58())}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-accent transition-colors"
          >
            {PROGRAM_ID.toBase58()}
          </a>
        </p>
      </section>
    </div>
  );
}

function StatCell({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="p-6 sm:p-8 flex flex-col items-center justify-center gap-2 text-center">
      {children}
      <span className="text-xs sm:text-sm text-muted">{label}</span>
    </div>
  );
}
