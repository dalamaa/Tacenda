#!/usr/bin/env node

// LayerZero V2 Type-3 Executor native-drop option:
//   0003 | worker=01 | size | type=02 | amount:u128 | receiver:bytes32
// The deployed Stellar OApp adds its enforced lzReceive option in
// combine_options, so callers must not add a second lzReceive option here.
// Native-drop option size is 1 + 16 + 32 = 49 bytes (0x31).

const args = new Map();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i], process.argv[i + 1]);

const amount = BigInt(args.get('--amount-wei') ?? '0');
const receiver = (args.get('--receiver') ?? '').replace(/^0x/, '');

if (amount <= 0n) throw new Error('--amount-wei must be positive');
if (!/^[0-9a-fA-F]{40}$/.test(receiver)) throw new Error('--receiver must be a 20-byte EVM address');

const be = (value, bytes) => {
  if (value < 0n || value >= (1n << BigInt(bytes * 8))) throw new Error(`value does not fit in ${bytes} bytes`);
  return value.toString(16).padStart(bytes * 2, '0');
};

const receiver32 = '0'.repeat(24) + receiver.toLowerCase();
const options = [
  '0003',
  '01', '0031', '02', be(amount, 16), receiver32,
].join('');

console.log(`0x${options}`);
