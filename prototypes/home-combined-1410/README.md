# v1.4.10 combined review ONLY (STOP, not release)

Successor to #925 v1.4.9 frozen review artifact 18458138625 and #922 v1.4.8 frozen artifact 18445247695; both stay unchanged. Production remains v1.4.6. This source-only isolated recipe retains exact #925 architecture, 111 pinned inputs, and only changes the frozen Web ranking HTML pin to the #926 exact merged v23 blob (main be233df6…, SHA256 20df43946f0b3ddfc9758e18efa09181d9e24aaa6b6689357c12a1b2cff9c3a0), twelve-member official listing checked 2027-01-02 JST; dedicated Web CI 53305297192 PASS. No broadcaster data/history deletion, no departure time inference. Build and actual isolated PC dashboard verify exact 12 IDs and date. #924 long-watch/share+quota guard is retained unchanged, #923 engine/owner/port/backup preflight remains required; no measured headroom guarantee. Existing isolated board/chat/gift history/lease/rollback tests and two independent Chromium contexts (1480/390/320) are re-run. Four Windows/Linux Node24/26 builds + review-only CI artifact re-download; compare output hashes across all four before accepting frozen review. No release artifacts in git, no stable manifest nor public raw production paths; fixture-manifest release:false. Actual PC and Cloudflare production deployment, keys, DB, restart, new feature activation and billing remain untouched.

Run only in an isolated fixture directory using Node24/26, Python, esbuild@0.25.0 and Playwright@1.56.1:
```
node prototypes/home-combined-1410/hydrate.mjs .fixture-home-1410
node prototypes/home-combined-1410/build-fixture.mjs .fixture-home-1410
node prototypes/home-combined-1410/test-runtime.mjs .fixture-home-1410
```
