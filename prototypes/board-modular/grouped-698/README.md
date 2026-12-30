# Grouped board update compatibility proof (OFFLINE DRAFT ONLY)

This branch is based on immutable operational-companion draft #693 head `de4999f870f37f147a6a86e2aca98ca080cdc684`. It does not change that branch, #692/#696/#698, the production manifest, existing module implementation, or any real server data. It adds only an isolated proof of packaging the grouped #698 module using the existing signed child ABI.

## Candidate identity and package

Read **exact raw source** `rankings/board-home-697.cjs` at #698 head `e97096686e2e952f9cacf6aee5247fbf4d48b451`, Git blob `99380b176b57f5027d09acf7f8fb7acf290b5428`. Use the existing #693 signed board manifest: `service=board, abi=1, sequence>accepted floor, sha256=SHA256(raw source), signature=Ed25519(canonical board manifest)`. The existing child uses the same `createBoard600`, `createBoardRelay600` and SQLite path. Only fresh ephemeral fixture keys are generated; neither the candidate package nor keys/signatures are saved to the repository, no production feed is published. The production sequence is deliberately unassigned.

The exact #692 baseline bundle (SHA256 79088f9b1772ca024fb361a161a07ed223d8907aad756e89fe852f1281f761d7), original updater v0.4.7, and #693 gated operational derivative (SHA256 75dfe6bc39011d97629548c7ab83d6b27741e16c9fc781deb385376bebbe5dae) are verified before running. We use existing offline installer, explicit fixture marker, actual signed feed stage, real core process, and unchanged external trial/HTTP gates. Sequences 2–6 are synthetic. For multiple rapid failure/rollback exercises we call the existing signed envelope stage directly inside the disposable fixture; this does not simulate feed time or change its 15-minute production interval. A fresh fixture launcher also exercises actual injected-feed download/validation/staging with real-clock scheduling.

## Tests

- Actual core PID unchanged across board swaps and continuous endpoint HTTP 200. SQLite writer exclusive lease blocks a second owner. No public endpoints or real user data accessed.
- Legacy synthetic rows and HMAC nonce replay survive child replacement, sequence rollback failure and restart.
- #1 deletion preserves title and post number; #1000 remains ended; successor link and hard deletion tombstone preserved.
- Signed candidate that passes disposable preflight but fails actual database startup rolls back to accepted child. Earlier released source used with a **new test sequence** verifies old-schema-compatible rollback does not publish trip tokens; legacy response deletion followed by grouped module startup erases leftover token. Monotonic floor rejects replayed older sequence. Raw passphrase is never submitted to child; original #698 edge/unit/browser tests separately cover non-persistence and raw passphrase clearing on the public form.
- Current operational derivative external gate proof using exact #698 bytes: rejects signed reads/writes/delete and invalid HMAC while a core trial is uncommitted, rollback preserves content, queued candidate remains deferred, identical blocked request executes exactly once after commit. Original updater validation, Windows 2022 + Ubuntu 24.04 hosted workflow. Historical gated derivative proof is retained as a separate final step (not a substituted pass).

### Historical fixture caveat

At exact #693 head de4999f8, historical gated proof run 52698023877 was successful on Windows and Ubuntu; operational integrated 52698026141 and operational drain/status 52698026188 also succeeded. Our Linux local Node 24.24.0 reproduced `no verified startup rollback` twice in the historical gated derivative startup, before its external-gate assertions. Hosted Ubuntu used Node 24.22.3, and exact gated and operational bundle hashes match. The runtime difference is observed, not established as causal. The current operational derivative passed the equivalent full protection proof locally with exact #698 module, and the historical proof remains separately required in this new hosted workflow. No historical test result is overwritten or waived.

This does not authorize initial migration, signing trust provisioning, actual installation, publishing a feed, or promoting the stable manifest. The existing #693 documented actual-machine ownership/ACL/autostart and trusted key gates remain mandatory. A production release also requires review of #698 edge/UI/relay capability negotiation and coordinated deployment after actual home support. Do not merge this fixture as a release.
