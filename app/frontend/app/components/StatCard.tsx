import { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  loading?: boolean;
  accent?: boolean;
  hint?: string;
}

/** Reused across analytics + dashboard. Dark card, monospace value. */
export default function StatCard({
  label,
  value,
  sub,
  loading,
  accent,
  hint,
}: StatCardProps) {
  return (
    <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-muted uppercase tracking-wide">{label}</span>
        {hint && (
          <span className="text-muted/60 text-xs" title={hint}>
            &#9432;
          </span>
        )}
      </div>
      {loading ? (
        <div className="h-8 w-24 bg-surface-2 rounded animate-pulse-green" />
      ) : (
        <span
          className={`font-mono text-2xl sm:text-3xl font-semibold tabular-nums ${
            accent ? "text-accent" : "text-foreground"
          }`}
        >
          {value}
        </span>
      )}
      {sub && <span className="text-xs text-muted">{sub}</span>}
    </div>
  );
}
