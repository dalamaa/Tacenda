# Tacenda submission requirements checklist

Checked: 2027-01-01. Source: the [official Stellar Hacks: Full Orbit event page](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail) and its [linked rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules). The repository can prove documentation and on-chain evidence, but it cannot prove that the DoraHacks Build form was submitted.

## Organizer requirements

| Requirement | Status | Evidence / next action |
| --- | --- | --- |
| Public open-source repository with full source and clear README | **READY FOR CODE/EVIDENCE; LICENSE PENDING** | [GitHub repository](https://github.com/dalamaa/Tacenda), this README, source under `frontend/` and `contracts/`. A root `LICENSE` file still requires the owner's decision. |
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
- [x] Receive #1 is labeled partial until shielding and final Vault credit are verified.
- [x] BNB native Gas Station is separated from unsupported BNB stablecoin Pay/Receive.
- [ ] Confirm the final DoraHacks Build submission and any external form fields.
- [ ] Add a real demo video only if an accessible recording is produced and reviewed.

## License decision — requires owner approval

The Full Orbit rules do not prescribe one particular software license; the
entrant retains ownership and chooses the open-source license. No `LICENSE`
file is currently present in this repository, so this remains an owner decision
and a genuine submission hygiene blocker.

**Recommendation for approval:** use the MIT License for Tacenda-authored code
and documentation, subject to a final dependency/license inventory. Do not
relicense upstream or vendored code. Preserve each upstream copyright and
license notice, including the Apache-2.0 Stellar packages and the MIT-licensed
dependencies already identified in the repository/package metadata. This pass
does not add a `LICENSE` file or select the license on the owner's behalf.

Repeatability targets in Tacenda's internal constitution are engineering goals, not additional official competition requirements. Do not delay an accurate submission solely to imply that an internal three-run target has been met.
