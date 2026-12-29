#!/usr/bin/env node

// One-shot, fail-closed live send for the revised value-forwarding proof.
// The preflight is re-quoted and re-simulated in this process immediately
// before the single authorized submission. It never retries or resends.

import { execFileSync } from 'node:child_process';
import { ROUTE, buildLzReceiveValueOption, runLivePreflight } from './state-aware-preflight.mjs';

const sourceAccount = 'GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5';
const sourceOApp = 'CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW';
const receiver = '0xac83db8225735b98fbaaefe8a4d69c66cab55bbe';
const recipient = '0xa2358a41d66c19d38701954E6C569fd5910d98e4';
const amountWei = 5_000_000_000_000n;
const payloadHex = `000000000000000000000000${recipient.slice(2).toLowerCase()}${amountWei.toString(16).padStart(64, '0')}`;
const optionsHex = buildLzReceiveValueOption({ amountWei });
const route = {
  ...ROUTE,
  sourceOApp,
  destinationOApp: receiver,
  quoteFunction: 'quote_gas_drop',
  sendFunction: 'send_gas_drop',
  messageArgument: 'message',
};

function cli(args) {
  return execFileSync('stellar', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}

try {
  const preflight = await runLivePreflight({
    sourceAccount,
    recipient,
    amountWei: amountWei.toString(),
    payloadHex,
    optionsHex,
    approvedTotalXlm: '34.7687338',
    route,
  });
  if (preflight.status !== 'GO-READONLY-PREFLIGHT') throw new Error(`preflight status ${preflight.status}`);
  const nativeFee = preflight.quoteBinding.quote.nativeFeeStroops;
  const resourceFee = preflight.quoteBinding.signedResourceFeeStroops;
  const inclusionFee = preflight.quoteBinding.signedInclusionFeeStroops;
  const output = cli([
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
  const hash = output.match(/stellar\.expert\/explorer\/testnet\/tx\/([0-9a-f]{64})/i)?.[1]
    ?? output.match(/\b([0-9a-f]{64})\b/i)?.[1]
    ?? null;
  if (!hash) throw new Error('submission returned no transaction hash');
  console.log(JSON.stringify({
    status: 'SUBMITTED_ONCE',
    sourceTransaction: hash,
    preflight: {
      quoteNativeFeeStroops: nativeFee,
      resourceFeeStroops: resourceFee,
      inclusionFeeStroops: inclusionFee,
      maximumSourceSpendStroops: preflight.expenditureBoundary.maximumTotalStroops,
      simulationLatestLedger: preflight.simulation.latestLedger,
      envelopeHash: preflight.simulation.envelopeHash,
      optionsHex,
      payloadHex,
    },
    retryPolicy: 'no automatic resend',
  }, null, 2));
} catch (error) {
  console.error(JSON.stringify({ status: 'NOT_SUBMITTED', code: error.code ?? 'SEND_FAILED', message: error.message }));
  process.exitCode = 1;
}
