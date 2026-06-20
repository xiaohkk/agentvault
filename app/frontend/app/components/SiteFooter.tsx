import Link from "next/link";
import { LINKS, PROGRAM_ID, explorerAddress } from "@/lib/config";

export default function SiteFooter() {
  const pid = PROGRAM_ID.toBase58();
  return (
    <footer className="border-t border-border py-8 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col gap-4 text-xs text-muted">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SolanaMark />
            <span>Built on Solana</span>
          </div>
          <div className="flex items-center gap-4 flex-wrap justify-center">
            <Link href="/analytics" className="hover:text-foreground transition-colors">Analytics</Link>
            <Link href="/token" className="hover:text-foreground transition-colors">Token</Link>
            <a href={LINKS.github} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">GitHub &#8599;</a>
            <a href="/api/idl" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">IDL &#8599;</a>
            <a href={LINKS.docs} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">Docs &#8599;</a>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-border/50 pt-4">
          <span>AgentVault — treasury &amp; budget protocol for AI agents</span>
          <a
            href={explorerAddress(pid)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[11px] hover:text-accent transition-colors break-all"
            title="Program ID"
          >
            Program: {pid}
          </a>
        </div>
      </div>
    </footer>
  );
}

function SolanaMark() {
  return (
    <svg width="16" height="13" viewBox="0 0 398 312" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Solana" role="img">
      <defs>
        <linearGradient id="solft" x1="360" y1="-30" x2="140" y2="380" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00FFA3" />
          <stop offset="1" stopColor="#DC1FFF" />
        </linearGradient>
      </defs>
      <path fill="url(#solft)" d="M64 237a13 13 0 0 1 9-4h315c6 0 9 7 5 11l-62 62a13 13 0 0 1-9 4H7c-6 0-9-7-5-11l62-62Z" />
      <path fill="url(#solft)" d="M64 6a13 13 0 0 1 9-4h315c6 0 9 7 5 11l-62 62a13 13 0 0 1-9 4H7c-6 0-9-7-5-11L64 6Z" />
      <path fill="url(#solft)" d="M334 121a13 13 0 0 0-9-4H10c-6 0-9 7-5 11l62 62a13 13 0 0 0 9 4h315c6 0 9-7 5-11l-62-62Z" />
    </svg>
  );
}
