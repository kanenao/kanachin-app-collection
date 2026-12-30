# Board-only update architecture proof (not a release)

This directory is an isolated engineering prototype. It is **not imported by the production Worker, ranking server, board, updater, or supervisor**. It must not be run against the actual ranking data directory. Do not add it to the stable manifest.

## Verified boundary

Home v1.4.2 bundle SHA-256 `c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b` embeds the board in `live-stats.cjs` as `moduleBoard600`. It exposes a separate SQLite `board-v1.sqlite`, WAL, explicit close(), a signed relay including nonce storage, and a single HTTP handler at `/api/internal/board-v1`. No ranking SQLite handle is passed to that board module.

The existing installed supervisor stages and tests candidate files while the old process runs; however its single ranking HTTP child must stop before the replacement can bind the same port. It then verifies health and rolls back if necessary. Board-only updates therefore still restart every home ranking feature. Web-only changes already deploy without changing home. The public edge continuity protection is separate (#691).

## Proof

- A private IPC board child opens only the board database; no additional listening port or public endpoint.
- A narrowly scoped Ed25519 signature verifies service, sequence, DB/API ABI and exact package SHA-256 before use. The prototype uses an ephemeral test signing key, never production secrets.
- New code first opens a disposable SQLite database and checks the existing board's health capabilities. Old child continues handling requests during that check.
- Stop accepting new board requests, boundedly drain in-flight responses, close/terminate old child and await confirmed exit before opening the durable board test DB. No automatic replays of ambiguous writes. If exit cannot be confirmed, quarantine rather than start a second writer.
- A startup failure rolls back to the previous compatible module; the ranking fixture keeps answering HTTP requests without changing PID. Replay nonce records and saved posts survive board replacement.
- Only reviewed, signed executable source is accepted; this is not in-process hot reloading or a general remote command interface. The child is not a security sandbox.

Run locally from repository root with Node 24 (or supported Node 22 with node:sqlite):

```sh
node prototypes/board-modular/proof-test.cjs live-ranking-updates/v1.4.2.json
```

The test checks the exact immutable 1.4.2 bundle hash before extracting its real board module, generates a throwaway signing key and a temporary database, creates/approves one synthetic post, verifies signature/replay failures, proves staged invalid candidate does not stop the old child, upgrades only the board child, injects a startup failure, verifies rollback/data retention and rejects downgrade. It concurrently performs HTTP checks of a **synthetic core** ranking endpoint. It does not run the actual ranking collector, touch production SQLite, access online sources or publish posts. Test code immediately removes its disposable database.

## Gates before any future production migration

1. Restore official remote connectivity; stabilize the existing release. This prototype cannot repair Tailscale/Funnel and does not eliminate initial core restarts.
2. Agree on a one-time migration: replace only the board wrapper with the IPC bridge (preserve the existing Worker HMAC/nonce, permissions, input validation, rate limits, timeout/body size and HTTP routes). Existing board DB remains located under the original home data directory. During migration stop the in-process old board store before enabling child. Ensure core shutdown propagates to child and supervisor detects/cleans orphan children. Do not keep two board writers. No change to ranking's own single writer.
3. Extract the board module into an independently versioned release maintained separately from core; pin a dedicated administrator-owned public signing key out of band. Never reuse the relay HMAC key for signing. Build exact source reproducibly; only accept a fixed authorized release origin and board-scoped packages, not arbitrary paths, URLs, dependencies or scripts. Use protected staging directories/ACL and independently verify bytes when executing. Verify current packaged board candidate (including pending #692 changes) against this boundary before migration.
4. Introduce durable atomic selection/rollback journal, monotonic version floor across process restarts, trusted current/previous package checks, crash recovery and bounded retained candidate files. Prototype stores selection in memory only; **not safe as an installed updater**. Require OS-backed single instance/lock across parent restarts and orphan handling. Process startup must fail closed if any writer ownership is uncertain.
5. Only same-schema, backward-compatible board code changes can use this rollout path; schema migration needs separately planned atomic DB version/backup/recovery, not covered by startup health or the signature. Test an actual copy of the schema with sanitized fixtures and downgrade compatibility. Do not manipulate or copy the user's live DB in this proof.
6. Integrate hourly retention scheduling, per-service version and health, explicit board updating/503 retry guidance (write requests not retried automatically), diagnostics without secrets/content, child restart policy, bounded requests and backpressure. Ensure no broad ranking network calls/credentials inherited by the child.
7. Test original supervisor/update package on exact Windows + Linux and real ranking startup/collection under a local sanitized test environment, with old board data, interrupted IPC, crash/restart, Windows file handles, rollback/replay, external HMAC/public board routes and existing ranking endpoints. No deployment until those gates pass. The initial migration necessarily restarts the current monolith once; after that only compatible board changes can be independently rolled out. Core changes still need existing restart until independently moved behind a stable supervisor/proxy.

Status: prototype only. No actual public or home version, manifest, updater or data change.
