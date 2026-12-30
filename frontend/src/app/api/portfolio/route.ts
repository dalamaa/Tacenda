import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";

export interface DiscoveredTokenBalance {
  chainId:
    | "eth-sepolia"
    | "base"
    | "arbitrum"
    | "xlayer"
    | "bnb"
    | "solana"
    | "stellar"
    | "op-sepolia"
    | "polygon-amoy";
  chainLabel: string;
  symbol: string;
  name: string;
  contractAddress: string;
  balance: number;
  decimals: number;
  /** Preserve the exact token balance for downstream six-decimal planning. */
  balanceUnits?: string;
  usdValue?: number;
}

const PORTFOLIO_CACHE_TTL_MS = 30_000;
const portfolioCache = new Map<
  string,
  { expiresAt: number; payload: unknown }
>();

const ROUTESCAN_CHAIN_MAP: Record<
  number,
  {
    chainId: DiscoveredTokenBalance["chainId"];
    chainLabel: string;
    rpcUrl: string;
  }
> = {
  11155111: {
    chainId: "eth-sepolia",
    chainLabel: "Ethereum Sepolia",
    rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
  },
  421614: {
    chainId: "arbitrum",
    chainLabel: "Arbitrum Sepolia",
    rpcUrl: "https://sepolia-rollup.arbitrum.io/rpc",
  },
  84532: {
    chainId: "base",
    chainLabel: "Base Sepolia",
    rpcUrl: "https://sepolia.base.org",
  },
  11155420: {
    chainId: "op-sepolia",
    chainLabel: "OP Sepolia",
    rpcUrl: "https://sepolia.optimism.io",
  },
  80002: {
    chainId: "polygon-amoy",
    chainLabel: "Polygon Amoy",
    rpcUrl: "https://rpc-amoy.polygon.technology",
  },
  97: {
    chainId: "bnb",
    chainLabel: "BNB Smart Chain Testnet",
    rpcUrl: "https://data-seed-prebsc-1-s1.bnbchain.org:8545",
  },
};

function normalizeSymbol(symbol?: string): string {
  if (!symbol) return "";
  return symbol
    .normalize("NFKC")
    .replace(/₮/g, "T")
    .replace(/€/g, "E")
    .trim()
    .toUpperCase();
}

const STABLECOIN_SYMBOLS = new Set([
  "USDC",
  "USDT",
  "USDT0",
  "USD₮0",
  "DAI",
  "PYUSD",
  "USDE",
]);
const TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

const XLAYER_RPCS = [
  "https://testrpc.xlayer.tech",
  "https://xlayertestrpc.okx.com",
];
const SEPOLIA_RPCS = [
  "https://ethereum-sepolia-rpc.publicnode.com",
  "https://rpc.sepolia.org",
  "https://sepolia.drpc.org",
];
const SEPOLIA_STABLECOIN_CONTRACTS = [
  "0x0f3a990cddb2f3675372250a0d849b53528e60f8",
  "0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0",
  "0x7169D38820dfd117C3FA1f22a697dBA58d90BA06",
  "0x523C8591Fbe215B5aF0bEad65e65dF783A37BCBC",
  "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
  "0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8",
];
const XLAYER_KNOWN_TOKENS: {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
}[] = [
  {
    symbol: "USDT0",
    name: "Tether USD0 (X Layer Testnet)",
    address: "0x9e29b3aada05bf2d2c827af80bd28dc0b9b4fb0c",
    decimals: 6,
  },
  {
    symbol: "USDT0",
    name: "Tether USD0 (X Layer Testnet)",
    address: "0x779Ded0c9e1022225f8e0630b35a9b54be713736",
    decimals: 6,
  },
  {
    symbol: "USDC",
    name: "USD Coin (X Layer Testnet)",
    address: "0xDec90b78111Ba2fc6FC6d84d8B9ec159A2d4b9B3",
    decimals: 6,
  },
  {
    symbol: "USDT",
    name: "Tether USD (X Layer Testnet)",
    address: "0x1e4a5963abfd975d8c9021ce480b42188849d41d",
    decimals: 6,
  },
  {
    symbol: "USDC",
    name: "USD Coin Bridged (X Layer Testnet)",
    address: "0x74b7f16337b8972027f6196a17a631ac6de26d22",
    decimals: 6,
  },
];

interface RpcTokenTarget {
  chainId: "eth-sepolia" | "base" | "arbitrum" | "bnb";
  chainLabel: string;
  rpcUrl: string;
  symbol: string;
  name: string;
  address: string;
  decimals: number;
}

const EVM_RPC_FALLBACK_TOKENS: RpcTokenTarget[] = [
  {
    chainId: "eth-sepolia",
    chainLabel: "Ethereum Sepolia",
    rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
    symbol: "USDC",
    name: "USD Coin (Ethereum Sepolia)",
    address: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    decimals: 6,
  },
  {
    chainId: "arbitrum",
    chainLabel: "Arbitrum Sepolia",
    rpcUrl: "https://sepolia-rollup.arbitrum.io/rpc",
    symbol: "USDC",
    name: "USD Coin (Arbitrum Sepolia)",
    address: "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d",
    decimals: 6,
  },
  {
    chainId: "base",
    chainLabel: "Base Sepolia",
    rpcUrl: "https://sepolia.base.org",
    symbol: "USDC",
    name: "USD Coin (Base Sepolia)",
    address: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    decimals: 6,
  },
  {
    chainId: "bnb",
    chainLabel: "BNB Smart Chain Testnet",
    rpcUrl: "https://data-seed-prebsc-1-s1.bnbchain.org:8545",
    symbol: "USDC",
    name: "USD Coin (BNB Smart Chain Testnet)",
    address: "0x64544969ed7EBf5f083679233325356EbE738930",
    decimals: 18,
  },
];

function isStablecoinSymbol(symbol?: string, name?: string): boolean {
  const normalized = normalizeSymbol(symbol);
  if (normalized) {
    if (/^(A|C|V|S)(USD|USDC|USDT)/.test(normalized)) return false;
    if (
      /^(USD|USDT|USDC|DAI|PYUSD|USDE|FDUSD|TUSD|FRAX|GHO|LUSD|CRVUSD)/.test(
        normalized
      ) ||
      /(USD|USDT|USDC)$/.test(normalized)
    ) {
      return true;
    }
  }
  if (name) {
    const lowerName = name.toLowerCase();
    if (
      lowerName.includes("usd coin") ||
      lowerName.includes("tether") ||
      lowerName.includes("stablecoin")
    ) {
      return true;
    }
  }
  return false;
}

async function fetchJsonWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 7000
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function rpcCall(
  rpcUrl: string,
  method: string,
  params: unknown[]
): Promise<unknown> {
  const res = (await fetchJsonWithTimeout(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  })) as { result?: unknown } | null;
  return res?.result ?? null;
}

function padEvmAddress(evmAddress: string): string {
  return `0x000000000000000000000000${evmAddress
    .toLowerCase()
    .replace(/^0x/, "")}`;
}

async function scanBlockscoutEvm(
  chainId: "eth-sepolia" | "base" | "arbitrum",
  chainLabel: string,
  baseUrl: string,
  evmAddress: string
): Promise<DiscoveredTokenBalance[]> {
  const data = (await fetchJsonWithTimeout(
    `${baseUrl}/api/v2/addresses/${evmAddress}/tokens?type=ERC-20`
  )) as {
    items?: Array<{
      value?: string;
      token?: {
        address?: string;
        address_hash?: string;
        symbol?: string;
        name?: string;
        decimals?: string;
      };
    }>;
  } | null;

  if (!data?.items) return [];

  const results: DiscoveredTokenBalance[] = [];
  for (const item of data.items) {
    const symbol = item.token?.symbol || "";
    if (!isStablecoinSymbol(symbol)) continue;
    const decimals = Number(item.token?.decimals || 6);
    const rawText = item.value || "0";
    const raw = BigInt(rawText);
    const balance = Number(raw) / Math.pow(10, decimals);
    const contractAddr = (
      item.token?.address_hash ||
      item.token?.address ||
      ""
    ).toLowerCase();
    if (balance > 0) {
      results.push({
        chainId,
        chainLabel,
        symbol: symbol.toUpperCase(),
        name: item.token?.name || symbol,
        contractAddress: contractAddr,
        balance: Number(balance.toFixed(4)),
        decimals,
        balanceUnits: raw.toString(),
      });
    }
  }
  return results;
}

async function scanEvmRpcFallbacks(
  evmAddress: string
): Promise<DiscoveredTokenBalance[]> {
  const padded = padEvmAddress(evmAddress);
  const balanceOfData = `0x70a08231${padded.slice(2)}`;

  const results = await Promise.all<DiscoveredTokenBalance | null>(
    EVM_RPC_FALLBACK_TOKENS.map(async (tok) => {
      const resHex = (await rpcCall(tok.rpcUrl, "eth_call", [
        { to: tok.address, data: balanceOfData },
        "latest",
      ])) as string | null;
      if (!resHex || resHex === "0x") return null;
      try {
        const raw = BigInt(resHex);
        const balance = Number(raw) / Math.pow(10, tok.decimals);
        if (balance <= 0) return null;
        return {
          chainId: tok.chainId,
          chainLabel: tok.chainLabel,
          symbol: tok.symbol,
          name: tok.name,
          contractAddress: tok.address.toLowerCase(),
          balance: Number(balance.toFixed(4)),
          decimals: tok.decimals,
          balanceUnits: raw.toString(),
        } satisfies DiscoveredTokenBalance;
      } catch {
        return null;
      }
    })
  );

  return results.filter((r): r is DiscoveredTokenBalance => r !== null);
}

const EVM_NATIVE_GAS_TARGETS = [
  {
    chainId: "eth-sepolia" as const,
    chainLabel: "Ethereum Sepolia",
    rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
  },
  {
    chainId: "base" as const,
    chainLabel: "Base Sepolia",
    rpcUrl: "https://sepolia.base.org",
  },
  {
    chainId: "arbitrum" as const,
    chainLabel: "Arbitrum Sepolia",
    rpcUrl: "https://sepolia-rollup.arbitrum.io/rpc",
  },
];

interface NativeGasScanResult {
  assets: DiscoveredTokenBalance[];
  statuses: NativeGasStatusPayload[];
}

interface NativeGasStatusPayload {
  chainId: "eth-sepolia" | "base" | "arbitrum" | "stellar";
  chainLabel: string;
  symbol: "ETH" | "XLM";
  status: "available" | "unknown";
  balanceUnits?: string;
  availableUnits?: string;
  reserveUnits?: string;
  accountExists?: boolean;
  reason?: string;
}

/** Discover native ETH reserves separately from USDC spending pockets. */
async function scanNativeGasBalances(
  evmAddress: string,
): Promise<NativeGasScanResult> {
  const results = await Promise.all(
    EVM_NATIVE_GAS_TARGETS.map(async (target) => {
      const rawValue = await rpcCall(target.rpcUrl, "eth_getBalance", [evmAddress, "latest"]);
      if (typeof rawValue !== "string" || !/^0x[0-9a-f]+$/i.test(rawValue)) {
        return {
          asset: null,
          status: {
            chainId: target.chainId,
            chainLabel: target.chainLabel,
            symbol: "ETH" as const,
            status: "unknown" as const,
            reason: "Native balance RPC returned no usable quantity.",
          },
        };
      }
      try {
        const raw = BigInt(rawValue);
        return {
          asset: {
            chainId: target.chainId,
            chainLabel: target.chainLabel,
            symbol: "ETH",
            name: "Native gas reserve",
            contractAddress: "0x0000000000000000000000000000000000000000",
            balance: Number(raw) / 1e18,
            decimals: 18,
            balanceUnits: raw.toString(),
            usdValue: 0,
          } satisfies DiscoveredTokenBalance,
          status: {
            chainId: target.chainId,
            chainLabel: target.chainLabel,
            symbol: "ETH" as const,
            status: "available" as const,
            balanceUnits: raw.toString(),
          },
        };
      } catch {
        return {
          asset: null,
          status: {
            chainId: target.chainId,
            chainLabel: target.chainLabel,
            symbol: "ETH" as const,
            status: "unknown" as const,
            reason: "Native balance RPC returned an invalid quantity.",
          },
        };
      }
    }),
  );
  return {
    assets: results.flatMap((result) => result.asset ? [result.asset] : []),
    statuses: results.map((result) => result.status),
  };
}

function decodeAbiString(hex: string): string {
  if (!hex || hex === "0x") return "";
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (clean.length >= 128) {
    const len = parseInt(clean.slice(64, 128), 16);
    const strHex = clean.slice(128, 128 + len * 2);
    try {
      return Buffer.from(strHex, "hex").toString("utf8").replace(/\0/g, "");
    } catch {
      return "";
    }
  }
  try {
    return Buffer.from(clean, "hex").toString("utf8").replace(/\0/g, "");
  } catch {
    return "";
  }
}

async function rpcCallFirst(
  rpcUrls: string[],
  method: string,
  params: unknown[]
): Promise<unknown> {
  for (const rpcUrl of rpcUrls) {
    const res = await rpcCall(rpcUrl, method, params);
    if (res !== null && res !== undefined) return res;
  }
  return null;
}

async function scanSepoliaStablecoins(
  evmAddress: string
): Promise<DiscoveredTokenBalance[]> {
  const padded = padEvmAddress(evmAddress);
  const balanceOfData = `0x70a08231${padded.slice(2)}`;

  const results = await Promise.all<DiscoveredTokenBalance | null>(
    SEPOLIA_STABLECOIN_CONTRACTS.map(async (contractAddr) => {
      const resHex = (await rpcCallFirst(SEPOLIA_RPCS, "eth_call", [
        { to: contractAddr, data: balanceOfData },
        "latest",
      ])) as string | null;
      if (!resHex || resHex === "0x") return null;
      try {
        const raw = BigInt(resHex);
        if (raw <= BigInt(0)) return null;

        const [symHex, decHex] = await Promise.all([
          rpcCallFirst(SEPOLIA_RPCS, "eth_call", [
            { to: contractAddr, data: "0x95d89b41" },
            "latest",
          ]) as Promise<string | null>,
          rpcCallFirst(SEPOLIA_RPCS, "eth_call", [
            { to: contractAddr, data: "0x313ce567" },
            "latest",
          ]) as Promise<string | null>,
        ]);

        const symbol = (decodeAbiString(symHex || "").trim() || "USDC").toUpperCase();
        const decimals =
          decHex && decHex !== "0x" ? Number(BigInt(decHex)) : 6;
        const balance = Number(raw) / Math.pow(10, decimals);
        if (balance <= 0) return null;

        return {
          chainId: "eth-sepolia",
          chainLabel: "Ethereum Sepolia",
          symbol,
          name: `${symbol} (Ethereum Sepolia)`,
          contractAddress: contractAddr.toLowerCase(),
          balance: Number(balance.toFixed(4)),
          decimals,
          balanceUnits: raw.toString(),
        } satisfies DiscoveredTokenBalance;
      } catch {
        return null;
      }
    })
  );

  return results.filter((r): r is DiscoveredTokenBalance => r !== null);
}

async function scanXLayerTestnet(
  evmAddress: string
): Promise<DiscoveredTokenBalance[]> {
  const paddedAddr = padEvmAddress(evmAddress);
  const balanceOfData = `0x70a08231${paddedAddr.slice(2)}`;
  const discoveredMap = new Map<string, DiscoveredTokenBalance>();

  // Helper to resolve and store a token contract if balance > 0
  const inspectContract = async (
    contractAddr: string,
    fallbackSymbol?: string,
    fallbackDecimals?: number,
    fallbackName?: string
  ) => {
    const normAddr = contractAddr.toLowerCase();
    if (discoveredMap.has(normAddr)) return;

    const balHex = (await rpcCallFirst(XLAYER_RPCS, "eth_call", [
      { to: normAddr, data: balanceOfData },
      "latest",
    ])) as string | null;
    if (!balHex || balHex === "0x") return;

    try {
      const raw = BigInt(balHex);
      if (raw <= BigInt(0)) return;

      const [symHex, decHex] = await Promise.all([
        rpcCallFirst(XLAYER_RPCS, "eth_call", [
          { to: normAddr, data: "0x95d89b41" },
          "latest",
        ]) as Promise<string | null>,
        rpcCallFirst(XLAYER_RPCS, "eth_call", [
          { to: normAddr, data: "0x313ce567" },
          "latest",
        ]) as Promise<string | null>,
      ]);

      const resolvedSymbol = decodeAbiString(symHex || "").trim() || fallbackSymbol || "";
      if (!isStablecoinSymbol(resolvedSymbol)) return;

      const decimals =
        decHex && decHex !== "0x"
          ? Number(BigInt(decHex))
          : fallbackDecimals ?? 6;
      const balance = Number(raw) / Math.pow(10, decimals);
      if (balance > 0) {
        const upperSym = resolvedSymbol.toUpperCase();
        discoveredMap.set(normAddr, {
          chainId: "xlayer",
          chainLabel: "X Layer Testnet",
          symbol: upperSym,
          name: fallbackName || `${upperSym} (X Layer Testnet)`,
          contractAddress: normAddr,
          balance: Number(balance.toFixed(4)),
          decimals,
          balanceUnits: raw.toString(),
        });
      }
    } catch {
      // ignore invalid hex
    }
  };

  // 1. Check known X Layer stablecoin contracts across both RPCs
  await Promise.all(
    XLAYER_KNOWN_TOKENS.map((tok) =>
      inspectContract(tok.address, tok.symbol, tok.decimals, tok.name)
    )
  );

  // 2. Check Blockscout / OKX explorer APIs if reachable
  const explorerTokens = (await fetchJsonWithTimeout(
    `https://xlayer-testnet.blockscout.com/api/v2/addresses/${evmAddress}/tokens?type=ERC-20`,
    undefined,
    3500
  )) as {
    items?: Array<{
      value?: string;
      token?: {
        address?: string;
        address_hash?: string;
        symbol?: string;
        name?: string;
        decimals?: string;
      };
    }>;
  } | null;

  if (explorerTokens?.items) {
    for (const item of explorerTokens.items) {
      const symbol = item.token?.symbol || "";
      if (!isStablecoinSymbol(symbol)) continue;
      const decimals = Number(item.token?.decimals || 6);
      const balance = Number(item.value || 0) / Math.pow(10, decimals);
      const addr = (
        item.token?.address_hash ||
        item.token?.address ||
        ""
      ).toLowerCase();
      if (balance > 0 && addr && !discoveredMap.has(addr)) {
        discoveredMap.set(addr, {
          chainId: "xlayer",
          chainLabel: "X Layer Testnet",
          symbol: symbol.toUpperCase(),
          name: item.token?.name || symbol,
          contractAddress: addr,
          balance: Number(balance.toFixed(4)),
          decimals,
        });
      }
    }
  }

  // 3. Scan eth_getLogs for ERC-20 Transfer events where topic[2] is the wallet address
  // Try full-history from block 0 first; if RPC enforces a max block range, fall back to chunked scanning
  const contractCandidates = new Set<string>();
  for (const rpcUrl of XLAYER_RPCS) {
    const fullLogs = await rpcCall(rpcUrl, "eth_getLogs", [
      {
        fromBlock: "0x0",
        toBlock: "latest",
        topics: [TRANSFER_TOPIC, null, paddedAddr],
      },
    ]);
    if (Array.isArray(fullLogs)) {
      for (const log of fullLogs as Array<{ address?: string }>) {
        if (log.address) contractCandidates.add(log.address.toLowerCase());
      }
      break;
    }

    const latestBlockHex = (await rpcCall(
      rpcUrl,
      "eth_blockNumber",
      []
    )) as string | null;
    if (!latestBlockHex) continue;

    const latestBlock = parseInt(latestBlockHex, 16);
    const windowSize = 300000;
    const chunkSize = 10000;
    const startBlock = Math.max(0, latestBlock - windowSize);

    // Probe a 10,000-block chunk first; if RPC caps at 100 blocks, scan recent 100-block chunks
    const probeLogs = await rpcCall(rpcUrl, "eth_getLogs", [
      {
        fromBlock: `0x${Math.max(0, latestBlock - chunkSize + 1).toString(16)}`,
        toBlock: `0x${latestBlock.toString(16)}`,
        topics: [TRANSFER_TOPIC, null, paddedAddr],
      },
    ]);

    if (Array.isArray(probeLogs)) {
      for (const log of probeLogs as Array<{ address?: string }>) {
        if (log.address) contractCandidates.add(log.address.toLowerCase());
      }
      const chunkPromises: Promise<unknown>[] = [];
      for (
        let from = startBlock;
        from <= latestBlock - chunkSize;
        from += chunkSize
      ) {
        const to = Math.min(latestBlock - chunkSize, from + chunkSize - 1);
        chunkPromises.push(
          rpcCall(rpcUrl, "eth_getLogs", [
            {
              fromBlock: `0x${from.toString(16)}`,
              toBlock: `0x${to.toString(16)}`,
              topics: [TRANSFER_TOPIC, null, paddedAddr],
            },
          ])
        );
      }
      const chunkResults = await Promise.all(chunkPromises);
      for (const res of chunkResults) {
        if (Array.isArray(res)) {
          for (const log of res as Array<{ address?: string }>) {
            if (log.address) contractCandidates.add(log.address.toLowerCase());
          }
        }
      }
      break;
    } else {
      // RPC enforces 100-block max range: scan recent 20 x 100-block chunks in parallel
      const smallChunkPromises: Promise<unknown>[] = [];
      for (let i = 0; i < 20; i++) {
        const to = latestBlock - i * 100;
        const from = Math.max(0, to - 99);
        smallChunkPromises.push(
          rpcCall(rpcUrl, "eth_getLogs", [
            {
              fromBlock: `0x${from.toString(16)}`,
              toBlock: `0x${to.toString(16)}`,
              topics: [TRANSFER_TOPIC, null, paddedAddr],
            },
          ])
        );
      }
      const smallResults = await Promise.all(smallChunkPromises);
      for (const res of smallResults) {
        if (Array.isArray(res)) {
          for (const log of res as Array<{ address?: string }>) {
            if (log.address) contractCandidates.add(log.address.toLowerCase());
          }
        }
      }
    }
  }

  const uniqueContracts = Array.from(contractCandidates)
    .filter((a) => !discoveredMap.has(a))
    .slice(0, 15);

  await Promise.all(uniqueContracts.map((addr) => inspectContract(addr)));

  return Array.from(discoveredMap.values());
}

async function scanSolanaDevnet(
  solanaAddress: string
): Promise<DiscoveredTokenBalance[]> {
  const data = (await fetchJsonWithTimeout("https://api.devnet.solana.com", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "getTokenAccountsByOwner",
      params: [
        solanaAddress,
        { programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
        { encoding: "jsonParsed" },
      ],
    }),
  })) as {
    result?: {
      value?: Array<{
        account?: {
          data?: {
            parsed?: {
              info?: {
                mint?: string;
                tokenAmount?: {
                  uiAmount?: number | null;
                  decimals?: number;
                };
              };
            };
          };
        };
      }>;
    };
  } | null;

  if (!data?.result?.value) return [];

  const results: DiscoveredTokenBalance[] = [];
  for (const acc of data.result.value) {
    const info = acc.account?.data?.parsed?.info;
    const uiAmount = info?.tokenAmount?.uiAmount ?? 0;
    const decimals = info?.tokenAmount?.decimals ?? 6;
    const mint = info?.mint || "";
    if (uiAmount > 0 && (decimals === 6 || decimals === 9)) {
      results.push({
        chainId: "solana",
        chainLabel: "Solana Devnet",
        symbol:
          mint === "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"
            ? "USDC"
            : "USDC (SPL)",
        name: "Solana Devnet Stablecoin",
        contractAddress: mint,
        balance: Number(uiAmount.toFixed(4)),
        decimals,
      });
    }
  }
  return results;
}

async function scanStellarTestnet(
  stellarAddress: string
): Promise<{ assets: DiscoveredTokenBalance[]; nativeGas: NativeGasStatusPayload }> {
  const [data, root] = await Promise.all([
    fetchJsonWithTimeout(`https://horizon-testnet.stellar.org/accounts/${stellarAddress}`),
    fetchJsonWithTimeout("https://horizon-testnet.stellar.org/"),
  ]) as [
    {
      id?: string;
      balances?: Array<{
        asset_type?: string;
        asset_code?: string;
        asset_issuer?: string;
        balance?: string;
      }>;
      subentry_count?: number;
      num_sponsoring?: number;
      num_sponsored?: number;
    } | null,
    { base_reserve_in_stroops?: string } | null,
  ];

  const unknownGas = (reason: string): NativeGasStatusPayload => ({
    chainId: "stellar",
    chainLabel: "Stellar Testnet",
    symbol: "XLM",
    status: "unknown",
    accountExists: Boolean(data?.id),
    reason,
  });

  if (!data?.balances) {
    return { assets: [], nativeGas: unknownGas("Stellar Horizon did not return a usable account for this address.") };
  }

  const assets: DiscoveredTokenBalance[] = [];
  const native = data.balances.find((balance) => balance.asset_type === "native");
  const parseStroops = (value: string | undefined): bigint | null => {
    if (!value || !/^\d+(?:\.\d{1,7})?$/.test(value)) return null;
    const [whole, fraction = ""] = value.split(".");
    return BigInt(whole) * 10_000_000n + BigInt(fraction.padEnd(7, "0"));
  };
  const balanceStroops = parseStroops(native?.balance);
  const baseReserveStroops = root?.base_reserve_in_stroops && /^\d+$/.test(root.base_reserve_in_stroops)
    ? BigInt(root.base_reserve_in_stroops)
    : null;
  const subentryCount = BigInt(data.subentry_count || 0);
  const numSponsoring = BigInt(data.num_sponsoring || 0);
  const numSponsored = BigInt(data.num_sponsored || 0);
  const reserveStroops = baseReserveStroops === null
    ? null
    : baseReserveStroops * (2n + subentryCount + numSponsoring - numSponsored);
  const availableStroops = balanceStroops !== null && reserveStroops !== null
    ? (balanceStroops > reserveStroops ? balanceStroops - reserveStroops : 0n)
    : null;

  if (native && balanceStroops !== null) {
    assets.push({
      chainId: "stellar",
      chainLabel: "Stellar Testnet",
      symbol: "XLM",
      name: "Stellar Testnet XLM",
      contractAddress: "native",
      balance: Number(balanceStroops) / 10_000_000,
      decimals: 7,
      balanceUnits: balanceStroops.toString(),
      usdValue: 0,
    });
  }

  for (const b of data.balances) {
    if (b.asset_type === "native") continue;
    const code = b.asset_code || "";
    if (!isStablecoinSymbol(code)) continue;
    const bal = parseFloat(b.balance || "0");
    if (bal > 0) {
      assets.push({
        chainId: "stellar",
        chainLabel: "Stellar Testnet",
        symbol: code.toUpperCase(),
        name: `${code.toUpperCase()} (Stellar Testnet)`,
        contractAddress: b.asset_issuer || "",
        balance: Number(bal.toFixed(4)),
        decimals: 7,
        usdValue: Number(bal.toFixed(4)),
      });
    }
  }

  return {
    assets,
    nativeGas: {
      ...unknownGas(
        availableStroops !== null && reserveStroops !== null
          ? `Classic XLM available after ${(Number(reserveStroops) / 10_000_000).toFixed(7)} XLM reserve; Soroban resource fees, SPP fees and future trustline requirements are not estimated.`
          : "XLM is readable, but the account reserve could not be calculated from Horizon metadata.",
      ),
      ...(balanceStroops !== null ? { balanceUnits: balanceStroops.toString() } : {}),
      ...(availableStroops !== null ? { availableUnits: availableStroops.toString() } : {}),
      ...(reserveStroops !== null ? { reserveUnits: reserveStroops.toString() } : {}),
    },
  };
}

async function scanRoutescanMultichain(
  evmAddress: string
): Promise<DiscoveredTokenBalance[]> {
  const results: DiscoveredTokenBalance[] = [];
  const padded = padEvmAddress(evmAddress);
  const balanceOfData = `0x70a08231${padded.slice(2)}`;

  // 1. Keyless Routescan multichain holdings endpoint (4s timeout)
  const cdnPromise = fetchJsonWithTimeout(
    `https://cdn.routescan.io/api/evm/all/address/${evmAddress}/erc20-holdings?includedChainIds=11155111,421614,84532,11155420,80002,97`,
    undefined,
    4000
  );

  // 2. Keyless Routescan testnet Etherscan-compatible tokentx discovery across 5 testnets (4s timeout)
  const numericChainIds = Object.keys(ROUTESCAN_CHAIN_MAP).map(Number);
  const tokentxPromises = numericChainIds.map((cid) =>
    fetchJsonWithTimeout(
      `https://api.routescan.io/v2/network/testnet/evm/${cid}/etherscan/api?module=account&action=tokentx&address=${evmAddress}&page=1&offset=50&sort=desc`,
      undefined,
      4000
    ).then((data) => ({ cid, data }))
  );

  const [cdnSettled, ...txSettled] = await Promise.allSettled([
    cdnPromise,
    ...tokentxPromises,
  ]);

  if (cdnSettled.status === "fulfilled" && cdnSettled.value) {
    const cdnData = cdnSettled.value as {
      items?: Array<{
        chainId?: string | number;
        tokenAddress?: string;
        tokenSymbol?: string;
        tokenName?: string;
        tokenDecimals?: number | string;
        amount?: string;
        balance?: string | number;
      }>;
    };
    for (const item of cdnData.items || []) {
      const meta = ROUTESCAN_CHAIN_MAP[Number(item.chainId)];
      if (!meta) continue;
      if (!isStablecoinSymbol(item.tokenSymbol, item.tokenName)) continue;
      const decimals = Number(item.tokenDecimals ?? 6);
      const rawUnits = item.amount ? BigInt(item.amount) : null;
      const rawAmount = item.amount
        ? Number(rawUnits) / Math.pow(10, decimals)
        : Number(item.balance ?? 0);
      if (rawAmount > 0 && item.tokenAddress) {
        results.push({
          chainId: meta.chainId,
          chainLabel: meta.chainLabel,
          symbol: normalizeSymbol(item.tokenSymbol) || "USD",
          name: item.tokenName || item.tokenSymbol || "USD Stablecoin",
          contractAddress: item.tokenAddress.toLowerCase(),
          balance: Number(rawAmount.toFixed(4)),
          decimals,
          ...(rawUnits !== null ? { balanceUnits: rawUnits.toString() } : {}),
        });
      }
    }
  }

  const contractInspectTasks: Promise<DiscoveredTokenBalance | null>[] = [];
  for (const s of txSettled) {
    if (s.status !== "fulfilled") continue;
    const { cid, data } = s.value as {
      cid: number;
      data: {
        result?: Array<{
          contractAddress?: string;
          tokenSymbol?: string;
          tokenName?: string;
          tokenDecimal?: string;
        }>;
      } | null;
    };
    const meta = ROUTESCAN_CHAIN_MAP[cid];
    if (!meta || !Array.isArray(data?.result)) continue;

    const unique = new Map<
      string,
      { symbol?: string; name?: string; decimals?: number }
    >();
    for (const tx of data.result) {
      const addr = tx.contractAddress?.toLowerCase();
      if (!addr || unique.has(addr)) continue;
      if (!isStablecoinSymbol(tx.tokenSymbol, tx.tokenName)) continue;
      unique.set(addr, {
        symbol: tx.tokenSymbol,
        name: tx.tokenName,
        decimals: tx.tokenDecimal ? Number(tx.tokenDecimal) : undefined,
      });
    }

    for (const [contractAddr, info] of Array.from(unique.entries()).slice(
      0,
      10
    )) {
      contractInspectTasks.push(
        (async () => {
          const balHex = (await rpcCall(meta.rpcUrl, "eth_call", [
            { to: contractAddr, data: balanceOfData },
            "latest",
          ])) as string | null;
          if (!balHex || balHex === "0x") return null;
          try {
            const raw = BigInt(balHex);
            if (raw <= BigInt(0)) return null;
            const decimals = info.decimals ?? 6;
            const balance = Number(raw) / Math.pow(10, decimals);
            if (balance <= 0) return null;
            const sym = normalizeSymbol(info.symbol) || "USD";
            return {
              chainId: meta.chainId,
              chainLabel: meta.chainLabel,
              symbol: sym,
              name: info.name || `${sym} (${meta.chainLabel})`,
              contractAddress: contractAddr,
              balance: Number(balance.toFixed(4)),
              decimals,
              balanceUnits: raw.toString(),
            } satisfies DiscoveredTokenBalance;
          } catch {
            return null;
          }
        })()
      );
    }
  }

  const inspected = await Promise.allSettled(contractInspectTasks);
  for (const r of inspected) {
    if (r.status === "fulfilled" && r.value) {
      results.push(r.value);
    }
  }

  return results;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const evm = searchParams.get("evm")?.trim() || "";
  const solana = searchParams.get("solana")?.trim() || "";
  const stellar = searchParams.get("stellar")?.trim() || "";
  const refresh = searchParams.get("refresh") === "1";

  const cacheKey = `${evm.toLowerCase()}|${solana}|${stellar}`;
  if (!refresh && evm) {
    const cached = portfolioCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(cached.payload);
    }
  }

  const tasks: Promise<DiscoveredTokenBalance[]>[] = [];
  const nativeGasStatuses: NativeGasStatusPayload[] = [];

  if (evm && evm.startsWith("0x")) {
    tasks.push(
      scanBlockscoutEvm(
        "eth-sepolia",
        "Ethereum Sepolia",
        "https://eth-sepolia.blockscout.com",
        evm
      ),
      scanBlockscoutEvm(
        "base",
        "Base Sepolia",
        "https://base-sepolia.blockscout.com",
        evm
      ),
      scanBlockscoutEvm(
        "arbitrum",
        "Arbitrum Sepolia",
        "https://arbitrum-sepolia.blockscout.com",
        evm
      ),
      scanRoutescanMultichain(evm),
      scanEvmRpcFallbacks(evm),
      scanNativeGasBalances(evm).then((result) => {
        nativeGasStatuses.push(...result.statuses);
        return result.assets;
      }),
      scanSepoliaStablecoins(evm),
      scanXLayerTestnet(evm)
    );
  }

  if (solana && solana.length > 20) {
    tasks.push(scanSolanaDevnet(solana));
  }

  // Never infer a Stellar account from an EVM address. The old fallback scanned
  // the shared sponsor/deployer account and displayed its XLM as the connected
  // user's asset. A Stellar scan is valid only for the explicit G-address.
  if (stellar.startsWith("G") && stellar.length >= 50) {
    tasks.push(scanStellarTestnet(stellar).then((result) => {
      nativeGasStatuses.push(result.nativeGas);
      return result.assets;
    }));
  }

  const settled = await Promise.all(tasks);
  const rawAssets = settled.flat();

  // Deduplicate by both contract address and `${chainId}-${normalizedSymbol}-${amount}`
  const seenContracts = new Set<string>();
  const seenAmounts = new Set<string>();
  const assets: DiscoveredTokenBalance[] = [];
  for (const asset of rawAssets) {
    const contractKey = asset.contractAddress
      ? `${asset.chainId}-${asset.contractAddress.toLowerCase()}`
      : null;
    const amountKey = `${asset.chainId}-${normalizeSymbol(
      asset.symbol
    )}-${Number(asset.balance).toFixed(2)}`;
    if (
      (contractKey && seenContracts.has(contractKey)) ||
      seenAmounts.has(amountKey)
    ) {
      continue;
    }
    if (contractKey) seenContracts.add(contractKey);
    seenAmounts.add(amountKey);
    assets.push(asset);
  }

  const summary = {
    stellar: 0,
    base: 0,
    arbitrum: 0,
    bnb: 0,
    solana: 0,
    ethSepolia: 0,
    xlayer: 0,
  };

  for (const a of assets) {
    const value = a.symbol === "ETH" || a.symbol === "XLM" ? 0 : a.usdValue ?? a.balance;
    if (a.chainId === "stellar") summary.stellar += value;
    else if (a.chainId === "base") summary.base += value;
    else if (a.chainId === "arbitrum") summary.arbitrum += value;
    else if (a.chainId === "bnb") summary.bnb += value;
    else if (a.chainId === "solana") summary.solana += value;
    else if (a.chainId === "eth-sepolia") summary.ethSepolia += value;
    else if (a.chainId === "xlayer") summary.xlayer += value;
  }

  const payload = {
    ok: true,
    assets,
    summary,
    nativeGas: nativeGasStatuses,
    scannedAt: new Date().toISOString(),
  };

  if (evm && assets.length > 0) {
    portfolioCache.set(cacheKey, {
      expiresAt: Date.now() + PORTFOLIO_CACHE_TTL_MS,
      payload,
    });
  }

  return NextResponse.json(payload);
}
