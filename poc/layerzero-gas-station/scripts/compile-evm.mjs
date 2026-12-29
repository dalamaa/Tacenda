import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import solc from 'solc';

const root = resolve(import.meta.dirname, '..');
const sourceDir = resolve(root, 'contracts/evm/src');
const outputDir = resolve(root, 'contracts/evm/artifacts');
mkdirSync(outputDir, { recursive: true });

const sources = {};
for (const file of readdirSync(sourceDir).filter((name) => name.endsWith('.sol'))) {
  sources[file] = { content: readFileSync(resolve(sourceDir, file), 'utf8') };
}

function findImports(importPath) {
  const candidate = resolve(root, 'node_modules', importPath);
  return existsSync(candidate)
    ? { contents: readFileSync(candidate, 'utf8') }
    : { error: `import not found: ${importPath}` };
}

const input = {
  language: 'Solidity',
  sources,
  settings: {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: 'paris',
    metadata: { bytecodeHash: 'none' },
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));
let failed = false;
for (const error of output.errors ?? []) {
  if (error.severity === 'error') failed = true;
  console.log(error.formattedMessage);
}
if (failed || !output.contracts) process.exit(1);

for (const [file, contracts] of Object.entries(output.contracts)) {
  if (!sources[file]) continue;
  for (const [name, contract] of Object.entries(contracts)) {
    const source = sources[file].content;
    const artifact = {
      contractName: name,
      sourceName: file,
      compiler: `solc ${solc.version()}`,
      sourceSha256: createHash('sha256').update(source).digest('hex'),
      abi: contract.abi,
      bytecode: `0x${contract.evm.bytecode.object}`,
    };
    const path = resolve(outputDir, `${name}.json`);
    writeFileSync(path, `${JSON.stringify(artifact, null, 2)}\n`);
    console.log(`${name}: ${contract.evm.bytecode.object.length / 2} bytes -> ${path}`);
  }
}
