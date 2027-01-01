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

Automated tests verify source behavior and controlled fixtures. They do not prove that the current public deployment can connect to a wallet, access a browser-local Vault, or complete an unrecorded financial journey. Historical Fragmented Private #1 includes one reconciled live Ethereum Sepolia customer execution; that does not claim a current public-browser replay. The current Receive #1 chain evidence is independently reconciled through Stellar arrival; shielding into the recipient Vault remains pending.
