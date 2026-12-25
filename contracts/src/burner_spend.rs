use soroban_sdk::{token, Address, BytesN, Env};

use crate::confidential_vault::{debit_vault, get_token};
use crate::types::{BurnerReceipt, DataKey, ShieldError};

/// Allows a Passkey-authenticated Smart Account (`owner`) to unshield an exact
/// checkout amount into a one-time ephemeral burner sub-account (`burner`) and
/// pay `merchant` in one atomic step.
pub fn execute_burner_payment(
    env: &Env,
    owner: &Address,
    burner: &Address,
    merchant: &Address,
    amount: i128,
    updated_commitment: BytesN<32>,
    receipt_commitment: BytesN<32>,
) -> Result<BurnerReceipt, ShieldError> {
    // Require authorization from the Passkey Smart Account owner and the
    // ephemeral burner sub-account for the atomic hop to the merchant.
    owner.require_auth();
    burner.require_auth();

    if amount <= 0 {
        return Err(ShieldError::InvalidAmount);
    }

    // Ensure this ephemeral burner address can only ever be used once.
    let burner_key = DataKey::BurnerUsed(burner.clone());
    if env.storage().persistent().has(&burner_key) {
        return Err(ShieldError::BurnerAlreadyUsed);
    }

    // 1. Debit the owner's isolated encrypted vault balance.
    debit_vault(env, owner, amount, updated_commitment)?;

    // 2. Atomically route the exact amount through the one-time burner to the merchant.
    let token_addr = get_token(env)?;
    let token_client = token::Client::new(env, &token_addr);
    let contract_addr = env.current_contract_address();

    token_client.transfer(&contract_addr, burner, &amount);
    token_client.transfer(burner, merchant, &amount);

    // 3. Permanently mark the burner sub-account as spent.
    env.storage().persistent().set(&burner_key, &true);

    Ok(BurnerReceipt {
        burner: burner.clone(),
        merchant: merchant.clone(),
        amount,
        receipt_commitment,
    })
}
