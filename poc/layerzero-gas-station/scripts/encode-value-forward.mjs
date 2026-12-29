#!/usr/bin/env node

// Encodes the non-nativeDrop value-forwarding path:
//   message = abi.encode(address recipient, uint256 amountWei)
//   caller option = Type-3 lzReceive(gas=0, value=amountWei)
// The deployed source OApp combines this caller option with its enforced
// lzReceive gas option; no nativeDrop instruction is present.

const args = new Map();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i], process.argv[i + 1]);

const amount = BigInt(args.get('--amount-wei') ?? '0');
const recipient = (args.get('--recipient') ?? '').replace(/^0x/, '').toLowerCase();
if (amount <= 0n) throw new Error('--amount-wei must be positive');
if (!/^[0-9a-f]{40}$/.test(recipient)) throw new Error('--recipient must be a 20-byte EVM address');

const be = (value, bytes) => {
  if (value < 0n || value >= (1n << BigInt(bytes * 8))) throw new Error(`value does not fit in ${bytes} bytes`);
  return value.toString(16).padStart(bytes * 2, '0');
};

const message = `0x${'0'.repeat(24)}${recipient}${be(amount, 32)}`;
const options = `0x000301002101${be(0n, 16)}${be(amount, 16)}`;
console.log(JSON.stringify({ message, options }, null, 2));
