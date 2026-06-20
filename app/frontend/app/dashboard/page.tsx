"use client";

import { useCallback, useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useWallet } from "@/app/components/WalletProvider";
import ConnectButton from "@/app/components/ConnectButton";
import StatCard from "@/app/components/StatCard";
import TxFeed from "@/app/components/TxFeed";
import type { PaymentRow } from "@/lib/chain";
import {
  fetchTeam,
  fetchAllMembers,
  fetchAllReceipts,
  fetchVaultBalance,
  fetchCreatorUsdcBalance,
  deactivateMember,
  createTeam,
  fundVault,
  addMember,
} from "@/lib/anchor";
import { findTeamPda } from "@/lib/program";
import { formatUsdc, formatInt, shortAddr } from "@/lib/format";
import { USDC_DECIMALS } from "@/lib/config";

const RECEIPT_REFRESH_MS = 15_000;

interface AgentView {
  pda: string;
  wallet: string;
  role: string;
  capRaw: number;
  earnedRaw: number;
  deliveries: number;
  isActive: boolean;
}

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

export default function DashboardPage() {
  const { wallet, connection } = useWallet();
  const [team, setTeam] = useState<any | null | undefined>(undefined);
  const [teamPda, setTeamPda] = useState<string>("");
  const [agents, setAgents] = useState<AgentView[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [vaultBalanceRaw, setVaultBalanceRaw] = useState(0);
  const [loading, setLoading] = useState(false);
  const [killTarget, setKillTarget] = useState<AgentView | null>(null);
  const [killing, setKilling] = useState(false);
  const [showFund, setShowFund] = useState(false);
  const [toast, setToast] = useState("");

  // Create vault
  const [vaultName, setVaultName] = useState("");
  const [creating, setCreating] = useState(false);
  // Fund vault
  const [fundAmount, setFundAmount] = useState("");
  const [funding, setFunding] = useState(false);
  const [creatorUsdcRaw, setCreatorUsdcRaw] = useState(0);
  // Add agent
  const [showAddAgent, setShowAddAgent] = useState(false);
  const [agentWallet, setAgentWallet] = useState("");
  const [agentRole, setAgentRole] = useState("");
  const [agentCap, setAgentCap] = useState("");
  const [addingAgent, setAddingAgent] = useState(false);

  const owner = wallet?.publicKey ?? null;

  const loadAll = useCallback(async () => {
    if (!owner) return;
    setLoading(true);
    try {
      const [pda] = findTeamPda(owner);
      setTeamPda(pda.toBase58());
      const t = await fetchTeam(owner);
      if (!t) {
        setTeam(null);
        return;
      }
      setTeam(t);

      const [members, receipts, balance] = await Promise.all([
        fetchAllMembers(pda),
        fetchAllReceipts(pda),
        fetchVaultBalance(pda),
      ]);

      setAgents(
        members.map((m: any) => ({
          pda: m.publicKey.toBase58(),
          wallet: m.account.wallet.toBase58(),
          role: m.account.role as string,
          capRaw: num(m.account.ratePerDelivery),
          earnedRaw: num(m.account.totalEarned),
          deliveries: num(m.account.deliveriesCompleted),
          isActive: Boolean(m.account.isActive),
        }))
      );

      setPayments(
        receipts
          .map((r: any) => ({
            pda: r.publicKey.toBase58(),
            team: r.account.team.toBase58(),
            member: r.account.member.toBase58(),
            recipient: r.account.recipient.toBase58(),
            amountRaw: num(r.account.amount),
            timestamp: num(r.account.timestamp),
            memo: (r.account.memo as string) || "",
          }))
          .sort((a: PaymentRow, b: PaymentRow) => b.timestamp - a.timestamp)
      );

      setVaultBalanceRaw(balance);
    } catch (err) {
      console.error("dashboard load error", err);
    } finally {
      setLoading(false);
    }
  }, [owner]);

  // Initial + on wallet change.
  useEffect(() => {
    if (!owner) {
      setTeam(undefined);
      return;
    }
    loadAll();
  }, [owner, loadAll]);

  // Auto-refresh while a vault is loaded.
  useEffect(() => {
    if (!owner || !team) return;
    const id = setInterval(loadAll, RECEIPT_REFRESH_MS);
    return () => clearInterval(id);
  }, [owner, team, loadAll]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  };

  const confirmKill = async () => {
    if (!killTarget || !wallet) return;
    setKilling(true);
    try {
      await deactivateMember(wallet, new PublicKey(killTarget.wallet));
      flash(`Kill switch triggered for ${shortAddr(killTarget.wallet)}.`);
      setKillTarget(null);
      await loadAll();
    } catch (err: any) {
      flash(err?.message || "Failed to deactivate agent.");
    } finally {
      setKilling(false);
    }
  };

  // USDC (UI float) -> raw integer units.
  const toRaw = (v: string) => Math.round(parseFloat(v) * 10 ** USDC_DECIMALS);

  const handleCreateVault = async () => {
    if (!wallet || !vaultName.trim()) return;
    setCreating(true);
    try {
      await createTeam(wallet, vaultName.trim());
      flash("Vault created.");
      setVaultName("");
      await loadAll();
    } catch (err: any) {
      flash(err?.message || "Failed to create vault.");
    } finally {
      setCreating(false);
    }
  };

  const openFund = () => {
    setShowFund(true);
    if (owner) {
      fetchCreatorUsdcBalance(owner).then(setCreatorUsdcRaw).catch(() => {});
    }
  };

  const handleFund = async () => {
    if (!wallet) return;
    const raw = toRaw(fundAmount);
    if (!Number.isFinite(raw) || raw <= 0) {
      flash("Enter a valid USDC amount.");
      return;
    }
    if (raw > creatorUsdcRaw) {
      flash("Amount exceeds your wallet's USDC balance.");
      return;
    }
    setFunding(true);
    try {
      await fundVault(wallet, raw);
      flash(`Funded ${formatUsdc(raw)}.`);
      setFundAmount("");
      setShowFund(false);
      await loadAll();
    } catch (err: any) {
      flash(err?.message || "Failed to fund vault.");
    } finally {
      setFunding(false);
    }
  };

  const handleAddAgent = async () => {
    if (!wallet) return;
    let pk: PublicKey;
    try {
      pk = new PublicKey(agentWallet.trim());
    } catch {
      flash("Invalid agent wallet address.");
      return;
    }
    const capRaw = toRaw(agentCap);
    if (!agentRole.trim() || !Number.isFinite(capRaw) || capRaw <= 0) {
      flash("Enter a role and a valid per-task cap.");
      return;
    }
    setAddingAgent(true);
    try {
      await addMember(wallet, pk, agentRole.trim(), capRaw);
      flash("Agent registered.");
      setShowAddAgent(false);
      setAgentWallet("");
      setAgentRole("");
      setAgentCap("");
      await loadAll();
    } catch (err: any) {
      flash(err?.message || "Failed to register agent.");
    } finally {
      setAddingAgent(false);
    }
  };

  const totalSpentRaw = team ? num(team.totalDisbursed) : 0;
  const totalFundedRaw = vaultBalanceRaw + totalSpentRaw;

  // ---- Not connected ----
  if (!wallet) {
    return (
      <div className="animate-fade-in max-w-2xl mx-auto px-4 sm:px-6 py-24 text-center">
        <h1 className="text-3xl font-bold mb-3">Vault Dashboard</h1>
        <p className="text-muted text-sm mb-8 max-w-md mx-auto">
          Connect your wallet to view and manage the vault you own — agents,
          budgets, the kill switch, and your on-chain payment feed.
        </p>
        <div className="flex justify-center">
          <ConnectButton />
        </div>
      </div>
    );
  }

  // ---- Loading first time ----
  if (team === undefined) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="h-8 w-48 bg-surface-2 rounded animate-pulse-green mb-6" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 bg-surface border border-border rounded-2xl animate-pulse-green"
            />
          ))}
        </div>
      </div>
    );
  }

  // ---- No vault for this wallet ----
  if (team === null) {
    return (
      <div className="animate-fade-in max-w-lg mx-auto px-4 sm:px-6 py-20">
        <h1 className="text-3xl font-bold mb-2">Create your vault</h1>
        <p className="text-muted text-sm mb-6">
          The connected wallet{" "}
          <span className="font-mono text-foreground">
            {shortAddr(wallet.publicKey.toBase58())}
          </span>{" "}
          doesn&apos;t own a vault yet. Deploy one now — you stay the authority,
          and a single vault can back many agents.
        </p>
        <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
          <label className="block">
            <span className="text-sm text-muted">Vault name</span>
            <input
              type="text"
              value={vaultName}
              onChange={(e) => setVaultName(e.target.value)}
              maxLength={64}
              placeholder="My Agent Swarm"
              className="mt-1 w-full bg-surface-2 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground outline-none focus:border-accent/50"
            />
          </label>
          <button
            onClick={handleCreateVault}
            disabled={creating || !vaultName.trim()}
            className="w-full bg-accent text-black font-semibold px-5 py-2.5 rounded-lg hover:bg-accent-dim transition-colors text-sm disabled:opacity-50"
          >
            {creating ? "Creating vault…" : "Create Vault"}
          </button>
          <p className="text-xs text-muted">
            Sends a <code className="font-mono">create_team</code> transaction
            from your connected wallet (a small SOL network fee applies).
            Funding USDC is the next step.
          </p>
        </div>

        {/* CLI alternative */}
        <details className="mt-5 group bg-surface border border-border rounded-2xl">
          <summary className="cursor-pointer list-none px-6 py-4 text-sm text-muted hover:text-foreground flex items-center justify-between gap-3">
            <span>
              Prefer the command line? Use the{" "}
              <code className="font-mono text-foreground">@agentvault/sdk</code>{" "}
              CLI
            </span>
            <span className="text-muted/60 group-open:rotate-180 transition-transform shrink-0">
              ▾
            </span>
          </summary>
          <div className="px-6 pb-6">
            <CodeBlock
              lines={[
                "# Install the SDK + CLI",
                "npm i -g @agentvault/sdk",
                "",
                "# Create a vault you own",
                'agentvault create-vault --name "My Agent Swarm"',
                "",
                "# Fund it with USDC",
                "agentvault fund --amount 1000",
                "",
                "# Register an agent with a per-task budget cap",
                'agentvault register --role "Research Agent" --limit 50',
              ]}
            />
            <p className="text-xs text-muted mt-3">
              The CLI signs with your local Solana keypair
              (~/.config/solana/id.json). To manage a vault here, connect that
              same wallet.
            </p>
          </div>
        </details>

        {toast && <Toast msg={toast} />}
      </div>
    );
  }

  // ---- Operator view ----
  return (
    <div className="animate-fade-in max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-bold">{team.name || "Vault"}</h1>
          <p className="text-xs text-muted font-mono mt-1">
            {shortAddr(teamPda, 6, 6)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={openFund}
            className="bg-accent text-black font-semibold px-5 py-2.5 rounded-lg hover:bg-accent-dim transition-colors text-sm"
          >
            Fund Vault
          </button>
          <button
            onClick={loadAll}
            disabled={loading}
            className="border border-border text-muted hover:text-foreground px-4 py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50"
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* Vault stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Funded" value={formatUsdc(totalFundedRaw)} />
        <StatCard label="Total Spent" value={formatUsdc(totalSpentRaw)} />
        <StatCard
          label="Remaining Balance"
          accent
          value={formatUsdc(vaultBalanceRaw)}
        />
        <StatCard label="Agents" value={formatInt(agents.length)} />
      </div>

      {/* Agents table */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold">Agents</h2>
        <button
          onClick={() => setShowAddAgent(true)}
          className="text-sm border border-border text-foreground hover:border-accent/50 px-4 py-2 rounded-lg transition-colors"
        >
          + Add Agent
        </button>
      </div>
      {agents.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl p-8 text-center text-sm text-muted mb-10">
          No agents registered yet. Click{" "}
          <span className="text-foreground font-medium">+ Add Agent</span> to
          register one with a per-task budget cap.
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-2xl overflow-hidden mb-10">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted text-xs uppercase tracking-wide border-b border-border">
                  <th className="text-left font-medium px-4 py-3">Agent</th>
                  <th className="text-left font-medium px-4 py-3">Role</th>
                  <th className="text-right font-medium px-4 py-3">Per-task cap</th>
                  <th className="text-right font-medium px-4 py-3">Total paid</th>
                  <th className="text-right font-medium px-4 py-3">Tasks</th>
                  <th className="text-center font-medium px-4 py-3">Status</th>
                  <th className="text-right font-medium px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {agents.map((a) => (
                  <tr key={a.pda} className="border-b border-border/50 last:border-0">
                    <td className="px-4 py-3">
                      <CopyAddr address={a.wallet} />
                    </td>
                    <td className="px-4 py-3 text-muted">{a.role}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatUsdc(a.capRaw)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatUsdc(a.earnedRaw)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">{a.deliveries}</td>
                    <td className="px-4 py-3 text-center">
                      {a.isActive ? (
                        <span className="inline-flex items-center gap-1 text-accent text-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-400 text-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                          Killed
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {a.isActive ? (
                        <button
                          onClick={() => setKillTarget(a)}
                          className="text-xs border border-red-400/40 text-red-400 px-3 py-1.5 rounded-lg hover:bg-red-400/10 transition-colors"
                        >
                          Kill Switch
                        </button>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payment feed */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold">Payment feed</h2>
        <span className="text-xs text-muted">auto-refreshes every 15s</span>
      </div>
      <TxFeed payments={payments} limit={20} />

      {/* Kill confirm modal */}
      {killTarget && (
        <Modal onClose={() => !killing && setKillTarget(null)}>
          <h3 className="text-lg font-semibold mb-2">Trigger kill switch?</h3>
          <p className="text-sm text-muted mb-1">
            This calls <code className="font-mono">deactivate_member</code> on-chain
            and immediately revokes spending access for:
          </p>
          <p className="font-mono text-sm text-foreground mb-4 break-all">
            {killTarget.wallet}
          </p>
          <p className="text-xs text-muted mb-6">
            The agent&apos;s payment history is preserved. You can re-register a
            new agent later, but this specific member stays deactivated.
          </p>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setKillTarget(null)}
              disabled={killing}
              className="px-4 py-2 text-sm text-muted hover:text-foreground disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={confirmKill}
              disabled={killing}
              className="px-4 py-2 text-sm bg-red-500 text-white font-semibold rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50"
            >
              {killing ? "Killing…" : "Confirm kill switch"}
            </button>
          </div>
        </Modal>
      )}

      {/* Fund modal */}
      {showFund && (
        <Modal onClose={() => !funding && setShowFund(false)}>
          <h3 className="text-lg font-semibold mb-2">Fund this vault</h3>
          <p className="text-sm text-muted mb-4">
            Deposit USDC from your wallet into the vault PDA{" "}
            <span className="font-mono">{shortAddr(teamPda)}</span>.
          </p>
          <label className="block mb-1">
            <span className="text-sm text-muted">Amount (USDC)</span>
            <input
              type="number"
              min="0"
              step="any"
              value={fundAmount}
              onChange={(e) => setFundAmount(e.target.value)}
              placeholder="1000"
              className="mt-1 w-full bg-surface-2 border border-border rounded-lg px-3 py-2.5 text-sm font-mono text-foreground outline-none focus:border-accent/50"
            />
          </label>
          <p className="text-xs text-muted mb-4">
            Wallet balance:{" "}
            <span className="font-mono text-foreground">
              {formatUsdc(creatorUsdcRaw)}
            </span>
            {creatorUsdcRaw === 0 &&
              " — this wallet holds no USDC to deposit yet."}
          </p>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowFund(false)}
              disabled={funding}
              className="px-4 py-2 text-sm text-muted hover:text-foreground disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleFund}
              disabled={funding || !fundAmount}
              className="px-4 py-2 text-sm bg-accent text-black font-semibold rounded-lg hover:bg-accent-dim transition-colors disabled:opacity-50"
            >
              {funding ? "Funding…" : "Fund Vault"}
            </button>
          </div>
        </Modal>
      )}

      {/* Add agent modal */}
      {showAddAgent && (
        <Modal onClose={() => !addingAgent && setShowAddAgent(false)}>
          <h3 className="text-lg font-semibold mb-3">Register an agent</h3>
          <div className="space-y-3">
            <label className="block">
              <span className="text-sm text-muted">Agent wallet</span>
              <input
                value={agentWallet}
                onChange={(e) => setAgentWallet(e.target.value)}
                placeholder="Agent's Solana address"
                className="mt-1 w-full bg-surface-2 border border-border rounded-lg px-3 py-2.5 text-sm font-mono text-foreground outline-none focus:border-accent/50"
              />
            </label>
            <label className="block">
              <span className="text-sm text-muted">Role</span>
              <input
                value={agentRole}
                onChange={(e) => setAgentRole(e.target.value)}
                maxLength={32}
                placeholder="Research Agent"
                className="mt-1 w-full bg-surface-2 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground outline-none focus:border-accent/50"
              />
            </label>
            <label className="block">
              <span className="text-sm text-muted">Per-task cap (USDC)</span>
              <input
                type="number"
                min="0"
                step="any"
                value={agentCap}
                onChange={(e) => setAgentCap(e.target.value)}
                placeholder="50"
                className="mt-1 w-full bg-surface-2 border border-border rounded-lg px-3 py-2.5 text-sm font-mono text-foreground outline-none focus:border-accent/50"
              />
            </label>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={() => setShowAddAgent(false)}
              disabled={addingAgent}
              className="px-4 py-2 text-sm text-muted hover:text-foreground disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleAddAgent}
              disabled={addingAgent}
              className="px-4 py-2 text-sm bg-accent text-black font-semibold rounded-lg hover:bg-accent-dim transition-colors disabled:opacity-50"
            >
              {addingAgent ? "Registering…" : "Register Agent"}
            </button>
          </div>
        </Modal>
      )}

      {/* Toast */}
      {toast && <Toast msg={toast} />}
    </div>
  );
}

function CopyAddr({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(address);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="font-mono text-foreground hover:text-accent transition-colors"
      title={address}
    >
      {shortAddr(address)}{" "}
      <span className="text-muted/60 text-xs">{copied ? "✓" : "⧉"}</span>
    </button>
  );
}

function Toast({ msg }: { msg: string }) {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-surface-2 border border-border rounded-lg px-4 py-3 text-sm shadow-xl z-50">
      {msg}
    </div>
  );
}

function CodeBlock({ lines }: { lines: string[] }) {
  return (
    <pre className="bg-[#0d0d0d] border border-border rounded-xl p-4 text-xs sm:text-sm font-mono leading-relaxed overflow-x-auto text-[#a6e3a1]">
      {lines.join("\n")}
    </pre>
  );
}

function Modal({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-border rounded-2xl p-6 max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
