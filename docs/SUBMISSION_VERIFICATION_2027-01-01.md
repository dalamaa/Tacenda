# Tacenda submission verification snapshot

Date: 2027-01-01. Scope: non-financial repository checks only. No wallet signature, transaction broadcast, browser-storage reset, identity replacement, deployment or contract mutation was performed.

## Current command results

| Check | Result | Boundary |
| --- | --- | --- |
| `node --test scripts/*.test.mjs` | **165 passed / 167 total; 2 failed** | `gas-station-live-envelope-regression.test.mjs` could not resolve `soroban-testnet.stellar.org` (`ENOTFOUND`); `spp-storage-browser-regression.test.mjs` could not bind `127.0.0.1` (`EPERM`) in this managed environment. The failures are execution-environment boundaries, not reclassified as source passes. |
| Focused current CCTP/Receive/provider tests | **34/34 passed** | Covers authenticated wrapped CCTP receipt verification, request binding, duplicate/replay guards and current Receive request/balance behavior. |
| `npm exec tsc -- --noEmit --incremental false --pretty false` | **PASS** | Current TypeScript source type-checks. |
| `git diff --check` | **PASS** | Documentation and the preserved worktree have no whitespace errors. |
| Production build | **Latest prior recorded PASS** | The latest application checkpoint recorded `npm run build` passing with the existing Freighter deprecation warning. This documentation pass did not rerun the build while another session had active source edits. |
| HTTP deployment check | **Previously recorded PASS** | The public Vercel alias and `/receive-test` returned HTTP 200 in the read-only deployment check. HTTP reachability is not rendered browser or wallet verification. |

## Evidence boundary

The totals above are intentionally scoped: the full bundle and focused suites
are different commands and checkpoints. Earlier records such as `162/162` and
`31/31` remain historical results; they are not contradictory to the later
`34/34` focused run or the later `165/167` full snapshot. The latter is the
published full-suite result for this snapshot and retains both environment
failures rather than relabeling them as passes.

Automated tests verify source behavior and controlled fixtures. They do not prove that the current public deployment can connect to a wallet, access a browser-local Vault, or complete an unrecorded financial journey. Historical Fragmented Private #1 includes one reconciled live Ethereum Sepolia customer execution; that does not claim a current public-browser replay. Receive #1 now has one independently reconciled complete local/Testnet checkout-to-Vault acceptance in the preserved browser profile; it used the safe Vault-first unlock sequence and is documented separately from public-deployment availability. The direct Receive inline unlock's signer-discovery inconsistency remains a UX finding, not an unverified shielding stage.

## Receive #1 live acceptance addendum

The preserved request `receive-909d3dff-f5a7-41d4-80a9-bfc4f3f3f680` is saved as
`complete` with the Base burn, Stellar arrival and SPP shielding hashes. The
shielding transaction succeeded from the independent receiving G, encoded
`0.0499000 USDC` as its SPP `public_amount` after the `0.0001000 USDC` pool fee,
and left the receiving G's public USDC balance at zero. This is a verified
customer acceptance, not a new test run or a claim about the public Vercel
wallet-connected deployment. See [`RECEIVE_1_ACCEPTANCE_2027-01-01.md`](RECEIVE_1_ACCEPTANCE_2027-01-01.md).
