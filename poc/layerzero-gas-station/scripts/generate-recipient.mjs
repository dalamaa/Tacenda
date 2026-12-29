#!/usr/bin/env node

import { chmodSync, existsSync, mkdirSync, openSync, closeSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generatePrivateKey, privateKeyToAccount } from '../../../frontend/node_modules/viem/_esm/accounts/index.js';

const root = resolve(import.meta.dirname, '..');
const walletDir = resolve(root, '.wallet');
const walletFile = process.argv[2] ?? 'custom-oapp-recipient.json';
if (!/^[a-z0-9-]+\.json$/.test(walletFile)) throw new Error('wallet filename must be a simple ignored JSON filename');
const walletPath = resolve(walletDir, walletFile);

if (existsSync(walletPath)) {
  throw new Error(`recipient key already exists at ${walletPath}; refusing to overwrite it`);
}

mkdirSync(walletDir, { recursive: true, mode: 0o700 });
chmodSync(walletDir, 0o700);
const privateKey = generatePrivateKey();
const account = privateKeyToAccount(privateKey);
const fd = openSync(walletPath, 'wx', 0o600);
try {
  writeFileSync(fd, `${JSON.stringify({ address: account.address, privateKey })}\n`, { encoding: 'utf8' });
} finally {
  closeSync(fd);
}
chmodSync(walletPath, 0o600);
console.log(account.address);
