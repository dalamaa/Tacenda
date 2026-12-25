import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stellar Shield — Two-Way Personal Financial Shield",
  description:
    "Receive privately via Muxed Invoices & Confidential Vaults. Spend privately via Passkey Ephemeral Burner Smart Accounts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#090A0D] font-sans text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
