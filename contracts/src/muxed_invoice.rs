use soroban_sdk::{Address, BytesN, Env};

use crate::types::{DataKey, MuxedInvoice, ShieldError};

/// Generates a unique `u64` muxed deposit ID and stores the invoice mapping
/// so incoming USDC deposits route to the recipient without exposing their
/// main Stellar address on the invoice.
pub fn create_invoice(
    env: &Env,
    recipient: Address,
    amount: i128,
    receipt_commitment: BytesN<32>,
    view_key_hash: BytesN<32>,
) -> Result<u64, ShieldError> {
    if amount <= 0 {
        return Err(ShieldError::InvalidAmount);
    }

    let next_id: u64 = env
        .storage()
        .instance()
        .get(&DataKey::NextMuxedId)
        .unwrap_or(1u64);

    let invoice = MuxedInvoice {
        muxed_id: next_id,
        recipient,
        amount,
        paid: false,
        receipt_commitment,
        view_key_hash,
    };

    env.storage()
        .persistent()
        .set(&DataKey::Invoice(next_id), &invoice);
    env.storage()
        .instance()
        .set(&DataKey::NextMuxedId, &(next_id + 1));

    Ok(next_id)
}

/// Fetches a muxed invoice by its unique `u64` ID.
pub fn get_invoice(env: &Env, muxed_id: u64) -> Result<MuxedInvoice, ShieldError> {
    env.storage()
        .persistent()
        .get(&DataKey::Invoice(muxed_id))
        .ok_or(ShieldError::InvoiceNotFound)
}

/// Marks a muxed invoice as paid and returns the stored invoice record.
pub fn mark_invoice_paid(env: &Env, muxed_id: u64) -> Result<MuxedInvoice, ShieldError> {
    let mut invoice = get_invoice(env, muxed_id)?;
    if invoice.paid {
        return Err(ShieldError::InvoiceAlreadyPaid);
    }
    invoice.paid = true;
    env.storage()
        .persistent()
        .set(&DataKey::Invoice(muxed_id), &invoice);
    Ok(invoice)
}
