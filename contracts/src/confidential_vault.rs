use soroban_sdk::{token, Address, Bytes, BytesN, Env};

use crate::types::{DataKey, MuxedInvoice, ShieldError, VaultBalance};

/// Returns the configured USDC token address for this shield contract.
pub fn get_token(env: &Env) -> Result<Address, ShieldError> {
    env.storage()
        .instance()
        .get(&DataKey::UsdcToken)
        .ok_or(ShieldError::NotInitialized)
}

/// Credits an isolated per-user confidential vault balance when a muxed
/// invoice is deposited. Every user has an isolated encrypted balance entry
/// (no shared pool or mixer).
pub fn deposit_to_vault(
    env: &Env,
    payer: &Address,
    recipient: &Address,
    amount: i128,
    new_commitment: BytesN<32>,
) -> Result<VaultBalance, ShieldError> {
    if amount <= 0 {
        return Err(ShieldError::InvalidAmount);
    }

    payer.require_auth();

    let token_addr = get_token(env)?;
    let token_client = token::Client::new(env, &token_addr);
    token_client.transfer(payer, &env.current_contract_address(), &amount);

    let mut balance = get_balance(env, recipient);
    balance.shielded_amount += amount;
    balance.encrypted_commitment = new_commitment;

    env.storage()
        .persistent()
        .set(&DataKey::VaultBalance(recipient.clone()), &balance);

    Ok(balance)
}

/// Reads an isolated user's encrypted vault balance.
pub fn get_balance(env: &Env, owner: &Address) -> VaultBalance {
    env.storage()
        .persistent()
        .get(&DataKey::VaultBalance(owner.clone()))
        .unwrap_or_else(|| VaultBalance {
            encrypted_commitment: BytesN::from_array(env, &[0u8; 32]),
            shielded_amount: 0,
        })
}

/// Updates an isolated user's shielded balance and encrypted commitment after
/// an atomic unshield/spend.
pub fn debit_vault(
    env: &Env,
    owner: &Address,
    amount: i128,
    updated_commitment: BytesN<32>,
) -> Result<VaultBalance, ShieldError> {
    if amount <= 0 {
        return Err(ShieldError::InvalidAmount);
    }

    let mut balance = get_balance(env, owner);
    if balance.shielded_amount < amount {
        return Err(ShieldError::InsufficientBalance);
    }

    balance.shielded_amount -= amount;
    balance.encrypted_commitment = updated_commitment;

    env.storage()
        .persistent()
        .set(&DataKey::VaultBalance(owner.clone()), &balance);

    Ok(balance)
}

/// Verifies a selective read-only Auditor View Key proof for a specific muxed
/// invoice/receipt. In production this pairs with a client-side ZK proof over
/// the Confidential Token commitment; here the contract verifies that
/// `sha256(view_key)` matches the invoice's stored `view_key_hash` and that the
/// receipt commitment matches.
pub fn verify_view_key(
    env: &Env,
    invoice: &MuxedInvoice,
    view_key: &Bytes,
    receipt_commitment: &BytesN<32>,
) -> Result<bool, ShieldError> {
    if &invoice.receipt_commitment != receipt_commitment {
        return Err(ShieldError::CommitmentMismatch);
    }

    let computed_hash: BytesN<32> = env.crypto().sha256(view_key).into();
    if computed_hash != invoice.view_key_hash {
        return Err(ShieldError::InvalidViewKeyProof);
    }

    Ok(true)
}
