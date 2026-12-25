use soroban_sdk::{contracterror, contracttype, Address, BytesN};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum ShieldError {
    NotInitialized = 1,
    AlreadyInitialized = 2,
    InvoiceNotFound = 3,
    InvoiceAlreadyPaid = 4,
    InvalidAmount = 5,
    InsufficientBalance = 6,
    BurnerAlreadyUsed = 7,
    InvalidViewKeyProof = 8,
    CommitmentMismatch = 9,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MuxedInvoice {
    pub muxed_id: u64,
    pub recipient: Address,
    pub amount: i128,
    pub paid: bool,
    pub receipt_commitment: BytesN<32>,
    pub view_key_hash: BytesN<32>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct VaultBalance {
    /// Isolated per-user encrypted balance commitment (no shared pool).
    pub encrypted_commitment: BytesN<32>,
    /// Tracked shielded amount in the vault for atomic settlement verification.
    pub shielded_amount: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct BurnerReceipt {
    pub burner: Address,
    pub merchant: Address,
    pub amount: i128,
    pub receipt_commitment: BytesN<32>,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    UsdcToken,
    NextMuxedId,
    Invoice(u64),
    VaultBalance(Address),
    BurnerUsed(Address),
}
