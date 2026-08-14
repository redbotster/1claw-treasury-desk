import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Autonomous Treasury Desk",
    template: "%s · Treasury Desk",
  },
  description:
    "A reference application exercising the 1Claw platform: HSM-backed vaults, scoped agents, multi-chain Intents signing, guardrails, human approvals, and TEE-inspected LLM traffic.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
