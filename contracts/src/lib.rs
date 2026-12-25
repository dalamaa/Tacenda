#![no_std]

pub mod burner_spend;
pub mod confidential_vault;
pub mod muxed_invoice;
pub mod types;

#[cfg(test)]
mod test;

use soroban_sdk::{contract, contractimpl, Address, Bytes, BytesN, Env};

use crate::types::{BurnerReceipt, DataKey, MuxedInvoice, ShieldError, VaultBalance};

#[contract]
pub struct PrivateShieldContract;

#[contractimpl]
impl PrivateShieldContract {
    /// Initializes the contract with the USDC token contract address.
    pub fn initialize(env: Env, usdc_token: Address) -> Result<(), ShieldError> {
        if env.storage().instance().has(&DataKey::UsdcToken) {
            return Err(ShieldError::AlreadyInitialized);
        }
        env.storage().instance().set(&DataKey::UsdcToken, &usdc_token);
        env.storage().instance().set(&DataKey::NextMuxedId, &1u64);
        Ok(())
    }

    /// Creates a unique muxed invoice ID (`u64`) mapped to a recipient without
    /// exposing their main Stellar address on the invoice.
    pub fn create_muxed_invoice(
        env: Env,
        recipient: Address,
        amount: i128,
        receipt_commitment: BytesN<32>,
        view_key_hash: BytesN<32>,
    ) -> Result<u64, ShieldError> {
        muxed_invoice::create_invoice(&env, recipient, amount, receipt_commitment, view_key_hash)
    }

    /// Deposits exact USDC for a muxed invoice into the recipient's isolated
    /// confidential vault balance.
    pub fn deposit_invoice(
        env: Env,
        payer: Address,
        muxed_id: u64,
        new_commitment: BytesN<32>,
    ) -> Result<VaultBalance, ShieldError> {
        let invoice = muxed_invoice::mark_invoice_paid(&env, muxed_id)?;
        confidential_vault::deposit_to_vault(
            &env,
            &payer,
            &invoice.recipient,
            invoice.amount,
            new_commitment,
        )
    }

    /// Returns a stored muxed invoice by ID.
    pub fn get_invoice(env: Env, muxed_id: u64) -> Result<MuxedInvoice, ShieldError> {
        muxed_invoice::get_invoice(&env, muxed_id)
    }

    /// Returns an isolated user's encrypted vault balance.
    pub fn get_vault_balance(env: Env, owner: Address) -> VaultBalance {
        confidential_vault::get_balance(&env, &owner)
    }

    /// Atomically unshields an exact checkout amount from a Passkey Smart
    /// Account into a one-time burner sub-account and pays a merchant.
    pub fn burner_pay(
        env: Env,
        owner: Address,
        burner: Address,
        merchant: Address,
        amount: i128,
        updated_commitment: BytesN<32>,
        receipt_commitment: BytesN<32>,
    ) -> Result<BurnerReceipt, ShieldError> {
        burner_spend::execute_burner_payment(
            &env,
            &owner,
            &burner,
            &merchant,
            amount,
            updated_commitment,
            receipt_commitment,
        )
    }

    /// Verifies a selective read-only Auditor View Key proof for a specific
    /// muxed invoice/receipt.
    pub fn verify_view_key(
        env: Env,
        muxed_id: u64,
        view_key: Bytes,
        receipt_commitment: BytesN<32>,
    ) -> Result<bool, ShieldError> {
        let invoice = muxed_invoice::get_invoice(&env, muxed_id)?;
        confidential_vault::verify_view_key(&env, &invoice, &view_key, &receipt_commitment)
    }
}
