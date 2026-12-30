#!/usr/bin/env node

/**
 * State-aware, read-only execution boundary for the isolated LayerZero PoC.
 *
 * This module deliberately has two layers:
 *   1. Pure functions used by deterministic regression tests and recovery code.
 *   2. A CLI that builds the exact upstream OApp transaction, obtains a fresh
 *      quote, calls Soroban simulateTransaction, and reads the source account
 *      reserve from Horizon. It never signs, submits, restores, or resends.
 */

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROUTE = Object.freeze({
  sourceNetwork: 'stellar-testnet',
  destinationNetwork: 'arbitrum-sepolia',
  sourceEid: 40600,
  destinationEid: 40231,
  stellarNetwork: 'testnet',
  stellarNetworkPassphrase: 'Test SDF Network ; September 2015',
  stellarRpcUrl: 'https://soroban-testnet.stellar.org',
  horizonUrl: 'https://horizon-testnet.stellar.org',
  sourceOApp: 'CCGXQ2GUT4K5C4FZGIB3X4H6ZFUSFR32E3SR36T7CFVGCSSS24RTINWQ',
  destinationOApp: '0xf06c1948d85e7539c6e4b424d620831581c908be',
  inclusionFeeStroops: 100n,
  // Testnet's current base reserve is 0.5 XLM. The CLI requires this value
  // explicitly because neither the current Soroban RPC nor Horizon account
  // response exposes it as an account field.
  testnetBaseReserveStroops: 5_000_000n,
});

export const REFILL_PRESETS = Object.freeze({
  emergency: 5_000_000_000_000n, // 0.000005 ETH
  smallReserve: 25_000_000_000_000n, // 0.000025 ETH
});

const DEFAULT_DESTINATION_GAS = Object.freeze({
  transferGas: 62_977n,
  approvalGas: 38_693n,
  cctpBurnGas: 119_121n,
  gasPriceWei: 20_000_000n,
  safetyBufferBps: 12_000n,
});

function fail(message, details = {}) {
  const error = new Error(message);
  error.code = details.code ?? 'PREFLIGHT_FAILED';
  Object.assign(error, details);
  throw error;
}

function asBigInt(value, name) {
  try {
    if (typeof value === 'bigint') return value;
    if (typeof value === 'number' && Number.isSafeInteger(value)) return BigInt(value);
    if (typeof value === 'string' && /^\d+$/.test(value)) return BigInt(value);
  } catch {}
  fail(`${name} must be a non-negative integer`, { code: 'INVALID_INTEGER', field: name });
}

function nonNegative(value, name) {
  const result = asBigInt(value, name);
  if (result < 0n) fail(`${name} must be non-negative`, { code: 'INVALID_INTEGER', field: name });
  return result;
}

export function formatUnits(value, decimals, trim = true) {
  const amount = nonNegative(value, 'value');
  const scale = 10n ** BigInt(decimals);
  const whole = amount / scale;
  const fraction = amount % scale;
  if (!fraction) return `${whole}`;
  const suffix = fraction.toString().padStart(decimals, '0');
  return `${whole}.${trim ? suffix.replace(/0+$/, '') : suffix}`;
}

export function parseDecimalUnits(value, decimals, name = 'amount') {
  if (typeof value !== 'string' || !/^\d+(?:\.\d+)?$/.test(value)) {
    fail(`${name} must be a positive decimal`, { code: 'INVALID_AMOUNT', field: name });
  }
  const [whole, fraction = ''] = value.split('.');
  if (fraction.length > decimals) {
    fail(`${name} has more than ${decimals} decimal places`, { code: 'INVALID_AMOUNT', field: name });
  }
  const result = BigInt(whole) * 10n ** BigInt(decimals)
    + BigInt((fraction + '0'.repeat(decimals)).slice(0, decimals) || '0');
  if (result <= 0n) fail(`${name} must be positive`, { code: 'INVALID_AMOUNT', field: name });
  return result;
}

export function assertTestnetRoute(route = ROUTE) {
  const source = String(route.sourceNetwork ?? '').toLowerCase();
  const destination = String(route.destinationNetwork ?? '').toLowerCase();
  const destinationEids = {
    'arbitrum-sepolia': 40231,
    'bnb-testnet': 40102,
  };
  if (source !== 'stellar-testnet' || !Object.hasOwn(destinationEids, destination)) {
    fail('Only Stellar Testnet → Arbitrum Sepolia or BNB Testnet is supported by this PoC', {
      code: 'UNSUPPORTED_ROUTE',
      source,
      destination,
    });
  }
  if (route.sourceEid !== ROUTE.sourceEid || route.destinationEid !== destinationEids[destination]) {
    fail('LayerZero EID does not match the approved Testnet route', { code: 'ROUTE_EID_MISMATCH' });
  }
  const rpcUrls = [route.stellarRpcUrl, route.destinationRpcUrl].filter(Boolean).map((url) => String(url).toLowerCase());
  if (rpcUrls.some((url) => url.includes('mainnet') || url.includes('arb1.arbitrum.io') || url.includes('arbitrum.one'))) {
    fail('Mainnet RPC is forbidden by the PoC boundary', { code: 'MAINNET_REJECTED' });
  }
  return true;
}

function assertEvmAddress(address) {
  if (typeof address !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(address)) {
    fail('recipient must be a 20-byte EVM address', { code: 'INVALID_RECIPIENT' });
  }
  return address.toLowerCase();
}

export function buildNativeDropOption({ amountWei, receiver, includeTypeHeader = true }) {
  const amount = nonNegative(amountWei, 'amountWei');
  if (amount <= 0n) fail('amountWei must be positive', { code: 'INVALID_AMOUNT' });
  const address = assertEvmAddress(receiver).slice(2);
  const encodedAmount = amount.toString(16).padStart(32, '0');
  const receiver32 = '0'.repeat(24) + address;
  // The deployed source OApp adds its enforced lzReceive option in
  // combine_options. The caller supplies this second Type-3 option only.
  const option = `01${'0031'}02${encodedAmount}${receiver32}`;
  return `${includeTypeHeader ? '0003' : ''}${option}`;
}

export function buildLzReceiveValueOption({ amountWei, gas = 0n, includeTypeHeader = true }) {
  const amount = nonNegative(amountWei, 'amountWei');
  const gasLimit = nonNegative(gas, 'gas');
  if (amount <= 0n) fail('amountWei must be positive', { code: 'INVALID_AMOUNT' });
  if (gasLimit > ((1n << 128n) - 1n) || amount > ((1n << 128n) - 1n)) {
    fail('lzReceive gas/value must fit in uint128', { code: 'INVALID_OPTION' });
  }
  const option = `01${'0021'}01${gasLimit.toString(16).padStart(32, '0')}${amount.toString(16).padStart(32, '0')}`;
  return `${includeTypeHeader ? '0003' : ''}${option}`;
}

export function buildPayloadHex(text = 'gas-station-preflight') {
  return Buffer.from(String(text), 'utf8').toString('hex');
}

function stable(value) {
  if (typeof value === 'bigint') return JSON.stringify({ __bigint: value.toString() });
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function sha256Hex(value) {
  return createHash('sha256').update(typeof value === 'string' ? value : stable(value)).digest('hex');
}

function quoteValue(quote, key) {
  return nonNegative(quote?.[key], `quote.${key}`);
}

export function buildQuoteBinding({ route = ROUTE, sourceAccount, recipient, amountWei, payloadHex, optionsHex, quote, simulation, issuedAtMs = Date.now(), ttlMs = 60_000 }) {
  assertTestnetRoute(route);
  const binding = {
    version: 1,
    route: {
      sourceNetwork: route.sourceNetwork,
      destinationNetwork: route.destinationNetwork,
      sourceEid: route.sourceEid,
      destinationEid: route.destinationEid,
      sourceOApp: route.sourceOApp,
      destinationOApp: route.destinationOApp,
    },
    sourceAccount,
    recipient: assertEvmAddress(recipient),
    amountWei: nonNegative(amountWei, 'amountWei').toString(),
    payloadHex: String(payloadHex).toLowerCase(),
    optionsHex: String(optionsHex).toLowerCase(),
    quote: {
      nativeFeeStroops: quoteValue(quote, 'native_fee').toString(),
      zroFeeStroops: quoteValue(quote, 'zro_fee').toString(),
    },
    // These values are part of the signed transaction boundary. They must be
    // rebound together with the LayerZero quote before authorization.
    signedResourceFeeStroops: simulation?.minResourceFeeStroops?.toString?.() ?? null,
    signedInclusionFeeStroops: simulation?.inclusionFeeStroops?.toString?.() ?? null,
    restorationFeeStroops: simulation?.restorationFeeStroops?.toString?.() ?? null,
    simulationEnvelopeHash: simulation?.envelopeHash ?? null,
    simulationLatestLedger: simulation?.latestLedger ?? null,
    issuedAtMs,
    expiresAtMs: issuedAtMs + ttlMs,
  };
  if (!binding.simulationEnvelopeHash || !binding.simulationLatestLedger
    || binding.signedResourceFeeStroops === null || binding.signedInclusionFeeStroops === null
    || binding.restorationFeeStroops === null) {
    fail('quote binding requires a simulated envelope and ledger anchor', { code: 'UNKNOWN_SIMULATION' });
  }
  return { ...binding, bindingHash: sha256Hex(binding) };
}

export function assertQuoteFresh(binding, current, { nowMs = Date.now(), maxLedgerDrift = 2 } = {}) {
  if (!binding || !current) fail('quote binding is missing', { code: 'STALE_QUOTE' });
  if (nowMs > binding.expiresAtMs) fail('quote has expired', { code: 'STALE_QUOTE' });
  const fields = [
    ['sourceAccount', binding.sourceAccount, current.sourceAccount],
    ['recipient', binding.recipient, assertEvmAddress(current.recipient)],
    ['amountWei', binding.amountWei, String(nonNegative(current.amountWei, 'amountWei'))],
    ['payloadHex', binding.payloadHex, String(current.payloadHex).toLowerCase()],
    ['optionsHex', binding.optionsHex, String(current.optionsHex).toLowerCase()],
    ['signedResourceFeeStroops', binding.signedResourceFeeStroops, String(nonNegative(current.signedResourceFeeStroops, 'signedResourceFeeStroops'))],
    ['signedInclusionFeeStroops', binding.signedInclusionFeeStroops, String(nonNegative(current.signedInclusionFeeStroops, 'signedInclusionFeeStroops'))],
    ['restorationFeeStroops', binding.restorationFeeStroops, String(nonNegative(current.restorationFeeStroops, 'restorationFeeStroops'))],
    ['simulationEnvelopeHash', binding.simulationEnvelopeHash, current.simulationEnvelopeHash],
  ];
  for (const [field, expected, actual] of fields) {
    if (expected !== actual) fail(`quote binding changed: ${field}`, { code: 'STALE_QUOTE', field });
  }
  const bindingLedger = nonNegative(binding.simulationLatestLedger, 'binding.simulationLatestLedger');
  const currentLedger = nonNegative(current.simulationLatestLedger, 'current.simulationLatestLedger');
  if (currentLedger < bindingLedger || currentLedger - bindingLedger > BigInt(maxLedgerDrift)) {
    fail('quote simulation ledger is stale', { code: 'STALE_QUOTE', field: 'simulationLatestLedger' });
  }
  for (const key of ['native_fee', 'zro_fee']) {
    if (quoteValue(binding.quote, key === 'native_fee' ? 'nativeFeeStroops' : 'zroFeeStroops') !== quoteValue(current.quote, key)) {
      fail(`quote fee changed: ${key}`, { code: 'FEE_INCREASED', field: key });
    }
  }
  return true;
}

function getResourceFee(simulation) {
  const raw = simulation?.minResourceFee ?? simulation?.resourceFee ?? simulation?.resource_fee;
  if (raw === undefined || raw === null) fail('Soroban RPC did not return minResourceFee', { code: 'UNKNOWN_RESOURCE_FEE' });
  return nonNegative(raw, 'minResourceFee');
}

function stateChangeType(change) {
  return String(change?.type ?? '').toLowerCase();
}

export function inspectStateChanges(simulation) {
  if (!Array.isArray(simulation?.stateChanges)) {
    fail('Soroban RPC did not return stateChanges; restoration/TTL state is unknown', { code: 'UNKNOWN_STATE' });
  }
  const changes = simulation.stateChanges;
  const restored = changes.filter((change) => ['restored', 'restore', 'archived'].includes(stateChangeType(change)));
  const updated = changes.filter((change) => stateChangeType(change) === 'updated');
  const restorePreamble = simulation.restorePreamble ?? null;
  const restorationRequired = Boolean(restorePreamble) || restored.length > 0;
  const ttlChanges = changes.filter((change) => {
    const type = stateChangeType(change);
    return type.includes('ttl') || type.includes('extend') || type === 'restored';
  });
  return {
    stateChangesObserved: changes.length,
    updatedEntries: updated.length,
    restoredEntries: restored.length,
    restorationRequired,
    separateRestorationTransactionRequired: Boolean(restorePreamble),
    restorePreamblePresent: Boolean(restorePreamble),
    ttl: {
      status: ttlChanges.length ? 'required-or-restored' : 'unknown-rpc-ttl',
      determination: ttlChanges.length ? 'required' : 'unknown',
      explicitChanges: ttlChanges.length,
      rpcFieldAvailable: changes.some((change) => Object.hasOwn(change ?? {}, 'ttl') || Object.hasOwn(change ?? {}, 'liveUntilLedger')),
    },
    restoration: restorationRequired ? 'observed' : 'not-observed',
  };
}

export function inspectLedgerEntryLifetimes(result, requestedKeys = []) {
  if (!result || !Array.isArray(result.entries) || result.latestLedger === undefined) {
    fail('Soroban getLedgerEntries did not return a usable response', { code: 'UNKNOWN_TTL' });
  }
  const requested = [...new Set(requestedKeys.filter((key) => typeof key === 'string' && key.length > 0))];
  const found = result.entries.map((entry) => ({
    key: entry.key,
    ledgerKeyType: (() => {
      try {
        const discriminant = Buffer.from(entry.key ?? '', 'base64').readUInt32BE(0);
        return ['account', 'trustline', 'offer', 'data', 'claimable-balance', 'liquidity-pool', 'contract-data', 'contract-code', 'config-setting', 'ttl'][discriminant] ?? `unknown-${discriminant}`;
      } catch {
        return 'unknown';
      }
    })(),
    lastModifiedLedgerSeq: entry.lastModifiedLedgerSeq,
    liveUntilLedgerSeq: entry.liveUntilLedgerSeq,
    hasLiveUntilLedger: Number.isInteger(entry.liveUntilLedgerSeq) || (typeof entry.liveUntilLedgerSeq === 'string' && /^\d+$/.test(entry.liveUntilLedgerSeq)),
  }));
  const foundKeys = new Set(found.map((entry) => entry.key));
  const missingKeys = requested.filter((key) => !foundKeys.has(key));
  const withTtl = found.filter((entry) => entry.hasLiveUntilLedger);
  const nonSorobanEntries = found.filter((entry) => ['account', 'trustline', 'offer', 'data', 'claimable-balance', 'liquidity-pool'].includes(entry.ledgerKeyType));
  const ttlUnknownEntries = found.filter((entry) => !entry.hasLiveUntilLedger && !nonSorobanEntries.includes(entry));
  const fullyDetermined = found.length > 0 && missingKeys.length === 0 && ttlUnknownEntries.length === 0;
  return {
    rpcMethod: 'getLedgerEntries',
    latestLedger: result.latestLedger,
    requestedEntries: requested.length,
    foundEntries: found.length,
    missingEntries: missingKeys.length,
    missingKeys,
    rpcFieldAvailable: withTtl.length > 0,
    allFoundEntriesHaveTtl: found.length > 0 && withTtl.length === found.length,
    nonSorobanEntries: nonSorobanEntries.length,
    ttlUnknownEntries: ttlUnknownEntries.length,
    entries: found,
    determination: fullyDetermined ? 'observed' : 'partial-or-unknown',
  };
}

export function inspectSimulation(simulation, { envelopeHash, inclusionFeeStroops = ROUTE.inclusionFeeStroops, ledgerEntryLifetimes = null } = {}) {
  const minResourceFeeStroops = getResourceFee(simulation);
  const state = inspectStateChanges(simulation);
  if (ledgerEntryLifetimes?.determination === 'observed') {
    state.ttl = {
      status: 'observed-via-getLedgerEntries',
      determination: 'observed',
      explicitChanges: state.ttl.explicitChanges,
      rpcFieldAvailable: true,
      latestLedger: ledgerEntryLifetimes.latestLedger,
      requestedEntries: ledgerEntryLifetimes.requestedEntries,
      foundEntries: ledgerEntryLifetimes.foundEntries,
      missingEntries: ledgerEntryLifetimes.missingEntries,
      entries: ledgerEntryLifetimes.entries,
    };
  }
  const restorationFeeStroops = state.separateRestorationTransactionRequired
    ? nonNegative(simulation.restorePreamble?.minResourceFee ?? simulation.restorePreamble?.resourceFee, 'restorePreamble.minResourceFee')
      + nonNegative(inclusionFeeStroops, 'inclusionFeeStroops')
    : 0n;
  return {
    envelopeHash: envelopeHash ?? sha256Hex(simulation.transactionData ?? simulation),
    latestLedger: simulation.latestLedger,
    minResourceFeeStroops,
    inclusionFeeStroops: nonNegative(inclusionFeeStroops, 'inclusionFeeStroops'),
    transactionDataPresent: Boolean(simulation.transactionData),
    state,
    restorationFeeStroops,
    footprint: simulation.decodedTransactionData?.resources?.footprint ?? null,
    resources: simulation.decodedTransactionData?.resources ?? null,
    ledgerEntryLifetimes,
  };
}

export function calculateFeeAccounting({ nativeFeeStroops, zroFeeStroops = 0n, simulation, resourceFeeAllocationStroops, inclusionFeeStroops = ROUTE.inclusionFeeStroops }) {
  const native = nonNegative(nativeFeeStroops, 'nativeFeeStroops');
  const zro = nonNegative(zroFeeStroops, 'zroFeeStroops');
  const minResource = getResourceFee(simulation);
  const inclusion = nonNegative(inclusionFeeStroops, 'inclusionFeeStroops');
  const allocation = resourceFeeAllocationStroops === undefined
    ? minResource
    : nonNegative(resourceFeeAllocationStroops, 'resourceFeeAllocationStroops');
  if (allocation < minResource) fail('resource fee allocation is below the simulated minimum', { code: 'FEE_ALLOCATION_TOO_LOW' });
  const state = inspectStateChanges(simulation);
  const restorationResource = state.separateRestorationTransactionRequired
    ? nonNegative(simulation.restorePreamble?.minResourceFee ?? simulation.restorePreamble?.resourceFee, 'restorePreamble.minResourceFee')
    : 0n;
  const separateRestoration = restorationResource + (restorationResource > 0n ? inclusion : 0n);
  const expectedStellar = minResource + inclusion;
  const maximumStellar = allocation + inclusion + separateRestoration;
  return {
    layerZeroNativeFeeStroops: native,
    layerZeroZroFeeStroops: zro,
    expectedResourceFeeStroops: minResource,
    maximumResourceFeeAllocationStroops: allocation,
    inclusionFeeStroops: inclusion,
    restorationResourceFeeStroops: restorationResource,
    restorationInclusionFeeStroops: restorationResource > 0n ? inclusion : 0n,
    separateRestorationFeeStroops: separateRestoration,
    expectedStellarFeeStroops: expectedStellar,
    maximumStellarFeeStroops: maximumStellar,
    expectedTotalStroops: native + zro + expectedStellar,
    maximumTotalStroops: native + zro + maximumStellar,
  };
}

export function buildSignedExpenditureBoundary({ accounting, signedResourceFeeStroops, signedInclusionFeeStroops, signedRestorationResourceFeeStroops, signedRestorationInclusionFeeStroops, layerZeroPaymentExact = true, noAdditionalSourceDebit = true } = {}) {
  if (!accounting) fail('fee accounting is required for a signed expenditure boundary', { code: 'UNKNOWN_BOUNDARY' });
  const signedResource = nonNegative(signedResourceFeeStroops ?? accounting.maximumResourceFeeAllocationStroops, 'signedResourceFeeStroops');
  const signedInclusion = nonNegative(signedInclusionFeeStroops ?? accounting.inclusionFeeStroops, 'signedInclusionFeeStroops');
  const signedRestorationResource = accounting.restorationResourceFeeStroops === 0n
    ? 0n
    : nonNegative(signedRestorationResourceFeeStroops ?? 0n, 'signedRestorationResourceFeeStroops');
  const signedRestorationInclusion = accounting.restorationResourceFeeStroops === 0n
    ? 0n
    : nonNegative(signedRestorationInclusionFeeStroops ?? 0n, 'signedRestorationInclusionFeeStroops');
  const resourceMatches = signedResource === accounting.maximumResourceFeeAllocationStroops;
  const inclusionMatches = signedInclusion === accounting.inclusionFeeStroops;
  const restorationBoundaryMatches = accounting.restorationResourceFeeStroops === 0n
    || (signedRestorationResource === accounting.restorationResourceFeeStroops
      && signedRestorationInclusion === accounting.restorationInclusionFeeStroops);
  const enforceable = resourceMatches && inclusionMatches && restorationBoundaryMatches && layerZeroPaymentExact && noAdditionalSourceDebit;
  const maximumStellarFeeStroops = signedResource + signedInclusion + signedRestorationResource + signedRestorationInclusion;
  const maximumTotalStroops = accounting.layerZeroNativeFeeStroops + accounting.layerZeroZroFeeStroops + maximumStellarFeeStroops;
  return {
    enforceable,
    resourceMatches,
    inclusionMatches,
    restorationBoundaryMatches,
    signedRestorationResourceFeeStroops: signedRestorationResource,
    signedRestorationInclusionFeeStroops: signedRestorationInclusion,
    layerZeroPaymentExact,
    noAdditionalSourceDebit,
    signedResourceFeeStroops: signedResource,
    signedInclusionFeeStroops: signedInclusion,
    maximumStellarFeeStroops,
    maximumTotalStroops,
    policy: 'The signed Soroban resourceFee and inclusion bid cap Stellar fees; the signed LayerZero native_fee argument caps the source OApp payment, with endpoint refund of any excess. A restoration transaction is separate and must itself be bound and explicitly authorized.',
  };
}

export function calculateAvailableAboveReserve({ nativeBalanceStroops, subentryCount, baseReserveStroops }) {
  const balance = nonNegative(nativeBalanceStroops, 'nativeBalanceStroops');
  const entries = nonNegative(subentryCount, 'subentryCount');
  const base = nonNegative(baseReserveStroops, 'baseReserveStroops');
  if (base === 0n) fail('base reserve is required to calculate available XLM', { code: 'UNKNOWN_RESERVE' });
  const reserve = (2n + entries) * base;
  return {
    nativeBalanceStroops: balance,
    baseReserveStroops: base,
    subentryCount: entries,
    requiredClassicReserveStroops: reserve,
    availableAboveReserveStroops: balance > reserve ? balance - reserve : 0n,
    reserveSufficient: balance >= reserve,
  };
}

export function buildExecutionDecision({ accounting, available, approvedTotalStroops, state, boundary, restorationAuthorized = false }) {
  const cap = nonNegative(approvedTotalStroops, 'approvedTotalStroops');
  const reasons = [];
  if (accounting.maximumTotalStroops > cap) reasons.push('maximum fee allocation exceeds approved total expenditure');
  if (accounting.expectedTotalStroops > cap) reasons.push('expected expenditure exceeds approved total expenditure');
  if (!available.reserveSufficient) reasons.push('source account is below its classic reserve');
  if (available.availableAboveReserveStroops < accounting.maximumTotalStroops) reasons.push('available XLM above reserve is below maximum expenditure');
  if (state?.restorationRequired && !restorationAuthorized) reasons.push('restoration is required but no separately authorized restoration transaction is included');
  if (accounting.separateRestorationFeeStroops > 0n && !boundary?.restorationBoundaryMatches) reasons.push('separate restoration fee is not covered by a signed restoration boundary');
  if (state?.ttl?.determination === 'unknown' && !boundary?.enforceable) reasons.push('Soroban RPC did not expose enough TTL data and the signed expenditure boundary is not proven');
  if (boundary && !boundary.enforceable) reasons.push('signed transaction and LayerZero payment fields do not form an enforceable expenditure boundary');
  return {
    status: reasons.length ? 'NO-GO' : 'GO-READONLY-PREFLIGHT',
    reasons,
    approvedTotalStroops: cap,
    maximumAuthorizedTotalStroops: boundary?.maximumTotalStroops ?? accounting.maximumTotalStroops,
  };
}

export function estimateRefillOperations(refillWei, overrides = {}) {
  const amount = nonNegative(refillWei, 'refillWei');
  const gas = { ...DEFAULT_DESTINATION_GAS, ...Object.fromEntries(Object.entries(overrides).map(([key, value]) => [key, nonNegative(value, key)])) };
  const buffered = (rawGas) => rawGas * gas.gasPriceWei * gas.safetyBufferBps / 10_000n;
  const ordinaryTransferCostWei = buffered(gas.transferGas);
  const approvalAndBurnCostWei = buffered(gas.approvalGas + gas.cctpBurnGas);
  return {
    refillWei: amount,
    assumptions: Object.fromEntries(Object.entries(gas).map(([key, value]) => [key, value.toString()])),
    ordinaryTransferCostWei,
    approvalAndBurnCostWei,
    estimatedOrdinaryUsdcTransfers: ordinaryTransferCostWei ? amount / ordinaryTransferCostWei : 0n,
    estimatedApprovalPlusCctpOperations: approvalAndBurnCostWei ? amount / approvalAndBurnCostWei : 0n,
    disclaimer: 'Estimates use the configured gas price and safety buffer; future gas prices and protocol fees can change.',
  };
}

export function refillPreset(name, customAmountWei) {
  if (name === 'custom') return nonNegative(customAmountWei, 'customAmountWei');
  if (name && REFILL_PRESETS[name]) return REFILL_PRESETS[name];
  if (!name) return REFILL_PRESETS.emergency;
  fail(`unknown refill preset: ${name}`, { code: 'INVALID_PRESET' });
}

export function validatePendingDelivery({ deliveryStatus, nativeBalanceDeltaWei, requestedWei }) {
  const delta = nonNegative(nativeBalanceDeltaWei, 'nativeBalanceDeltaWei');
  const requested = nonNegative(requestedWei, 'requestedWei');
  const messageStatus = deliveryStatus === 'DELIVERED' ? 'MESSAGE_EXECUTED' : deliveryStatus === 'PENDING' ? 'MESSAGE_PENDING' : 'DELIVERY_FAILED';
  if (deliveryStatus === 'PENDING') {
    return {
      status: 'MESSAGE_PENDING',
      messageStatus,
      nativeCreditStatus: 'NATIVE_CREDIT_PENDING',
      automaticResend: false,
    };
  }
  if (deliveryStatus === 'DELIVERED' && delta === 0n) {
    return {
      status: 'NATIVE_CREDIT_PENDING',
      messageStatus,
      nativeCreditStatus: 'NATIVE_CREDIT_PENDING',
      reason: 'message executed but no native credit is visible yet',
      automaticResend: false,
    };
  }
  if (deliveryStatus === 'DELIVERED' && delta === requested) {
    return {
      status: 'EXACT_NATIVE_CREDIT_RECEIVED',
      messageStatus,
      nativeCreditStatus: 'EXACT_NATIVE_CREDIT_RECEIVED',
      automaticResend: false,
    };
  }
  if (deliveryStatus === 'DELIVERED' && delta > requested) {
    return {
      status: 'EXCESS_NATIVE_CREDIT_RECEIVED',
      messageStatus,
      nativeCreditStatus: 'EXCESS_NATIVE_CREDIT_RECEIVED',
      excessWei: (delta - requested).toString(),
      reason: 'recipient received more native credit than requested',
      automaticResend: false,
    };
  }
  if (deliveryStatus === 'DELIVERED') {
    return {
      status: 'INSUFFICIENT_NATIVE_CREDIT',
      messageStatus,
      nativeCreditStatus: 'INSUFFICIENT_NATIVE_CREDIT',
      missingWei: (requested - delta).toString(),
      reason: 'message executed without the requested native gas credit',
      automaticResend: false,
    };
  }
  return {
    status: 'DELIVERY_FAILED',
    messageStatus,
    nativeCreditStatus: 'UNKNOWN',
    reason: deliveryStatus === 'UNKNOWN' ? 'message delivery state is unknown' : 'message delivery failed',
    automaticResend: false,
  };
}

export class SubmissionGuard {
  #states = new Map();

  begin(bindingHash) {
    if (!bindingHash) fail('submission binding hash is required', { code: 'INVALID_BINDING' });
    const current = this.#states.get(bindingHash);
    if (current && ['submitted', 'pending', 'confirmed'].includes(current)) {
      fail('duplicate submission is blocked for this quote binding', { code: 'DUPLICATE_SUBMISSION', state: current });
    }
    this.#states.set(bindingHash, 'authorizing');
  }

  mark(bindingHash, state) {
    if (!['authorizing', 'submitted', 'pending', 'confirmed', 'failed'].includes(state)) {
      fail('invalid submission state', { code: 'INVALID_SUBMISSION_STATE' });
    }
    this.#states.set(bindingHash, state);
  }

  state(bindingHash) { return this.#states.get(bindingHash) ?? 'new'; }
}

function runCli(args) {
  return execFileSync('stellar', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
}

async function rpcCall(rpcUrl, method, params) {
  const response = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
  });
  if (!response.ok) fail(`Soroban RPC HTTP ${response.status}`, { code: 'RPC_ERROR' });
  const body = await response.json();
  if (body.error) fail(body.error.message ?? 'Soroban RPC error', { code: 'RPC_ERROR', rpcError: body.error });
  return body.result;
}

function quoteArgs({ sourceAccount, route, payloadHex, optionsHex }) {
  const quoteFunction = route.quoteFunction ?? 'quote_postcard';
  const messageArgument = route.messageArgument ?? 'text';
  return [
    'contract', 'invoke', '--contract-id', route.sourceOApp,
    '--source-account', sourceAccount,
    '--rpc-url', route.stellarRpcUrl,
    '--network-passphrase', route.stellarNetworkPassphrase,
    '--send=no', '--no-cache', '--', quoteFunction,
    '--dst_eid', String(route.destinationEid), `--${messageArgument}`, payloadHex,
    '--options', optionsHex, '--pay_in_zro', 'false',
  ];
}

function buildArgs({ sourceAccount, route, payloadHex, optionsHex, nativeFeeStroops, zroFeeStroops }) {
  const sendFunction = route.sendFunction ?? 'send_postcard';
  const messageArgument = route.messageArgument ?? 'text';
  return [
    'contract', 'invoke', '--contract-id', route.sourceOApp,
    '--source-account', sourceAccount,
    '--rpc-url', route.stellarRpcUrl,
    '--network-passphrase', route.stellarNetworkPassphrase,
    '--send=no', '--build-only', '--no-cache', '--', sendFunction,
    '--caller', sourceAccount, '--dst_eid', String(route.destinationEid),
    `--${messageArgument}`, payloadHex, '--options', optionsHex,
    '--fee', JSON.stringify({ native_fee: String(nativeFeeStroops), zro_fee: String(zroFeeStroops) }),
  ];
}

async function fetchHorizonReserve(horizonUrl, sourceAccount, baseReserveStroops) {
  const response = await fetch(`${horizonUrl}/accounts/${sourceAccount}`);
  if (!response.ok) fail(`Horizon account HTTP ${response.status}`, { code: 'RPC_ERROR' });
  const account = await response.json();
  const native = account.balances?.find((balance) => balance.asset_type === 'native');
  if (!native || account.subentry_count === undefined) fail('Horizon account response lacks native balance or subentry count', { code: 'UNKNOWN_RESERVE' });
  return calculateAvailableAboveReserve({
    nativeBalanceStroops: parseDecimalUnits(native.balance, 7, 'native balance'),
    subentryCount: account.subentry_count,
    baseReserveStroops,
  });
}

export async function runLivePreflight({
  sourceAccount,
  recipient,
  amountWei = '500000000000000',
  payload = 'gas-station-preflight',
  approvedTotalXlm = '50',
  baseReserveStroops = ROUTE.testnetBaseReserveStroops,
  route = ROUTE,
  issuedAtMs = Date.now(),
  payloadHex: payloadHexOverride,
  optionsHex: optionsHexOverride,
} = {}) {
  assertTestnetRoute(route);
  if (!sourceAccount || !/^G[A-Z2-7]{55}$/.test(sourceAccount)) fail('sourceAccount must be a valid Stellar G address', { code: 'INVALID_SOURCE' });
  const amount = nonNegative(amountWei, 'amountWei');
  const payloadHex = payloadHexOverride ?? buildPayloadHex(payload);
  const optionsHex = optionsHexOverride ?? buildNativeDropOption({ amountWei: amount, receiver: recipient });
  const quoteRaw = JSON.parse(runCli(quoteArgs({ sourceAccount, route, payloadHex, optionsHex })).split('\n').at(-1));
  const nativeFee = quoteValue(quoteRaw, 'native_fee');
  const zroFee = quoteValue(quoteRaw, 'zro_fee');
  const builtEnvelope = runCli(buildArgs({ sourceAccount, route, payloadHex, optionsHex, nativeFeeStroops: nativeFee, zroFeeStroops: zroFee }));
  const simulation = await rpcCall(route.stellarRpcUrl, 'simulateTransaction', { transaction: builtEnvelope });
  if (!simulation.transactionData || simulation.minResourceFee === undefined || !simulation.latestLedger) {
    fail('Soroban simulation did not return enough data for state-aware accounting', { code: 'UNKNOWN_SIMULATION' });
  }
  const decodedTransactionData = JSON.parse(runCli(['xdr', 'decode', '--type', 'SorobanTransactionData', '--input', 'single-base64', simulation.transactionData]));
  const stateChangeKeys = Array.isArray(simulation.stateChanges)
    ? simulation.stateChanges.map((change) => change?.key).filter(Boolean)
    : [];
  const ledgerEntries = await rpcCall(route.stellarRpcUrl, 'getLedgerEntries', { keys: [...new Set(stateChangeKeys)] });
  const ledgerEntryLifetimes = inspectLedgerEntryLifetimes(ledgerEntries, stateChangeKeys);
  const envelopeHash = sha256Hex({
    builtEnvelope,
    transactionData: simulation.transactionData,
    minResourceFee: simulation.minResourceFee,
  });
  const inspected = inspectSimulation({ ...simulation, decodedTransactionData }, { envelopeHash, inclusionFeeStroops: route.inclusionFeeStroops, ledgerEntryLifetimes });
  const footprint = decodedTransactionData.resources?.footprint ?? {};
  const archivedFootprint = decodedTransactionData.resources?.archived_soroban_entries ?? [];
  const accounting = calculateFeeAccounting({
    nativeFeeStroops: nativeFee,
    zroFeeStroops: zroFee,
    simulation,
    resourceFeeAllocationStroops: getResourceFee(simulation),
    inclusionFeeStroops: route.inclusionFeeStroops,
  });
  const boundary = buildSignedExpenditureBoundary({
    accounting,
    signedResourceFeeStroops: accounting.maximumResourceFeeAllocationStroops,
    signedInclusionFeeStroops: route.inclusionFeeStroops,
    layerZeroPaymentExact: zroFee === 0n,
    noAdditionalSourceDebit: true,
  });
  const available = await fetchHorizonReserve(route.horizonUrl, sourceAccount, nonNegative(baseReserveStroops, 'baseReserveStroops'));
  const decision = buildExecutionDecision({ accounting, available, state: inspected.state, boundary, approvedTotalStroops: parseDecimalUnits(approvedTotalXlm, 7, 'approvedTotalXlm') });
  const binding = buildQuoteBinding({ route, sourceAccount, recipient, amountWei: amount, payloadHex, optionsHex, quote: quoteRaw, simulation: inspected, issuedAtMs });
  return {
    status: decision.status,
    route,
    sourceAccount,
    recipient: assertEvmAddress(recipient),
    requestedDropWei: amount.toString(),
    payloadHex,
    optionsHex,
    quote: { nativeFeeStroops: nativeFee.toString(), zroFeeStroops: zroFee.toString() },
    simulation: {
      latestLedger: simulation.latestLedger,
      envelopeHash,
      minResourceFeeStroops: inspected.minResourceFeeStroops.toString(),
      instructions: decodedTransactionData.resources?.instructions,
      diskReadBytes: decodedTransactionData.resources?.disk_read_bytes,
      writeBytes: decodedTransactionData.resources?.write_bytes,
      footprint: {
        readOnlyEntries: Array.isArray(footprint.read_only) ? footprint.read_only.length : null,
        readWriteEntries: Array.isArray(footprint.read_write) ? footprint.read_write.length : null,
        archivedEntries: Array.isArray(archivedFootprint) ? archivedFootprint.length : null,
      },
      state: inspected.state,
      ledgerEntryLifetimes,
    },
    fees: Object.fromEntries(Object.entries(accounting).map(([key, value]) => [key, typeof value === 'bigint' ? value.toString() : value])),
    available: Object.fromEntries(Object.entries(available).map(([key, value]) => [key, typeof value === 'bigint' ? value.toString() : value])),
    decision: {
      ...decision,
      approvedTotalStroops: decision.approvedTotalStroops.toString(),
      maximumAuthorizedTotalStroops: decision.maximumAuthorizedTotalStroops.toString(),
    },
    expenditureBoundary: Object.fromEntries(Object.entries(boundary).map(([key, value]) => [key, typeof value === 'bigint' ? value.toString() : value])),
    quoteBinding: binding,
    execution: {
      broadcast: false,
      signing: false,
      restoration: inspected.state.restorationRequired ? 'requires explicit restoration authorization' : 'not-observed',
      staleQuotePolicy: 're-quote and re-simulate immediately before any submission',
    },
  };
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith('--')) continue;
    args[key.slice(2).replaceAll('-', '_')] = argv[i + 1];
    i += 1;
  }
  return args;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = parseArgs(process.argv.slice(2));
  try {
    const result = await runLivePreflight({
      sourceAccount: args.source_account ?? 'GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5',
      recipient: args.recipient ?? '0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50',
      amountWei: args.amount_wei ?? '500000000000000',
      payload: args.payload ?? 'gas-station-preflight',
      approvedTotalXlm: args.approved_total_xlm ?? '50',
      baseReserveStroops: args.base_reserve_stroops ?? ROUTE.testnetBaseReserveStroops,
    });
    console.log(JSON.stringify(result, (_, value) => typeof value === 'bigint' ? value.toString() : value, 2));
    if (result.status !== 'GO-READONLY-PREFLIGHT') process.exitCode = 2;
  } catch (error) {
    console.error(JSON.stringify({ status: 'NO-GO', code: error.code ?? 'PREFLIGHT_FAILED', message: error.message }));
    process.exitCode = 2;
  }
}
