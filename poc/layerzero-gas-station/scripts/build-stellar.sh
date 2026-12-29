#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LZ_COMMIT="${LZ_COMMIT:-b013ffef}"
LZ_MONOREPO_DIR="${LZ_MONOREPO_DIR:-$ROOT/.lz-monorepo}"
BUILD="$ROOT/.lz-build"
VENDOR="$BUILD/vendor"
OUT="$ROOT/contracts/wasm"
TOOLCHAIN="${RUSTUP_TOOLCHAIN:-1.90.0}"

if command -v rustup >/dev/null 2>&1 && rustup toolchain list 2>/dev/null | grep -Fq "${TOOLCHAIN}"; then
  CARGO_BIN="$(rustup which cargo --toolchain "$TOOLCHAIN")"
  RUSTC_BIN="$(rustup which rustc --toolchain "$TOOLCHAIN")"
  CARGO_CMD=(env "RUSTC=$RUSTC_BIN" "$CARGO_BIN")
else
  CARGO_CMD=(cargo)
fi

if [ ! -d "$LZ_MONOREPO_DIR/apps/oapp-app/contracts/stellar" ]; then
  git clone --filter=blob:none --no-checkout https://github.com/LayerZero-Labs/monorepo-external.git "$LZ_MONOREPO_DIR"
  git -C "$LZ_MONOREPO_DIR" sparse-checkout init --cone
  git -C "$LZ_MONOREPO_DIR" sparse-checkout set \
    apps/oapp-app/contracts/stellar \
    contracts/protocol/stellar/contracts \
    contracts/common/utils/stellar
  git -C "$LZ_MONOREPO_DIR" checkout "$LZ_COMMIT"
fi

rm -rf "$VENDOR" "$BUILD/crates" "$OUT"
mkdir -p "$VENDOR" "$BUILD/crates" "$OUT"
M="$LZ_MONOREPO_DIR"
cp -R "$M/contracts/common/utils/stellar/common-utils-macros" "$VENDOR/common-macros"
cp -R "$M/contracts/common/utils/stellar/common-utils" "$VENDOR/utils"
cp -R "$M/apps/oapp-app/contracts/stellar/macros" "$VENDOR/oapp-macros"
cp -R "$M/apps/oapp-app/contracts/stellar/contracts" "$VENDOR/oapp"
cp -R "$M/contracts/protocol/stellar/contracts/endpoint-v2" "$VENDOR/endpoint-v2"
find "$VENDOR" -type d \( -name dependencies -o -name tests -o -name integration-tests -o -name integration_tests \) -prune -exec rm -rf {} + 2>/dev/null || true
find "$VENDOR" -type f \( -name package.json -o -name Cargo.lock -o -name rust-toolchain.toml \) -delete 2>/dev/null || true

python3 "$ROOT/scripts/vendor-rewrite.py" "$VENDOR" "$BUILD/crates"
mkdir -p "$BUILD/crates/gas-station-oapp"
cp "$ROOT/contracts/stellar/gas-station-oapp/Cargo.toml" "$BUILD/crates/gas-station-oapp/"
cp -R "$ROOT/contracts/stellar/gas-station-oapp/src" "$BUILD/crates/gas-station-oapp/"

(
  cd "$BUILD/crates/gas-station-oapp"
  rm -f Cargo.lock
  "${CARGO_CMD[@]}" generate-lockfile
  "${CARGO_CMD[@]}" build --target wasm32v1-none --release
  cp "target/wasm32v1-none/release/gas_station_oapp.wasm" "$OUT/gas_station_oapp.wasm"
)

if command -v sha256 >/dev/null 2>&1; then
  sha256 "$OUT/gas_station_oapp.wasm"
elif command -v shasum >/dev/null 2>&1; then
  shasum -a 256 "$OUT/gas_station_oapp.wasm"
else
  openssl dgst -sha256 "$OUT/gas_station_oapp.wasm"
fi
