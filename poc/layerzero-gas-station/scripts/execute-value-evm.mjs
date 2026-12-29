#!/usr/bin/env node

// Narrow, testnet-only deployment/configuration helper for the revised
// lzReceive(gas,value) receiver. It never prints private key material.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  createPublicClient,
  createWalletClient,
  encodeDeployData,
  encodeFunctionData,
  getContractAddress,
  http,
} from '../../../frontend/node_modules/viem/_esm/index.js';
import { privateKeyToAccount } from '../../../frontend/node_modules/viem/_esm/accounts/index.js';

const root = resolve(import.meta.dirname, '..');
const rpcUrl = 'https://sepolia-rollup.arbitrum.io/rpc';
const chain = {
  id: 421614,
  name: 'Arbitrum Sepolia',
  nativeCurrency: { name: 'Arbitrum Sepolia Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [rpcUrl] } },
};
const artifact = JSON.parse(readFileSync(resolve(root, 'contracts/evm/artifacts/GasStationReceiver.json'), 'utf8'));
const endpoint = '0x6edce65403992e310a62460808c4b910d972f10f';
const stellarPeer = '0x6fe41dc009566c9507d665520f02cec2c3db9ca82b4c43ba31355a83859908fe';
const enforcedOptions = '0x0003010011010000000000000000000000000007a120';
const deployerWallet = JSON.parse(readFileSync(resolve(root, '.wallet/custom-oapp-deployer.json'), 'utf8'));
const disposableWallet = JSON.parse(readFileSync(resolve(root, '.wallet/arbitrum-recipient.json'), 'utf8'));

const publicClient = createPublicClient({ chain, transport: http(rpcUrl) });
const accountFor = (wallet) => privateKeyToAccount(wallet.privateKey);
const deployer = accountFor(deployerWallet);
const disposable = accountFor(disposableWallet);
if (deployer.address.toLowerCase() !== deployerWallet.address.toLowerCase()) throw new Error('deployer key/address mismatch');
if (disposable.address.toLowerCase() !== disposableWallet.address.toLowerCase()) throw new Error('disposable key/address mismatch');
const deployerClient = createWalletClient({ account: deployer, chain, transport: http(rpcUrl) });
const disposableClient = createWalletClient({ account: disposable, chain, transport: http(rpcUrl) });

const wei = (value) => BigInt(value);
const feeOf = (receipt) => (receipt.gasUsed * (receipt.effectiveGasPrice ?? 0n)).toString();
const serialize = (value) => JSON.stringify(value, (_, v) => typeof v === 'bigint' ? v.toString() : v, 2);
const constructorData = () => encodeDeployData({ abi: artifact.abi, bytecode: artifact.bytecode, args: [endpoint, deployer.address] });

async function estimateTransfer(amount) {
  const [balance, gasPrice, gas] = await Promise.all([
    publicClient.getBalance({ address: disposable.address }),
    publicClient.getGasPrice(),
    publicClient.estimateGas({ account: disposable, to: deployer.address, value: amount }),
  ]);
  return { from: disposable.address, to: deployer.address, valueWei: amount, sourceBalanceWei: balance, gas, gasPrice, maxCostWei: amount + gas * gasPrice };
}

async function estimateDeployment() {
  const [balance, gasPrice, gas, nonce] = await Promise.all([
    publicClient.getBalance({ address: deployer.address }),
    publicClient.getGasPrice(),
    publicClient.estimateGas({ account: deployer, data: constructorData() }),
    publicClient.getTransactionCount({ address: deployer.address, blockTag: 'pending' }),
  ]);
  return { deployer: deployer.address, balanceWei: balance, nonce, gas, gasPrice, estimatedFeeWei: gas * gasPrice, predictedReceiver: getContractAddress({ from: deployer.address, nonce }) };
}

async function fund(amount) {
  const estimate = await estimateTransfer(amount);
  if (estimate.sourceBalanceWei < estimate.maxCostWei) throw new Error(`disposable wallet cannot cover value plus gas: ${serialize(estimate)}`);
  const hash = await disposableClient.sendTransaction({ account: disposable, to: deployer.address, value: amount });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  console.log(serialize({ action: 'fund', hash, status: receipt.status, valueWei: amount, gasUsed: receipt.gasUsed, feeWei: feeOf(receipt), source: disposable.address, destination: deployer.address }));
}

async function deploy() {
  const estimate = await estimateDeployment();
  if (estimate.balanceWei < estimate.estimatedFeeWei) throw new Error(`deployer cannot cover deployment: ${serialize(estimate)}`);
  const hash = await deployerClient.sendTransaction({ account: deployer, data: constructorData() });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  const receiver = receipt.contractAddress;
  if (!receiver) throw new Error('deployment receipt has no contract address');
  const code = await publicClient.getBytecode({ address: receiver });
  if (!code || code === '0x') throw new Error('deployed receiver has empty bytecode');
  console.log(serialize({ action: 'deploy', hash, status: receipt.status, receiver, predictedReceiver: estimate.predictedReceiver, gasUsed: receipt.gasUsed, feeWei: feeOf(receipt), runtimeBytecodeBytes: (code.length - 2) / 2 }));
}

async function config(receiver) {
  const [owner, actualEndpoint, currentPeer, currentOptions] = await Promise.all([
    publicClient.readContract({ address: receiver, abi: artifact.abi, functionName: 'owner' }),
    publicClient.readContract({ address: receiver, abi: artifact.abi, functionName: 'endpoint' }),
    publicClient.readContract({ address: receiver, abi: artifact.abi, functionName: 'peers', args: [40600] }),
    publicClient.readContract({ address: receiver, abi: artifact.abi, functionName: 'enforcedOptions', args: [40231, 1] }),
  ]);
  const peerResult = { skipped: currentPeer.toLowerCase() === stellarPeer.toLowerCase(), hash: null };
  if (!peerResult.skipped) {
    const simulation = await publicClient.simulateContract({ address: receiver, abi: artifact.abi, functionName: 'setPeer', args: [40600, stellarPeer], account: deployer });
    peerResult.hash = await deployerClient.writeContract(simulation.request);
    const receipt = await publicClient.waitForTransactionReceipt({ hash: peerResult.hash });
    peerResult.status = receipt.status; peerResult.gasUsed = receipt.gasUsed; peerResult.feeWei = feeOf(receipt);
  }
  const optionsResult = { skipped: currentOptions.toLowerCase() === enforcedOptions.toLowerCase(), hash: null };
  if (!optionsResult.skipped) {
    const simulation = await publicClient.simulateContract({ address: receiver, abi: artifact.abi, functionName: 'setEnforcedOptions', args: [[{ eid: 40231, msgType: 1, options: enforcedOptions }]], account: deployer });
    optionsResult.hash = await deployerClient.writeContract(simulation.request);
    const receipt = await publicClient.waitForTransactionReceipt({ hash: optionsResult.hash });
    optionsResult.status = receipt.status; optionsResult.gasUsed = receipt.gasUsed; optionsResult.feeWei = feeOf(receipt);
  }
  const [peer, actualOptions] = await Promise.all([
    publicClient.readContract({ address: receiver, abi: artifact.abi, functionName: 'peers', args: [40600] }),
    publicClient.readContract({ address: receiver, abi: artifact.abi, functionName: 'enforcedOptions', args: [40231, 1] }),
  ]);
  console.log(serialize({ action: 'config', receiver, setPeer: peerResult, setEnforcedOptions: optionsResult, readback: { owner, endpoint: actualEndpoint, peer, enforcedOptions: actualOptions } }));
}

const [action, value] = process.argv.slice(2);
try {
  if (action === 'estimate-transfer') console.log(serialize(await estimateTransfer(wei(value))));
  else if (action === 'estimate-deploy') console.log(serialize(await estimateDeployment()));
  else if (action === 'fund') await fund(wei(value));
  else if (action === 'deploy') await deploy();
  else if (action === 'config') await config(value);
  else throw new Error('usage: estimate-transfer <wei> | estimate-deploy | fund <wei> | deploy | config <receiver>');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
