Ironwood uses the MIT-licensed chess 3.2.0 crate from crates.io.
The original archive has SHA-256
`2ed299b171ec34f372945ad6726f7bc1d2afd5f59fb8380f64f48e2bab2f0ec8`.

The source, README and license come from that archive. Cargo.toml is based
on Cargo.toml.orig with the package profiles and both failure dependencies
removed. In src/error.rs, standard Display and Error implementations replace
the Fail derive and preserve all seven messages. This removes the dependency
affected by RUSTSEC-2019-0036 from both the build script and the library.

Revisit the path dependency when an upstream release drops failure.
