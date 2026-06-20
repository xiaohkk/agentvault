"use client";

import type { PaymentRow } from "@/lib/chain";
import { formatUsdc, shortAddr, timeAgo } from "@/lib/format";
import { explorerAddress } from "@/lib/config";

interface TxFeedProps {
  payments: PaymentRow[];
  loading?: boolean;
  emptyText?: string;
  limit?: number;
}

/** On-chain payment record feed. Links each row to its receipt PDA on Explorer. */
export default function TxFeed({
  payments,
  loading,
  emptyText = "No payments recorded on-chain yet.",
  limit = 20,
}: TxFeedProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-14 bg-surface border border-border rounded-xl animate-pulse-green"
          />
        ))}
      </div>
    );
  }

  if (!payments.length) {
    return (
      <div className="bg-surface border border-border rounded-2xl p-8 text-center text-sm text-muted">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="bg-surface border border-border rounded-2xl divide-y divide-border overflow-hidden">
      {payments.slice(0, limit).map((p) => (
        <a
          key={p.pda}
          href={explorerAddress(p.pda)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2 transition-colors group"
        >
          <div className="min-w-0">
            <div className="text-sm text-foreground truncate">
              {p.memo || "Payment"}
            </div>
            <div className="text-[11px] text-muted font-mono truncate">
              {shortAddr(p.recipient)} &larr; agent {shortAddr(p.member)}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono text-sm text-accent tabular-nums">
              {formatUsdc(p.amountRaw)}
            </div>
            <div className="text-[11px] text-muted">
              {p.timestamp ? timeAgo(p.timestamp) : "—"}{" "}
              <span className="text-muted/60 group-hover:text-accent">&#8599;</span>
            </div>
          </div>
        </a>
      ))}
    </div>
  );
}
