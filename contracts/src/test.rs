#![cfg(test)]

use soroban_sdk::{
    testutils::Address as _,
    token::{Client as TokenClient, StellarAssetClient},
    Address, Bytes, BytesN, Env,
};

use crate::{PrivateShieldContract, PrivateShieldContractClient};

fn setup<'a>(
    env: &'a Env,
) -> (
    PrivateShieldContractClient<'a>,
    Address,
    TokenClient<'a>,
    StellarAssetClient<'a>,
) {
    env.mock_all_auths();

    let token_admin = Address::generate(env);
    let token_contract = env.register_stellar_asset_contract_v2(token_admin);
    let token_addr = token_contract.address();
    let token_client = TokenClient::new(env, &token_addr);
    let token_admin_client = StellarAssetClient::new(env, &token_addr);

    let contract_id = env.register(PrivateShieldContract, ());
    let client = PrivateShieldContractClient::new(env, &contract_id);
    client.initialize(&token_addr);

    (client, contract_id, token_client, token_admin_client)
}

#[test]
fn test_create_muxed_invoice() {
    let env = Env::default();
    let (client, _contract_id, _token, _admin) = setup(&env);

    let recipient = Address::generate(&env);
    let receipt_commitment = BytesN::from_array(&env, &[1u8; 32]);
    let view_key = Bytes::from_slice(&env, b"auditor-view-key-invoice-1");
    let view_key_hash: BytesN<32> = env.crypto().sha256(&view_key).into();

    let id1 = client.create_muxed_invoice(&recipient, &500_0000000, &receipt_commitment, &view_key_hash);
    let id2 = client.create_muxed_invoice(&recipient, &250_0000000, &receipt_commitment, &view_key_hash);

    assert_eq!(id1, 1u64);
    assert_eq!(id2, 2u64);

    let inv = client.get_invoice(&id1);
    assert_eq!(inv.muxed_id, 1u64);
    assert_eq!(inv.recipient, recipient);
    assert_eq!(inv.amount, 500_0000000);
    assert!(!inv.paid);
}

#[test]
fn test_deposit_muxed_invoice() {
    let env = Env::default();
    let (client, contract_id, token, admin) = setup(&env);

    let payer = Address::generate(&env);
    let recipient = Address::generate(&env);
    let amount = 1_000_0000000i128;

    admin.mint(&payer, &amount);

    let receipt_commitment = BytesN::from_array(&env, &[2u8; 32]);
    let view_key = Bytes::from_slice(&env, b"auditor-view-key-deposit");
    let view_key_hash: BytesN<32> = env.crypto().sha256(&view_key).into();

    let muxed_id =
        client.create_muxed_invoice(&recipient, &amount, &receipt_commitment, &view_key_hash);

    let new_commitment = BytesN::from_array(&env, &[9u8; 32]);
    let vault_balance = client.deposit_invoice(&payer, &muxed_id, &new_commitment);

    assert_eq!(vault_balance.shielded_amount, amount);
    assert_eq!(vault_balance.encrypted_commitment, new_commitment);
    assert_eq!(token.balance(&payer), 0);
    assert_eq!(token.balance(&contract_id), amount);

    let inv = client.get_invoice(&muxed_id);
    assert!(inv.paid);
}

#[test]
fn test_burner_merchant_payment() {
    let env = Env::default();
    let (client, contract_id, token, admin) = setup(&env);

    let payer = Address::generate(&env);
    let owner = Address::generate(&env);
    let burner = Address::generate(&env);
    let merchant = Address::generate(&env);

    let deposit_amount = 1_000_0000000i128;
    let spend_amount = 350_0000000i128;

    admin.mint(&payer, &deposit_amount);

    let receipt_commitment = BytesN::from_array(&env, &[3u8; 32]);
    let view_key = Bytes::from_slice(&env, b"auditor-view-key-spend");
    let view_key_hash: BytesN<32> = env.crypto().sha256(&view_key).into();

    let muxed_id =
        client.create_muxed_invoice(&owner, &deposit_amount, &receipt_commitment, &view_key_hash);
    let init_commitment = BytesN::from_array(&env, &[4u8; 32]);
    client.deposit_invoice(&payer, &muxed_id, &init_commitment);

    let updated_commitment = BytesN::from_array(&env, &[5u8; 32]);
    let spend_receipt = BytesN::from_array(&env, &[6u8; 32]);
    let receipt = client.burner_pay(
        &owner,
        &burner,
        &merchant,
        &spend_amount,
        &updated_commitment,
        &spend_receipt,
    );

    assert_eq!(receipt.burner, burner);
    assert_eq!(receipt.merchant, merchant);
    assert_eq!(receipt.amount, spend_amount);
    assert_eq!(token.balance(&burner), 0);
    assert_eq!(token.balance(&merchant), spend_amount);
    assert_eq!(token.balance(&contract_id), deposit_amount - spend_amount);

    let remaining = client.get_vault_balance(&owner);
    assert_eq!(remaining.shielded_amount, deposit_amount - spend_amount);
    assert_eq!(remaining.encrypted_commitment, updated_commitment);
}

#[test]
fn test_verify_view_key() {
    let env = Env::default();
    let (client, _contract_id, _token, _admin) = setup(&env);

    let recipient = Address::generate(&env);
    let receipt_commitment = BytesN::from_array(&env, &[7u8; 32]);
    let view_key = Bytes::from_slice(&env, b"selective-read-only-auditor-key");
    let view_key_hash: BytesN<32> = env.crypto().sha256(&view_key).into();

    let muxed_id =
        client.create_muxed_invoice(&recipient, &500_0000000, &receipt_commitment, &view_key_hash);

    let valid = client.verify_view_key(&muxed_id, &view_key, &receipt_commitment);
    assert!(valid);

    let wrong_key = Bytes::from_slice(&env, b"wrong-key");
    let err = client.try_verify_view_key(&muxed_id, &wrong_key, &receipt_commitment);
    assert!(err.is_err());
}
