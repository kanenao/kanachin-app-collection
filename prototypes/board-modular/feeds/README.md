# Signed independent service feeds (offline proof)

This is a nonproduction follow-up to #693. It deliberately requires RANKING_OFFLINE_TEST=1 and an injected fetcher. No live feed requests, private signing keys, manifest publication or production installation. The URL prefix is a fixed reserved release directory proposal, not a currently published feed.

- Separate board and core trust keys, exact signature domains, strict schema/fields, ABI 1, monotonic sequence, fixed package names and fixed repository origin. Redirects rejected, bounded streaming downloads (manifest 16KiB, board 256KiB, core 2MiB), exact SHA-256 before staging. Core version transitions must match the provided installed version and monotonically increase.
- Check each service independently every 15 minutes using separate clocks and bounded single-flight; a failed check retries no faster than 1 minute. Invalid signatures do not trigger package downloads. A failed or outdated service cannot stop or block the other. The clock is simulated for deterministic tests; no 15-minute sleep is claimed.
- Stage board package into the existing private atomic local `board-release.json` envelope; manager re-verifies signature, code integrity and durable activation floor on its own. Stage core into separate `core-pending.json` only; the actual original updater is used to validate the exact whitelist and bytes in the test. No core activation during this feed stage. Staged package is never advertised as installed.
- Durable existing pending envelope checked before replacement: lower sequence, sequence reused with different digest, invalid file or signature fail closed. No duplicate restart; a board activation is confirmed only by actual child status and durable floor.
- Existing #693 actual core regression is repeated with the real v1.4.3 offline board source: bad core signature does not block independent board update; actual board child PID changes while same ranking PID serves health, core pending package never activates, invalid child candidate rolls back, HMAC/nonce/retention/lock/hard deletion fixtures unchanged.
- Tests use ephemeral signing keys and locally injected responses; no user environment secrets or real data. Local Linux run: original updater exact derived offline suite PASS; signed feed safety PASS; actual ranking `/health` 138 consecutive 200, no failures, with board update/rollback.

## Real release gates remaining

The current companion stays offline-only. A production signing authority and distinct public key provisioning/secure rotation must be decided by the operator; never store private keys in source/GitHub/user chat. Reserved feed origin and release files must be published by the authorized pipeline before network activation. Future production poller needs a protected staging directory/ACL/symlink review, durable pending and activation reconciliation after process restart, timer lifecycle integration and status reporting; a pending core must go through the actual serialized core maintenance state machine with exact signed core version, original updater tests, verified coordinated stop/health/rollback. This draft does not auto-update production core or board. Do not present a staged file as a successful update. #692, stable manifest and user PC remain untouched.

Run using disposable original v0.4.7 validation base, exact #692 v1.4.3 candidate and the existing derived offline builder:
```sh
node prototypes/board-modular/feeds/feed-safety-test.cjs
node prototypes/board-modular/staged/build-stage.cjs exact-v1.4.3.json derived.json
node prototypes/board-modular/staged/validate-stage.cjs disposable-base derived.json
node prototypes/board-modular/feeds/real-feed-test.cjs disposable-base exact-v1.4.3.json derived.json
```
