#!/usr/bin/env node

// One-shot, fail-closed Stellar Testnet -> BNB Testnet native-value send.
// It re-quotes and re-simulates immediately before the single submission,
// rechecks the fresh recipient, and never retries or resends.

import { spawnSync } from 'node:child_process';
import { createPublicClient, http } from '../../../frontend/node_modules/viem/_esm/index.js';
import { ROUTE, buildLzReceiveValueOption, runLivePreflight } from './state-aware-preflight.mjs';

const sourceAccount = 'GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5';
const sourceOApp = 'CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW';
const receiver = '0x370915a84465069bdC3F9E506dFE3BA95353f407';
const recipient = '0xF2dfdF1EaFa5926860a42B0C16C79341D9c73194';
const amountWei = 5_000_000_000_000n;
const bnbRpcUrl = 'https://bsc-testnet-dataseed.bnbchain.org';
const bnbChain = {
  id: 97,
  name: 'BNB Smart Chain Testnet',
  nativeCurrency: { name: 'Testnet BNB', symbol: 'tBNB', decimals: 18 },
  rpcUrls: { default: { http: [bnbRpcUrl] } },
};
const payloadHex = `000000000000000000000000${recipient.slice(2).toLowerCase()}${amountWei.toString(16).padStart(64, '0')}`;
const optionsHex = buildLzReceiveValueOption({ amountWei });
const route = {
  ...ROUTE,
  sourceOApp,
  destinationNetwork: 'bnb-testnet',
  destinationEid: 40102,
  destinationOApp: receiver,
  destinationRpcUrl: bnbRpcUrl,
  quoteFunction: 'quote_gas_drop',
  sendFunction: 'send_gas_drop',
  messageArgument: 'message',
};
const publicClient = createPublicClient({ chain: bnbChain, transport: http(bnbRpcUrl) });

function stellar(args) {
  const result = spawnSync('stellar', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  if (result.status !== 0) throw new Error(output.trim() || `stellar exited ${result.status}`);
  return output;
}

function extractHash(output) {
  return output.match(/stellar\.expert\/explorer\/testnet\/tx\/([0-9a-f]{64})/i)?.[1]
    ?? output.match(/\b([0-9a-f]{64})\b/i)?.[1]
    ?? null;
}

async function recipientState() {
  const [balance, nonce] = await Promise.all([
    publicClient.getBalance({ address: recipient }),
    publicClient.getTransactionCount({ address: recipient }),
  ]);
  return { balanceWei: balance, nonce };
}

try {
  const before = await recipientState();
  if (before.balanceWei !== 0n || before.nonce !== 0) throw new Error(`recipient is not fresh before preflight: ${JSON.stringify({ balanceWei: before.balanceWei.toString(), nonce: before.nonce })}`);
  const preflight = await runLivePreflight({
    sourceAccount,
    recipient,
    amountWei: amountWei.toString(),
    payloadHex,
    optionsHex,
    approvedTotalXlm: '50',
    route,
  });
  if (preflight.status !== 'GO-READONLY-PREFLIGHT') throw new Error(`preflight status ${preflight.status}`);
  const beforeSend = await recipientState();
  if (beforeSend.balanceWei !== 0n || beforeSend.nonce !== 0) throw new Error(`recipient changed after preflight: ${JSON.stringify({ balanceWei: beforeSend.balanceWei.toString(), nonce: beforeSend.nonce })}`);
  const nativeFee = preflight.quoteBinding.quote.nativeFeeStroops;
  const resourceFee = preflight.quoteBinding.signedResourceFeeStroops;
  const inclusionFee = preflight.quoteBinding.signedInclusionFeeStroops;
  const output = stellar([
    'contract', 'invoke', '--contract-id', sourceOApp,
    '--source-account', 'deployer', '--sign-with-key', 'deployer',
    '--rpc-url', route.stellarRpcUrl,
    '--network-passphrase', route.stellarNetworkPassphrase,
    '--send=yes', '--no-cache', '--auto-sign',
    '--resource-fee', resourceFee, '--inclusion-fee', inclusionFee,
    '--', 'send_gas_drop', '--caller', sourceAccount,
    '--dst_eid', String(route.destinationEid), '--message', payloadHex,
    '--options', optionsHex, '--fee', JSON.stringify({ native_fee: nativeFee, zro_fee: '0' }),
  ]);
  const hash = extractHash(output);
  if (!hash) throw new Error('submission returned no transaction hash');
  console.log(JSON.stringify({
    status: 'SUBMITTED_ONCE',
    sourceTransaction: hash,
    recipient,
    requestedDropWei: amountWei.toString(),
    recipientBefore: { balanceWei: before.balanceWei.toString(), nonce: before.nonce },
    preflight: {
      quoteNativeFeeStroops: nativeFee,
      resourceFeeStroops: resourceFee,
      inclusionFeeStroops: inclusionFee,
      maximumSourceSpendStroops: preflight.expenditureBoundary.maximumTotalStroops,
      simulationLatestLedger: preflight.simulation.latestLedger,
      envelopeHash: preflight.simulation.envelopeHash,
      bindingHash: preflight.quoteBinding.bindingHash,
      payloadHex,
      optionsHex,
    },
    retryPolicy: 'no automatic resend',
  }, null, 2));
} catch (error) {
  console.error(JSON.stringify({ status: 'NOT_SUBMITTED', code: error.code ?? 'SEND_FAILED', message: error.message }));
  process.exitCode = 1;
}
