"""Pin and rewrite LayerZero Stellar crate paths for the isolated PoC build."""
import os
import re
import sys

vendor, crates = sys.argv[1], sys.argv[2]
NAMES = {
    "common-utils-macros-stellar-contracts": "common-macros",
    "common-utils-stellar-contracts": "utils",
    "protocol-stellar-v2/endpoint-v2": "endpoint-v2",
    "oapp-macros-stellar-contracts": "oapp-macros",
    "oapp-stellar-contracts": "oapp",
}
SDK = '{ version = "=25.1.1", features = ["hazmat-address", "hazmat-crypto"] }'

def fix(path: str, prefix: str) -> None:
    text = open(path).read()
    for old, new in NAMES.items():
        text = text.replace(f'path = "dependencies/{old}"', f'path = "{prefix}{new}"')
    inline = {
        "soroban-sdk": SDK,
        "soroban-sdk-macros": '"=25.1.1"',
        "cfg-if": '{ version = "1.0", default-features = false }',
        "utils": f'{{ path = "{prefix}utils" }}',
        "common-macros": f'{{ path = "{prefix}common-macros" }}',
        "endpoint-v2": f'{{ path = "{prefix}endpoint-v2", default-features = false, features = ["library"] }}',
        "oapp": f'{{ path = "{prefix}oapp" }}',
        "oapp-macros": f'{{ path = "{prefix}oapp-macros" }}',
    }
    for dep, value in inline.items():
        text = re.sub(rf"^{re.escape(dep)}\s*=\s*\{{\s*workspace\s*=\s*true(?:\s*,[^}}]*)?\s*\}}", f"{dep} = {value}", text, flags=re.M)
    text = re.split(r"\n\[dev-dependencies\]", text)[0].rstrip() + "\n"
    for field, replacement in {
        "version": 'version = "0.0.1"',
        "edition": 'edition = "2021"',
        "publish": "publish = false",
        "license": 'license = "MIT"',
        "rust-version": 'rust-version = "1.90.0"',
    }.items():
        text = re.sub(rf"{re.escape(field)}\.workspace\s*=\s*true", replacement, text)
    text = re.sub(r'soroban-sdk = \{ version = "25\.1\.1"', 'soroban-sdk = { version = "=25.1.1"', text)
    if "[workspace]" not in text:
        text += "\n[workspace]\n"
    open(path, "w").write(text)

for directory in os.listdir(vendor):
    path = os.path.join(vendor, directory, "Cargo.toml")
    if os.path.exists(path): fix(path, "../")
for directory in os.listdir(crates):
    path = os.path.join(crates, directory, "Cargo.toml")
    if os.path.exists(path): fix(path, "../../vendor/")
