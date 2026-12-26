import crypto from "node:crypto";
import { Keypair, StrKey } from "@stellar/stellar-sdk";

export const DEFAULT_HORIZON_URL = "https://horizon-testnet.stellar.org";
export const DEFAULT_SPONSOR_PUBLIC_KEY =
  "GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5";
export const DEFAULT_PRIVATE_SHIELD_CONTRACT_ID =
  "CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW";
export const TESTNET_USDC_SAC =
  "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";

export function configString(env, name, fallback) {
  const configured = env[name];
  if (configured === undefined || configured === "") return fallback;
  return configured.trim();
}

function invalidConfig(name, value, expected) {
  return new Error(
    `Invalid ${name}: expected ${expected}; received ${value.length} characters.`
  );
}

export function parsePublicKey(name, value) {
  if (!StrKey.isValidEd25519PublicKey(value)) {
    throw invalidConfig(name, value, "a 56-character Stellar G... public key");
  }
  return value;
}

function parseContractId(name, value) {
  if (!StrKey.isValidContract(value)) {
    throw invalidConfig(name, value, "a 56-character Stellar C... contract ID");
  }
  return value;
}

export function loadPaymentConfig(env = process.env) {
  const configuredHorizonUrl = configString(env, "NEXT_PUBLIC_HORIZON_URL");
  // Preserve the existing safe default for the local `.env` value, which may
  // point at stellar.org rather than a Horizon API endpoint.
  const horizonUrl =
    configuredHorizonUrl && configuredHorizonUrl.includes("horizon")
      ? configuredHorizonUrl
      : DEFAULT_HORIZON_URL;
  const sponsorPublicKey = parsePublicKey(
    "NEXT_PUBLIC_DEPLOYER_PUBLIC_KEY",
    configString(env, "NEXT_PUBLIC_DEPLOYER_PUBLIC_KEY", DEFAULT_SPONSOR_PUBLIC_KEY)
  );
  const bridgeSettlementAddress = parsePublicKey(
    "STELLAR_BRIDGE_SETTLEMENT_ADDRESS",
    configString(env, "STELLAR_BRIDGE_SETTLEMENT_ADDRESS", sponsorPublicKey)
  );
  const privateShieldContractId = parseContractId(
    "NEXT_PUBLIC_CONTRACT_ID",
    configString(env, "NEXT_PUBLIC_CONTRACT_ID", DEFAULT_PRIVATE_SHIELD_CONTRACT_ID)
  );
  const usdcSacContractId = parseContractId("TESTNET_USDC_SAC", TESTNET_USDC_SAC);
  const sponsorSecret = configString(env, "STELLAR_SPONSOR_SECRET");

  if (!sponsorSecret) {
    throw new Error(
      "Live checkout is unavailable: STELLAR_SPONSOR_SECRET is not configured."
    );
  }
  if (!StrKey.isValidEd25519SecretSeed(sponsorSecret)) {
    throw invalidConfig(
      "STELLAR_SPONSOR_SECRET",
      sponsorSecret,
      "a 56-character Stellar S... secret seed"
    );
  }

  let sponsorKeypair;
  try {
    sponsorKeypair = Keypair.fromSecret(sponsorSecret);
  } catch {
    throw new Error(
      "Invalid STELLAR_SPONSOR_SECRET: the configured Stellar secret seed could not be decoded."
    );
  }

  if (sponsorKeypair.publicKey() !== sponsorPublicKey) {
    throw new Error(
      "Invalid sponsor configuration: STELLAR_SPONSOR_SECRET does not match NEXT_PUBLIC_DEPLOYER_PUBLIC_KEY."
    );
  }

  return {
    horizonUrl,
    sponsorPublicKey,
    sponsorSecret,
    sponsorKeypair,
    bridgeSettlementAddress,
    privateShieldContractId,
    usdcSacContractId,
  };
}

export function isStellarPublicKey(address) {
  return StrKey.isValidEd25519PublicKey(address);
}

export function hashMemo(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function deriveBurnerKeypair(sponsorSecret, paymentId) {
  const seed = crypto
    .createHmac("sha256", sponsorSecret)
    .update(`tacenda:ephemeral-burner:${paymentId}`)
    .digest();
  return Keypair.fromRawEd25519Seed(seed);
}

export function memoHashBase64(hash) {
  return Buffer.from(hash, "hex").toString("base64");
}
