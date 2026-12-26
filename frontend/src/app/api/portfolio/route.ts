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
    | "stellar";
  chainLabel: string;
  symbol: string;
  name: string;
  contractAddress: string;
  balance: number;
  decimals: number;
}

const STABLECOIN_SYMBOLS = new Set(["USDC", "USDT", "USDT0", "DAI", "PYUSD"]);
const TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

const XLAYER_RPC = "https://testrpc.xlayer.tech/terigon";
const XLAYER_KNOWN_TOKENS: {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
}[] = [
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
  chainId: "eth-sepolia" | "base" | "arbitrum";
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
    chainId: "eth-sepolia",
    chainLabel: "Ethereum Sepolia",
    rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
    symbol: "USDT",
    name: "Tether USD (Ethereum Sepolia)",
    address: "0x7169D38820dfd117C3FA1f22a697dBA58d90BA06",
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
];

function isStablecoinSymbol(symbol?: string): boolean {
  if (!symbol) return false;
  const upper = symbol.trim().toUpperCase();
  return (
    STABLECOIN_SYMBOLS.has(upper) ||
    upper.includes("USDC") ||
    upper.includes("USDT") ||
    upper.includes("DAI") ||
    upper.includes("PYUSD")
  );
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
    const raw = Number(item.value || 0);
    const balance = raw / Math.pow(10, decimals);
    if (balance > 0) {
      results.push({
        chainId,
        chainLabel,
        symbol: symbol.toUpperCase(),
        name: item.token?.name || symbol,
        contractAddress: (item.token?.address || "").toLowerCase(),
        balance: Number(balance.toFixed(4)),
        decimals,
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
        const raw = Number(BigInt(resHex));
        const balance = raw / Math.pow(10, tok.decimals);
        if (balance <= 0) return null;
        return {
          chainId: tok.chainId,
          chainLabel: tok.chainLabel,
          symbol: tok.symbol,
          name: tok.name,
          contractAddress: tok.address.toLowerCase(),
          balance: Number(balance.toFixed(4)),
          decimals: tok.decimals,
        } satisfies DiscoveredTokenBalance;
      } catch {
        return null;
      }
    })
  );

  return results.filter((r): r is DiscoveredTokenBalance => r !== null);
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

async function scanXLayerTestnet(
  evmAddress: string
): Promise<DiscoveredTokenBalance[]> {
  const paddedAddr = padEvmAddress(evmAddress);
  const balanceOfData = `0x70a08231${paddedAddr.slice(2)}`;
  const discoveredMap = new Map<string, DiscoveredTokenBalance>();

  // 1. Check known X Layer stablecoin contracts
  await Promise.all(
    XLAYER_KNOWN_TOKENS.map(async (tok) => {
      const resHex = (await rpcCall(XLAYER_RPC, "eth_call", [
        { to: tok.address, data: balanceOfData },
        "latest",
      ])) as string | null;
      if (!resHex || resHex === "0x") return;
      try {
        const raw = Number(BigInt(resHex));
        const balance = raw / Math.pow(10, tok.decimals);
        if (balance > 0) {
          discoveredMap.set(tok.address.toLowerCase(), {
            chainId: "xlayer",
            chainLabel: "X Layer Testnet",
            symbol: tok.symbol,
            name: tok.name,
            contractAddress: tok.address.toLowerCase(),
            balance: Number(balance.toFixed(4)),
            decimals: tok.decimals,
          });
        }
      } catch {
        // ignore invalid hex
      }
    })
  );

  // 2. Auto-scan recent ERC-20 Transfer logs across last 50,000 blocks in 10k chunks
  const latestBlockHex = (await rpcCall(
    XLAYER_RPC,
    "eth_blockNumber",
    []
  )) as string | null;

  if (latestBlockHex) {
    const latestBlock = parseInt(latestBlockHex, 16);
    const windowSize = 50000;
    const chunkSize = 10000;
    const startBlock = Math.max(0, latestBlock - windowSize);

    const chunkPromises: Promise<unknown>[] = [];
    for (let from = startBlock; from <= latestBlock; from += chunkSize) {
      const to = Math.min(latestBlock, from + chunkSize - 1);
      chunkPromises.push(
        rpcCall(XLAYER_RPC, "eth_getLogs", [
          {
            fromBlock: `0x${from.toString(16)}`,
            toBlock: `0x${to.toString(16)}`,
            topics: [TRANSFER_TOPIC, null, paddedAddr],
          },
        ])
      );
    }

    const chunkResults = await Promise.all(chunkPromises);
    const logs = chunkResults.flatMap((res) =>
      Array.isArray(res) ? (res as Array<{ address?: string }>) : []
    );

    const uniqueContracts = Array.from(
      new Set(
        logs
          .map((l) => l.address?.toLowerCase())
          .filter((a): a is string => Boolean(a && !discoveredMap.has(a)))
      )
    ).slice(0, 15);

    await Promise.all(
      uniqueContracts.map(async (contractAddr) => {
        const [balHex, symHex, decHex] = await Promise.all([
          rpcCall(XLAYER_RPC, "eth_call", [
            { to: contractAddr, data: balanceOfData },
            "latest",
          ]) as Promise<string | null>,
          rpcCall(XLAYER_RPC, "eth_call", [
            { to: contractAddr, data: "0x95d89b41" },
            "latest",
          ]) as Promise<string | null>,
          rpcCall(XLAYER_RPC, "eth_call", [
            { to: contractAddr, data: "0x313ce567" },
            "latest",
          ]) as Promise<string | null>,
        ]);

        if (!balHex || balHex === "0x") return;
        const symbol = decodeAbiString(symHex || "").trim();
        if (!isStablecoinSymbol(symbol)) return;
        try {
          const decimals =
            decHex && decHex !== "0x" ? Number(BigInt(decHex)) : 6;
          const raw = Number(BigInt(balHex));
          const balance = raw / Math.pow(10, decimals);
          if (balance > 0) {
            discoveredMap.set(contractAddr, {
              chainId: "xlayer",
              chainLabel: "X Layer Testnet",
              symbol: symbol.toUpperCase(),
              name: `${symbol.toUpperCase()} (X Layer Testnet)`,
              contractAddress: contractAddr,
              balance: Number(balance.toFixed(4)),
              decimals,
            });
          }
        } catch {
          // ignore invalid hex
        }
      })
    );
  }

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
): Promise<DiscoveredTokenBalance[]> {
  const data = (await fetchJsonWithTimeout(
    `https://horizon-testnet.stellar.org/accounts/${stellarAddress}`
  )) as {
    balances?: Array<{
      asset_type?: string;
      asset_code?: string;
      asset_issuer?: string;
      balance?: string;
    }>;
  } | null;

  if (!data?.balances) return [];

  const results: DiscoveredTokenBalance[] = [];
  for (const b of data.balances) {
    if (b.asset_type === "native") continue;
    const code = b.asset_code || "";
    if (!isStablecoinSymbol(code)) continue;
    const bal = parseFloat(b.balance || "0");
    if (bal > 0) {
      results.push({
        chainId: "stellar",
        chainLabel: "Stellar Testnet",
        symbol: code.toUpperCase(),
        name: `${code.toUpperCase()} (Stellar Testnet)`,
        contractAddress: b.asset_issuer || "",
        balance: Number(bal.toFixed(4)),
        decimals: 7,
      });
    }
  }
  return results;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const evm = searchParams.get("evm")?.trim() || "";
  const solana = searchParams.get("solana")?.trim() || "";
  const stellar = searchParams.get("stellar")?.trim() || "";

  const tasks: Promise<DiscoveredTokenBalance[]>[] = [];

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
      scanEvmRpcFallbacks(evm),
      scanXLayerTestnet(evm)
    );
  }

  if (solana && solana.length > 20) {
    tasks.push(scanSolanaDevnet(solana));
  }

  if (stellar && stellar.startsWith("G") && stellar.length >= 50) {
    tasks.push(scanStellarTestnet(stellar));
  }

  const settled = await Promise.all(tasks);
  const rawAssets = settled.flat();

  // Deduplicate by `${chainId}-${contractAddress.toLowerCase()}`
  const dedupedMap = new Map<string, DiscoveredTokenBalance>();
  for (const asset of rawAssets) {
    const key = `${asset.chainId}-${(asset.contractAddress || asset.symbol).toLowerCase()}`;
    if (!dedupedMap.has(key)) {
      dedupedMap.set(key, asset);
    }
  }
  const assets = Array.from(dedupedMap.values());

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
    if (a.chainId === "stellar") summary.stellar += a.balance;
    else if (a.chainId === "base") summary.base += a.balance;
    else if (a.chainId === "arbitrum") summary.arbitrum += a.balance;
    else if (a.chainId === "bnb") summary.bnb += a.balance;
    else if (a.chainId === "solana") summary.solana += a.balance;
    else if (a.chainId === "eth-sepolia") summary.ethSepolia += a.balance;
    else if (a.chainId === "xlayer") summary.xlayer += a.balance;
  }

  return NextResponse.json({
    ok: true,
    assets,
    summary,
    scannedAt: new Date().toISOString(),
  });
}
