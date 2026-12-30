# Operational-readiness offline derivative

This is a separate **OFFLINE fixture-only** derivative, not a deployable home release. It preserves all previous exact inputs and test variants:
- Original #692 1.4.3 input and stable 1.4.2 unchanged.
- Standard derived e5db382e6e88c5ecd6e0d4ee0ff7c9c228c3c54cead3dadc8c3c3eba596e290e unchanged.
- Trial gate derived 72fc834d7733f40e6257ff92b3c199ea7dd8f40a485278378b5adf3a6ab7f74c unchanged.
- New operational-derived SHA 75dfe6bc39011d97629548c7ab83d6b27741e16c9fc781deb385376bebbe5dae. Bundle 1,828,056 bytes, live-stats.cjs 474,470 bytes; original 12-file/512KiB/2MiB limits and actual offline suite intact.

## Board durable updates and owned code retention

The operational variant replaces only the previously embedded fixture board manager while preserving actual #692 board implementation, separate SQLite WAL writer lease, signed relay and nonce protections. The separate release control DB now uses WAL/FULL and bounded writer timeout; additive control metadata records highest seen, pending sequence/digest and rejected sequence. Valid new signature is recorded before preflight; unsuccessful or interrupted uncommitted candidate is rejected durably. The retained active version can be older than floor after rollback; feed state distinguishes current, pending, rejected and not-new. Rejected signed board revision is not downloaded repeatedly on restart. Active/previous signed packages remain in control SQLite. Owned candidate directories are cleaned only after actual child exit and whitelist/hash checks, without recursive cleanup of unknown files or real board DB. Current owned candidate directories capped at 3, prior uncertain run dirs left untouched and startup fails closed at cap. Production must review actual installed prior run ownership/ACL; no real data deletion in this proof.

## Real clock fixed signed config and public status proof

`runtime-config.cjs` accepts exact fixed repository feed origin, 15-minute interval and distinct hash-pinned Ed25519 public keys only. Unknown fields/alternate origin/interval or keys fail. No production keys, alternative provider or default network fetcher. The actual clock is Date.now; feed transport is injected local fixture responses; immediate repeat does not refetch. Runtime controller coordinates signed feed cycles, publishes read-only safe status before/after core apply, and can schedule every 30 seconds while individual service checks remain 15 minutes (failed check minimum 1 minute). Existing signed feed and original updater gate unchanged.

Actual operational core serves `GET /api/update-service-status` from a bounded local snapshot (schema, service states, actual active version/sequence, floor/seen/pending/rejected, feed state/check times, retention counts and board gate state). It rejects POST/query, omits secrets/PIDs/paths/package bytes, and stale/unknown snapshot returns unknown service states rather than false 0 or online. This is the actual loopback HTTP path in offline fixture; no production Worker route or status publication is changed. Status snapshot availability is separate from actual service health.

## Proven drain before core stop

The operational actual core receives a private IPC message with a random token; gate closes, update timer stops, board controller finishes in-flight bounded requests, gracefully stops the owned child without forced kill, closes coordinator/store locks, removes only verified owned code, and ACKs exact token. The supervisor requires ACK before requesting ranking-shutdown and confirmed core exit. A missing/negative ACK sets durable quarantined state, leaves old core running and board closed, never launches another writer or candidate. Existing legacy rollback full-lifetime guard remains unchanged. This does not claim zero downtime for core changes.

## Local actual-core evidence

- Original updater exact validation PASS; durable board preflight seq2 rejection survives actual core drain/restart; signed feed rejected state avoids package download; actual clock +15-minute gate, immediate repeated check no download.
- Board seq3 accepted / seq4 startup rollback retains active seq3 and seen/rejected4. Same actual ranking PID: 23 successive health replies, zero failures; current owned candidate dir 1 and clean drain removes run dir.
- Signed core-only update drains actual board before core exit, active/previous/floor signed commit, original legacy active pointer 1.4.2 unchanged; saved fixture post, board seq3/rejected4 and HMAC replay refusal preserved.
- Runtime controller publishes actual safe status and real HTTP GET reports new actual version; arbitrary secret/PID fields absent, stale unknown, POST405.
- Explicitly failed drain ACK leaves actual old ranking health 200, board external 503 and durable new-coordinator startup refusal. Cleanup only exact test-owned child handle; no real data.
- Dedicated Windows/Linux CI required, prior six proof families rerun. All probes are offline actual runtime, not external service or load guarantees.

## Remaining production integration

The earlier integrated signed companion is still fixture-only; this operational derivative and real-clock controller must be incorporated into the reviewed signed companion package with protected installer configuration, actual authorized fixed feed pipeline and public key trust, secure controlled process/task/service ownership, real launcher/ACL and transition diagnostics. Do not merely remove the offline flag. Production publish route should relay safe status through existing Worker with independent stale truth. Real core/live collection/backup and Tailscale public continuity validation are separate. The new drain proof must retain ambiguous-write/no retry policy, legacy fallback guard, actual shutdown ownership. The code/ACL/key/autostart and explicit one-time operator maintenance approval gates are described in MIGRATION-REVIEW.md; no real keys, live data, PC or stable changes. Run no production commands.

Reproduce:
```sh
node prototypes/board-modular/staged/build-stage.cjs exact-v1.4.3.json derived.json
node prototypes/board-modular/trial-gate/build-trial-gate.cjs derived.json gated.json
node prototypes/board-modular/operational/build-operational.cjs gated.json operational.json
node prototypes/board-modular/staged/validate-stage.cjs disposable-base operational.json
node prototypes/board-modular/operational/operational-test.cjs disposable-base operational.json exact-v1.4.2.json exact-v1.4.3.json
```
