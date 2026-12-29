# Offline bootstrap and companion supervisor proof

**This is not a user installer or a production release.** It requires a disposable fixture marker, a unique explicit confirmation string, and the original offline mode. Never create that marker on an installed ranking server. No stable manifest, launcher or installed code is changed by this branch.

## What this stage tests

The prior staged prototype independently updates the board child in the real offline core. This companion tests the one-time supervisor transition, which the original 0.4.7 updater cannot perform (its fixed 12-file allowlist does not contain supervisor or updater).

- Original executable bytes from validation base ZIP (SHA-256 9a7460f9840a7176f49f607183ff576c3d203f346df5f4721ca2f9c1261f9085), original supervisor/launcher/updater exact SHA-256, immutable 1.4.2 rollback bundle c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b, immutable #692 1.4.3 hard-delete input 79088f9b1772ca024fb361a161a07ed223d8907aad756e89fe852f1281f761d7 and derived OFFLINE-only candidate e5db382e6e88c5ecd6e0d4ee0ff7c9c228c3c54cead3dadc8c3c3eba596e290e.
- A signed manifest covers candidate/old bundle, original supervisor, helper, guard and new supervisor bytes. Verification precedes staging, and both original updater test suites run against disposable data. The tests use a separately generated ephemeral Ed25519 key; production trust must be provisioned separately and securely. Board release key and bootstrap signing key are separate; relay HMAC secret is never persisted or logged.
- Trial actual `hybrid-v1.4.3` core is started in isolated offline data. Confirm three successful rank /health replies and signed board health (including #692 hard deletion); record intent/running in durable SQLite journal. Stop actual child and confirm its exit before committing. Failure starts exact `hybrid-v1.4.2` under full-lifetime legacy board writer guard; if that guard cannot be acquired, legacy ranking can run with board disabled rather than two writers. Core version remains unchanged on failed trial.
- Backup exact original supervisor before atomic candidate replacement. Durable journal gates installed launch; interruption leaves original or candidate with non-installed journal, never an unverified automatic launch. Explicit recovery only when prior child exit proven, loopback port free and exact signed artifacts / backup match. Atomic file replacement does not unlink original on failure.
- Companion acquires exclusive coordinator lease and refuses to start when previous journal is not clean. A forced companion crash while a real core is running blocks relaunch, even after test cleanup makes its port free. No PID-based guess or unsafe automatic recovery. The test cleans up only the PID captured from its own disposable fixture.
- Core source acceptance is checksum-verified at every companion launch; no arbitrary download or public network request is added. Existing original launcher/updater are not edited in the fixture. The installed companion is launched with test arguments only.

## Remaining production blockers and operator approval

The original supervisor is outside the old updater allowlist. We must build a **separately signed Windows bootstrap installer** with a trusted administrator-owned release key and verify the installed binaries, actual service/scheduled tasks/startup launcher, account and volume, and protected ACL/reparse-point-safe staging paths. An operator must approve a **one-time planned maintenance interruption** and the actual exact release/signature before any change. The old auto-start and update jobs must be stopped/disabled temporarily, original processes confirmed stopped using real Windows process/service identity (not just port-free, PID guess or environment), and a recoverable backup of the original launcher/supervisor/updater/config made. This proof never operates Windows service/Task Scheduler or actual data.

The current companion is deliberately offline-only and **does not implement the normal 15-minute core auto-update loop, production no-argument start.cmd compatibility or independent signed-board release downloader**. Those are release blockers, not deferred optional polish. The future installed supervisor needs secure config/key provisioning without secrets in arguments, verified core update channel/migration map, restricted module update feed with signature/pinning/cooldowns, installed service startup semantics, process/child ownership and orphan recovery. Current dirty-journal behavior intentionally fails closed; operator recovery must verify processes/leases and data-safe state. Runtime board health should be reported separately from ranking on public status. Existing per-service edge cache #691 remains independent.

If an actual update attempts to roll back from modular board to the old monolith, guard ownership must remain held for that old process's **whole lifetime**. If lock cannot be proven, old core may run with board disabled and display accurate unavailable status. Never run old and new board writers simultaneously. Same-schema compatible changes only; any database schema change must have separate atomic migration/backup/rollback plan. The exact hard-delete candidate was used only as the source for this test; #692 and its CI results stay immutable.

No downtime guarantee: the tested trial includes actual local core health but no external Tailscale/Funnel, normal live collection, or actual Windows service migration. The original supervisor's 5-second forced kill and 25-second health check are not a public outage upper bound. A real one-time interruption should be measured and disclosed after actual installer validation, then ordinary board-only changes can avoid a ranking restart. Do not ask the user to install this prototype.

## Reproduce

Extract the exact original validation base ZIP into a disposable folder (do not use installed files), derive the offline stage via the prior `staged/build-stage.cjs` from exact #692 input, and run:

```sh
node prototypes/board-modular/bootstrap/bootstrap-test.cjs <disposable-base> <exact-v1.4.2.json> <derived-offline-test.json> prototypes/board-modular/staged/supervisor-guard.cjs
```

The test itself creates and destroys three disposable fixture roots, generates keys, signs this exact package, exercises invalid confirmations/signatures/bytes, actual old fallback, interrupted replacement recovery, signed install/start/stop, and crash/orphan fail-closed. Local Linux proof passed. Dedicated Windows/Linux CI is required; no stable activation.
