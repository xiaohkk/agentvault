"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import StatCard from "@/app/components/StatCard";
import AreaChart from "@/app/components/AreaChart";
import TxFeed from "@/app/components/TxFeed";
import {
  getProtocolData,
  type ProtocolStats,
  type SeriesPoint,
  type PaymentRow,
} from "@/lib/chain";
import { formatUsdc, formatInt } from "@/lib/format";

const REFRESH_MS = 10_000;

const EMPTY: ProtocolStats = {
  totalVaults: 0,
  totalAgents: 0,
  totalPayments: 0,
  totalUsdcFlowedRaw: 0,
  avgPaymentRaw: 0,
  killSwitches: 0,
};

export default function AnalyticsPage() {
  const [stats, setStats] = useState<ProtocolStats>(EMPTY);
  const [paymentSeries, setPaymentSeries] = useState<SeriesPoint[]>([]);
  const [vaultSeries, setVaultSeries] = useState<SeriesPoint[]>([]);
  const [recent, setRecent] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errored, setErrored] = useState(false);
  const [secondsAgo, setSecondsAgo] = useState(0);
  const firstLoad = useRef(true);

  const load = useCallback(async () => {
    try {
      const data = await getProtocolData();
      setStats(data.stats);
      setPaymentSeries(data.paymentSeries);
      setVaultSeries(data.vaultSeries);
      setRecent(data.recentPayments);
      setErrored(false);
      setSecondsAgo(0);
    } catch {
      // Keep last good data; flag a soft error. A fresh deployment with no
      // accounts is NOT an error — it just yields zeros.
      setErrored(true);
    } finally {
      setLoading(false);
      firstLoad.current = false;
    }
  }, []);

  useEffect(() => {
    load();
    const refresh = setInterval(load, REFRESH_MS);
    const tick = setInterval(() => setSecondsAgo((s) => s + 1), 1000);
    return () => {
      clearInterval(refresh);
      clearInterval(tick);
    };
  }, [load]);

  const activeAgents = Math.max(0, stats.totalAgents - stats.killSwitches);

  return (
    <div className="animate-fade-in max-w-6xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-2">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold">Analytics</h1>
          <p className="text-muted text-sm mt-2 max-w-2xl">
            Live protocol activity, read directly from the AgentVault program on
            Solana. Auto-refreshes every 10 seconds.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted shrink-0">
          <span
            className={`w-2 h-2 rounded-full ${
              errored ? "bg-yellow-400" : "bg-accent animate-pulse"
            }`}
          />
          {loading && firstLoad.current
            ? "Loading…"
            : errored
            ? "Reconnecting…"
            : `Updated ${secondsAgo}s ago`}
        </div>
      </div>

      <p className="text-[11px] text-muted/70 mb-8 max-w-2xl">
        Note: AgentVault has no protocol-fee treasury, buyback, or staking
        mechanism. These figures reflect on-chain vault activity only.
      </p>

      {/* Top stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard
          label="Total USDC Flowed"
          accent
          loading={loading && firstLoad.current}
          value={formatUsdc(stats.totalUsdcFlowedRaw)}
          sub="Sum of every on-chain PaymentRecord"
        />
        <StatCard
          label="Vaults Deployed"
          loading={loading && firstLoad.current}
          value={formatInt(stats.totalVaults)}
          sub="Team PDAs created"
        />
        <StatCard
          label="Payments Made"
          loading={loading && firstLoad.current}
          value={formatInt(stats.totalPayments)}
          sub="On-chain payment receipts"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div>
          <h2 className="text-sm font-medium text-muted mb-2">
            Cumulative USDC paid over time
          </h2>
          <AreaChart
            data={paymentSeries}
            formatValue={(n) => formatUsdc(n)}
            emptyText="No payments on-chain yet"
          />
        </div>
        <div>
          <h2 className="text-sm font-medium text-muted mb-2">
            Vault growth over time
          </h2>
          <AreaChart
            data={vaultSeries}
            formatValue={(n) => `${formatInt(n)} vaults`}
            emptyText="No vaults created yet"
          />
        </div>
      </div>

      {/* Secondary stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <StatCard
          label="Agents Registered"
          loading={loading && firstLoad.current}
          value={formatInt(stats.totalAgents)}
        />
        <StatCard
          label="Avg Payment Size"
          loading={loading && firstLoad.current}
          value={formatUsdc(stats.avgPaymentRaw)}
        />
        <StatCard
          label="Kill Switches Triggered"
          loading={loading && firstLoad.current}
          value={formatInt(stats.killSwitches)}
          hint="Agents deactivated via the kill switch"
        />
        <StatCard
          label="Active Agents"
          accent
          loading={loading && firstLoad.current}
          value={formatInt(activeAgents)}
        />
      </div>

      {/* Recent payments */}
      <h2 className="text-lg font-semibold mb-3">Recent payments</h2>
      <TxFeed
        payments={recent}
        loading={loading && firstLoad.current}
        limit={15}
      />

      <div className="flex items-center justify-center gap-2 mt-8 text-xs text-muted">
        <span className="w-1.5 h-1.5 rounded-full bg-accent" />
        Powered by on-chain data — Solana
      </div>
    </div>
  );
}
