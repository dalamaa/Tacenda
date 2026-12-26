"use client";

import React from "react";

interface ChainTokenBadgeProps {
  chainId?: string | number;
  chainName?: string;
  symbol?: string;
}

function normalizeChainKey(chainId?: string | number, chainName?: string): string {
  const idStr = String(chainId ?? "").toLowerCase();
  const nameStr = (chainName ?? "").toLowerCase();
  if (idStr === "11155111" || idStr.includes("eth-sepolia") || nameStr.includes("ethereum")) {
    return "eth-sepolia";
  }
  if (idStr === "421614" || idStr.includes("arbitrum") || nameStr.includes("arbitrum")) {
    return "arbitrum";
  }
  if (idStr === "84532" || idStr === "base" || nameStr.includes("base")) {
    return "base";
  }
  if (idStr === "195" || idStr === "1952" || idStr.includes("xlayer") || nameStr.includes("x layer")) {
    return "xlayer";
  }
  if (idStr === "11155420" || idStr.includes("op-sepolia") || nameStr.includes("optimism") || nameStr.includes("op ")) {
    return "op-sepolia";
  }
  if (idStr === "80002" || idStr.includes("polygon") || nameStr.includes("polygon")) {
    return "polygon-amoy";
  }
  if (idStr.includes("stellar") || nameStr.includes("stellar") || nameStr.includes("shielded")) {
    return "stellar";
  }
  if (idStr.includes("solana") || nameStr.includes("solana") || nameStr.includes("phantom")) {
    return "solana";
  }
  if (idStr.includes("bnb") || nameStr.includes("bnb")) {
    return "bnb";
  }
  return "other";
}

function renderChainSvg(key: string, chainName?: string) {
  switch (key) {
    case "eth-sepolia":
      return (
        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M12 2L5.5 12.2L12 16L18.5 12.2L12 2ZM12 17.4L5.5 13.6L12 22L18.5 13.6L12 17.4Z" />
          </svg>
        </div>
      );
    case "arbitrum":
      return (
        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-sky-400/30 bg-[#1B4ADD]/20 text-sky-300">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3L4 7.5V16.5L12 21L20 16.5V7.5L12 3Z" />
            <path d="M9 16L12 8L15 16" />
          </svg>
        </div>
      );
    case "base":
      return (
        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-blue-400/35 bg-[#0052FF]/25 text-blue-300">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <path d="M12 12H19.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
      );
    case "xlayer":
      return (
        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-400/35 bg-white/10 text-white">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M5 5L19 19M19 5L5 19" />
          </svg>
        </div>
      );
    case "op-sepolia":
      return (
        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-rose-400/35 bg-[#FF0420]/20 text-rose-300">
          <span className="font-mono text-[9px] font-bold tracking-tighter">OP</span>
        </div>
      );
    case "polygon-amoy":
      return (
        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-purple-400/35 bg-purple-500/20 text-purple-300">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            <path d="M8.5 9.5L12 7.5L15.5 9.5V13.5L12 15.5L8.5 13.5V9.5Z" />
            <path d="M15.5 13.5L19 11.5V15.5L15.5 17.5L12 15.5" />
          </svg>
        </div>
      );
    case "stellar":
      return (
        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/20 text-emerald-300">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="5" />
            <path d="M4 17L20 7M4 13L18 5" />
          </svg>
        </div>
      );
    case "solana":
      return (
        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-violet-400/35 bg-violet-500/20 text-violet-300">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M5 7H17L19 9H7L5 7Z" />
            <path d="M5 12H19" />
            <path d="M7 15H19L17 17H5L7 15Z" />
          </svg>
        </div>
      );
    case "bnb":
      return (
        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-amber-400/35 bg-amber-500/20 text-amber-300">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M12 4L15.5 7.5L12 11L8.5 7.5L12 4ZM4 12L7.5 8.5L11 12L7.5 15.5L4 12ZM12 13L15.5 16.5L12 20L8.5 16.5L12 13ZM13 12L16.5 8.5L20 12L16.5 15.5L13 12Z" />
          </svg>
        </div>
      );
    default: {
      const letter = (chainName || "E").trim().charAt(0).toUpperCase() || "E";
      return (
        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-white/10 font-mono text-[11px] font-bold text-slate-200">
          {letter}
        </div>
      );
    }
  }
}

export function ChainTokenBadge({
  chainId,
  chainName,
  symbol,
}: ChainTokenBadgeProps) {
  const chainKey = normalizeChainKey(chainId, chainName);
  const normSym = (symbol ?? "").normalize("NFKC").replace(/₮/g, "T").toUpperCase();

  let tokenBg = "bg-slate-600 border-[#111318] text-white";
  let tokenText = "$";
  if (normSym.includes("USDC")) {
    tokenBg = "bg-[#2775CA] border-[#111318] text-white";
    tokenText = "$";
  } else if (normSym.includes("USDT")) {
    tokenBg = "bg-[#26A17B] border-[#111318] text-white";
    tokenText = "₮";
  }

  return (
    <div className="relative inline-flex shrink-0 items-center">
      {renderChainSvg(chainKey, chainName)}
      <span
        className={`absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border text-[8px] font-bold leading-none ${tokenBg}`}
        title={symbol || "USD"}
      >
        {tokenText}
      </span>
    </div>
  );
}
