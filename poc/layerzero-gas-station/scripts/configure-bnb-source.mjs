#!/usr/bin/env node

// Stellar-side BNB peer/options preparation. The default action is a read-only
// build + Soroban simulation. Writes require --broadcast and are performed once
// per missing slot; this script never sends a refill or retries a failed write.

import { spawnSync } from 'node:child_process';

const sourceAccount = 'GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5';
const sourceOApp = 'CBX6IHOABFLGZFIH2ZSVEDYCZ3BMHW44VAVUYQ52GE2VVA4FTEEP4CYW';
const stellarRpcUrl = 'https://soroban-testnet.stellar.org';
const stellarNetworkPassphrase = 'Test SDF Network ; September 2015';
const bnbEid = 40102;
const bnbReceiverPeer = '000000000000000000000000370915a84465069bdc3f9e506dfe3ba95353f407';
const enforcedOptions = '0003010011010000000000000000000000000007a120';
const inclusionFeeStroops = '100';

function cli(args) {
  const result = spawnSync('stellar', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (result.status !== 0) throw new Error(`${result.stdout ?? ''}\n${result.stderr ?? ''}`.trim());
  return (result.stdout ?? '').trim();
}

function cliOutput(args) {
  const result = spawnSync('stellar', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  if (result.status !== 0) throw new Error(output.trim());
  return output;
}

async function rpc(method, params) {
  const response = await fetch(stellarRpcUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
  });
  if (!response.ok) throw new Error(`Soroban RPC HTTP ${response.status}`);
  const body = await response.json();
  if (body.error) throw new Error(`${method}: ${body.error.message ?? JSON.stringify(body.error)}`);
  return body.result;
}

function invokeArgs(method, args, extra = []) {
  return [
    'contract', 'invoke', '--contract-id', sourceOApp,
    '--source-account', sourceAccount,
    '--rpc-url', stellarRpcUrl,
    '--network-passphrase', stellarNetworkPassphrase,
    ...extra, '--no-cache', '--', method, ...args,
  ];
}

function build(method, args) {
  return cli(invokeArgs(method, args, ['--build-only']));
}

async function simulate(method, args) {
  const envelope = build(method, args);
  const result = await rpc('simulateTransaction', { transaction: envelope });
  if (result.error) throw new Error(`${method} simulation failed: ${result.error}`);
  if (!result.transactionData || result.minResourceFee === undefined || !result.latestLedger) {
    throw new Error(`${method} simulation did not return transactionData, minResourceFee or latestLedger`);
  }
  return {
    method,
    envelope,
    envelopeBytes: Buffer.from(envelope, 'base64').length,
    minResourceFeeStroops: String(result.minResourceFee),
    latestLedger: result.latestLedger,
    stateChanges: Array.isArray(result.stateChanges) ? result.stateChanges.length : null,
    stateChangeTypes: Array.isArray(result.stateChanges)
      ? [...new Set(result.stateChanges.map((change) => change?.type).filter(Boolean))]
      : [],
  };
}

function peerArgs() {
  return ['--eid', String(bnbEid), '--peer', JSON.stringify(bnbReceiverPeer), '--operator', sourceAccount];
}

function optionsArgs() {
  return [
    '--options', JSON.stringify([{ eid: bnbEid, msg_type: 1, options: enforcedOptions }]),
    '--operator', sourceAccount,
  ];
}

function read(method, args) {
  const output = cli(invokeArgs(method, args, ['--send=no']));
  return output.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).at(-1) ?? null;
}

function extractHash(output) {
  return output.match(/stellar\.expert\/explorer\/testnet\/tx\/([0-9a-f]{64})/i)?.[1]
    ?? output.match(/\b([0-9a-f]{64})\b/i)?.[1]
    ?? null;
}

async function configure({ broadcast }) {
  const currentPeer = read('peer', ['--eid', String(bnbEid)]);
  const currentOptions = read('enforced_options', ['--eid', String(bnbEid), '--msg_type', '1']);
  const peerReady = currentPeer === JSON.stringify(bnbReceiverPeer) || currentPeer === bnbReceiverPeer;
  const optionsReady = currentOptions === JSON.stringify(enforcedOptions) || currentOptions === enforcedOptions;
  const peer = peerReady ? { skipped: true, readback: currentPeer } : await simulate('set_peer', peerArgs());
  const options = optionsReady ? { skipped: true, readback: currentOptions } : await simulate('set_enforced_options', optionsArgs());
  if (!broadcast) return { status: 'ESTIMATE_ONLY', sourceAccount, sourceOApp, bnbEid, bnbReceiverPeer, enforcedOptions, inclusionFeeStroops, peer, options };

  const results = {};
  for (const [key, item, method, args] of [
    ['setPeer', peer, 'set_peer', peerArgs()],
    ['setEnforcedOptions', options, 'set_enforced_options', optionsArgs()],
  ]) {
    if (item.skipped) {
      results[key] = { skipped: true, readback: item.readback };
      continue;
    }
    const output = cliOutput(invokeArgs(method, args, [
      '--send=yes', '--auto-sign', '--sign-with-key', 'deployer',
      '--resource-fee', item.minResourceFeeStroops,
      '--inclusion-fee', inclusionFeeStroops,
    ]));
    const hash = extractHash(output);
    if (!hash) throw new Error(`${method} submission returned no transaction hash`);
    results[key] = { hash, minResourceFeeStroops: item.minResourceFeeStroops, inclusionFeeStroops };
  }
  const readback = {
    peer: read('peer', ['--eid', String(bnbEid)]),
    enforcedOptions: read('enforced_options', ['--eid', String(bnbEid), '--msg_type', '1']),
  };
  return { status: 'BROADCASTED_ONCE', sourceAccount, sourceOApp, bnbEid, results, readback, retryPolicy: 'no automatic retry' };
}

const broadcast = process.argv.includes('--broadcast');
try {
  console.log(JSON.stringify(await configure({ broadcast }), null, 2));
} catch (error) {
  console.error(JSON.stringify({ status: broadcast ? 'NOT_CONFIGURED' : 'SIMULATION_FAILED', message: error.message }));
  process.exitCode = 1;
}
