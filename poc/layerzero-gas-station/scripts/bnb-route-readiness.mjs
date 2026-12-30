#!/usr/bin/env node

/**
 * Read-only BNB Chain Testnet readiness probe.
 *
 * This intentionally has no wallet, private-key, signer, or broadcast path.
 * It checks the public LayerZero defaults and estimates only the compiled
 * receiver creation transaction. A successful result is protocol/deployment
 * readiness evidence, not a configured or executed Tacenda route.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  createPublicClient,
  encodeDeployData,
  encodeFunctionData,
  formatEther,
  http,
} from '../../../frontend/node_modules/viem/_esm/index.js';

const root = resolve(import.meta.dirname, '..');
const rpcUrl = 'https://bsc-testnet-dataseed.bnbchain.org';
const endpoint = '0x6edce65403992e310a62460808c4b910d972f10f';
const executor = '0x31894b190a8babd9a067ce59fde0bfcfd2b18470';
const receiveUln302 = '0x188d4bbced671a7aa2b5055937f79510a32e9683';
const sendUln302 = '0x55f16c442907e86d764afdc2a07c2de3bdac8bb7';
const bnbEid = 40102;
const stellarEid = 40600;
const readOnlyOwner = '0x0000000000000000000000000000000000000001';
const zeroAddress = '0x0000000000000000000000000000000000000000';
const nativeEstimateRecipient = '0x0000000000000000000000000000000000000002';
const wbnbTestnet = '0xae13d989dac2f0debff460ac112a837c89baa7cd';
// Public holder observed in recent WBNB Testnet Transfer logs. This address is
// used only as the `from` account for eth_estimateGas; no key or transaction is
// associated with it.
const wbnbEstimateHolder = '0x85ecdcdd01ebe0bfd0aba74b81ca6d7f4a53582b';

const endpointAbi = [
  { type: 'function', name: 'eid', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint32' }] },
  { type: 'function', name: 'isSupportedEid', stateMutability: 'view', inputs: [{ type: 'uint32' }], outputs: [{ type: 'bool' }] },
  { type: 'function', name: 'defaultReceiveLibrary', stateMutability: 'view', inputs: [{ type: 'uint32' }], outputs: [{ type: 'address' }] },
  { type: 'function', name: 'defaultSendLibrary', stateMutability: 'view', inputs: [{ type: 'uint32' }], outputs: [{ type: 'address' }] },
];

const executorAbi = [{
  type: 'function',
  name: 'dstConfig',
  stateMutability: 'view',
  inputs: [{ type: 'uint32' }],
  outputs: [
    { name: 'lzReceiveBaseGas', type: 'uint64' },
    { name: 'multiplierBps', type: 'uint16' },
    { name: 'floorMarginUSD', type: 'uint128' },
    { name: 'nativeCap', type: 'uint128' },
    { name: 'lzComposeBaseGas', type: 'uint64' },
  ],
}];

const ulnAbi = [{
  type: 'function',
  name: 'getUlnConfig',
  stateMutability: 'view',
  inputs: [{ name: '_oapp', type: 'address' }, { name: '_remoteEid', type: 'uint32' }],
  outputs: [{
    type: 'tuple',
    components: [
      { name: 'confirmations', type: 'uint64' },
      { name: 'requiredDVNCount', type: 'uint8' },
      { name: 'optionalDVNCount', type: 'uint8' },
      { name: 'optionalDVNThreshold', type: 'uint8' },
      { name: 'requiredDVNs', type: 'address[]' },
      { name: 'optionalDVNs', type: 'address[]' },
    ],
  }],
}];

const erc20Abi = [
  {
    type: 'function', name: 'transfer', stateMutability: 'nonpayable',
    inputs: [{ name: 'to', type: 'address' }, { name: 'amount', type: 'uint256' }],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'function', name: 'approve', stateMutability: 'nonpayable',
    inputs: [{ name: 'spender', type: 'address' }, { name: 'amount', type: 'uint256' }],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'function', name: 'balanceOf', stateMutability: 'view',
    inputs: [{ name: 'owner', type: 'address' }],
    outputs: [{ type: 'uint256' }],
  },
];

function serialize(value) {
  return JSON.stringify(value, (_, item) => typeof item === 'bigint' ? item.toString() : item, 2);
}

async function main() {
  const chain = {
    id: 97,
    name: 'BNB Smart Chain Testnet',
    nativeCurrency: { name: 'Testnet BNB', symbol: 'tBNB', decimals: 18 },
    rpcUrls: { default: { http: [rpcUrl] } },
  };
  const publicClient = createPublicClient({ chain, transport: http(rpcUrl) });
  const artifact = JSON.parse(readFileSync(resolve(root, 'contracts/evm/artifacts/GasStationReceiver.json'), 'utf8'));
  const creationData = encodeDeployData({
    abi: artifact.abi,
    bytecode: artifact.bytecode,
    args: [endpoint, readOnlyOwner],
  });

  const [chainId, endpointEid, supported, defaultReceive, defaultSend, dstConfig, receiveUln, sendUln, gasPrice, estimatedGas, nativeTransferGas, wbnbBalance, wbnbTransferGas, wbnbApprovalGas] = await Promise.all([
    publicClient.getChainId(),
    publicClient.readContract({ address: endpoint, abi: endpointAbi, functionName: 'eid' }),
    publicClient.readContract({ address: endpoint, abi: endpointAbi, functionName: 'isSupportedEid', args: [stellarEid] }),
    publicClient.readContract({ address: endpoint, abi: endpointAbi, functionName: 'defaultReceiveLibrary', args: [stellarEid] }),
    publicClient.readContract({ address: endpoint, abi: endpointAbi, functionName: 'defaultSendLibrary', args: [stellarEid] }),
    publicClient.readContract({ address: executor, abi: executorAbi, functionName: 'dstConfig', args: [bnbEid] }),
    publicClient.readContract({ address: receiveUln302, abi: ulnAbi, functionName: 'getUlnConfig', args: [zeroAddress, stellarEid] }),
    publicClient.readContract({ address: sendUln302, abi: ulnAbi, functionName: 'getUlnConfig', args: [zeroAddress, stellarEid] }),
    publicClient.getGasPrice(),
    publicClient.estimateGas({ account: readOnlyOwner, data: creationData }),
    // Native EOA transfer gas is independent of the amount. The zero-value
    // estimate avoids pretending this unfunded read-only account can pay.
    publicClient.estimateGas({ account: readOnlyOwner, to: nativeEstimateRecipient, value: 0n }),
    publicClient.readContract({ address: wbnbTestnet, abi: erc20Abi, functionName: 'balanceOf', args: [wbnbEstimateHolder] }),
    publicClient.estimateGas({
      account: wbnbEstimateHolder,
      to: wbnbTestnet,
      data: encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [nativeEstimateRecipient, 1n] }),
    }),
    publicClient.estimateGas({
      account: wbnbEstimateHolder,
      to: wbnbTestnet,
      data: encodeFunctionData({ abi: erc20Abi, functionName: 'approve', args: [nativeEstimateRecipient, 1n] }),
    }),
  ]);

  const estimatedDeploymentFee = estimatedGas * gasPrice;
  const [lzReceiveBaseGas, multiplierBps, floorMarginUSD, nativeCap, lzComposeBaseGas] = dstConfig;
  console.log(serialize({
    status: supported && defaultReceive !== zeroAddress && defaultSend !== zeroAddress ? 'PROTOCOL_READY_ONLY' : 'BLOCKED',
    route: { sourceEid: stellarEid, destinationEid: bnbEid, chainId, rpcUrl, endpoint },
    endpoint: { endpointEid, stellarEidSupported: supported, defaultReceive, defaultSend },
    executor: {
      address: executor,
      lzReceiveBaseGas,
      multiplierBps,
      floorMarginUSD,
      nativeCapWei: nativeCap,
      nativeCapBnb: formatEther(nativeCap),
      lzComposeBaseGas,
    },
    defaultUln: { receive: receiveUln, send: sendUln },
    receiverDeployment: {
      artifactBytecodeBytes: (artifact.bytecode.length - 2) / 2,
      creationDataBytes: (creationData.length - 2) / 2,
      estimatedGas,
      gasPriceWei: gasPrice,
      estimatedFeeWei: estimatedDeploymentFee,
      estimatedFeeBnb: formatEther(estimatedDeploymentFee),
      note: 'Read-only estimate only; it is not a funding or mainnet-economics guarantee.',
    },
    gasEstimates: {
      gasPriceWei: gasPrice,
      nativeTransfer: {
        gas: nativeTransferGas,
        feeWei: nativeTransferGas * gasPrice,
        feeBnb: formatEther(nativeTransferGas * gasPrice),
        note: 'Estimated as a zero-value EOA transfer; the 21,000 gas cost is amount-independent.',
      },
      representativeErc20: {
        token: wbnbTestnet,
        holderUsedForEstimate: wbnbEstimateHolder,
        holderTokenBalanceWei: wbnbBalance,
        transferGas: wbnbTransferGas,
        transferFeeWei: wbnbTransferGas * gasPrice,
        transferFeeBnb: formatEther(wbnbTransferGas * gasPrice),
        approvalGas: wbnbApprovalGas,
        approvalFeeWei: wbnbApprovalGas * gasPrice,
        approvalFeeBnb: formatEther(wbnbApprovalGas * gasPrice),
        note: 'Read-only estimates against the BSC Testnet WBNB contract; the holder is not a Tacenda wallet.',
      },
    },
    refillPresets: {
      emergencyWei: 5_000_000_000_000n,
      emergencyBnb: '0.000005',
      smallReserveWei: 10_000_000_000_000n,
      smallReserveBnb: '0.00001',
      largerRefillWei: 20_000_000_000_000n,
      largerRefillBnb: '0.00002',
      basis: 'BNB Testnet estimates with a safety buffer; these are Testnet presets, not mainnet prices.',
    },
    tacendaState: {
      receiverDeployed: false,
      stellarPeerConfigured: false,
      exactOnceDeliveryVerified: false,
      broadcast: false,
    },
  }));
}

main().catch((error) => {
  console.error(serialize({ status: 'READ_ONLY_PROBE_FAILED', message: error.message }));
  process.exitCode = 2;
});
