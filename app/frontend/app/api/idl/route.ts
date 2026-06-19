import { NextResponse } from "next/server";
import idl from "@/lib/agentvault.json";

// Serves the on-chain AgentVault Anchor IDL as JSON at /api/idl.
// Makes the deployed program's interface publicly inspectable.
export function GET() {
  return NextResponse.json(idl, {
    headers: {
      "Cache-Control": "public, max-age=3600",
    },
  });
}
