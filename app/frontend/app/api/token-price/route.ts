import { NextResponse } from "next/server";
import { TOKEN_MINT } from "@/lib/config";

// Proxies the public Dexscreener API for the pump.fun token mint.
// Returns { available:false } when no token is configured yet — the UI shows a
// pre-launch state rather than fabricated numbers.
export const revalidate = 30;

export async function GET() {
  if (!TOKEN_MINT) {
    return NextResponse.json({ available: false, reason: "no-token-configured" });
  }

  try {
    const res = await fetch(
      `https://api.dexscreener.com/latest/dex/tokens/${TOKEN_MINT}`,
      { next: { revalidate: 30 } }
    );
    if (!res.ok) {
      return NextResponse.json(
        { available: false, reason: `dexscreener-${res.status}` },
        { status: 200 }
      );
    }
    const data = await res.json();
    const pairs: any[] = data?.pairs || [];
    if (!pairs.length) {
      // Token exists but has no DEX pair yet (e.g. still on the bonding curve).
      return NextResponse.json({ available: false, reason: "no-pairs" });
    }

    // Pick the most liquid pair.
    const best = pairs.sort(
      (a, b) => (b?.liquidity?.usd || 0) - (a?.liquidity?.usd || 0)
    )[0];

    return NextResponse.json({
      available: true,
      price: best.priceUsd ? Number(best.priceUsd) : null,
      marketCap: best.marketCap ?? best.fdv ?? null,
      volume24h: best.volume?.h24 ?? null,
      priceChange24h: best.priceChange?.h24 ?? null,
      liquidityUsd: best.liquidity?.usd ?? null,
      url: best.url ?? null,
      pairAddress: best.pairAddress ?? null,
    });
  } catch (err: any) {
    return NextResponse.json(
      { available: false, reason: "fetch-failed", error: String(err?.message || err) },
      { status: 200 }
    );
  }
}
