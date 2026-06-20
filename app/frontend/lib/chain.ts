// Global, read-only on-chain data layer for AgentVault.
// Safe to call from client components or server route handlers — no browser-only APIs.
// Everything here reads REAL data from the deployed program. No mocks.

import { Connection, PublicKey } from "@solana/web3.js";
import { AnchorProvider, Program, Idl } from "@coral-xyz/anchor";
import { RPC_URL, PROGRAM_ID } from "./config";
import IDL_JSON from "./agentvault.json";

const IDL = IDL_JSON as Idl;

function makeConnection(): Connection {
  return new Connection(RPC_URL, "confirmed");
}

// Read-only Anchor program with a dummy (never-signing) wallet.
export function getReadOnlyProgram(connection?: Connection): Program {
  const conn = connection ?? makeConnection();
  const provider = new AnchorProvider(
    conn,
    {
      publicKey: PublicKey.default,
      signTransaction: async (tx: any) => tx,
      signAllTransactions: async (txs: any) => txs,
    } as any,
    { preflightCommitment: "confirmed" }
  );
  return new Program(IDL, provider);
}

// Convert an Anchor BN | number into a plain JS number.
function num(v: any): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  if (typeof v.toNumber === "function") {
    try {
      return v.toNumber();
    } catch {
      return Number(v.toString());
    }
  }
  return Number(v.toString());
}

// ---- Row shapes ----
export interface VaultRow {
  pda: string;
  authority: string;
  name: string;
  vault: string;
  memberCount: number;
  totalDisbursedRaw: number;
  paymentCount: number;
}

export interface AgentRow {
  pda: string;
  team: string;
  wallet: string;
  role: string;
  rateRaw: number;
  totalEarnedRaw: number;
  deliveries: number;
  isActive: boolean;
}

export interface PaymentRow {
  pda: string;
  team: string;
  member: string;
  recipient: string;
  amountRaw: number;
  timestamp: number; // unix seconds
  memo: string;
}

export interface ProtocolStats {
  totalVaults: number;
  totalAgents: number;
  totalPayments: number;
  totalUsdcFlowedRaw: number;
  avgPaymentRaw: number;
  killSwitches: number; // deactivated agents
}

export interface SeriesPoint {
  t: number; // unix seconds
  v: number; // cumulative value at t
}

// ---- Global fetchers ----
export async function getAllVaults(program?: Program): Promise<VaultRow[]> {
  const p = program ?? getReadOnlyProgram();
  const rows = await (p.account as any).team.all();
  return rows.map((r: any) => ({
    pda: r.publicKey.toBase58(),
    authority: r.account.authority.toBase58(),
    name: r.account.name as string,
    vault: r.account.vault.toBase58(),
    memberCount: num(r.account.memberCount),
    totalDisbursedRaw: num(r.account.totalDisbursed),
    paymentCount: num(r.account.paymentCount),
  }));
}

export async function getAllAgents(program?: Program): Promise<AgentRow[]> {
  const p = program ?? getReadOnlyProgram();
  const rows = await (p.account as any).member.all();
  return rows.map((r: any) => ({
    pda: r.publicKey.toBase58(),
    team: r.account.team.toBase58(),
    wallet: r.account.wallet.toBase58(),
    role: r.account.role as string,
    rateRaw: num(r.account.ratePerDelivery),
    totalEarnedRaw: num(r.account.totalEarned),
    deliveries: num(r.account.deliveriesCompleted),
    isActive: Boolean(r.account.isActive),
  }));
}

export async function getAllPayments(program?: Program): Promise<PaymentRow[]> {
  const p = program ?? getReadOnlyProgram();
  const rows = await (p.account as any).paymentRecord.all();
  return rows.map((r: any) => ({
    pda: r.publicKey.toBase58(),
    team: r.account.team.toBase58(),
    member: r.account.member.toBase58(),
    recipient: r.account.recipient.toBase58(),
    amountRaw: num(r.account.amount),
    timestamp: num(r.account.timestamp),
    memo: (r.account.memo as string) || "",
  }));
}

/**
 * One round-trip set of reads -> protocol-wide stats + series + recent payments.
 * Used by the landing stat bar and the analytics page.
 */
export async function getProtocolData(): Promise<{
  stats: ProtocolStats;
  paymentSeries: SeriesPoint[];
  vaultSeries: SeriesPoint[];
  recentPayments: PaymentRow[];
  vaults: VaultRow[];
}> {
  const program = getReadOnlyProgram();
  const [vaults, agents, payments] = await Promise.all([
    getAllVaults(program),
    getAllAgents(program),
    getAllPayments(program),
  ]);

  const totalUsdcFlowedRaw = payments.reduce((s, p) => s + p.amountRaw, 0);
  const stats: ProtocolStats = {
    totalVaults: vaults.length,
    totalAgents: agents.length,
    totalPayments: payments.length,
    totalUsdcFlowedRaw,
    avgPaymentRaw: payments.length
      ? Math.round(totalUsdcFlowedRaw / payments.length)
      : 0,
    killSwitches: agents.filter((a) => !a.isActive).length,
  };

  const paymentSeries = buildCumulativeSeries(
    payments
      .filter((p) => p.timestamp > 0)
      .map((p) => ({ t: p.timestamp, amount: p.amountRaw }))
  );

  // Team accounts have no created_at field, so derive creation time from the
  // earliest signature on each team PDA. Bounded + best-effort.
  const vaultTimes = await getCreationTimes(vaults.map((v) => v.pda));
  const vaultSeries = buildCountSeries(vaultTimes);

  const recentPayments = [...payments]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 25);

  return { stats, paymentSeries, vaultSeries, recentPayments, vaults };
}

// Cumulative sum of amounts over time (value in raw USDC units).
function buildCumulativeSeries(
  events: { t: number; amount: number }[]
): SeriesPoint[] {
  const sorted = [...events].sort((a, b) => a.t - b.t);
  let acc = 0;
  return sorted.map((e) => {
    acc += e.amount;
    return { t: e.t, v: acc };
  });
}

// Cumulative count of items over time.
function buildCountSeries(times: number[]): SeriesPoint[] {
  const sorted = [...times].filter((t) => t > 0).sort((a, b) => a - b);
  return sorted.map((t, i) => ({ t, v: i + 1 }));
}

/**
 * Best-effort creation time (unix seconds) for each account PDA, derived from
 * the oldest signature within the most recent 1000. Returns only resolved times.
 */
export async function getCreationTimes(
  pdas: string[],
  connection?: Connection
): Promise<number[]> {
  const conn = connection ?? makeConnection();
  const results = await Promise.allSettled(
    pdas.map(async (pda) => {
      const sigs = await conn.getSignaturesForAddress(new PublicKey(pda), {
        limit: 1000,
      });
      if (!sigs.length) return 0;
      const oldest = sigs[sigs.length - 1];
      return oldest.blockTime ?? 0;
    })
  );
  return results
    .map((r) => (r.status === "fulfilled" ? r.value : 0))
    .filter((t) => t > 0);
}

/**
 * Resolve the creating tx signature for a single PDA (oldest known signature).
 * Used to link payment receipts to their transaction. Best-effort; may be null.
 */
export async function getCreationSignature(
  pda: string,
  connection?: Connection
): Promise<string | null> {
  const conn = connection ?? makeConnection();
  try {
    const sigs = await conn.getSignaturesForAddress(new PublicKey(pda), {
      limit: 1000,
    });
    if (!sigs.length) return null;
    return sigs[sigs.length - 1].signature;
  } catch {
    return null;
  }
}
