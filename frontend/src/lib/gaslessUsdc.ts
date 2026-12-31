import { recoverTypedDataAddress, type Address, type Hex } from "viem";

export type GaslessRequestState =
  | "quoted"
  | "expired"
  | "collection-submitted"
  | "collection-unknown"
  | "collected"
  | "stellar-submitted"
  | "delivery-pending"
  | "delivered"
  | "settled"
  | "delivery-failed"
  | "refund-submitted"
  | "refund-unknown"
  | "refunded";

export interface GaslessRequestView {
  id: string;
  state: GaslessRequestState;
  customerAddress: string;
  collectionAddress: string;
  usdcContract: string;
  chainId: number;
  domainName: string;
  domainVersion: string;
  authorizationDigest?: string;
  chargeUnits: string;
  refillWei: string;
  nonce: `0x${string}`;
  validAfter: string;
  validBefore: string;
  treasuryAddress: string;
  maxXlmStroops: string;
  expectedXlmStroops: string;
  collectionTxHash?: string;
  stellarSourceTxHash?: string;
  refundTxHash?: string;
  failure?: string;
  gasStationReceipt?: {
    status: string;
    statusMessage: string;
    guid?: string;
    destinationTxHash?: string;
    nativeBalanceAfterWei?: string;
    nativeBalanceDeltaWei?: string;
  };
}

export interface GaslessConfigView {
  relayerAddress: string;
  treasuryAddress: string;
  usdcContract: string;
  chainId: number;
  chainLabel: string;
  fixedRefillWei: string;
  fixedChargeUnits: string;
  relayerBalanceWei: string;
}

export interface GaslessResponse {
  request: GaslessRequestView;
  config: GaslessConfigView;
}

export const GASLESS_MIN_AUTHORIZATION_HEADROOM_SECONDS = 30;

export interface GaslessAuthorizationInput {
  customerAddress: string;
  collectionAddress: string;
  usdcContract: string;
  chainId: number;
  domainName: string;
  domainVersion: string;
  chargeUnits: string;
  validAfter: string;
  validBefore: string;
  nonce: Hex;
}

export const GASLESS_EIP712_DOMAIN_TYPES = [
  { name: "name", type: "string" },
  { name: "version", type: "string" },
  { name: "chainId", type: "uint256" },
  { name: "verifyingContract", type: "address" },
] as const;

export const GASLESS_EIP712_TYPES = {
  ReceiveWithAuthorization: [
    { name: "from", type: "address" },
    { name: "to", type: "address" },
    { name: "value", type: "uint256" },
    { name: "validAfter", type: "uint256" },
    { name: "validBefore", type: "uint256" },
    { name: "nonce", type: "bytes32" },
  ],
} as const;

export function gaslessAuthorizationDomain(input: GaslessAuthorizationInput) {
  return {
    name: input.domainName,
    version: input.domainVersion,
    chainId: input.chainId,
    verifyingContract: input.usdcContract as Address,
  } as const;
}

export function gaslessAuthorizationMessage(input: GaslessAuthorizationInput) {
  return {
    from: input.customerAddress as Address,
    to: input.collectionAddress as Address,
    value: input.chargeUnits,
    validAfter: input.validAfter,
    validBefore: input.validBefore,
    nonce: input.nonce,
  } as const;
}

export function gaslessAuthorizationViemDomain(input: GaslessAuthorizationInput) {
  return {
    name: input.domainName,
    version: input.domainVersion,
    chainId: BigInt(input.chainId),
    verifyingContract: input.usdcContract as Address,
  } as const;
}

export function gaslessAuthorizationViemMessage(input: GaslessAuthorizationInput) {
  return {
    from: input.customerAddress as Address,
    to: input.collectionAddress as Address,
    value: BigInt(input.chargeUnits),
    validAfter: BigInt(input.validAfter),
    validBefore: BigInt(input.validBefore),
    nonce: input.nonce,
  } as const;
}

export function gaslessAuthorizationTypedData(input: GaslessAuthorizationInput) {
  return {
    types: {
      EIP712Domain: GASLESS_EIP712_DOMAIN_TYPES,
      ...GASLESS_EIP712_TYPES,
    },
    primaryType: "ReceiveWithAuthorization" as const,
    domain: gaslessAuthorizationDomain(input),
    message: gaslessAuthorizationMessage(input),
  } as const;
}

export async function recoverGaslessAuthorizationSigner(input: GaslessAuthorizationInput, signature: Hex): Promise<Address> {
  return recoverTypedDataAddress({
    domain: gaslessAuthorizationViemDomain(input),
    types: GASLESS_EIP712_TYPES,
    primaryType: "ReceiveWithAuthorization",
    message: gaslessAuthorizationViemMessage(input),
    signature,
  });
}

export function formatUsdcUnits(value: string | bigint): string {
  const units = typeof value === "bigint" ? value : BigInt(value);
  const whole = units / 1_000_000n;
  const fraction = (units % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}

export function formatWei18(value: string | bigint, decimals = 6): string {
  const wei = typeof value === "bigint" ? value : BigInt(value);
  const whole = wei / 1_000_000_000_000_000_000n;
  const fraction = (wei % 1_000_000_000_000_000_000n).toString().padStart(18, "0").slice(0, decimals).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}
