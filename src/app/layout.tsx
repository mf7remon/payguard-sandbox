import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PayGuard Sandbox | Payment Operations",
  description: "Explore idempotent wallet transfers, explainable risk decisions, and double-entry ledger integrity in a simulated payment network.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
