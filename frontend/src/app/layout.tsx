import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tacenda — Cross-chain payments with Stellar private settlement",
  description:
    "Pay, receive and spend supported Testnet USDC with a public Standard route or a Stellar-centered Private route.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Tacenda",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#090A0D",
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
