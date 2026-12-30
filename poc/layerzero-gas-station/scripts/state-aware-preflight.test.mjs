import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  REFILL_PRESETS,
  ROUTE,
  SubmissionGuard,
  assertQuoteFresh,
  assertTestnetRoute,
  buildExecutionDecision,
  buildSignedExpenditureBoundary,
  buildNativeDropOption,
  buildQuoteBinding,
  calculateAvailableAboveReserve,
  calculateFeeAccounting,
  estimateRefillOperations,
  inspectSimulation,
  inspectLedgerEntryLifetimes,
  inspectStateChanges,
  parseDecimalUnits,
  refillPreset,
  validatePendingDelivery,
} from './state-aware-preflight.mjs';

const resourceFeeFixture = JSON.parse(readFileSync(new URL('./fixtures/resource-fee-success-test-a.json', import.meta.url), 'utf8'));

const warmSimulation = {
  minResourceFee: '30958',
  transactionData: 'warm-transaction-data',
  latestLedger: 6510853,
  stateChanges: [
    { type: 'updated', key: 'warm-account', before: 'a', after: 'b' },
    { type: 'updated', key: 'warm-contract', before: 'a', after: 'b' },
  ],
};

const archivedSimulation = {
  minResourceFee: '138099624',
  transactionData: 'archived-transaction-data',
  latestLedger: 6509370,
  restorePreamble: { minResourceFee: '1000000', transactionData: 'restore-data' },
  stateChanges: [
    { type: 'restored', key: 'archived-entry', before: 'a', after: 'b' },
    { type: 'updated', key: 'ttl-entry', before: 'a', after: 'b' },
  ],
};

const ttlSimulation = {
  minResourceFee: '500000',
  latestLedger: 99,
  stateChanges: [{ type: 'ttl_extended', key: 'ttl-entry', before: 'a', after: 'b' }],
};

function accounting(simulation = warmSimulation, allocation = undefined) {
  return calculateFeeAccounting({
    nativeFeeStroops: 100_000_000n,
    simulation,
    resourceFeeAllocationStroops: allocation,
  });
}

test('rejects mainnet and non-approved routes', () => {
  assert.equal(assertTestnetRoute(ROUTE), true);
  assert.equal(assertTestnetRoute({ ...ROUTE, destinationNetwork: 'bnb-testnet', destinationEid: 40102 }), true);
  assert.throws(() => assertTestnetRoute({ ...ROUTE, destinationNetwork: 'arbitrum-one' }), /Only Stellar Testnet/);
  assert.throws(() => assertTestnetRoute({ ...ROUTE, destinationRpcUrl: 'https://arb1.arbitrum.io/rpc' }), /Mainnet RPC/);
});

test('builds the source OApp native-drop option without duplicating enforced lzReceive', () => {
  const option = buildNativeDropOption({ amountWei: 500_000_000_000_000n, receiver: '0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50' });
  assert.equal(option, '00030100310200000000000000000001c6bf526340000000000000000000000000009e6b122af031d0ea01c0e9e3b6d40517d778cb50');
  assert.throws(() => buildNativeDropOption({ amountWei: 1n, receiver: '0x1234' }), /20-byte EVM/);
});

test('accounts for warm-state expected and maximum fee allocation separately', () => {
  const result = accounting();
  assert.equal(result.expectedResourceFeeStroops, 30958n);
  assert.equal(result.maximumResourceFeeAllocationStroops, 30958n);
  assert.equal(result.expectedStellarFeeStroops, 31058n);
  assert.equal(result.expectedTotalStroops, 100_031_058n);
});

test('detects archived footprint and includes a separate restoration transaction', () => {
  const state = inspectStateChanges(archivedSimulation);
  assert.equal(state.restorationRequired, true);
  assert.equal(state.separateRestorationTransactionRequired, true);
  assert.equal(state.restoredEntries, 1);
  assert.equal(accounting(archivedSimulation).separateRestorationFeeStroops, 1_000_100n);
});

test('does not call an archived route bounded until the restoration transaction is itself signed', () => {
  const fee = accounting(archivedSimulation);
  const available = calculateAvailableAboveReserve({ nativeBalanceStroops: 1_000_000_000n, subentryCount: 0, baseReserveStroops: 5_000_000n });
  const unbound = buildSignedExpenditureBoundary({ accounting: fee });
  assert.equal(unbound.enforceable, false);
  const bound = buildSignedExpenditureBoundary({
    accounting: fee,
    signedRestorationResourceFeeStroops: 1_000_000n,
    signedRestorationInclusionFeeStroops: 100n,
  });
  assert.equal(bound.enforceable, true);
  const decision = buildExecutionDecision({
    accounting: fee,
    available,
    state: inspectStateChanges(archivedSimulation),
    boundary: bound,
    restorationAuthorized: true,
    approvedTotalStroops: 500_000_000n,
  });
  assert.equal(decision.status, 'GO-READONLY-PREFLIGHT');
});

test('detects an explicit TTL-extension state change', () => {
  const state = inspectStateChanges(ttlSimulation);
  assert.equal(state.ttl.status, 'required-or-restored');
  assert.equal(state.ttl.determination, 'required');
  assert.equal(state.ttl.explicitChanges, 1);
});

test('uses the successful Test A fee metadata as an evidence fixture', () => {
  assert.equal(resourceFeeFixture.resourceFeeChargedStroops, 138099624);
  assert.equal(resourceFeeFixture.rentFeeChargedStroops + resourceFeeFixture.nonRefundableResourceFeeStroops, 138095141);
  assert.equal(resourceFeeFixture.proposedResourceFeeStroops - resourceFeeFixture.totalFeeChargedStroops + resourceFeeFixture.inclusionFeeStroops, resourceFeeFixture.unusedRefundedAllocationStroops);
  assert.equal(resourceFeeFixture.archivedFootprintEntries, 6);
});

test('fails closed when stateChanges or resource fee are unavailable', () => {
  assert.throws(() => inspectStateChanges({ minResourceFee: '1' }), /stateChanges/);
  assert.throws(() => calculateFeeAccounting({ nativeFeeStroops: 1n, simulation: { stateChanges: [] } }), /minResourceFee/);
});

test('fails closed when a resource allocation is below the simulation minimum', () => {
  assert.throws(() => accounting(warmSimulation, 30957n), /below the simulated minimum/);
});

test('checks available XLM above the classic reserve', () => {
  const available = calculateAvailableAboveReserve({ nativeBalanceStroops: 20_000_000n, subentryCount: 1, baseReserveStroops: 5_000_000n });
  assert.equal(available.requiredClassicReserveStroops, 15_000_000n);
  assert.equal(available.availableAboveReserveStroops, 5_000_000n);
  assert.equal(available.reserveSufficient, true);
  assert.throws(() => calculateAvailableAboveReserve({ nativeBalanceStroops: 1n, subentryCount: 0, baseReserveStroops: 0n }), /base reserve/);
});

test('stops when expected or maximum expenditure exceeds the approved cap', () => {
  const fee = accounting(warmSimulation, 60_000n);
  const available = calculateAvailableAboveReserve({ nativeBalanceStroops: 1_000_000_000n, subentryCount: 0, baseReserveStroops: 5_000_000n });
  const noGo = buildExecutionDecision({ accounting: fee, available, approvedTotalStroops: 100_050_000n });
  assert.equal(noGo.status, 'NO-GO');
  assert.match(noGo.reasons.join(','), /maximum fee allocation/);
});

test('uses getLedgerEntries liveUntilLedgerSeq when the RPC exposes it', () => {
  const lifetimes = inspectLedgerEntryLifetimes({
    latestLedger: 6511000,
    entries: [
      { key: 'AAAAAAAA', lastModifiedLedgerSeq: 6510000 },
      { key: 'AAAABg==', lastModifiedLedgerSeq: 6510001, liveUntilLedgerSeq: 6515000 },
    ],
  }, ['AAAAAAAA', 'AAAABg==']);
  assert.equal(lifetimes.determination, 'observed');
  const inspected = inspectSimulation(warmSimulation, { envelopeHash: 'abc', ledgerEntryLifetimes: lifetimes });
  assert.equal(inspected.state.ttl.determination, 'observed');
  assert.equal(inspected.state.ttl.entries.length, 2);
});

test('uses the signed transaction as the hard expenditure boundary', () => {
  const fee = accounting();
  const available = calculateAvailableAboveReserve({ nativeBalanceStroops: 1_000_000_000n, subentryCount: 0, baseReserveStroops: 5_000_000n });
  const boundary = buildSignedExpenditureBoundary({ accounting: fee });
  assert.equal(boundary.enforceable, true);
  const go = buildExecutionDecision({ accounting: fee, available, state: inspectStateChanges(warmSimulation), boundary, approvedTotalStroops: 500_000_000n });
  assert.equal(go.status, 'GO-READONLY-PREFLIGHT');
  assert.equal(go.maximumAuthorizedTotalStroops, boundary.maximumTotalStroops);
});

test('still fails closed when the signed boundary is not proven', () => {
  const fee = accounting();
  const available = calculateAvailableAboveReserve({ nativeBalanceStroops: 1_000_000_000n, subentryCount: 0, baseReserveStroops: 5_000_000n });
  const noGo = buildExecutionDecision({ accounting: fee, available, state: inspectStateChanges(warmSimulation), approvedTotalStroops: 500_000_000n });
  assert.equal(noGo.status, 'NO-GO');
  assert.match(noGo.reasons.join(','), /TTL data/);
  const mismatch = buildSignedExpenditureBoundary({ accounting: fee, signedResourceFeeStroops: fee.maximumResourceFeeAllocationStroops + 1n });
  assert.equal(mismatch.enforceable, false);
});

test('binds quote to recipient, amount, payload, option, route, ledger and envelope', () => {
  const inspected = inspectSimulation(warmSimulation, { envelopeHash: 'abc' });
  const binding = buildQuoteBinding({
    sourceAccount: 'GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5',
    recipient: '0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50',
    amountWei: 500_000_000_000_000n,
    payloadHex: '00aa',
    optionsHex: '0003',
    quote: { native_fee: '100', zro_fee: '0' },
    simulation: inspected,
    issuedAtMs: 1000,
  });
  assert.ok(binding.bindingHash);
  assert.doesNotThrow(() => assertQuoteFresh(binding, {
    sourceAccount: binding.sourceAccount,
    recipient: binding.recipient,
    amountWei: binding.amountWei,
    payloadHex: binding.payloadHex,
    optionsHex: binding.optionsHex,
    signedResourceFeeStroops: binding.signedResourceFeeStroops,
    signedInclusionFeeStroops: binding.signedInclusionFeeStroops,
    restorationFeeStroops: binding.restorationFeeStroops,
    simulationEnvelopeHash: 'abc',
    simulationLatestLedger: 6510854,
    quote: { native_fee: '100', zro_fee: '0' },
  }, { nowMs: 2000 }));
  assert.throws(() => assertQuoteFresh(binding, { ...binding, recipient: '0x0000000000000000000000000000000000000001', quote: { native_fee: '101', zro_fee: '0' } }, { nowMs: 2000 }), /binding changed|fee changed/);
});

test('invalidates expired, old-ledger and fee-increased quotes', () => {
  const binding = buildQuoteBinding({
    sourceAccount: 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',
    recipient: '0x9e6b122Af031d0ea01C0e9E3B6D40517d778cB50', amountWei: 1n,
    payloadHex: '00', optionsHex: '0003', quote: { native_fee: '100', zro_fee: '0' },
    simulation: inspectSimulation(warmSimulation, { envelopeHash: 'abc' }), issuedAtMs: 1000, ttlMs: 10,
  });
  const current = { sourceAccount: binding.sourceAccount, recipient: binding.recipient, amountWei: 1n, payloadHex: '00', optionsHex: '0003', signedResourceFeeStroops: binding.signedResourceFeeStroops, signedInclusionFeeStroops: binding.signedInclusionFeeStroops, restorationFeeStroops: binding.restorationFeeStroops, simulationEnvelopeHash: 'abc', simulationLatestLedger: 6511000, quote: { native_fee: '100', zro_fee: '0' } };
  assert.throws(() => assertQuoteFresh(binding, current, { nowMs: 1011 }), /expired/);
  assert.throws(() => assertQuoteFresh({ ...binding, expiresAtMs: 999999 }, current, { nowMs: 2000 }), /ledger is stale/);
  assert.throws(() => assertQuoteFresh({ ...binding, expiresAtMs: 999999 }, { ...current, simulationLatestLedger: 6510854, quote: { native_fee: '101', zro_fee: '0' } }, { nowMs: 2000 }), /fee changed/);
  assert.throws(() => assertQuoteFresh({ ...binding, expiresAtMs: 999999 }, { ...current, signedResourceFeeStroops: '30959' }, { nowMs: 2000 }), /signedResourceFeeStroops/);
});

test('supports emergency, small-reserve and custom refill presets', () => {
  assert.equal(refillPreset('emergency'), REFILL_PRESETS.emergency);
  assert.equal(refillPreset('smallReserve'), REFILL_PRESETS.smallReserve);
  assert.equal(refillPreset('custom', 7n), 7n);
  assert.throws(() => refillPreset('unknown'), /unknown refill preset/);
});

test('estimates refill capacity with a configurable safety margin', () => {
  const result = estimateRefillOperations(REFILL_PRESETS.emergency);
  assert.equal(result.ordinaryTransferCostWei, 1_511_448_000_000n);
  assert.equal(result.approvalAndBurnCostWei, 3_787_536_000_000n);
  assert.equal(result.estimatedOrdinaryUsdcTransfers, 3n);
  assert.equal(result.estimatedApprovalPlusCctpOperations, 1n);
});

test('distinguishes message, native-credit, exact, excess, and insufficient delivery states', () => {
  assert.equal(validatePendingDelivery({ deliveryStatus: 'PENDING', nativeBalanceDeltaWei: 0n, requestedWei: 5n }).status, 'MESSAGE_PENDING');
  assert.equal(validatePendingDelivery({ deliveryStatus: 'DELIVERED', nativeBalanceDeltaWei: 0n, requestedWei: 5n }).status, 'NATIVE_CREDIT_PENDING');
  assert.equal(validatePendingDelivery({ deliveryStatus: 'DELIVERED', nativeBalanceDeltaWei: 5n, requestedWei: 5n }).status, 'EXACT_NATIVE_CREDIT_RECEIVED');
  assert.deepEqual(validatePendingDelivery({ deliveryStatus: 'DELIVERED', nativeBalanceDeltaWei: 7n, requestedWei: 5n }), {
    status: 'EXCESS_NATIVE_CREDIT_RECEIVED',
    messageStatus: 'MESSAGE_EXECUTED',
    nativeCreditStatus: 'EXCESS_NATIVE_CREDIT_RECEIVED',
    excessWei: '2',
    reason: 'recipient received more native credit than requested',
    automaticResend: false,
  });
  assert.equal(validatePendingDelivery({ deliveryStatus: 'DELIVERED', nativeBalanceDeltaWei: 3n, requestedWei: 5n }).status, 'INSUFFICIENT_NATIVE_CREDIT');
  assert.equal(validatePendingDelivery({ deliveryStatus: 'FAILED', nativeBalanceDeltaWei: 0n, requestedWei: 5n }).status, 'DELIVERY_FAILED');
  assert.equal(validatePendingDelivery({ deliveryStatus: 'DELIVERED', nativeBalanceDeltaWei: 7n, requestedWei: 5n }).automaticResend, false);
});

test('blocks duplicate submission and permits only explicit failure recovery', () => {
  const guard = new SubmissionGuard();
  guard.begin('q');
  guard.mark('q', 'submitted');
  assert.equal(guard.state('q'), 'submitted');
  assert.throws(() => guard.begin('q'), /duplicate submission/);
  guard.mark('new-q', 'failed');
  assert.doesNotThrow(() => guard.begin('new-q'));
});

test('parses exact six/seven/wei decimal boundaries', () => {
  assert.equal(parseDecimalUnits('50', 7), 500_000_000n);
  assert.equal(parseDecimalUnits('0.000005', 18), 5_000_000_000_000n);
  assert.throws(() => parseDecimalUnits('0', 7), /positive/);
  assert.throws(() => parseDecimalUnits('1.00000001', 7), /decimal places/);
});
