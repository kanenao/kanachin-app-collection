# Ranking health 241 / r153

- 2026-11-30 04:44 JST: reported health payload 284,168 bytes including Markdown wrapper; old 65,536-byte cap incorrectly treated it as offline.
- Legacy compatibility: bounded 2 MiB read with a summary query hint; only whitelisted health fields are returned/cached by Cloudflare. Existing home server may ignore the hint. No stable home bundle change in this PR.
- A failed probe is not proof of maintenance. A valid ranking remains visible during a transient failure (30 seconds from last successful response), then normal Cloudflare failover resumes. Never relabel cached data as freshly fetched.
- Follow-up: implement native lightweight health summary at home origin, separate large event detail payloads, and verify live deployment. No changes to gift persistence or scoring.
