import type { Metadata } from "next";
import Link from "next/link";
import {
  PROGRAM_ID,
  USDC_MINT,
  USDC_DECIMALS,
  LINKS,
  explorerAddress,
} from "@/lib/config";

export const metadata: Metadata = {
  title: "Docs — AgentVault",
  description:
    "How AgentVault works: USDC treasuries for AI agents, per-agent budgets, the on-chain kill switch, the SDK, and the CLI.",
};

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "architecture", label: "Architecture" },
  { id: "instructions", label: "Program instructions" },
  { id: "quickstart", label: "Quickstart (CLI)" },
  { id: "sdk", label: "SDK (TypeScript)" },
  { id: "connectors", label: "Connectors" },
  { id: "app", label: "Using the app" },
  { id: "config", label: "Network & config" },
  { id: "token", label: "Token" },
];

export default function DocsPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="lg:grid lg:grid-cols-[200px_1fr] lg:gap-10">
        {/* Sidebar */}
        <aside className="hidden lg:block">
          <nav className="sticky top-20 space-y-1">
            <p className="text-xs uppercase tracking-wide text-muted/60 mb-2 px-3">
              Documentation
            </p>
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="block px-3 py-1.5 rounded-lg text-sm text-muted hover:text-foreground hover:bg-surface-2 transition-colors"
              >
                {s.label}
              </a>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <article className="min-w-0 max-w-2xl space-y-14">
          <header className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Documentation
            </h1>
            <p className="text-muted leading-relaxed">
              AgentVault is a treasury &amp; budget protocol for autonomous AI
              agents on Solana. Fund a USDC vault once, register agents with
              per-task spending caps, and get an on-chain receipt for every
              payment — with an instant kill switch for any agent.
            </p>
          </header>

          {/* Overview */}
          <Section id="overview" title="Overview">
            <p>
              An organization deploys a <Term>vault</Term> — a USDC token
              account owned by an on-chain program. AI agents draw from that
              vault within limits you set. You never hand a private key to
              autonomous code: agents are registered as on-chain records with a
              per-task budget that is checked before every payment.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 marker:text-accent">
              <li>
                <strong className="text-foreground">Agent treasury</strong> — one
                USDC vault backs many agents.
              </li>
              <li>
                <strong className="text-foreground">Per-agent budgets</strong> — a
                per-task spending cap enforced on-chain.
              </li>
              <li>
                <strong className="text-foreground">Kill switch</strong> —
                instantly revoke a single agent&apos;s spending access.
              </li>
              <li>
                <strong className="text-foreground">On-chain receipts</strong> —
                every payment writes a verifiable record PDA.
              </li>
            </ul>
          </Section>

          {/* How it works */}
          <Section id="how-it-works" title="How it works">
            <ol className="space-y-4">
              {[
                [
                  "Fund the vault",
                  "Deposit USDC into a vault PDA you own. One vault can back many agents.",
                ],
                [
                  "Register agents",
                  "Add each agent with a per-task budget cap and a role. You stay the authority.",
                ],
                [
                  "Agents pay on-chain",
                  "Agents draw from the vault within their cap. Each payment is a real Solana transaction.",
                ],
                [
                  "Audit every receipt",
                  "Every payment leaves a PaymentRecord PDA you can verify on Solana Explorer.",
                ],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="font-mono text-accent text-sm shrink-0 pt-0.5">
                    0{i + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">{t}</p>
                    <p className="text-sm text-muted leading-relaxed">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="text-sm">
              The kill switch is the <Code>deactivate_member</Code> instruction:
              it flips an agent to inactive so it can no longer be paid, while
              preserving its full payment history.
            </p>
          </Section>

          {/* Architecture */}
          <Section id="architecture" title="Architecture">
            <p>
              AgentVault is a single Anchor program. All state lives in Program
              Derived Addresses (PDAs) seeded so they are deterministic and
              ownerless.
            </p>
            <DefTable
              rows={[
                [
                  "Team",
                  "The vault config + roster. Seeds: [\"team\", authority]. Holds authority, name, mint, vault, counts.",
                ],
                [
                  "Vault",
                  "USDC token account owned by the Team PDA. Seeds: [\"vault\", team]. Holds the treasury balance.",
                ],
                [
                  "Member",
                  "A registered agent. Seeds: [\"member\", team, wallet]. Holds role, per-task rate, totals, is_active.",
                ],
                [
                  "PaymentRecord",
                  "An on-chain receipt. Seeds: [\"receipt\", team, payment_count]. Holds recipient, amount, memo, timestamp.",
                ],
                [
                  "Milestone",
                  "Optional deliverable-gated payment. Seeds: [\"milestone\", team, member, payment_count].",
                ],
              ]}
            />
            <p className="text-sm">
              Program ID:{" "}
              <a
                href={explorerAddress(PROGRAM_ID.toBase58())}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-accent hover:underline break-all"
              >
                {PROGRAM_ID.toBase58()}
              </a>
            </p>
          </Section>

          {/* Instructions */}
          <Section id="instructions" title="Program instructions">
            <DefTable
              rows={[
                ["create_team", "Initialize a vault. The caller becomes its authority."],
                ["fund_vault", "Deposit USDC from your token account into the vault."],
                ["add_member", "Register an agent with a role and per-task budget cap."],
                ["direct_pay", "Pay an agent from the vault and write a receipt."],
                ["create_milestone", "Create a deliverable that gates a payment."],
                ["submit_deliverable", "Agent submits proof of a completed milestone."],
                ["approve_and_pay", "Approve a milestone and release funds to the agent."],
                ["deactivate_member", "Kill switch — revoke an agent's spending access."],
              ]}
              mono
            />
          </Section>

          {/* Quickstart */}
          <Section id="quickstart" title="Quickstart (CLI)">
            <p>Install the SDK + CLI globally:</p>
            <CodeBlock>{`npm i -g @agentvault/sdk`}</CodeBlock>
            <p>Create and fund a vault, register an agent, then pay it:</p>
            <CodeBlock>{`# Create a vault you own
agentvault create-vault --name "My Agent Swarm"

# Fund it with USDC
agentvault fund --amount 1000

# Register an agent with a per-task budget cap
agentvault register --role "Research Agent" --limit 50

# Pay an agent from the vault (writes an on-chain receipt)
agentvault pay <AGENT_WALLET> --amount 5 --memo "API call batch"

# Kill switch — revoke an agent instantly
agentvault kill <AGENT_WALLET>

# Inspect on-chain state
agentvault status
agentvault receipts --limit 10`}</CodeBlock>
            <p className="text-sm text-muted">
              Run <Code>agentvault --help</Code> (or{" "}
              <Code>agentvault &lt;command&gt; --help</Code>) for every flag. By
              default the CLI uses your Solana keypair at{" "}
              <Code>~/.config/solana/id.json</Code>.
            </p>
          </Section>

          {/* SDK */}
          <Section id="sdk" title="SDK (TypeScript)">
            <p>
              The same operations are available programmatically via the{" "}
              <Code>AgentVault</Code> class. Amounts are in raw USDC units —{" "}
              {USDC_DECIMALS} decimals, so 1 USDC = 1_000_000.
            </p>
            <CodeBlock>{`import { AgentVault } from "@agentvault/sdk";

const av = new AgentVault({
  rpc: "${
    "https://api.devnet.solana.com"
  }",
  wallet: "~/.config/solana/id.json", // path or a web3.js Keypair
  // programId is optional — defaults to the deployed program
});

// --- Write ---
await av.createVault("My Agent Swarm");
await av.fundVault(1_000_000_000);                 // 1,000 USDC
await av.registerAgent(agentWallet, "Research Agent", 50_000_000); // 50 USDC cap
const receipt = await av.pay(agentWallet, 5_000_000, "API call batch");
await av.killAgent(agentWallet);                   // kill switch

// --- Read ---
const team     = await av.getTeam();       // vault config + balance
const agents   = await av.getAgents();     // registered agents
const budget   = await av.getAgentBudget(agentWallet);
const receipts = await av.getReceipts();   // on-chain payment history`}</CodeBlock>
            <p className="text-sm text-muted">
              <Code>pay()</Code> returns a <Code>PaymentReceipt</Code> with the
              transaction signature and runs any registered connector hooks
              (see below).
            </p>
          </Section>

          {/* Connectors */}
          <Section id="connectors" title="Connectors">
            <p>
              Connectors hook into the payment lifecycle — run checks before a
              payment and side effects after one (webhooks, logging, framework
              glue). Built-in connectors:
            </p>
            <DefTable
              rows={[
                ["Webhook", "POST every payment receipt to a URL you control."],
                ["x402", "Wrap HTTP 402 \"pay-per-call\" API payments in vault budget caps."],
                ["LangChain", "Give LangChain agents a budgeted payment tool."],
                ["ElizaOS", "Plug AgentVault payments into ElizaOS agents."],
                ["Solana Agent Kit", "Budgeted payments for Solana Agent Kit."],
                ["Custom", "Implement beforePay / afterPay for anything else."],
              ]}
            />
            <CodeBlock>{`agentvault connector:add --type monitoring --name webhook \\
  --config '{"url":"https://example.com/hooks/agentvault"}'

agentvault connector:list`}</CodeBlock>
          </Section>

          {/* App */}
          <Section id="app" title="Using the app">
            <DefTable
              rows={[
                [
                  "Dashboard",
                  "Connect the wallet that owns a vault to manage agents, trigger the kill switch, and watch the live payment feed.",
                ],
                [
                  "Analytics",
                  "Protocol-wide stats read directly from the chain — USDC flowed, payments, vaults, agents, kill switches.",
                ],
                [
                  "Token",
                  "Live market data for the community token and the value-accrual roadmap.",
                ],
              ]}
              links={{
                Dashboard: "/dashboard",
                Analytics: "/analytics",
                Token: "/token",
              }}
            />
          </Section>

          {/* Config */}
          <Section id="config" title="Network & config">
            <p>
              The frontend reads on-chain data using these values, all
              overridable via environment variables:
            </p>
            <DefTable
              rows={[
                ["NEXT_PUBLIC_RPC_URL", "Solana RPC endpoint the app reads from."],
                ["NEXT_PUBLIC_SOLANA_CLUSTER", "Cluster for Explorer links (devnet | testnet | mainnet-beta)."],
                ["NEXT_PUBLIC_PROGRAM_ID", PROGRAM_ID.toBase58()],
                ["NEXT_PUBLIC_USDC_MINT", USDC_MINT.toBase58()],
                ["NEXT_PUBLIC_TOKEN_MINT", "pump.fun token mint (empty until launch)."],
              ]}
              mono
            />
            <p className="text-sm text-muted">
              The IDL is served publicly at{" "}
              <Link href="/api/idl" className="text-accent hover:underline">
                /api/idl
              </Link>{" "}
              so the deployed program&apos;s interface is always inspectable.
            </p>
          </Section>

          {/* Token */}
          <Section id="token" title="Token">
            <p>
              AgentVault vaults are funded in USDC — you do not need the
              community token to use the protocol. Value accrual (fee capture,
              buyback &amp; burn, staking rewards) is on the roadmap and ships as
              auditable on-chain code.
            </p>
            <p>
              <Link href="/token" className="text-accent hover:underline font-medium">
                Read the token page →
              </Link>
            </p>
          </Section>

          {/* Footer links */}
          <div className="flex flex-wrap gap-4 pt-6 border-t border-border text-sm">
            <a
              href={LINKS.github}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline"
            >
              GitHub ↗
            </a>
            <Link href="/dashboard" className="text-accent hover:underline">
              Launch app →
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
}

// ---- presentational helpers ----
function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-4">
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      <div className="space-y-4 text-muted leading-relaxed [&_strong]:font-semibold">
        {children}
      </div>
    </section>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="font-mono text-[0.85em] text-foreground bg-surface-2 border border-border rounded px-1.5 py-0.5">
      {children}
    </code>
  );
}

function Term({ children }: { children: React.ReactNode }) {
  return <span className="text-foreground font-medium">{children}</span>;
}

function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="bg-[#0d0d0d] border border-border rounded-xl p-4 text-xs sm:text-sm font-mono leading-relaxed overflow-x-auto text-[#a6e3a1]">
      {children}
    </pre>
  );
}

function DefTable({
  rows,
  mono,
  links,
}: {
  rows: [string, string][];
  mono?: boolean;
  links?: Record<string, string>;
}) {
  return (
    <div className="border border-border rounded-xl overflow-hidden divide-y divide-border">
      {rows.map(([k, v]) => (
        <div
          key={k}
          className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-4 p-4 hover:bg-surface-2/50 transition-colors"
        >
          <div
            className={`${
              mono ? "font-mono text-sm" : "font-semibold"
            } text-foreground break-words`}
          >
            {links && links[k] ? (
              <Link href={links[k]} className="text-accent hover:underline">
                {k}
              </Link>
            ) : (
              k
            )}
          </div>
          <div className="text-sm text-muted leading-relaxed">{v}</div>
        </div>
      ))}
    </div>
  );
}
