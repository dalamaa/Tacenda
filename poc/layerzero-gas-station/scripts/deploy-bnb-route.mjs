#!/usr/bin/env node

// BNB Testnet-only deployment/configuration helper.
//
// This script deliberately separates estimation from writes. Every write
// action requires --broadcast, never prints private key material, and asserts
// the historical Arbitrum receiver configuration before touching the new BNB
// receiver.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  createPublicClient,
  createWalletClient,
  encodeDeployData,
  formatEther,
  getContractAddress,
  http,
} from '../../../frontend/node_modules/viem/_esm/index.js';
import { privateKeyToAccount } from '../../../frontend/node_modules/viem/_esm/accounts/index.js';

const root = resolve(import.meta.dirname, '..');
const rpcUrl = 'https://bsc-testnet-dataseed.bnbchain.org';
const arbitrumRpcUrl = 'https://sepolia-rollup.arbitrum.io/rpc';
const bnbChain = {
  id: 97,
  name: 'BNB Smart Chain Testnet',
  nativeCurrency: { name: 'Testnet BNB', symbol: 'tBNB', decimals: 18 },
  rpcUrls: { default: { http: [rpcUrl] } },
};
const arbitrumChain = {
  id: 421614,
  name: 'Arbitrum Sepolia',
  nativeCurrency: { name: 'Arbitrum Sepolia Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [arbitrumRpcUrl] } },
};

const artifact = JSON.parse(readFileSync(resolve(root, 'contracts/evm/artifacts/GasStationReceiver.json'), 'utf8'));
const deployerWallet = JSON.parse(readFileSync(resolve(root, '.wallet/custom-oapp-deployer.json'), 'utf8'));
const deployer = privateKeyToAccount(deployerWallet.privateKey);
if (deployer.address.toLowerCase() !== deployerWallet.address.toLowerCase()) throw new Error('deployer key/address mismatch');

const endpoint = '0x6edce65403992e310a62460808c4b910d972f10f';
const stellarPeer = '0x6fe41dc009566c9507d665520f02cec2c3db9ca82b4c43ba31355a83859908fe';
const enforcedOptions = '0x0003010011010000000000000000000000000007a120';
const sourceEid = 40600;
const bnbEid = 40102;
const arbitrumEid = 40231;
const arbitrumReceiver = '0xac83db8225735b98fbaaefe8a4d69c66cab55bbe';
const expectedArbitrumPeer = stellarPeer;
const deliveryAmountWei = 5_000_000_000_000n;
const cumulativeBnbLimitWei = 10_000_000_000_000_000n;

const receiverAbi = artifact.abi;
const publicClient = createPublicClient({ chain: bnbChain, transport: http(rpcUrl) });
const walletClient = createWalletClient({ account: deployer, chain: bnbChain, transport: http(rpcUrl) });
const arbitrumClient = createPublicClient({ chain: arbitrumChain, transport: http(arbitrumRpcUrl) });

const serialize = (value) => JSON.stringify(value, (_, item) => typeof item === 'bigint' ? item.toString() : item, 2);
const feeOf = (receipt) => receipt.gasUsed * (receipt.effectiveGasPrice ?? 0n);
const constructorData = () => encodeDeployData({ abi: receiverAbi, bytecode: artifact.bytecode, args: [endpoint, deployer.address] });
const txFee = (gas, gasPrice) => gas * gasPrice;

async function readArbitrumBaseline() {
  const [peer, options] = await Promise.all([
    arbitrumClient.readContract({ address: arbitrumReceiver, abi: receiverAbi, functionName: 'peers', args: [sourceEid] }),
    arbitrumClient.readContract({ address: arbitrumReceiver, abi: receiverAbi, functionName: 'enforcedOptions', args: [arbitrumEid, 1] }),
  ]);
  if (peer.toLowerCase() !== expectedArbitrumPeer.toLowerCase()) throw new Error(`Arbitrum peer mismatch: ${peer}`);
  if (options.toLowerCase() !== enforcedOptions.toLowerCase()) throw new Error(`Arbitrum enforced options mismatch: ${options}`);
  return { receiver: arbitrumReceiver, peer, enforcedOptions: options, unchanged: true };
}

async function estimateDeployment() {
  const [balance, gasPrice, gas, nonce, chainId, arbitrum] = await Promise.all([
    publicClient.getBalance({ address: deployer.address }),
    publicClient.getGasPrice(),
    publicClient.estimateGas({ account: deployer, data: constructorData() }),
    publicClient.getTransactionCount({ address: deployer.address, blockTag: 'pending' }),
    publicClient.getChainId(),
    readArbitrumBaseline(),
  ]);
  const deploymentFee = txFee(gas, gasPrice);
  const predictedReceiver = getContractAddress({ from: deployer.address, nonce });
  // Before deployment there is no BNB code address to estimate against. Use a
  // 2x bound over the same receiver's verified Arbitrum storage-write gas as a
  // conservative BNB configuration allowance, then re-estimate exactly after
  // deployment and before each configuration broadcast.
  const configGasBound = 2n * (48_234n + 53_458n);
  const configFeeBound = txFee(configGasBound, gasPrice);
  const plannedTotal = deploymentFee + configFeeBound + deliveryAmountWei;
  if (plannedTotal > cumulativeBnbLimitWei) throw new Error(`planned BNB expenditure exceeds limit: ${serialize({ plannedTotal, cumulativeBnbLimitWei })}`);
  return {
    chainId,
    deployer: deployer.address,
    balanceWei: balance,
    balanceBnb: formatEther(balance),
    nonce,
    gasPriceWei: gasPrice,
    estimatedDeploymentGas: gas,
    estimatedDeploymentFeeWei: deploymentFee,
    estimatedDeploymentFeeBnb: formatEther(deploymentFee),
    predictedReceiver,
    configurationGasBound: configGasBound,
    configurationFeeBoundWei: configFeeBound,
    configurationFeeBoundBnb: formatEther(configFeeBound),
    deliveryAmountWei,
    deliveryAmountBnb: formatEther(deliveryAmountWei),
    plannedCumulativeBoundWei: plannedTotal,
    plannedCumulativeBoundBnb: formatEther(plannedTotal),
    cumulativeLimitWei: cumulativeBnbLimitWei,
    arbitrum,
  };
}

async function deploy({ broadcast }) {
  const estimate = await estimateDeployment();
  if (!broadcast) return { action: 'deploy', status: 'ESTIMATE_ONLY', ...estimate };
  if (estimate.balanceWei < estimate.estimatedDeploymentFeeWei) throw new Error(`deployer cannot cover deployment: ${serialize(estimate)}`);
  const hash = await walletClient.sendTransaction({ account: deployer, data: constructorData(), gas: estimate.estimatedDeploymentGas });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== 'success' || !receipt.contractAddress) throw new Error(`deployment failed: ${serialize({ hash, status: receipt.status })}`);
  const code = await publicClient.getBytecode({ address: receipt.contractAddress });
  if (!code || code === '0x') throw new Error('deployed receiver has empty bytecode');
  return {
    action: 'deploy',
    status: 'BROADCASTED_ONCE',
    hash,
    receiver: receipt.contractAddress,
    predictedReceiver: estimate.predictedReceiver,
    gasUsed: receipt.gasUsed,
    effectiveGasPrice: receipt.effectiveGasPrice,
    feeWei: feeOf(receipt),
    feeBnb: formatEther(feeOf(receipt)),
    runtimeBytecodeBytes: (code.length - 2) / 2,
    arbitrum: estimate.arbitrum,
  };
}

async function configurationEstimate(receiver) {
  const [owner, actualEndpoint, currentPeer, currentOptions, balance, gasPrice, arbitrum] = await Promise.all([
    publicClient.readContract({ address: receiver, abi: receiverAbi, functionName: 'owner' }),
    publicClient.readContract({ address: receiver, abi: receiverAbi, functionName: 'endpoint' }),
    publicClient.readContract({ address: receiver, abi: receiverAbi, functionName: 'peers', args: [sourceEid] }),
    publicClient.readContract({ address: receiver, abi: receiverAbi, functionName: 'enforcedOptions', args: [bnbEid, 1] }),
    publicClient.getBalance({ address: deployer.address }),
    publicClient.getGasPrice(),
    readArbitrumBaseline(),
  ]);
  if (owner.toLowerCase() !== deployer.address.toLowerCase()) throw new Error(`receiver owner mismatch: ${owner}`);
  if (actualEndpoint.toLowerCase() !== endpoint.toLowerCase()) throw new Error(`receiver endpoint mismatch: ${actualEndpoint}`);
  const peerEstimate = currentPeer.toLowerCase() === stellarPeer.toLowerCase()
    ? { skipped: true, gas: 0n, feeWei: 0n }
    : { skipped: false, gas: await publicClient.estimateContractGas({ address: receiver, abi: receiverAbi, functionName: 'setPeer', args: [sourceEid, stellarPeer], account: deployer }) };
  const optionsEstimate = currentOptions.toLowerCase() === enforcedOptions.toLowerCase()
    ? { skipped: true, gas: 0n, feeWei: 0n }
    : { skipped: false, gas: await publicClient.estimateContractGas({ address: receiver, abi: receiverAbi, functionName: 'setEnforcedOptions', args: [[{ eid: bnbEid, msgType: 1, options: enforcedOptions }]], account: deployer }) };
  const peerFee = peerEstimate.gas * gasPrice;
  const optionsFee = optionsEstimate.gas * gasPrice;
  const total = peerFee + optionsFee;
  if (total + deliveryAmountWei > cumulativeBnbLimitWei) throw new Error(`configuration plus delivery exceeds BNB limit: ${serialize({ total, deliveryAmountWei, cumulativeBnbLimitWei })}`);
  return {
    receiver,
    owner,
    endpoint: actualEndpoint,
    currentPeer,
    currentOptions,
    balanceWei: balance,
    gasPriceWei: gasPrice,
    peerEstimate: { ...peerEstimate, feeWei: peerFee, feeBnb: formatEther(peerFee) },
    optionsEstimate: { ...optionsEstimate, feeWei: optionsFee, feeBnb: formatEther(optionsFee) },
    configurationFeeWei: total,
    configurationFeeBnb: formatEther(total),
    deliveryAmountWei,
    deliveryAmountBnb: formatEther(deliveryAmountWei),
    configurationPlusDeliveryWei: total + deliveryAmountWei,
    configurationPlusDeliveryBnb: formatEther(total + deliveryAmountWei),
    arbitrum,
  };
}

async function configure({ receiver, broadcast }) {
  const estimate = await configurationEstimate(receiver);
  if (!broadcast) return { action: 'config', status: 'ESTIMATE_ONLY', ...estimate };
  if (estimate.balanceWei < estimate.configurationFeeWei) throw new Error(`deployer cannot cover configuration: ${serialize(estimate)}`);
  const results = {};
  if (!estimate.peerEstimate.skipped) {
    const hash = await walletClient.writeContract({ address: receiver, abi: receiverAbi, functionName: 'setPeer', args: [sourceEid, stellarPeer] });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== 'success') throw new Error(`setPeer failed: ${hash}`);
    results.setPeer = { hash, gasUsed: receipt.gasUsed, feeWei: feeOf(receipt), feeBnb: formatEther(feeOf(receipt)) };
  } else results.setPeer = { skipped: true };
  if (!estimate.optionsEstimate.skipped) {
    const hash = await walletClient.writeContract({ address: receiver, abi: receiverAbi, functionName: 'setEnforcedOptions', args: [[{ eid: bnbEid, msgType: 1, options: enforcedOptions }]] });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== 'success') throw new Error(`setEnforcedOptions failed: ${hash}`);
    results.setEnforcedOptions = { hash, gasUsed: receipt.gasUsed, feeWei: feeOf(receipt), feeBnb: formatEther(feeOf(receipt)) };
  } else results.setEnforcedOptions = { skipped: true };
  const readback = await configurationEstimate(receiver);
  return { action: 'config', status: 'BROADCASTED_ONCE', results, readback };
}

const [action, value] = process.argv.slice(2);
const broadcast = process.argv.includes('--broadcast');
try {
  if (action === 'estimate') console.log(serialize(await estimateDeployment()));
  else if (action === 'deploy') console.log(serialize(await deploy({ broadcast })));
  else if (action === 'config') console.log(serialize(await configure({ receiver: value, broadcast })));
  else throw new Error('usage: estimate | deploy [--broadcast] | config <receiver> [--broadcast]');
} catch (error) {
  console.error(serialize({ status: 'NOT_BROADCASTED_OR_FAILED', message: error.message }));
  process.exitCode = 1;
}
