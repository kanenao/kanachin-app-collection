# v1.4.9 combined review ONLY (STOP, not release)

Successor to #922 v1.4.8 frozen review artifact; old artifact 18445247695 remains unchanged. Production still v1.4.6. This source-only isolated recipe builds exact v1.4.7 frozen base, #918/#919/#920 capability modules and #924 exact b284ad902356853e16720e887d0a7ac3866f0ab3 Web graph (four changed files, all other inputs exactly #922). #924 dedicated 53280612363 three jobs PASS; the independent two-browser full >30min test is in #924. Integrated core test checks signed renewal on deliberately shortened displayed ticket expiry (real collector stays on real time), same room, no private upload, disabled headroom and Japanese pause page. Four Windows/Linux Node24/26 build/test environments and artifact re-read; compare output hashes across all four before accepting frozen review. No release artifacts in git, stable manifest or raw production paths; CI artifact holds only fixture-manifest release:false. Generated output must not be used as an installed update. Dedicated actual engine/ACL/owner/port/DB backup and operator approval still required (#923). Separate keys and explicit init required; measured headroom unknown and shared chat defaults closed until approved. No billing/D1/new storage. No production endpoint, PC, DB, key, deployment or restart.

Run only in isolated test directory using Node24/26, Python, esbuild@0.25.0 and Playwright@1.56.1:
```
node prototypes/home-combined-149/hydrate.mjs .fixture-home-149
node prototypes/home-combined-149/build-fixture.mjs .fixture-home-149
node prototypes/home-combined-149/test-runtime.mjs .fixture-home-149
```
