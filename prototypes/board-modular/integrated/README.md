# Signed integrated companion (offline reviewed proof)

This combines the earlier individually tested bootstrap, coordinator, durable feed reconciliation/retention, and separate trial-gated actual core into one **offline fixture-only** signed companion. No real user installer, stable manifest, existing production data, public release feed, private production signing key or user environment is touched. Numeric synthetic post-baseline versions used in the fixture are not releases.

## Integration

- Explicit fixture marker and confirmation. A new Ed25519 signed manifest covers the exact old supervisor/updater/start.cmd, immutable old 1.4.2 bundle, pinned trial-gated offline derivative SHA 72fc834d7733f40e6257ff92b3c199ea7dd8f40a485278378b5adf3a6ab7f74c, companion launcher, core coordinator, feed implementation, legacy guard and distinct public core/board key bytes. The installer stages exact original updater-validated files and a protected fixture package. It uses ephemeral separate test keys; never creates/collects real release keys.
- Initial trial actual core uses bootstrap trial gate flag: ranking health, signed board health, but external non-health operations remain closed. On fault, confirm candidate exit and use the legacy board writer guard throughout actual 1.4.2 rollback. Both core and legacy run journals must be idle before migration replacement/recovery. Original supervisor is kept until healthy trial+confirmed shutdown. Exact backup and atomic replacement; interruption before installed phase refuses startup. Explicit fixture recovery verifies signed package, backup, idle journals and free port before restoring original.
- Installed companion accepts the original no-argument `node supervisor.cjs` invocation and validates signed bytes before requiring any coordinator/feed/guard modules. Old start.cmd/updater bytes are unchanged; legacy active pointer remains 1.4.2. It uses a separate durable signed core journal, actual gated baseline, independent board/core keys, core single writer/board lease and active/previous/floor/seen decisions. Board settings missing start rank-only, preserving existing launcher intent.
- Offline injected feed source accepts only fixed manifest/package filenames inside a disposable fixture directory. No arbitrary URLs or real network polling. Independent signed board update goes to existing board child; signed core update uses coordinator stage/health/commit/rollback. AUTO_UPDATE=0 disables cycle. Fixture parent IPC advances clock deterministically; actual 15-minute feed check policy tested previously, no 15-minute wait claimed. Production scheduler will use real time.
- Trial/rollback gate, durable pending/rejected and bounded owned package retention come from previously verified modules, not duplicated live mutation logic. The signed coordinator code and key bytes are checked each startup. Tampered signed module refusal is explicitly tested.

## Local Linux final actual-core evidence

- Initial integrated trial fault → actual guarded legacy 1.4.2 health and board ready, original supervisor unchanged.
- Interrupted atomic replacement → uninstalled candidate refuses launch, explicit verified recovery restores exact original.
- Signed replacement/no-argument installed companion actual 1.4.3 starts, board seq2 independently updates, signed core feed activates synthetic 1.4.4 with new core PID; saved fixture post and legacy pointer persist.
- Accepted durable core startup, auto-update OFF rejection, tampered signed module refused before launching, missing board configuration ranking-only works.
- Existing separate stage proves signed non-health trial actions 503 and commit-after-write, durable floor and bounded cleanup. Latest stage2 race fix WAL+FULL bounded writer wait passed both OS, no change to fixed derivative SHA.
- The integrated test additionally verifies original start.cmd and equivalent delivered PowerShell start-board.cmd semantics on GitHub-hosted Windows only with temporary fake User environment values restored; no actual user registry access. Windows/Linux dedicated CI must pass; no claims about external production uptime.

## Still blocked for a real deployment

Code gates: replace fixture-only launch and injected feed source with a reviewed production configuration and real clock/fixed authenticated release channel; preserve original core updater whitelist and signed acceptance, not legacy concurrent updater; add bounded process/child drain and explicit ambiguous-write handling, public per-service status/announcements, board module rejected/pending retention across restarts, protected path/ACL and reparse safety, installed launcher crash recovery, and operational logging without secrets. Validate actual live collection/load and Tailscale/Funnel behavior with the real authorized server only after approval; fixture core health is not a public outage promise.

Operator/environment gates: provide trusted public bootstrap/core/board signing keys and controlled release signing pipeline (private keys never in chat/source), real Windows account/service/task/startup identity and process-stop proof, protected install path, explicit approval for one-time planned maintenance and exact installer/signature/backup/rollback. Read-only preflight cannot itself prove all processes stopped, and no operational actions were conducted here. This prototype does not change production and cannot be offered as an installer. Previous stable 1.4.2 and immutable #692 remain intact.

Reproduce with disposable updater base and exact inputs:
```sh
node prototypes/board-modular/staged/build-stage.cjs exact-v1.4.3.json derived.json
node prototypes/board-modular/trial-gate/build-trial-gate.cjs derived.json gated.json
node prototypes/board-modular/staged/validate-stage.cjs disposable-base gated.json
node prototypes/board-modular/integrated/integrated-test.cjs disposable-base gated.json exact-v1.4.2.json exact-v1.4.3.json
```
