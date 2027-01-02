# v1.4.8 combined review fixture ONLY (STOP, not a release)

This isolated source recipe supersedes the **candidate** #921. Production stays on v1.4.6, SHA `e292f47bfe812993194908fa1e182345cc6f50d325c874c4219659410360dd06`. Do not merge/deploy, publish generated addon or edit stable manifests. No installed supervisor source, home PC service ACL/owner/port or actual production keys are accessed or confirmed. Synthetic IPC parent messages are solely a fixture, not a substitute for actual installed supervisor preflight.

Builds the exact #921 v1.4.7 frozen source plus the #918 board/chat modules, #919 gate, #920 core integration and #917 complete shared Web graph, with 111 immutable source hashes. No code is fetched from third-party ranking websites. Uses synthetic loopback-only data, dedicated dummy board/chat/signature keys, actual original updater unpack and regression tests, and original read-only Web adapter. The dashboard keeps Cloudflare official TV/board links; the PC bridge remains read-only. Existing archive and all unaffected collector files stay intact. Old private comments never upload or sync. Board new threads auto-publish only in the four configured categories; replies remain pending. Offline/trial/uncommitted writers remain disabled; wrong token fails; correct active pointer plus exact PID/token commit grants; revoke drains. Real keys, system integration, service restart, approval, and production endpoint activation require separate verified steps.

Run with Node24/26, Python, esbuild@0.25.0 and Playwright@1.56.1:
```
node prototypes/home-combined-148/hydrate.mjs .fixture-home-148
node prototypes/home-combined-148/build-fixture.mjs .fixture-home-148
node prototypes/home-combined-148/test-runtime.mjs .fixture-home-148
```
Generated `out/v1.4.8-isolated.json` and fixture-manifest (`release:false`) are discarded review artifacts, not a runnable production update package. Optional COMBINED_BROWSER=1 test uses two separate browser instances, fixture fixed creator room, 1480/390/320 widths, all external requests intercepted or blocked. No real broadcasts or real comments posted. Browser test and cross-platform CI must pass before further staging. Do not activate.
