# v1.4.11 combined review ONLY (STOP, not release)

Successor to frozen #927 v1.4.10 review artifact 18469490282 (untouched), keeps exact 111 pinned sources from #927 (#924 signed chat renewal/headroom guard, #926 twelve-member official roster). Production remains v1.4.6. User-reported home dashboard top link had href="/" while legacy collector / deliberately returns JSON. This fixture adds a static, same-domain /home portal in the existing managed Home bridge before sidecar dispatch; available even while the frontend sidecar is unavailable (when HOME_WEB_ENABLE is enabled). Home-only exact `href="/" id="topPage308"` rewrite to /home; public Cloudflare V23 source unchanged. No root / JSON or API contract changes, no default external redirection. Portal links to /dashboard existing Nico/Kick rankings/creator search; existing public TV / board / public top links are explicitly labeled and require user click. GET/HEAD only, POST405, fixed HTML/CSP no scripts/forms, no admin/write endpoints, no secrets or external requests.

Actual isolated HTTP verifies /home available without sidecar, status/content security/GET/HEAD/POST denial, root JSON still returned for browser Accept:text/html, /dashboard heading/link and existing 12 roster. Real loopback Chromium 1480/390/320 tests actual /dashboard→/home→/dashboard, TV/board link href without navigating outside. Existing two independent shared chat browsers/board/old archives/lease rollback and fail-closed measured headroom guard maintained. CI four Windows/Linux Node24/26 builds + artifact download re-verification, exact hashes compared across jobs. No production raw bundle/manifest or real PC changes, keys, data, restarts, external account changes; generated artifact release:false. #923 actual operator preflight and separate approved release packaging remain required.

Run only in isolated fixture directory:
```
node prototypes/home-combined-1411/hydrate.mjs .fixture-home-1411
node prototypes/home-combined-1411/build-fixture.mjs .fixture-home-1411
node prototypes/home-combined-1411/test-runtime.mjs .fixture-home-1411
```
