# Home health summary 241 / v0.5.107 candidate

`GET /health?summary=1` selects a bounded, allowlisted projection of the current snapshot: server status/version, timestamps, counts, staleness, sources and coverage counts. No event standings, jobs, raw rows or arbitrary diagnostics are copied. The existing `/health` response is unchanged for legacy consumers. Cloudflare PR #135 requests the summary and tolerates older servers. Ubuntu and Windows smoke tests verify the route, legacy compatibility and size below 4 KiB. Stable manifest remains v0.5.106 until validation and promotion.
