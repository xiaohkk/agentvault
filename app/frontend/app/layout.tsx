import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "./components/WalletProvider";
import SmoothScroll from "./components/SmoothScroll";
import Cursor from "./components/Cursor";
import Navbar from "./components/Navbar";
import SiteFooter from "./components/SiteFooter";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AgentVault — The kill switch layer for autonomous AI agents on Solana",
  description:
    "Give your AI agents a USDC treasury with per-agent budget caps, an instant kill switch, and an on-chain receipt for every payment. Live on Solana.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <SmoothScroll>
          <WalletProvider>
            <Cursor />
            <Navbar />
            <main className="flex-1 w-full">{children}</main>
            <SiteFooter />
          </WalletProvider>
        </SmoothScroll>
      </body>
    </html>
  );
}
