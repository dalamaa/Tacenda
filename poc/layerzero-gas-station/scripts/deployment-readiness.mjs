#!/usr/bin/env node

/** Read-only custom-OApp deployment and configuration readiness probe. */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const stellarRpcUrl = 'https://soroban-testnet.stellar.org';
const stellarPassphrase = 'Test SDF Network ; September 2015';
const stellarDeployer = 'GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5';
const stellarEndpoint = 'CALTBA5S6GRJEHAXFP45LGGLKWWAF7HTZCPNUBUJF2HWWRRLQNV35AIV';
const destinationEndpoint = '0x6edce65403992e310a62460808c4b910d972f10f';
const recipient = JSON.parse(readFileSync(resolve(root, '.wallet/custom-oapp-recipient.json'), 'utf8')).address;
const evmDeployer = JSON.parse(readFileSync(resolve(root, '.wallet/custom-oapp-deployer.json'), 'utf8')).address;
const evmRpcUrl = 'https://sepolia-rollup.arbitrum.io/rpc';
const salt = '0000000000000000000000000000000000000000000000000000000000000001';
const wasmPath = resolve(root, 'contracts/wasm/gas_station_oapp.wasm');
const stellarBase = await import(pathToFileURL(resolve(root, '../../frontend/node_modules/@stellar/stellar-base/lib/index.js')).href);
const viemAddress = await import(pathToFileURL(resolve(root, '../../frontend/node_modules/viem/_esm/utils/address/getContractAddress.js')).href);
const viemAbi = await import(pathToFileURL(resolve(root, '../../frontend/node_modules/viem/_esm/utils/abi/encodeFunctionData.js')).href);

function cli(args) {
  return execFileSync('stellar', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function lastLine(value) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).at(-1);
}

async function rpc(url, method, params) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
  });
  const body = await response.json();
  if (body.error) throw new Error(`${method}: ${body.error.message ?? JSON.stringify(body.error)}`);
  return body.result;
}

async function simulateSoroban(envelope) {
  return rpc(stellarRpcUrl, 'simulateTransaction', { transaction: envelope });
}

function buildStellarInstall() {
  return lastLine(cli([
    'contract', 'install', '--wasm', wasmPath,
    '--source-account', stellarDeployer, '--rpc-url', stellarRpcUrl,
    '--network-passphrase', stellarPassphrase, '--build-only', '--no-cache',
  ]));
}

function buildStellarDeploy() {
  return lastLine(cli([
    'contract', 'deploy', '--wasm', wasmPath,
    '--salt', salt, '--source-account', stellarDeployer, '--rpc-url', stellarRpcUrl,
    '--network-passphrase', stellarPassphrase, '--build-only', '--no-cache', '--',
    '--owner', stellarDeployer, '--endpoint', stellarEndpoint, '--delegate', stellarDeployer,
  ]));
}

function deriveStellarContractId() {
  return lastLine(cli(['contract', 'id', 'wasm', '--source-account', stellarDeployer, '--salt', salt]));
}

function addressWord(address) {
  return address.toLowerCase().replace(/^0x/, '').padStart(64, '0');
}

async function main() {
  const stellarContractId = deriveStellarContractId();
  const installEnvelope = buildStellarInstall();
  const installSimulation = await simulateSoroban(installEnvelope);
  const deployEnvelope = buildStellarDeploy();
  const deploySimulation = await simulateSoroban(deployEnvelope);
  const artifact = JSON.parse(readFileSync(resolve(root, 'contracts/evm/artifacts/GasStationReceiver.json'), 'utf8'));
  const evmCreateData = `${artifact.bytecode}${addressWord(destinationEndpoint)}${addressWord(evmDeployer)}`;
  const [chainId, gasPrice, evmBalance, nonce, estimatedGas] = await Promise.all([
    rpc(evmRpcUrl, 'eth_chainId', []),
    rpc(evmRpcUrl, 'eth_gasPrice', []),
    rpc(evmRpcUrl, 'eth_getBalance', [evmDeployer, 'latest']),
    rpc(evmRpcUrl, 'eth_getTransactionCount', [evmDeployer, 'pending']),
    rpc(evmRpcUrl, 'eth_estimateGas', [{ from: evmDeployer, data: evmCreateData }]),
  ]);
  const initialRecipientBalance = await rpc(evmRpcUrl, 'eth_getBalance', [recipient, 'latest']);
  const predictedEvmContract = viemAddress.getCreateAddress({ from: evmDeployer, nonce: BigInt(nonce) });
  const stellarPeerBytes32 = `0x${predictedEvmContract.slice(2).padStart(64, '0')}`;
  const stellarContractBytes32 = `0x${Buffer.from(stellarBase.StrKey.decodeContract(stellarContractId)).toString('hex')}`;
  const enforcedOptions = '0x0003010011010000000000000000000000000007a120';
  const evmAbi = artifact.abi;
  const evmSetPeerCalldata = viemAbi.encodeFunctionData({
    abi: evmAbi,
    functionName: 'setPeer',
    args: [40600, stellarContractBytes32],
  });
  const evmSetEnforcedOptionsCalldata = viemAbi.encodeFunctionData({
    abi: evmAbi,
    functionName: 'setEnforcedOptions',
    args: [[{ eid: 40231, msgType: 1, options: enforcedOptions }]],
  });
  console.log(JSON.stringify({
    status: 'READ-ONLY-READINESS',
    source: { stellarDeployer, stellarEndpoint, wasmSha256: '59325cbba40c3f209efb34e3ca4e47c2f8b087f662f1d497cfc1a7d3ed38bac9' },
    recipient: { address: recipient, initialArbitrumSepoliaWei: initialRecipientBalance },
    stellarInstall: {
      transactionBuilt: Boolean(installEnvelope),
      latestLedger: installSimulation.latestLedger,
      minResourceFeeStroops: installSimulation.minResourceFee ?? null,
      transactionDataPresent: Boolean(installSimulation.transactionData),
      error: installSimulation.error ?? null,
    },
    stellarDeploy: {
      salt,
      predictedContractId: stellarContractId,
      transactionBuilt: Boolean(deployEnvelope),
      latestLedger: deploySimulation.latestLedger,
      minResourceFeeStroops: deploySimulation.minResourceFee ?? null,
      transactionDataPresent: Boolean(deploySimulation.transactionData),
      error: deploySimulation.error ?? null,
      note: 'Exact constructor deployment simulation requires the WASM install to exist on-chain; install was simulated only, so this transaction is intentionally not broadcast.',
    },
    evmDeployment: {
      chainId,
      deployer: evmDeployer,
      endpoint: destinationEndpoint,
      estimatedGas,
      gasPriceWei: gasPrice,
      estimatedFeeWei: (BigInt(estimatedGas) * BigInt(gasPrice)).toString(),
      deployerBalanceWei: evmBalance,
      pendingNonce: nonce,
      predictedContract: predictedEvmContract,
      transactionDataBytes: (evmCreateData.length - 2) / 2,
    },
    configuration: {
      stellarPeer: {
        eid: 40231,
        bytes32: stellarPeerBytes32,
        method: 'set_peer',
        args: { eid: 40231, peer: stellarPeerBytes32, operator: stellarDeployer },
      },
      evmPeer: { eid: 40600, bytes32: stellarContractBytes32 },
      enforcedOptions: { eid: 40231, msgType: 1, type3Hex: enforcedOptions, gas: '500000', msgValueWei: '0' },
      stellarEnforcedOptions: {
        method: 'set_enforced_options',
        args: { options: [{ eid: 40231, msg_type: 1, options: enforcedOptions }], operator: stellarDeployer },
      },
      evmCalldata: {
        setPeer: { to: predictedEvmContract, data: evmSetPeerCalldata },
        setEnforcedOptions: { to: predictedEvmContract, data: evmSetEnforcedOptionsCalldata },
      },
      dvnExecutor: 'Use current Endpoint defaults; no custom DVN or Executor deployment/configuration transaction proposed.',
      configSimulation: 'BLOCKED until each custom contract exists; exact peer values and EVM calldata are prepared, but no configuration estimate is claimed.',
    },
  }, (_, value) => typeof value === 'bigint' ? value.toString() : value, 2));
}

main().catch((error) => {
  console.error(JSON.stringify({ status: 'NO-GO', code: 'READINESS_PROBE_FAILED', message: error.message }));
  process.exitCode = 2;
});
