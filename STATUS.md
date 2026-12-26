# Tacenda project status

Checkpoint date: 2026-12-26
Branch: `main`
Base HEAD: current local Git checkpoint
Hackathon deadline: 2026-12-29
Network/budget: Testnet only / $0

## Working tree

The working tree contains the Milestone 1B frontend integration, the cross-chain route foundation, its browser proving assets, `TESTING.md`, and these status updates. Existing changes in `AGENTS.md` and `rules.md`, plus the pre-existing deletion of `frontend/README.md`, are preserved. The deployed official foundation was reused without rebuilding or redeploying. The browser evidence below is user-observed and independently checked with read-only Testnet queries.

## Current authorized task

The user authorized a product-scope correction and end-to-end implementation pass. Tacenda is now documented and implemented as a three-pillar cross-chain privacy application: Receive Privately, Pay Privately and Prove When Needed, with Stellar confidential settlement at the core. Base Sepolia and Arbitrum Sepolia are the current CCTP route candidates; Solana is conditional on a verified exact route; BNB, Tron and USDT remain unsupported. Push, deployment, new transactions and identity replacement remain out of scope.

## External-wallet onboarding checkpoint

Status: **BLOCKED AT THE SMART-ACCOUNT AUTHORIZATION BOUNDARY — safety corrections implemented**.

The reported `19995.39 XLM` was not Michael's EVM-wallet balance. `frontend/src/app/api/portfolio/route.ts` was
falling back to the shared `DEPLOYER_SPONSOR_ADDRESS` whenever an EVM address was present, then returning that
Stellar account's native XLM in the connected-assets list. The fallback is removed: Stellar discovery now runs only
when the caller supplies an explicit Stellar `G...` address. An EVM-only session therefore cannot display sponsor or
unrelated Stellar assets.

The active contract link and local public contract configuration now point to the deployed OpenZeppelin Confidential
USDC token `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW`, not the retired custom `private_shield`
contract. The retired contract remains referenced only by fail-closed historical code and evidence; it is not the
active Vault or Pay target.

### Compatibility trace

**REAL AND VERIFIED from source plus official documentation:** the deployed Confidential Token accepts a Stellar
`Address` and the official wallet-integration specification describes raw 32-byte signer roots for a smart-account or
other contract address. **HISTORICAL PRE-ADAPTER CHECKPOINT:** the browser runtime was then only the pinned
`stellar-confidential-token-sdk` `ChainClient`. Its `Signer` contract is a G-address source signer, `ChainClient.invoke`
loads that G-account as the transaction source, and `confidentialWallet.ts` delegates signing to Freighter. It has no
adapter for a passkey smart account's C-address authorization entry or `executeAndSubmit` flow; the follow-up section
below records the adapter now implemented.

The official `stellar/smart-account-kit` can create/connect a per-user Soroban smart account and sign contract calls
with WebAuthn. The follow-up integration now configures it, but still needs the exact C address admitted to the current
allowlist before live confidential-token use. A genuine integration still needs the official account WASM and WebAuthn verifier configuration, a per-user C-address deployment, allowlist admission to the current
Confidential USDC deployment, an account-scoped proof/opening record under that C-address, and a configured relayer if
fees are to be sponsored. The current legacy relayer endpoints are HTTP 410 and cannot be reused. No passkey ceremony,
account deployment, allowlist transaction, CCTP transaction or sponsor-funded principal was performed here.

The CCTP direction is not interchangeable with the external EVM wallet: inbound CCTP can target a Stellar contract
recipient through Circle's forwarder, and the adapted runtime can route the separate confidential deposit through the
passkey C account. Outbound CCTP likewise requires the adapted smart-account-authorized call to the Stellar
TokenMessengerMinter; it cannot be authorized by an OKX EVM address. Both C-account CCTP paths remain live-unverified
and are still gated by the deployed Confidential Token allowlist for vault use.

Passkey smart-account persistence is also a different layer from the current encrypted confidential-root persistence.
The Smart Account Kit stores a passkey session/credential and derives a deterministic contract address from its
credential/deployer configuration; the Confidential Token still needs its own root/openings bound to that C-address.
Neither layer makes the EVM funding wallet unlinkable. The EVM burn, CCTP recipient, Stellar contract activity,
timing and amount can form direct or deterministic links. The intended long-lived private-payment infrastructure and
an optional one-time outbound payment account must remain separate: a disposable account does not replace persistent
vault recovery or prove unlinkability.

At the pre-adapter checkpoint, the smallest genuine alternative was an explicit Stellar Freighter G-account signer for the
Confidential Token, while OKX/MetaMask remains an external funding source. The UI now says that distinction plainly,
routes `Set up private payments` to Vault, and never treats an EVM connection as a passkey unlock. Adaptive
Dust-Sweep priority/utilization controls were restored with browser persistence and optional five-point increases;
they are planner-only and remain unverified on a live route.

## Smart-account authorization follow-up

Status: **IMPLEMENTED — deployment fix verified read-only; browser deployment observed; stopped at administrator admission**.

The official `smart-account-kit@0.11.1` is configured for Stellar Testnet with account WASM hash
`c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1`, WebAuthn verifier
`CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F`, IndexedDB credential/session storage and the local
`/api/relayer/smart-account` fee-only endpoint. Account deployment and smart-account calls use the kit's
`createWallet`, `connectWallet` and `executeAndSubmit` flows. The relayer accepts only the published account WASM
deployment and configured Confidential Token/CCTP methods; it pays fees only and never accepts payment principal.

### Passkey deployment failure trace and correction

The reported line 72 was only the adapter unwrapping the official kit's `TransactionFailure`. In
`smart-account-kit@0.11.1`, `createWallet()` saves the WebAuthn credential as `pending`, builds and simulates one
`CreateContractV2` operation, and `submitDeploymentTx()` catches relayer/RPC failures and returns the typed failure.
Therefore the Apple Passwords credential had already been created locally before this error was displayed. The
reported message did not include a transaction hash, so it does not prove whether the sponsored deployment reached
Testnet; the corrected UI now includes any hash returned before a failure and preserves the kit's pending record.

The failing boundary was the fee-only relayer route: the browser kit and generated account binding use Stellar SDK 17,
while the route was decoding and preparing the kit's host-function payload with Tacenda's SDK 14 copy. The route now
uses the kit's SDK 17 XDR class for decoding, simulation, signing and submission. The separate confidential SDK 14 →
SDK 17 `ScVal` conversion remains in `SmartAccountChainClient`; it is not bypassed. A read-only Testnet reproduction
with a synthetic credential built the configured WASM/verifier deployment with one authorization entry and prepared
the sponsored transaction successfully. Michael's browser has since returned a deployed C address, but its complete
address and creation hash remain in the official browser deployment record; no allowlist change or confidential
registration transaction was sent by this pass.

The original downstream `Cannot read properties of undefined (reading '0')` was not caused by a missing array in the
adapter's line 72. The supplied browser error omitted the relayer stage and transaction hash, so the exact internal
RPC response array cannot be named without the original browser network response. The corrected relayer reports the
stage (`XDR decoding`, sponsor lookup, simulation or submission), and the adapter reports a returned Testnet hash;
this makes any remaining failure attributable on the next manual attempt without guessing or hiding it.

Retries are now safe: a stored `pending` or `failed` credential is checked for on-chain occupancy and redeployed
through `kit.credentials.deploy()`; an `occupied` or ambiguous record blocks setup instead of creating another
credential. The Vault onboarding panel has a direct **Set up Passkey Smart Account** action, catches the rejected
promise, and preserves the existing OKX/EVM funding session. No merchant address is involved in setup.

`SmartAccountChainClient` is the minimum adapter for the pinned confidential SDK. Reads and StateEngine recovery stay
on the SDK 14 `ChainClient`; only `invoke` crosses into the official kit. Each SDK 14 `ScVal` is re-decoded by the
kit's SDK 17 XDR class before generated smart-account argument serialization. A targeted regression test reproduces
the foreign-class failure with the unconverted value and passes the converted value through the actual binding.
This covers register, deposit, merge, confidential transfer, withdrawal and the CCTP calls using the same boundary.

Compatibility remains conditional, not a live success claim. OpenZeppelin confidential operations accept a Soroban
`Address` and require authorization, so a C address can be a principal in principle. This deployed token also has a
separate allowlist: a new C address cannot register or hold USDC until the token administrator adds that exact C
address. The browser has now returned Michael's deployed C address and retained its official deployment record. The
remaining gate is server-side admission of that exact address; see the admission section below. No allowlist or
sponsor-funded transaction was performed by this pass.

## Confidential-token smart-account admission

Status: **IMPLEMENTED BUT UNVERIFIED — BLOCKED ON THE EXISTING ADMIN SECRET**.

The deployed policy was inspected read-only on Stellar Testnet. Its allowlist is
`CAYQKHJ2PP37Z6ADSD27I7O2Q2GACC2SCU6BPVFHVF76VIJTZLPCDACS`; `get_admin` returns
`GC3GCHLDLAJHUDWYCVSEDSE4TCJT5T626FLOZUMF72NTVZ2MZFS4FB4B`, and that address currently holds the `manager` role.
The previously verified Alice admission transaction
`33064fc7a8a7409e096b41fd6c52a2b963720c9226bf5fb7ec2bc4f0d4009eeb` was publicly sourced by that administrator at
ledger `6450776`. The configured fee-only sponsor
`GAWZL6MADX4BTFFKXDXTCWQTYBG2KQS5PCJBU36SNX6V74QHLFUW77D5` does not hold `manager` and is not used for admission.

`frontend/src/app/api/relayer/confidential-admission/route.ts` is a fixed server-side admission endpoint. It accepts
only the complete C address and the official kit's stored creation transaction hash; it verifies a successful
`CreateContractV2`, the accepted smart-account WASM and live contract instance, checks `allowed(C)`, validates that
the configured `STELLAR_CONFIDENTIAL_ADMIN_SECRET` (or compatibility alias `STELLAR_ALLOWLIST_MANAGER_SECRET`)
matches the on-chain admin and manager role, simulates and submits only `allow(C, manager)`, and reads `allowed(C)`
after finalization. A per-address in-flight guard plus the on-chain preflight makes retries idempotent within the
server process. The fee sponsor is deliberately not a fallback, and no secret, passkey credential, WebAuthn public key
or confidential root crosses the browser boundary.

The browser now recovers the complete C address and creation hash from `smart-account-kit`'s IndexedDB deployment
record and invokes admission automatically from **Create & register** before confidential registration. The Vault's
advanced deployment evidence shows the full public C address, creation transaction and ledger. Freighter users keep
their existing path unchanged. The exact Michael C address and deployment hash were not available outside his browser
record in this worktree, so no address or transaction hash is invented here; the browser record is the authoritative
recovery source.

No admission transaction was submitted in this pass because the existing manager secret is not configured on the
server. `STELLAR_SPONSOR_SECRET` is present only for fee sponsorship and cannot authorize this operation. Once the
existing administrator secret is configured server-side, the next browser action is to use Michael's already connected
passkey session, open Vault, click **Create & register**, and approve the manual passkey authorization for confidential
identity registration. Do not create another credential.

Privacy finding: passkey control does not provide unlinkability. The primary EVM funding address, CCTP burn, Stellar C
recipient, public contract activity, timing and amounts remain correlatable. The smallest supported correction is
operational separation: use a separately funded external EVM address for CCTP source burns rather than Michael's
primary wallet. That separation has not been performed or represented as a cryptographic guarantee.

## Milestone 1B frontend integration

Status: **PARTIAL — browser sequence verified; deposit, persistence and remaining exit checks remain**.

The Vault tab now integrates the pinned OpenZeppelin v0.8.0 SDK through `frontend/src/lib/confidentialWallet.ts` and `frontend/src/components/ConfidentialWalletPanel.tsx`. It keeps confidential roots and state openings encrypted in browser local storage, generates and verifies proofs in the browser, requests public transaction signatures from Freighter, replays StateEngine events, reads the exact Circle USDC issuer and SAC backing balance, and exposes confirmed hashes/ledgers with explorer links.

The frontend defaults to Live Testnet mode. Sample balances remain simulator-only; fake wallet fallbacks and local live-mode deductions were removed. The legacy `/api/pay`, `/api/relayer/inbound` and `/api/relayer/outbound` routes return sanitized HTTP 410 responses, while `/api/relayer/smart-account` is the narrowly allowlisted fee-only passkey route and `/api/relayer/confidential-admission` is the fixed server-only allowlist manager route. The browser prover assets are served with COOP/COEP headers.

Alice and Bob independently recovered their original confidential identities in the browser. An incorrect passphrase was rejected and the correct passphrase unlocked the existing identity. The browser then completed an Alice → Bob confidential transfer, Bob's merge, Bob → Alice confidential transfer, Alice's merge and Alice's withdrawal. The transaction sequence and final balances were independently confirmed with read-only Horizon and Soroban RPC queries below. `TESTING.md` records the remaining manual evidence matrix: browser deposit, persistence/reload proof, targeted negative checks, repeatability and a browser network-panel check confirming simulator separation.

## Current scope-correction implementation

Status: **IMPLEMENTED BUT UNVERIFIED end to end**.

The Pay Privately surface now contains a real wallet-authorized execution path for Base Sepolia and Arbitrum Sepolia USDC: scan genuine discovered balances, quote Circle CCTP fees, plan smallest-fragment-first funding, approve and burn the exact source USDC, wait for Iris attestation, deliver to Stellar through the official `CctpForwarder`, deposit into the verified confidential vault, withdraw for settlement, and mint to a merchant EVM address. It never performs local live-mode deductions and fails closed when a quote, wallet, runtime, address, balance or receipt is missing. The route module has deterministic regression coverage, but no CCTP transaction was authorized or broadcast by this pass.

| Route / capability | Status | Current boundary |
| --- | --- | --- |
| Base Sepolia → Stellar confidential vault | IMPLEMENTED BUT UNVERIFIED | Requires a connected EVM wallet, native source gas, USDC, Iris attestation and Freighter vault authorization. |
| Arbitrum Sepolia → Stellar confidential vault | IMPLEMENTED BUT UNVERIFIED | Same user-authorized requirements as Base. |
| Stellar confidential vault → Base/Arbitrum merchant | IMPLEMENTED BUT UNVERIFIED | Requires a destination EVM wallet/merchant address and destination gas for `receiveMessage`; no sponsor principal. |
| Stellar-native Receive Privately invoice | UNSUPPORTED | Current `M...` preview is synthetic; no genuine `W...` muxed contract address or invoice deposit route is exposed. |
| Solana route | UNSUPPORTED IN TACENDA | Official support is conditional here until an exact Testnet contract/API path is executed and reconciled. |
| Passkey smart account | IMPLEMENTED BUT UNVERIFIED | Official kit adapter, Testnet deployment configuration, fee-only relayer and fixed server-side allowlist admission are wired; existing manager secret, manual passkey registration and live C-account authorization remain pending. |
| Prove When Needed | IMPLEMENTED BUT UNVERIFIED | Navigation and privacy boundary are present; transaction-specific selective disclosure is not yet wired. |

Official route constants were checked against Circle documentation: Base Sepolia domain `6`, Arbitrum Sepolia domain `3`, Stellar domain `27`; Stellar Testnet uses TokenMessengerMinter `CDNG7HXAPBWICI2E3AUBP3YZWZELJLYSB6F5CC7WLDTLTHVM74SLRTHP`, MessageTransmitter `CBJ6MTCKKZG73PMDZCJMSFRD7DQEMI4FKDH7CGDSV4W6FHCRBCQAVVJY` and `CctpForwarder` `CA66Q2WFBND6V4UEB7RD4SAXSVIWMD6RA4X3U32ELVFGXV5PJK4T4VSZ`. Stellar CCTP delivery and confidential deposit are separate state transitions in this implementation.

Privacy review: the complete graph includes source wallet funding, EVM burn, Iris attestation, Stellar arrival, confidential deposit/transfer/withdrawal, destination mint, smart-account deployment or funding, fee sponsorship, merchant settlement, timing, amount and invoice reuse. Direct address exposure and deterministic links remain public; timing and amount matching can create probabilistic links. Confidential balances are not an anonymity or universal unlinkability guarantee.

## Test 3 read-only reconciliation

Status: **REAL AND VERIFIED READ-ONLY; browser persistence is separate**.

Horizon and Soroban RPC were queried after the user-reported continuation. Alice's public USDC is `19.4200000`, Bob's is `0.1200000`, and the confidential token's backing SAC is `0.4600000` USDC at Soroban ledger `6454678`. Using the existing local recovery roots in memory only, the pinned StateEngine replayed both accounts through ledger `6454673` with registration and commitment consistency intact: Alice spendable `0.2800000`, receiving `0`, and Bob spendable `0.1800000`, receiving `0`. The total is conserved: `19.42 + 0.12 + 0.46 = 20.00` USDC.

| Test 3 operation | Transaction | Ledger | Fee |
| --- | --- | ---: | ---: |
| Alice deposit `0.1000000` USDC | `27afbbf86050bc4c6ce5625506398166417d51aea1ce62cdeea19fd7521b2329` | 6454183 | `0.0012852 XLM` |
| Alice merge | `9524967848f26428cd32a7958f3f80e510efb5a62a12dee76e05db2fd2b8007d` | 6454185 | `0.0006237 XLM` |
| Additional Alice merge observed in history | `e7fe744871861a632a6a9dba2d064f50408505e9b44b00947030e2c21db89688` | 6454190 | `0.0006143 XLM` |
| Alice → Bob confidential transfer `0.0500000` USDC | `40e56a31e21678b878207224753c9267b4baacbb954d39460a40c669b5cbbc1e` | 6454204 | `0.0105675 XLM` |
| Bob merge | `7914c9cedeef53d7ae80a9df271127c047888119c7d6bf091f2bb825a7173d6e` | 6454215 | `0.0006237 XLM` |
| Bob withdrawal `0.0200000` USDC | `15c54200de4708bc31e6a2d53223582c9228b513eab0ba005b205746e8e910df` | 6454221 | `0.0103394 XLM` |

## Milestone 1B targeted recovery investigation

Status: **TARGETED FIX IMPLEMENTED — manual browser verification remains outstanding**.

Read-only Stellar Testnet verification at latest ledger `6453070` established the following current state:

| Item | Alice | Bob / recipient2 |
| --- | ---: | ---: |
| Public Circle USDC | `19.5000000` | `0.1000000` |
| Confidential spendable balance | `0.3000000` (`3,000,000` units) | `0.1000000` (`1,000,000` units) |
| Confidential receiving balance | `0.0000000` | `0.0000000` |
| Registered key match | raw 32-byte root matches spending key and public viewing key | raw 32-byte root matches spending key and public viewing key |
| Allowlist / registration | yes / yes | yes / yes |
| StateEngine consistency | `ok: true` | `ok: true` |

The exact public asset is `USDC` issued by `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`; its Stellar Asset Contract is `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`. The confidential token is `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW`, and its underlying SAC balance is `0.4000000` USDC (`4,000,000` units).

The balance discrepancy was a documentation/unit-label error, not stale UI data or wrong-asset selection. USDC uses seven decimal places, so the original script's `5_000_000`, `2_000_000` and `1_000_000` values were `0.5000000`, `0.2000000` and `0.1000000` USDC. The chain and the evidence JSON therefore correctly show Alice `20.0000000 → 19.5000000`, Bob `0 → 0.1000000`, Alice confidential `0.3000000` and Bob confidential `0.1000000`. The prior prose claiming 5/2/1 whole USDC and public 15/1 was incorrect.

The recovery failure was a derivation mismatch. The original script used `deriveKeys(rawRootScalar, addressToField(token))`; the browser used `deriveSk(root, token, account)` and then derived keys. For both accounts, only the raw-scalar candidates match the registered on-chain public keys. The browser then reached `StateEngine.sync()` with incompatible keys and surfaced a generic `StateDivergedError` message.

The fix in `frontend/src/lib/confidentialWallet.ts` compares supported derivation candidates with the registered on-chain spending/viewing keys before event replay, preserves the matched legacy identity, postpones imported-root persistence until the match succeeds, and maps identity, contract/network, event-retrieval, event-recovery and local-storage failures to sanitized actionable errors. No transaction, registration or deployment was performed for this investigation.

The subsequent storage investigation found the exact local error. The frontend writer encoded bigint openings as strings ending in `n`, but its reader called `BigInt()` without removing that suffix; `BigInt("3000000n")` fails and was wrapped as `Local storage failure: saved confidential state is unreadable.` The encrypted state reader now accepts both that already-written format and the official SDK `0x...` format, while new writes use the SDK-compatible encoding. The known SDK legacy `ctd:state:<G-address>` namespace is migrated into encrypted storage after a successful save.

Import previously used the persistent state store during `StateEngine.sync()`, so an unreadable or passphrase-mismatched existing state could block event replay. Registered-account import now uses an in-memory staging store, performs the registered-key match and commitment-checked event recovery there, asks for explicit replacement confirmation only after recovery succeeds, and then commits the encrypted root/state pair. A failed recovery or cancelled confirmation does not intentionally overwrite the previous records; a local commit failure attempts to restore both records. This is covered by the confidential regression suite (10/10), but no browser session has been observed.

## Milestone 1B XDR serialization and balance retrieval fix

Status: **IMPLEMENTED — read-only Testnet verified; manual browser verification remains outstanding**.

The failing operation was the read-only backing SAC call in `readBackingUsdc()`:
`ChainClient.simulate(CONFIDENTIAL_USDC_SAC, "balance", [new Address(CONFIDENTIAL_TOKEN_ID).toScVal()])`.
The frontend directly depended on `@stellar/stellar-sdk@17.5.0`, while the pinned
`stellar-confidential-token-sdk` commit `aad17069714713bcb36fa376d0f2a87743e8e2a7` resolved its own nested
`@stellar/stellar-sdk@14.6.1`. The frontend `Address.toScVal()` therefore returned a `ScValAddress` instance
from SDK 17, and the SDK 14 `Contract.call()` serializer received an object from a different XDR class graph.
Reproducing that boundary produced the exact failure:
`XDR Write Error: AAAAEgAAAAGf5EsaDpIuq8M9H9tfCFNnVoadROURVZGfnAuyBUY6YA== has union name undefined, not ScVal`.
The address itself was valid; the incompatible constructor identity was the defect. Constructing the same
argument with the SDK 14 `Address` serialized successfully.

The smallest correction pins Tacenda's direct `@stellar/stellar-sdk` dependency to `14.6.1`, the official
SDK's resolved version, and regenerates the lockfile so both imports share one XDR class instance. The direct
balance call no longer suppresses the type with `as never`. The official SDK's `submitRegister`, `submitDeposit`,
`submitMerge`, `submitTransfer` and `submitWithdraw` builders were inspected: they construct address, amount and
payload arguments from their own SDK import, so dependency deduplication fixes the same class-boundary risk for
those operations without changing their transaction behavior. No transaction was built, signed or submitted for
this correction.

Previously, `refreshConfidentialRuntime()` awaited public Horizon and backing SAC reads with `Promise.all`.
The backing serialization rejection therefore rejected the whole refresh, leaving the panel snapshot unset and
making every metric display a dash even though StateEngine recovery had already produced verified confidential
balances. It now uses `Promise.allSettled`: public and backing fields are nullable, failed fields remain `—`, and
an actionable read-error message is shown. Verified spendable, receiving and ledger state are retained; no failed
read is converted to zero or a fabricated value.

Read-only Testnet verification after the correction, using the recovered Alice and Bob roots, returned:

| Item | Alice | Bob / recipient2 |
| --- | ---: | ---: |
| Public USDC | `19.5000000` | `0.1000000` |
| Confidential spendable USDC | `0.3000000` | `0.1000000` |
| Receiving USDC | `0.0000000` | `0.0000000` |
| Registered | yes | yes |
| StateEngine synced ledger | `6453070` | `6453070` |

The SAC backing balance read returned `0.4000000` USDC. Regression coverage now performs actual SDK
`Address` → `ScVal` → `Contract.call().toXDR()` serialization and checks that optional public/backing failures
do not discard verified recovered state. The later browser progress checkpoint records the remaining exit gates;
no milestone advancement is claimed.

## Milestone 1B browser progress checkpoint

Status: **PARTIAL — the reported browser sequence is verified on Testnet; Milestone 1B remains open**.

The following browser-observed operations were confirmed read-only through Horizon as successful Soroban
`invoke_host_function` transactions. The user-reported operation labels and amounts match the ordering of the
two holder histories; no transaction was generated by this checkpointing pass.

| Browser operation | Transaction | Ledger | Horizon fee |
| --- | --- | ---: | ---: |
| Alice confidential transfer to Bob, `0.1000000` USDC | `7781b7c439c22ede92c9716bc94455b6b8a7da15945f8bb789fa74c29c0e1982` | 6453232 | `0.0105661 XLM` |
| Bob merge of incoming balance | `0002fba23f11ef0369113e288b8163333762135982c82a6a73bf9881a7c87c1d` | 6453288 | `0.0006237 XLM` |
| Bob confidential transfer to Alice, `0.0500000` USDC | `13321702a814ff8effb703aec695d9b4e95f06e5c01031a1618f8ceeb93378da` | 6453315 | `0.0105677 XLM` |
| Alice merge of incoming balance | `b75cee6cb78eee1c2799914907a64ebddace014c872bde262030ddb81b4ff6b8` | 6453327 | `0.0006237 XLM` |
| Alice withdrawal to public balance, `0.0200000` USDC | `c4398e2c8e27e9d273af24c9350f340aca310eee2928a340658ec8af1cccb6b5` | 6453342 | `0.0103382 XLM` |

Post-sequence read-only reconciliation at ledger `6453500` returned:

| Item | Alice | Bob / recipient2 |
| --- | ---: | ---: |
| Public USDC | `19.5200000` | `0.1000000` |
| Confidential spendable USDC | `0.2300000` | `0.1500000` |
| Receiving USDC | `0.0000000` | `0.0000000` |
| Registered | yes | yes |
| Shared backing SAC | `0.3800000` | — |
| StateEngine synced ledger | `6453500` | `6453500` |

The browser recovery and incorrect-passphrase checks are **REAL AND VERIFIED** from the user's manual report;
the transaction success, fees, ordering and final balances are **REAL AND VERIFIED** from read-only Testnet
queries. Milestone 1B is not complete: browser deposit, persistence after reload/unlock, remaining targeted
negative checks, repeatability and simulator network-panel evidence remain pending.

The earlier UX list is now reflected in the corrected source: merge is above deposit/withdrawal, holdings are separated, amount inputs are separate, Pay Privately calls the wallet-authorized route foundation, and protocol details are collapsed. Remaining UX work is tracked in `TESTING.md`.

The seven relevant confidential events were independently read from Testnet: register Alice (`12a6d7d04afb80e0b880b131b9058b7eeae98f38bd0b7656251e03c1df75b7d8`, ledger `6451181`), register recipient2 (`dc401b27f062b538bddb99cd1cae45914791c969b03fb7032805071951a6b214`, `6451183`), deposit (`4b7b235fd68928b6f4cecd0b156429067e9314af54a2baee5df030f1b07163a0`, `6451185`, `5,000,000` units), Alice merge (`90ca5413c825a6f0b09215abcaacced2ac8125b505f5fef9952ef050d0bd9201`, `6451186`), transfer (`d2e62620bb050b2fd967a2fcc669e806fd2612a128e4ac3f0ced7f335f8783ab`, `6451188`, `2,000,000` units), recipient2 merge (`6ce71004b3ed9eb77975dfca2205ccbda46399ae96d9676aade1662b27afab88`, `6451189`) and withdrawal (`0d75df7ed9978b05dddef1c6c3f4c1246b62907439ada452dc9fcd6ed3f6c501`, `6451191`, `1,000,000` units). The faucet transaction remains `28d30898af246f443fa2355c3391c9f573c1ea6345879d722b79de56bf639a43`, ledger `6451047`.

## Last completed milestone

Commit `f440f8d` addressed the previously reported 79-character `STELLAR_SPONSOR_SECRET` failure. It added SDK configuration validation, sanitized stage errors, deterministic burner derivation, Horizon memo-based replay detection, partial-execution reporting and frontend deduction/duplicate guards.

The reported failure occurred at `Keypair.fromSecret(sponsorSecret)` before transaction submission. The invalid value was a 79-character environment value; the required value is a raw 56-character Stellar `S...` seed. The merchant address in that incident was valid. No transaction was associated with the failed attempt.

## Evidence and test results

### REAL AND VERIFIED

- `npm run test:pay` passed 5/5.
- `npm run test:confidential` passed 10/10, including bigint serialization compatibility, unreadable-state import staging, replacement confirmation, commit rollback, error classification, account isolation, actual SDK XDR serialization and isolated balance-read failure handling.
- `cd frontend && npx tsc --noEmit` passed after the storage recovery correction.
- `npm run build` passed. Next.js emitted the existing `@stellar/freighter-api` deprecation warning.
- `git diff --check` passed after the documentation edits.
- The reported browser sequence was confirmed read-only: five successful Soroban transactions at ledgers `6453232`, `6453288`, `6453315`, `6453327` and `6453342`; final StateEngine/Horizon/SAC reconciliation synced at ledger `6453500`.
- Milestone 0 environment repair: Homebrew `libgit2` 1.9.7_2 referenced missing `libllhttp.9.4.dylib`; reinstalling only `libgit2` upgraded that package to 1.9.8 and restored Cargo execution. No incompatible symlink was created.
- After the repair, `contracts/cargo test --offline` passed 4/4 custom contract tests and 0/0 doc tests.
- `frontend/src/app/api/pay/config.mjs` validates public keys, contract IDs, secret-seed format and sponsor-key matching without printing secret contents.
- The current `/api/pay` route is fail-closed in Milestone 1B and returns HTTP 410. The historical sponsor-funded XLM implementation remains unreachable for context only.
- Pre-existing Testnet smoke evidence, verified in the prior milestone as XLM only:
  - shield leg `8622ee853d3bf6274b03934d3c107478c60ff72940b63bfbdb14a281fba41f28`, ledger `6449629`;
  - burner leg `4ee550aaa962dee9d07776d95a043e64bf0a6f0f6d5d341a0b0289826574aa49`, ledger `6449630`.

### IMPLEMENTED BUT UNVERIFIED

- `contracts/src/lib.rs` contains custom Soroban invoice, vault, burner and view-key entry points.
- The custom contract has unit-test source and snapshots, but those tests were not run in this environment.
- `/api/portfolio` contains read-only multi-chain discovery and 30-second caching.
- `/api/pay` contains deterministic-burner and Horizon memo idempotency logic for the current XLM path.
- `SpendPrivatelyTab.tsx` contains a smallest-fragment-first allocation calculation.
- The repository includes a deployed-contract ID and SAC ID as reported artifacts; this audit did not independently re-query the network because the local environment could not resolve the public RPC host.
- OpenZeppelin `stellar-contracts` v0.8.0 source and examples were inspected at commit `ddc327eb92d63709436da3a8455f641c2d5476c5`.
- The official SDK source at commit `aad17069714713bcb36fa376d0f2a87743e8e2a7` compiled in an isolated temporary checkout. Its fast suite passed, and its real proving test generated and locally verified register, withdraw, transfer, set-spender and spender-transfer proofs against the pinned VKs.
- Horizon read-only verification confirmed the Testnet USDC issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`; Stellar CLI derivation confirmed SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
- The official v0.8.0 deployment guide is a build-and-deploy recipe; it does not publish reusable Testnet contract IDs. Tacenda has deployed its own official v0.8.0 verifier, auditor registry, factory, allowlist and confidential-token suite against the verified Circle USDC SAC. A third-party deployment candidate was not used because read-only Soroban checks did not establish that its advertised contracts existed on Testnet.

### SIMULATED

- `formatMuxedAddress()` and `generateEphemeralBurnerAddress()` generate strings without SDK construction/checksum validation. The generated M address was directly checked with the Stellar SDK and was invalid.
- Invoice creation is browser state, not a call to `create_muxed_invoice`.
- `verifyAuditorViewKey()` is a local SHA-256 equality check, not official auditor-key or selective-disclosure verification.
- `executePrivateCheckout()` sends source metadata and hashes to `/api/pay`; it does not transfer source-chain funds.
- `walletPersistence.ts` keeps sample balances simulator-only and rejects fake live-wallet fallbacks; confidential balances come from the browser SDK/Horizon refresh.
- The sample fragmented wallet uses fictional balances.
- `invokePrivateShieldSponsored()` has a ledger-anchored simulated-hash fallback after missing/failed sponsor execution.
- `/api/relayer/outbound` derives a fake external-chain hash for non-Stellar destinations.

### UNSUPPORTED

- A completed, browser-verified Milestone 1B evidence set. The wallet integration is implemented but awaits manual Freighter sequences.
- Muxed invoice receive, merchant checkout and cross-chain user-funded settlement evidence.
- Verified Base Sepolia or Arbitrum Sepolia source authorization, CCTP burns, attestations or destination settlement.
- Three independent CCTP route executions with complete Iris, forwarder and destination evidence.
- A browser-verified passkey/WebAuthn smart-account transaction; the adapter is implemented but its manual ceremony and C-address allowlist admission remain pending.
- A real passkey-controlled one-time burner and merchant USDC settlement.
- Post-settlement chain balance refresh and source-transfer reconciliation.
- Adaptive dust-sweep execution, source-chain reconciliation and cross-chain partial-failure recovery.

### UNKNOWN

- Independent current deployment state and source verification of the reported `private_shield` contract.
- Browser proof performance under a real Freighter session and the final manual UX evidence.
- The exact final UX and recovery policy for a multi-source partial failure.
- Whether the current CCTP delivery can be composed with a confidential deposit without a separate user-authorized transaction; the implementation currently treats them as separate operations.

## Technical findings

### Contract and privacy

The custom contract stores a readable `shielded_amount` and updates one `BytesN<32>` commitment. It does not use `stellar-confidential`, Pedersen commitments, the official verifier registry, auditor registry, Noir/UltraHonk proofs or client-side opening recovery. Its tests call `env.mock_all_auths()`, so they do not demonstrate real wallet authorization.

The official OpenZeppelin v0.8.0 stack is feasible on Testnet and wraps SEP-41 assets, including SAC-compatible assets, but requires deployment and a client SDK. It hides balances and transfer amounts inside the wrapper, not addresses, timing, operation types, deposits, withdrawals or all graph correlation. Official auditors are account-scoped; selective disclosure is a separate event/recipient/nonce-bound off-chain proof layer.

### Addressing

The current frontend’s synthetic `M...` string is not a valid Stellar muxed account. It is not a muxed contract address and is not linked to the Soroban invoice mapping. Official Stellar documentation distinguishes `M...` muxed accounts from the newer `W...` muxed contract address type. Any implementation milestone must choose the correct type and use the SDK’s constructor/validator.

### CCTP

Circle’s current docs list Base Sepolia (domain 6), Arbitrum Sepolia (domain 3) and Stellar (domain 27) for standard CCTP USDC transfers. The exact Base and Arbitrum Testnet USDC contracts and Stellar `TokenMessengerMinter`, `MessageTransmitter` and `CctpForwarder` IDs are documented in `README.md`. `frontend/src/lib/cctp.mjs` and `frontend/src/lib/cctp-runtime.ts` now construct and execute the route, but it remains unverified on-chain. A valid flow needs source wallet signatures, source gas, burn, finality, Iris attestation, Stellar forwarder delivery and then a separate confidential deposit/state update.

### Payment execution and accounting

The legacy `/api/pay` implementation validated a merchant and sent native XLM from the configured sponsor, but Milestone 1B no longer exports that path: the route returns HTTP 410 before reading a request body or constructing a transaction. The `sources` values in the old UI were never authorization or proof of movement.

The old `handleBurnerPaid()` LocalStorage deduction path is restricted to the explicit sample simulator. Live confidential operations update only after a confirmed SDK receipt and a fresh chain/state recovery; no source-chain transfer or merchant settlement is implied.

### Recovery environment

- Free space was `9.7G` before cleanup and `12G` after deleting the verified regenerable repository `target/` directory. It is currently approximately `12G`.
- The active toolchain is rustup `1.101.0-aarch64-apple-darwin` with Cargo, rustfmt, clippy and `wasm32v1-none`; a dependency-free `cdylib` compiled to a valid WebAssembly module.
- No Cargo cache, rustup data, wallets or user files were deleted. The official SDK source and proof artifacts were preserved; its dependencies were restored from the lockfile for the live client workflow.

### Milestone 1 Testnet deployment evidence

- Verifier: `CDS2JS5WCLUZYLRJR4XUWJIARQNPNQ5UIE42OBPB3OIXFP5TL5W2C7GW`; deploy tx `417d6caec35a00d96d3d124db3c9bc4b716c32f8045cf175a0c68b9c1801068a`.
- Auditor registry: `CCZ75CJFVDQQAYBJY63VD4WY7N64NRMLWNYR4XKE77IZL4FAYZIYE7AL`; deploy tx `b5162edfce51c6f85fefa914193d91fa44b958b086cafe320bb8e8a122270288`; random auditor-key registration tx `ed871d07d52661d7f23de89b5b10ee682099ce7524e76e67549098652edda0db`.
- Factory: `CAZSW224WXM7547CETUPVWGP4HYB44TLG5QEBOFQ7XNJALWPEUNYMBIC`; deploy tx `00f6a30296727138a96051a56435e45af8d711d08caf98a431d7459742cef02c`.
- Allowlist: `CAYQKHJ2PP37Z6ADSD27I7O2Q2GACC2SCU6BPVFHVF76VIJTZLPCDACS`.
- Confidential USDC token: `CCP6ISY2B2JC5K6DHUP5WXYIKNTVNBU5ITSRCVMRT6OAXMQFIY5GB6HW`; factory transaction `701f708dd700699738b6625023a3f38331011b09122b138de33f2486ba463a76`.
- Circle Testnet USDC SAC: `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
- Alice and recipient2 have real USDC trustlines. Alice’s trustline transaction is `2e15c218c5a1cbd569581fd5ec25ce9cc83a0693b672118d2ecb0929dccf6052` in ledger `6450782`; recipient2’s trustline was accepted in ledger `6450885`.
- Alice’s Circle faucet payment is confirmed as `20.0000000 USDC`, transaction `28d30898af246f443fa2355c3391c9f573c1ea6345879d722b79de56bf639a43`, ledger `6451047`, with the exact verified issuer. The original script moved `0.5000000` USDC into the confidential token and later withdrew `0.1000000` USDC from recipient2; the raw unit values, not the prose labels, are authoritative.
- The six verifier VK registrations succeeded on the existing verifier: register `2a849f6ab42bb7bb8a48878237df30e0ca9ff0d5712de64f9e3ebc94941b9118` (ledger `6451171`), withdraw `d8a178446c32a0142dd015f6fe84d1bba735490c6cdbf7176c2f0a0fe9d6b535` (`6451172`), transfer `9580ed83aac0747b8cb7403d6afef1e48a4a4c33ef5ffef6d25ee77c5dfa09e5` (`6451173`), spender transfer `d8dc3f8f0e7353d3d613b1074532869613f798eaf9edcf53416b5d1201608036` (`6451174`), set spender `74082fbaf6b4451b50d87aea4167f74ea4529d429d9f7ddbd090c63e795cb3d5` (`6451175`), and clawback `0a88a6bd1574dc3da52f3985daf65b95f2d23a1f2dae72896833afed4d7b44ef` (`6451176`).

### Live holder-flow evidence

- Alice registration: `12a6d7d04afb80e0b880b131b9058b7eeae98f38bd0b7656251e03c1df75b7d8` · ledger `6451181`.
- Recipient2 registration: `dc401b27f062b538bddb99cd1cae45914791c969b03fb7032805071951a6b214` · ledger `6451183`.
- Alice deposited `0.5000000` USDC: `4b7b235fd68928b6f4cecd0b156429067e9314af54a2baee5df030f1b07163a0` · ledger `6451185`; Alice merge: `90ca5413c825a6f0b09215abcaacced2ac8125b505f5fef9952ef050d0bd9201` · ledger `6451186`.
- Alice transferred `0.2000000` confidential USDC to recipient2: `d2e62620bb050b2fd967a2fcc669e806fd2612a128e4ac3f0ced7f335f8783ab` · ledger `6451188`; Alice’s recovered spendable balance was `0.3000000` USDC.
- Recipient2 merge: `6ce71004b3ed9eb77975dfca2205ccbda46399ae96d9676aade1662b27afab88` · ledger `6451189`; recipient2’s recovered spendable balance was `0.2000000` USDC before withdrawal.
- Recipient2 withdrew `0.1000000` USDC publicly: `0d75df7ed9978b05dddef1c6c3f4c1246b62907439ada452dc9fcd6ed3f6c501` · ledger `6451191`; recipient2’s final confidential balance was `0.1000000` USDC.
- Public/backing accounting conserved 20 USDC: Alice public `20.0000000 → 19.5000000`, recipient2 public `0 → 0.1000000`, and the confidential token’s underlying SAC balance `0 → 0.4000000`. Both `StateEngine` event-recovery consistency checks passed. Register, transfer and withdrawal proofs were locally verified before submission. A one-byte-corrupted proof was rejected in simulation with error `3506`; no transaction was submitted for that rejection.

## Current blockers

1. Milestone 1B still requires browser persistence/reload evidence, remaining targeted negative cases, at least three independent successful live executions with varied conditions, and browser network-panel confirmation. Test 3 is now independently reconciled read-only, but its browser persistence evidence is not recorded here.
2. CCTP needs manual wallet authorization and testnet funds before source burns, attestations, forwarder delivery and destination mint can be verified. Passkey setup now needs the user's WebAuthn ceremony and the deployed token administrator's allowlist admission for the new C address. The Receive invoice route, transaction-specific disclosure, adaptive dust-sweep execution and partial cross-chain recovery remain incomplete.

## Recommended next milestone

## Milestone status

- **Milestone 0 — Development Environment: COMPLETE.** The narrow `libgit2` repair restored Cargo and the existing contract suite passes.
- **Milestone 1 — Official Confidential Tokens Foundation: COMPLETE.** The official v0.8.0 architecture, SDK, artifacts, WASM build, verifier-key registry, Testnet deployment, user-funded `0.5000000` USDC deposit, `0.2000000` USDC proof-backed confidential transfer, `0.1000000` USDC withdrawal, event recovery, invalid-proof rejection and backing-asset conservation are verified. It is the Stellar privacy core for the corrected cross-chain product.
- **Milestone 1B — Frontend wallet integration: PARTIAL.** Browser identity recovery, passphrase rejection/unlock, two confidential transfers, two merges and one withdrawal are evidenced on Testnet. Browser deposit, persistence/reload, remaining negative checks, repeatability and simulator network-panel evidence remain outstanding.

## Recommended next milestone

Complete the manual evidence matrix in `TESTING.md`, then manually verify the shortest Base/Arbitrum → Stellar confidential → merchant route with user wallet authorization. Do not claim cross-chain privacy or merchant settlement until three independent executions, stage-by-stage reconciliation and the privacy graph review are recorded.

## Official references

- [Stellar Hacks — Full Orbit details](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail)
- [Stellar muxed accounts and muxed contract addresses](https://developers.stellar.org/docs/build/guides/transactions/pooled-accounts-muxed-accounts-memos)
- [OpenZeppelin Confidential Token](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/confidential)
- [OpenZeppelin Confidential Token Testnet SDK walkthrough](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/build-with-the-sdk)
- [OpenZeppelin auditing](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/auditing)
- [OpenZeppelin selective disclosure](https://docs.openzeppelin.com/stellar-contracts/tokens/confidential/selective-disclosure)
- [Stellar Smart Account Kit](https://github.com/stellar/smart-account-kit)
- [Circle CCTP supported blockchains](https://developers.circle.com/crosschain-transfers/supported-blockchains)
- [Circle CCTP on Stellar](https://developers.circle.com/cctp/references/stellar)
- [Circle CCTP Stellar contracts](https://developers.circle.com/cctp/references/stellar-contracts)
