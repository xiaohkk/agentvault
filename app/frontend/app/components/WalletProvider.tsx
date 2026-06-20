"use client";

import { ReactNode, createContext, useContext, useMemo, useState, useCallback, useEffect, useRef } from "react";
import { Connection, PublicKey, Transaction, VersionedTransaction } from "@solana/web3.js";
import { SOLANA_RPC } from "@/lib/constants";

// Minimal wallet interface for Anchor
export interface SolanaWallet {
  publicKey: PublicKey;
  signTransaction<T extends Transaction | VersionedTransaction>(tx: T): Promise<T>;
  signAllTransactions<T extends Transaction | VersionedTransaction>(txs: T[]): Promise<T[]>;
  connected: boolean;
}

// Shape of an injected Solana wallet provider (Phantom / Backpack / Solflare).
interface InjectedProvider {
  isPhantom?: boolean;
  isBackpack?: boolean;
  isSolflare?: boolean;
  publicKey?: { toString(): string } | null;
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey: { toString(): string } }>;
  disconnect?: () => Promise<void> | void;
  signTransaction: (tx: any) => Promise<any>;
  signAllTransactions: (txs: any) => Promise<any>;
  on?: (event: string, handler: (...args: any[]) => void) => void;
  removeListener?: (event: string, handler: (...args: any[]) => void) => void;
}

interface WalletContextValue {
  wallet: SolanaWallet | null;
  walletName: string;
  connecting: boolean;
  connectError: string;
  connect: () => Promise<void>;
  disconnect: () => void;
  connection: Connection;
}

const WalletContext = createContext<WalletContextValue>({
  wallet: null,
  walletName: "",
  connecting: false,
  connectError: "",
  connect: async () => {},
  disconnect: () => {},
  connection: new Connection(SOLANA_RPC),
});

export const useWallet = () => useContext(WalletContext);

// Find an injected Solana wallet, preferring Phantom, then Backpack, then Solflare.
function detectProvider(): { provider: InjectedProvider; name: string } | null {
  if (typeof window === "undefined") return null;
  const w = window as any;
  if (w.phantom?.solana?.isPhantom) return { provider: w.phantom.solana, name: "Phantom" };
  if (w.backpack?.isBackpack) return { provider: w.backpack, name: "Backpack" };
  if (w.solflare?.isSolflare) return { provider: w.solflare, name: "Solflare" };
  if (w.solana?.isPhantom) return { provider: w.solana, name: "Phantom" };
  if (w.solana) return { provider: w.solana, name: "Solana wallet" };
  return null;
}

// Wallets disagree on where the connected key lives: Phantom resolves
// connect() to `{ publicKey }`, while Backpack/Solflare often resolve to
// nothing and expose it on the provider object instead. Account-change events
// pass the key inline. Read from all of these, and never call .toString() on
// an undefined value (the original crash).
function readPublicKey(
  source: { publicKey?: { toString(): string } | null } | null | undefined,
  fallback?: InjectedProvider | null
): PublicKey | null {
  const raw = source?.publicKey ?? fallback?.publicKey ?? null;
  if (!raw) return null;
  try {
    return new PublicKey(raw.toString());
  } catch {
    return null;
  }
}

// Extensions inject asynchronously — poll briefly before giving up.
async function waitForProvider(timeoutMs = 2000) {
  let found = detectProvider();
  const start = Date.now();
  while (!found && Date.now() - start < timeoutMs) {
    await new Promise((r) => setTimeout(r, 100));
    found = detectProvider();
  }
  return found;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<SolanaWallet | null>(null);
  const [walletName, setWalletName] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState("");
  const providerRef = useRef<InjectedProvider | null>(null);

  const connection = useMemo(() => new Connection(SOLANA_RPC, "confirmed"), []);

  const buildWallet = useCallback((provider: InjectedProvider, pubkey: PublicKey): SolanaWallet => ({
    publicKey: pubkey,
    connected: true,
    signTransaction: async (tx: any) => provider.signTransaction(tx),
    signAllTransactions: async (txs: any) => provider.signAllTransactions(txs),
  }), []);

  const connect = useCallback(async () => {
    setConnecting(true);
    setConnectError("");
    try {
      const found = await waitForProvider();
      if (!found) {
        throw new Error(
          "No Solana wallet found. Install Phantom (phantom.app), Backpack, or Solflare, then refresh this page."
        );
      }
      const { provider, name } = found;
      const resp = await provider.connect();
      const pubkey = readPublicKey(resp, provider);
      if (!pubkey) {
        throw new Error("Wallet connected but did not return a public key.");
      }
      providerRef.current = provider;
      setWalletName(name);
      setWallet(buildWallet(provider, pubkey));
    } catch (err: any) {
      // 4001 = user rejected the request.
      if (err?.code === 4001) {
        setConnectError("Connection request was rejected.");
      } else {
        console.warn("Wallet connect:", err?.message || err);
        setConnectError(err?.message || "Failed to connect wallet");
      }
    } finally {
      setConnecting(false);
    }
  }, [buildWallet]);

  const disconnect = useCallback(() => {
    try {
      providerRef.current?.disconnect?.();
    } catch {
      /* ignore */
    }
    providerRef.current = null;
    setWallet(null);
    setWalletName("");
  }, []);

  // Eager, SILENT reconnect on mount: only connects if already trusted, never
  // pops a dialog or throws a visible error when no wallet is installed.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const found = detectProvider();
      if (!found) return;
      try {
        const resp = await found.provider.connect({ onlyIfTrusted: true });
        const pubkey = readPublicKey(resp, found.provider);
        if (cancelled || !pubkey) return;
        providerRef.current = found.provider;
        setWalletName(found.name);
        setWallet(buildWallet(found.provider, pubkey));
      } catch {
        // Not previously trusted — stay disconnected, no error shown.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [buildWallet]);

  // React to account changes / disconnects from the wallet itself.
  useEffect(() => {
    const provider = providerRef.current;
    if (!provider?.on) return;
    const onAccountChanged = (pk: any) => {
      const pubkey = pk ? readPublicKey({ publicKey: pk }, provider) : null;
      if (pubkey) {
        setWallet(buildWallet(provider, pubkey));
      } else {
        setWallet(null);
        setWalletName("");
      }
    };
    const onDisconnect = () => {
      setWallet(null);
      setWalletName("");
    };
    provider.on("accountChanged", onAccountChanged);
    provider.on("disconnect", onDisconnect);
    return () => {
      provider.removeListener?.("accountChanged", onAccountChanged);
      provider.removeListener?.("disconnect", onDisconnect);
    };
  }, [wallet, buildWallet]);

  return (
    <WalletContext.Provider
      value={{ wallet, walletName, connecting, connectError, connect, disconnect, connection }}
    >
      {children}
    </WalletContext.Provider>
  );
}
