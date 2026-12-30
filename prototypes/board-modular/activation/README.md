# Signed core-only activation (offline actual-core proof)

This is the next nonproduction stage of #693. It does not install, change the stable manifest, publish a real feed, touch a Windows user machine, or operate on real data. Fixture marker + explicit confirmation, offline mode and exact pinned baseline are required. The generated 1.4.4, 1.4.5 and 1.4.6 are **synthetic version-only test derivatives** of the existing exact 1.4.3 offline stage, not releases or new version promises.

## Design

- A separate exclusive OS-backed SQLite coordinator lease plus FULL-synchronous durable journal tracks active, previous, activation floor, highest seen sequence, pending, transition phase and run ownership. Signed accepted bundle bytes and immutable version identities are retained for re-verification. Baseline exact SHA e5db382e6e88c5ecd6e0d4ee0ff7c9c228c3c54cead3dadc8c3c3eba596e290e is pinned.
- Core candidate must be independently Ed25519-signed, ABI/version/sequence compatible, SHA-256 exact, higher than seen/floor and not reuse any version. The original 0.4.7 updater's fixed path and 12-file whitelist, size and full offline validation suite stage it using only an injected offline byte fetcher. The actual running core PID does not change during preparation.
- A feed cycle applies only verified staged core when its exact pending sequence matches the feed and journal. Board-only feed does not invoke core replacement. Existing AUTO_UPDATE=0 intent disables the automatic cycle. The fixture timer can call independent feed cycles; the feed's clocks enforce 15-minute checks; tests use injected data and simulated clocks, not live fetches.
- Before replacing core: reverify signed stored bytes and every staged file. Mark transition intent before requesting the owned core to stop; proceed only after actual process exit. Board writer lease is independently checked; if ownership is uncertain no candidate may open the board. Existing modular board lease remains held for child lifetime. Verified rollback can leave board disabled if its writer is not proven free, rather than create a second writer.
- Trial must pass repeated actual ranking HTTP health and signed board health (including hard-delete capability when enabled). Then one SQLite transaction selects active/previous/floor and marks running. Failed trial stops and confirms candidate exit, marks pending rejected (seen sequence retained), and reopens previous selected active. Clean restart re-verifies exact accepted bytes. If accepted startup fails, fall back to stored previous with activation floor unchanged. A confirmed-stop interruption resumes the old verified active and rejects the interrupted candidate; dirty/uncertain run journal refuses any launch. No guessed PID kill or automatic orphan recovery.
- Original updater active.json is intentionally kept at exact legacy 1.4.2 rollback selection. New signed coordinator's distinct journal selects the modular core; never cause an unaware old supervisor to auto-launch a modular bundle. Previous #693 original start.cmd/start-board.cmd compatibility and actual bootstrap/legacy guard tests remain unchanged. This stage does not yet wire the new coordinator into the production launcher.

## Evidence

Local Linux final fixture used actual derived 1.4.3 runtime and actual board HTTP:
- Board-only signed update: same ranking PID, 29 successful HTTP health probes, zero failures; board child changed independently.
- Core invalid signature rejected before stage; exact stage retained running PID. Synthetic 1.4.4 core board-health failure → verified actual 1.4.3 rollback, local transition 8,523 ms.
- Synthetic 1.4.5 interrupted after confirmed stop → durable journal reopened old verified active, no sequence replay.
- Signed feed core 1.4.6 activation → actual healthy core, previous 1.4.3 and floor 4 committed atomically; local transition 1,463 ms.
- Saved synthetic post, confirmed deletion (test-only), replay rejection, board sequence 2 retained; clean restart preserves accepted version. Injected accepted-startup failure rolls back 1.4.3 while floor 4/seen 4 remain. Dirty journal refuses second actual core. Original updater legacy selection unchanged.
- These are local offline fixture transitions, NOT public Tailscale/Funnel outage guarantees, actual live acquisition validation or production version changes. Dedicated Windows and Linux CI is mandatory.

## Remaining production gates

1. Integrate this coordinator and scheduler into the reviewed, signed companion supervisor/bootstrap while preserving both existing no-argument launcher paths and normal runtime environment, and use original updater preparation only, never a concurrent legacy updater. Production activation of any core requires real health/status and a vetted same-ABI policy. Core trial traffic/writes should be gated until commit, or explicitly proven backward-compatible; this offline test only sends health during the trial. A legacy fallback must hold its writer lease for its entire lifetime.
2. Durable core pending/rejected reconciliation and bounded fixture code retention are now tested below. Production integration still requires protected staging ACL/reparse-point review, cross-process ownership, status and bounded release metadata lifecycle. Board module retention/rejected-state persistence remains separate.
3. Production key ownership/pinning/rotation, fixed signed release publishing pipeline, ACL/reparse-point-safe directory and local service/autostart/process identity proof remain external deployment/approval gates. No private production key generated, collected or stored here. Preserve signed-only acceptance and separate board/core keys. Operator must approve one planned maintenance installation; until exact installer and real Windows validation complete, do not ask the user to execute anything.
4. Actual live acquisition/load, public status announcements and external outage recovery are separate real-environment acceptance checks. Board-only updates are specifically designed to preserve ranking; core updates still stop the single core for controlled health/rollback. No zero-downtime claim for core.

Reproduce using a disposable exact updater base and immutable #692 input:
```sh
node prototypes/board-modular/staged/build-stage.cjs exact-v1.4.3.json derived.json
node prototypes/board-modular/staged/validate-stage.cjs disposable-base derived.json
node prototypes/board-modular/activation/core-activation-test.cjs disposable-base derived.json exact-v1.4.2.json exact-v1.4.3.json
```

## Durable pending and bounded fixture package retention follow-up

The core owner exposes durable activation floor, highest attempted sequence, actual active version and verified pending sequence/version/SHA. Signed feed rechecks that state before and after download. Rejected seen sequence is `rejected` (no download), rollback target below floor is `not-new` (not installed), matching persisted pending is `pending` (no redownload). A clean process restart between staging and applying reopens the old selected core with pending intact; a new feed instance applies the exact stored candidate after re-verification, with no second package download.

At most three retained raw core package bodies (active/previous/pending plus any blocked old artifacts subject to the 3-body admission cap). Only unselected code in an exact fixture-owned version directory can be archived: known signed file whitelist, byte identity, plain directory/files; partial verified cleanup can resume. Unknown or modified files and legacy active version are preserved, and new staging is blocked at capacity. Small immutable version/sequence metadata remains for downgrade prevention. This does not delete any live data, user files or production update folders. Production needs reviewed path/ACL ownership and metadata retention policy.

Final local Linux actual-core proof: 22 consecutive core health samples during board-only update, no failures; signed core failure rollback 8,691 ms local; signed success after clean pending restart 1,667 ms local; rejected and rolled-back signed manifests caused no package downloads or core restarts. Unknown fixture marker survived cleanup; after test itself removed only that marker, retired verified code archived and retained body counts returned to 1/2. Saved post, deleted fixture absence, board seq2, nonce and original legacy version selection unchanged. These are offline fixture results, not external outage times.
