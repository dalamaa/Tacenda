# Tacenda submission requirements checklist

Checked: 2027-01-01. Source: the [official Stellar Hacks: Full Orbit event page](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail) and its [linked rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules). The repository can prove documentation and on-chain evidence, but it cannot prove that the DoraHacks Build form was submitted.

## Organizer requirements

| Requirement | Status | Evidence / next action |
| --- | --- | --- |
| Public open-source repository with full source and clear README | **READY — LICENSE ADDED** | [GitHub repository](https://github.com/dalamaa/Tacenda), this README, [`LICENSE`](../LICENSE), source under `frontend/` and `contracts/`. The root MIT license covers Tacenda-authored material only. |
| Something that runs on Stellar Testnet or Mainnet | **READY — Testnet** | Stellar Testnet SPP/contract IDs and verified transaction hashes are in the [ledger](SUBMISSION_TRANSACTION_LEDGER.md). Mainnet is not claimed. |
| Contract IDs or transaction hashes judges can verify | **READY** | [Journey index](SUBMISSION_JOURNEY_INDEX.md), [transaction ledger](SUBMISSION_TRANSACTION_LEDGER.md), [Stellar attribution](SUBMISSION_STELLAR_ATTRIBUTION.md). |
| Clear setup/run instructions | **READY** | [Run locally](../README.md#run-locally), `frontend/.env.example`, and the single-server `npm run dev` command. |
| Short problem and solution description | **READY** | [30-second overview](../README.md#30-second-overview) and [five-minute tour](../README.md#five-minute-product-tour). |
| Working demo or prototype | **READY — bounded Testnet prototype** | [Live application](https://tacenda-theta.vercel.app/) and historical customer evidence. Current public wallet execution is not claimed. |
| Demo video | **OPTIONAL / NOT INCLUDED** | No accessible verified recording is in the repository. Do not submit an invented or placeholder URL. |
| Architecture diagram or technical write-up | **READY** | [Architecture](SUBMISSION_ARCHITECTURE.md) and [engineering decision brief](SUBMISSION_ENGINEERING_DECISIONS.md). |
| DoraHacks Build form submission | **EXTERNAL ACTION** | Submit or confirm the final Build on the official DoraHacks page; repository state cannot verify this. |

## Rubric coverage

| Criterion | Repository route |
| --- | --- |
| Working product — 30% | [Journey index](SUBMISSION_JOURNEY_INDEX.md), [ledger](SUBMISSION_TRANSACTION_LEDGER.md), [demo script](SUBMISSION_DEMO.md) |
| Innovation — 25% | [Stellar attribution](SUBMISSION_STELLAR_ATTRIBUTION.md), [architecture](SUBMISSION_ARCHITECTURE.md), [engineering decisions](SUBMISSION_ENGINEERING_DECISIONS.md) |
| Market fit — 25% | [README product narrative](../README.md#30-second-overview), [rubric evidence map](SUBMISSION_RUBRIC.md) |
| Code quality — 20% | [capability matrix](SUBMISSION_CAPABILITY_MATRIX.md), [verification snapshot](SUBMISSION_VERIFICATION_2027-01-01.md), source links in this repository |

## Submission hygiene

- [x] No private keys, seeds, passphrases or environment values are included in the documentation package.
- [x] Testnet-only status and incomplete/simulated boundaries are explicit.
- [x] Component transactions are not counted as separate customer journeys.
- [x] The historical strict-cap failure and reused recipient are disclosed.
- [x] Receive #1 is now recorded as one complete checkout-to-Vault acceptance, with the Vault-first unlock sequence and all three transaction hashes in [`RECEIVE_1_ACCEPTANCE_2027-01-01.md`](RECEIVE_1_ACCEPTANCE_2027-01-01.md).
- [x] The direct Receive inline unlock inconsistency is disclosed as a UX finding; no replacement signer or storage reset was used.
- [x] BNB native Gas Station is separated from unsupported BNB stablecoin Pay/Receive.
- [ ] Confirm the final DoraHacks Build submission and any external form fields.
- [ ] Add a real demo video only if an accessible recording is produced and reviewed.

## License decision — owner approved and published

The Full Orbit rules do not prescribe one particular software license; the
entrant retains ownership and chooses the open-source license. The owner
approved MIT for Tacenda-authored code and documentation, and the root
[`LICENSE`](../LICENSE) now records that grant.

The compatibility review covered the repository's declared direct dependencies,
the tracked `NOTICE.txt` and generated worker license files, the SPP circuit
source-bundle license texts, and the upstream license boundaries named by the
submission documentation. The MIT grant is limited to original Tacenda
material. It does not relicense upstream SDKs, protocol implementations,
circuits, generated artifacts or vendored files.

Preserved upstream boundaries include:

- Apache-2.0 Stellar SDK/protocol material and the SPP attribution notices.
- MIT-licensed OpenZeppelin Stellar Contracts and other upstream MIT material
  where the upstream notice applies.
- SPP circuit artifacts and source bundles carrying Apache-2.0, LGPL-3.0 and
  GPL-3.0 texts for the included circomlib-derived material.
- Generated confidential-computation worker notices identifying MIT,
  BSD-3-Clause, Zlib and Apache-2.0 components.

This is a repository-level compatibility review, not a legal opinion. Remaining
concerns are limited and explicit:

1. The npm lockfiles do not carry license metadata for every transitive package,
   and dependencies are not installed in this worktree, so a complete
   machine-generated transitive license report was not produced in this change.
   A future commercial redistribution should run a license scanner against the
   exact installed tree.
2. The SPP `NOTICE.txt` files refer to sibling `LICENSE.txt`/`licenses/` paths,
   while the included source archives contain those license texts internally.
   If the compiled artifacts are redistributed unpacked, those sibling paths
   should be normalized before distribution.
3. The `LICENSE` copyright line uses `Michael Temmy`; change it before a future
   release if a different legal copyright holder should be named.

Repeatability targets in Tacenda's internal constitution are engineering goals, not additional official competition requirements. Do not delay an accurate submission solely to imply that an internal three-run target has been met.
