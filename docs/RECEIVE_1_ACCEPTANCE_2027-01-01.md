# Receive #1 final acceptance evidence

Updated: 2027-01-01. This is the current evidence record for the preserved
request `receive-909d3dff-f5a7-41d4-80a9-bfc4f3f3f680`. It supersedes the
earlier partial-acceptance statements that stopped at the Stellar arrival. No
new payer transaction, Receive request, identity or wallet authorization was
created for this acceptance step.

## Result

**PASS — one independent checkout-to-Vault journey.** The customer completed
the existing request by opening Vault first, unlocking the saved Vault,
returning to Receive and explicitly shielding the already verified arrival.
The direct Receive inline unlock still has a separate UX inconsistency: it
reported that no saved withdrawal signer was available, while the Vault-first
path successfully opened the same existing Vault. No signer-recovery or
identity-generation change was made.

## Reconciled customer graph

| Stage | Verified result | Evidence |
| --- | --- | --- |
| Request | Base Sepolia request-bound Receive #1; expected arrival `0.050000 USDC` | `receive-909d3dff-f5a7-41d4-80a9-bfc4f3f3f680` |
| Source burn | Successful Base Sepolia CCTP burn; gross `0.050006 USDC`, CCTP reserve `0.000006 USDC`, net `0.050000 USDC` | [Base burn](https://sepolia.basescan.org/tx/0x868751edaafc0340c5154f625a5446ad018f4aee6fb655a17a43c1ca6718412f) |
| Stellar arrival | Successful `mint_and_forward` to the request-bound receiving G; `0.0500000 USDC`; Horizon fee `58536` stroops | [Stellar arrival](https://stellar.expert/explorer/testnet/tx/2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117) |
| Shielding | Successful SPP `transact` from the receiving G; public input `0.0500000 USDC`; public amount in the transaction XDR `499000` units = `0.0499000 USDC`; Horizon fee `9986372` stroops | [Vault settlement](https://stellar.expert/explorer/testnet/tx/137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86) |
| Public receiving balance | USDC balance is `0.0000000` after shielding; the account retains its native XLM for future fees | [Receiving G](https://stellar.expert/explorer/testnet/account/GDGP7TZ4PS3ANGQ7IN3BFLHOPOI6K2K7YMIEZF2K3WEGD2WSH52YSXTM) |
| Saved receipt | Request is persisted as `complete` with all three hashes and `Payment shielded into the Private Vault.` | Browser-local `tacenda:receiving:requests:v1` record; Activity reads this record |

The receiving address is
`GDGP7TZ4PS3ANGQ7IN3BFLHOPOI6K2K7YMIEZF2K3WEGD2WSH52YSXTM`. The shielding
transaction's `ext_amount` is `500000` seven-decimal units and its SPP
`public_amount` is `499000` seven-decimal units. This reconciles the
`0.0001000 USDC` SPP pool fee and the protected credit of `0.0499000 USDC`.
The encrypted output contents are intentionally not included in this file.

## Duplicate-shielding checks

- The saved settlement checkpoint binds the source burn to mint
  `2d9fb7604d5b33d161f6587c154d51aed469ab2951e6a87238f98f8ea4e0f117` and
  deposit `137ed2e6dc923a269b2b319a4dc29c7b46a3b5bececc91514c794d132b904a86`.
- The Receive request is `complete`, so the Receive controls are no longer in
  the active shielding state.
- The receiving account's Horizon history contains one shielding transaction
  after the arrival, and its public USDC balance is zero. No second shielding
  hash or duplicate public debit was found.
- The runtime recovery boundary reuses a saved `depositHash` when the same
  source is resumed and refuses a checkpoint whose mint hash differs. It does
  not submit another SPP deposit for this completed checkpoint.
- The earlier CCTP nonce/mint reconciliation remains authenticated and
  fail-closed; the confirmed mint was located through the linked Horizon
  operation, not hardcoded or imported as an unconditional success.

## Unlock sequence and remaining boundary

The successful manual sequence was:

1. Open Vault on the existing `http://localhost:3001/` origin.
2. Unlock the existing Private Vault with the saved passphrase.
3. Return to Receive and select the preserved Receive #1 request.
4. Shield the already verified payment; no payer transaction was repeated.

The direct Receive inline unlock error is retained as a product/UX finding.
It was not bypassed by creating a replacement signer, changing storage or
weakening withdrawal authorization. It does not invalidate this completed
Receive journey because the Vault-first path successfully opened the existing
protected state and the actual shielding transaction is independently
verified.

## Evidence boundary

This is one completed historical/local Testnet acceptance in the preserved
browser profile. It is not a claim that the public Vercel deployment has just
repeated the wallet-connected journey. Client A and Client B remain separate
verified receiving deposit graphs; Receive #1 is the first complete
checkout-to-Vault journey in the submission package.
