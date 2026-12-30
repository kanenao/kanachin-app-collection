# Trial external board write gate (offline actual-core proof)

The prior exact derived bundle e5db382e6e88c5ecd6e0d4ee0ff7c9c228c3c54cead3dadc8c3c3eba596e290e is unchanged. This builder uses that exact input and changes only the existing OFFLINE_TEST-gated board wrapper, producing a separate test derivative:
- SHA-256: 72fc834d7733f40e6257ff92b3c199ea7dd8f40a485278378b5adf3a6ab7f74c
- Bundle bytes: 1,819,932; live-stats.cjs bytes: 466,412, original updater size/whitelist limits intact.

No production update package, actual home installation or public feed is created. The gated variant is accepted only by the offline fixture core coordinator with exact pinned baseline. Existing default standard test artifact remains compatible.

## Gate

The actual existing signed `/api/internal/board-v1` wrapper checks a read-only SQLite journal for its exact core sequence, current process PID, committed active identity and run=running plus phase idle/staged. Initial bootstrap trial flag closes the gate even if core and board health pass. Missing, uncertain, mismatched or locked state fails closed. Old stopping phase, candidate starting and healthy uncommitted trial reject all external non-health board actions (including reads that consume read-budget), before forwarding to the board child; no post, delete, report or nonce side effect from rejected non-health requests. Signed health still passes through existing HMAC/nonce validation; invalid health signature rejected. Normal committed active opens automatically only after atomic journal commit, without an extra restart. Independently staged board code is not activated during core trial; its update is permitted after committed active.

The trial fixture health response adds an externalBoardOpen boolean, not secrets, for verification. Existing health may perform internal board maintenance/nonce storage; this proof specifically blocks external non-health operations, not all internal same-schema DB bookkeeping. Any destructive or non-backward-compatible schema change is outside this path. Production must review trusted local journal/IPC path, protected ACL, public route and actual Windows process ownership before enabling it.

## Local actual-core evidence

- Original updater exact derived offline syntax/all six tests PASS.
- Initial bootstrap trial actual health succeeds but external signed new request 503; normal committed startup opens gate with no blocked post saved.
- Board-only signed seq2 changes child PID while committed core PID unchanged.
- Old stopping phase and healthy uncommitted synthetic candidate: signed new/hard-delete/thread all 503; invalid HMAC health 401. Deliberate healthy-trial rejection returns verified old core and opens gate, original saved post visible, blocked post absent.
- Successful synthetic core commit opens gate atomically; board seq3 staged during uncommitted trial remains seq2 until commit, then independently updates with the same new core PID. The exact signed external request refused during trial succeeds once after commit and replay is rejected (429).
- Legacy updater active pointer stays 1.4.2; prior legacy guarded fallback and launcher tests unchanged. Candidate numerical versions are synthetic fixture outputs, not releases.

Dedicated Windows/Linux CI tests both original updater and actual local gate/rollback. No user machine, actual network source or production data used.

## Reproduce
```sh
node prototypes/board-modular/staged/build-stage.cjs exact-v1.4.3.json derived.json
node prototypes/board-modular/trial-gate/build-trial-gate.cjs derived.json gated.json
node prototypes/board-modular/staged/validate-stage.cjs disposable-base gated.json
node prototypes/board-modular/trial-gate/trial-gate-test.cjs disposable-base gated.json exact-v1.4.2.json exact-v1.4.3.json
```

Next gate: reviewed signed companion integrates the new core coordinator and trial flags with existing no-argument startup, guarded legacy fallback, durable feed reconciliation and bounded code retention. Real Windows installer/ACL/autostart identity, operator key provisioning, authorized feed publishing and one-time intervention approval still outstanding. Do not deploy or run this prototype on the real server.
