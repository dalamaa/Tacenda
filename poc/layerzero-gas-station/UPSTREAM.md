# Upstream attribution and pinning

This isolated PoC is derived from the MIT-licensed
[`kaankacar/stellar-layerzero-demos`](https://github.com/kaankacar/stellar-layerzero-demos)
Postcard OApp scaffold at commit
`d260024f5182a56b0234b91f90a2315182382186`.

The Stellar contract dependency layout follows that repository's
`scripts/build-wasm.sh` recipe and its LayerZero monorepo pin
`b013ffef`. The LayerZero Stellar crates are not copied into the Tacenda app;
the local build script vendors them into ignored PoC build directories.

LayerZero's current deployment metadata must be fetched at execution time. The
addresses in the evidence file are a read-only checkpoint, not deployment
constants.
