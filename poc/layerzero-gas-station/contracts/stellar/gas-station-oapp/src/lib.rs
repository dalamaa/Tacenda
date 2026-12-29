//! Minimal LayerZero OApp used only by the isolated Tacenda gas-station PoC.
//!
//! The payload is deliberately opaque to this generic source OApp. The caller
//! supplies a valid Type-3 Executor option; the isolated PoC supports the
//! existing lzNativeDrop mode and the value-forwarding lzReceive(gas,value)
//! mode, both priced by the LayerZero source endpoint in XLM.

#![no_std]

use common_macros::{contract_impl, lz_contract};
use endpoint_v2::{MessagingFee, Origin};
use oapp::{
    oapp_core::init_ownable_oapp,
    oapp_receiver::LzReceiveInternal,
    oapp_sender::{FeePayer, OAppSenderInternal},
};
use oapp_macros::oapp;
use soroban_sdk::{symbol_short, Address, Bytes, BytesN, Env};

pub const SEND_MSG_TYPE: u32 = 1;

#[lz_contract]
#[oapp]
pub struct GasStationOApp;

#[contract_impl]
impl GasStationOApp {
    pub fn __constructor(env: &Env, owner: &Address, endpoint: &Address, delegate: &Address) {
        init_ownable_oapp::<Self>(env, owner, endpoint, delegate);
    }

    /// Read-only source quote. `options` must be a Type-3 options blob. The
    /// caller may include an lzNativeDrop option or a value-bearing lzReceive
    /// option for the isolated destination OApp.
    pub fn quote_gas_drop(
        env: &Env,
        dst_eid: u32,
        message: &Bytes,
        options: &Bytes,
        pay_in_zro: bool,
    ) -> MessagingFee {
        let options = Self::combine_options(env, dst_eid, SEND_MSG_TYPE, options);
        Self::__quote(env, dst_eid, message, &options, pay_in_zro)
    }

    /// Broadcast entry point. The caller authorizes the XLM debit and receives
    /// any fee refund. No local balance or simulated receipt is created.
    pub fn send_gas_drop(
        env: &Env,
        caller: &Address,
        dst_eid: u32,
        message: &Bytes,
        options: &Bytes,
        fee: &MessagingFee,
    ) -> BytesN<32> {
        caller.require_auth();
        let options = Self::combine_options(env, dst_eid, SEND_MSG_TYPE, options);
        let receipt = Self::__lz_send(
            env,
            dst_eid,
            message,
            &options,
            &FeePayer::Verified(caller.clone()),
            fee,
            caller,
        );
        env.events().publish(
            (symbol_short!("gs_sent"), dst_eid, caller.clone()),
            (receipt.guid.clone(), message.clone()),
        );
        receipt.guid
    }
}

impl LzReceiveInternal for GasStationOApp {
    fn __lz_receive(
        env: &Env,
        origin: &Origin,
        guid: &BytesN<32>,
        message: &Bytes,
        _extra_data: &Bytes,
        _executor: &Address,
        _value: i128,
    ) {
        env.events().publish(
            (symbol_short!("gs_recv"), origin.src_eid),
            (guid.clone(), message.clone()),
        );
    }
}
