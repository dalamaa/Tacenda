import { NextResponse } from "next/server";
import {
  createPublicClient,
  createWalletClient,
  defineChain,
  encodeFunctionData,
  http,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { CCTP_EVM_TESTNET_ROUTES, CCTP_STELLAR_DOMAIN } from "@/lib/cctp.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const RECEIVE_MESSAGE_ABI = [
  {
    type: "function",
    name: "receiveMessage",
    stateMutability: "nonpayable",
    inputs: [
      { name: "message", type: "bytes" },
      { name: "attestation", type: "bytes" },
    ],
    outputs: [{ name: "success", type: "bool" }],
  },
] as const;

const USED_NONCES_ABI = [{
  type: "function",
  name: "usedNonces",
  stateMutability: "view",
  inputs: [{ name: "nonce", type: "bytes32" }],
  outputs: [{ name: "used", type: "bool" }],
}] as const;

type DestinationChain = keyof typeof CCTP_EVM_TESTNET_ROUTES;

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

function cleanHex(value: unknown, label: string, minBytes: number, maxBytes: number): Hex {
  if (typeof value !== "string") throw new Error(`${label} is required.`);
  const clean = value.replace(/^0x/i, "");
  if (!/^[0-9a-f]+$/i.test(clean) || clean.length % 2 !== 0) {
    throw new Error(`${label} must be hexadecimal bytes.`);
  }
  const bytes = clean.length / 2;
  if (bytes < minBytes || bytes > maxBytes) {
    throw new Error(`${label} must be between ${minBytes} and ${maxBytes} bytes.`);
  }
  return `0x${clean.toLowerCase()}` as Hex;
}

function evmAddress(value: unknown, label: string): Address {
  if (typeof value !== "string" || !/^0x[0-9a-f]{40}$/i.test(value)) {
    throw new Error(`${label} must be a valid EVM address.`);
  }
  return value as Address;
}

function word(message: Hex, offset: number): string {
  const clean = message.slice(2);
  const start = offset * 2;
  const result = clean.slice(start, start + 64);
  if (result.length !== 64) throw new Error("The CCTP message header or body is incomplete.");
  return result.toLowerCase();
}

function uint32(message: Hex, offset: number): number {
  const clean = message.slice(2);
  const result = clean.slice(offset * 2, offset * 2 + 8);
  if (result.length !== 8) throw new Error("The CCTP message header is incomplete.");
  return Number.parseInt(result, 16);
}

function nonce(message: Hex): Hex {
  return `0x${message.slice(2 + 12 * 2, 2 + 12 * 2 + 64)}` as Hex;
}

function addressWord(address: Address): string {
  return `${"0".repeat(24)}${address.slice(2).toLowerCase()}`;
}

function validateCctpMessage(
  message: Hex,
  route: (typeof CCTP_EVM_TESTNET_ROUTES)[DestinationChain],
  merchant: Address,
): void {
  // Circle's top-level message header is 148 bytes. The token burn body then
  // starts with a uint32 version, a bytes32 burn token, and a bytes32 recipient.
  if (message.slice(2).length / 2 < 216) {
    throw new Error("The CCTP message is too short for a token mint.");
  }
  if (uint32(message, 0) !== 1) throw new Error("Unsupported CCTP message version.");
  const sourceDomain = uint32(message, 4);
  const supportedSourceDomains = new Set([
    CCTP_STELLAR_DOMAIN,
    CCTP_EVM_TESTNET_ROUTES["eth-sepolia"].domain,
    CCTP_EVM_TESTNET_ROUTES.base.domain,
    CCTP_EVM_TESTNET_ROUTES.arbitrum.domain,
  ]);
  if (!supportedSourceDomains.has(sourceDomain)) {
    throw new Error("The attested CCTP source domain is not an enabled Tacenda Testnet route.");
  }
  if (sourceDomain === route.domain) {
    throw new Error("The CCTP source and destination domains must be different for a cross-network Standard leg.");
  }
  if (uint32(message, 8) !== route.domain) {
    throw new Error("The attested CCTP destination domain does not match the selected chain.");
  }
  if (word(message, 108) !== "0".repeat(64)) {
    throw new Error("This CCTP message is caller-restricted and cannot use the permissionless relayer.");
  }
  if (word(message, 76) !== addressWord(route.tokenMessenger as Address)) {
    throw new Error("The CCTP message recipient is not the configured TokenMessenger.");
  }
  if (uint32(message, 148) !== 1) throw new Error("Unsupported CCTP burn message version.");
  if (word(message, 184) !== addressWord(merchant)) {
    throw new Error("The attested mint recipient does not match the requested merchant address.");
  }
}

function routeRpcUrl(chain: DestinationChain, fallback: string): string {
  const configured = chain === "eth-sepolia"
    ? process.env.CCTP_ETHEREUM_SEPOLIA_RPC_URL
    : chain === "base"
      ? process.env.CCTP_BASE_SEPOLIA_RPC_URL
      : process.env.CCTP_ARBITRUM_SEPOLIA_RPC_URL;
  return configured || fallback;
}

export async function POST(request: Request) {
  const privateKey = process.env.CCTP_DESTINATION_RELAYER_PRIVATE_KEY;
  if (!/^0x[0-9a-f]{64}$/i.test(privateKey || "")) {
    return fail("Destination gas relaying is not configured on this server.", 503);
  }

  let stage = "request validation";
  try {
    const body = (await request.json()) as {
      destinationChain?: unknown;
      merchantAddress?: unknown;
      message?: unknown;
      attestation?: unknown;
    };
    const destinationChain = body.destinationChain;
    if (destinationChain !== "eth-sepolia" && destinationChain !== "base" && destinationChain !== "arbitrum") {
      return fail("The destination chain is not an enabled CCTP Testnet route.");
    }
    const route = CCTP_EVM_TESTNET_ROUTES[destinationChain];
    const merchant = evmAddress(body.merchantAddress, "Merchant address");
    const message = cleanHex(body.message, "CCTP message", 216, 4096);
    const attestation = cleanHex(body.attestation, "CCTP attestation", 1, 8192);
    validateCctpMessage(message, route, merchant);

    stage = "destination relayer setup";
    const account = privateKeyToAccount(privateKey as Hex);
    const chain = defineChain({
      id: route.chainId,
      name: route.label,
      nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
      rpcUrls: { default: { http: [routeRpcUrl(destinationChain, route.rpcUrl)] } },
    });
    const transport = http(routeRpcUrl(destinationChain, route.rpcUrl));
    const publicClient = createPublicClient({ chain, transport });
    const walletClient = createWalletClient({ account, chain, transport });
    // The configured Circle address is valid but not checksum-cased. Viem
    // rejects mixed-case addresses whose checksum does not match before it
    // reaches the read-only simulation, so normalize this fixed contract ID
    // without changing the configured destination.
    const messageTransmitter = route.messageTransmitter.toLowerCase() as Address;
    const alreadyProcessed = await publicClient.readContract({
      address: messageTransmitter,
      abi: USED_NONCES_ABI,
      functionName: "usedNonces",
      args: [nonce(message)],
    });
    if (alreadyProcessed) {
      return NextResponse.json({
        success: true,
        alreadyProcessed: true,
        relayerAddress: account.address,
      });
    }
    const data = encodeFunctionData({
      abi: RECEIVE_MESSAGE_ABI,
      functionName: "receiveMessage",
      args: [message, attestation],
    });

    stage = "destination mint simulation";
    await publicClient.call({ account: account.address, to: messageTransmitter, data });
    const gas = await publicClient.estimateGas({
      account: account.address,
      to: messageTransmitter,
      data,
      value: 0n,
    });
    const gasPrice = await publicClient.getGasPrice();
    const requiredWei = gas * gasPrice;
    const balance = await publicClient.getBalance({ address: account.address });
    if (balance < requiredWei) {
      return fail("Destination relayer lacks enough native Testnet gas for receiveMessage.", 503);
    }

    stage = "destination mint submission";
    const hash = await walletClient.sendTransaction({
      account,
      to: messageTransmitter,
      data,
      value: 0n,
      gas,
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") {
      return fail("The permissionless destination mint transaction reverted on-chain.", 502);
    }
    return NextResponse.json({
      success: true,
      hash,
      gasUsed: receipt.gasUsed.toString(),
      gasPriceWei: (receipt.effectiveGasPrice || gasPrice).toString(),
      relayerAddress: account.address,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Destination mint relayer failure.";
    return fail(`Destination mint relayer failed during ${stage}: ${message}`, 502);
  }
}
