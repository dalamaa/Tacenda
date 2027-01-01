import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tacenda Guided Demo",
  description:
    "A deterministic, wallet-free walkthrough of Tacenda's Pay, Receive and Gas Station customer journeys.",
};

export default function GuidedDemoLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
