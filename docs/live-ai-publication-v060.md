# v0.6.0 reviewed AI publication candidate

This route is disabled by default. Set Cloudflare Worker variable LIVE_AI_PUBLIC_ENABLED=1 and a separately generated 32–128 character secret LIVE_AI_PUBLISH_TOKEN only after offline and live deployment tests. Use the existing KICK_GIFT_DB binding with a separate singleton table live_ai_reviewed_v1. Existing gift data is not modified. POST requires Bearer authentication; GET returns only validated, unexpired, human-reviewed entries matching fresh home ranking sessions. No public raw drafts, automatic approval or automatic publication. Existing momentum ranking remains the fallback.

Use the reviewed export from PR #221, after reviewing each exact draft. An administrator may POST its JSON to /api/live-ai-reviewed using the configured secret and Content-Type application/json, while it is still valid. Never commit tokens or draft/export files. An explicitly generated empty reviewed export with a newer timestamp clears the publication. Expiry is checked at read time; stale records are never returned. The singleton record is overwritten by a newer export, not an archival database. Disable the flag to stop public responses. Live D1 migration, deployment and Windows Ollama process must still be verified. No changes to the home server stable manifest are included.

Rows may carry an `article` (headline, lede, four paragraphs, category,
section) built deterministically from the reviewed fields. The public API
rebuilds that article from the validated row and rejects the whole document
if any character differs, so only the exact human-approved text is stored.
Rows without an article (exports made before the newspaper stage) remain
readable during rollout; the public page then assembles the body from the
reviewed summary and reason instead.
