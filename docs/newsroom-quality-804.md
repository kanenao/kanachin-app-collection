# AI newsroom quality preview (offline review only)

Publication stays paused by `EDITORIAL_PAUSED803=true`. No public route, cron,
media acquisition, paid model call, or home deployment is enabled by this draft.
The new `quality-preview804` operation is an internal preview of synthetic or
existing verified wire state, not the final publishing path.

## Measured failure prior to pause
A production read of the public desk on 2026-12-31 JST observed 115 autoNews items
with all three text fields, but 0 classified stills, 0 classified speech, and 0
classified comment samples. There were no image attempts in that cycle and two
comment attempts. The existing writer allowed numeric/template-only output and
the browser also generated metadata-only briefs; these are not content reports.
No further public raw content was fetched or stored.

## Preview rules
* Article: a specific independently agreed official saved still classification
  or meaningful anonymous expression counts; no generic person/room/image class.
* Newspaper: two independent evidence kinds (still and comment, or one with a
  comparable same-slot significant public metric change).
* Breaking: a fresh still or classified comment sample, or a comparable
  significant numerical bulletin explicitly marked numeric-only. No fabricated
  subject, cause, speech, identity, intent or location.
* Private, unconfirmed Nico provider type, channel/official, simple/stale and
  changed-session/title material are excluded. Only the existing verified
  official-live-thumbnail source is accepted; legacy state without its exact
  source marker is not promoted.
* Exact duplicate comment events are removed; repeated short expressions at
  different times can contribute but identical text is capped at three. Only
  anonymous category counts survive. Count is obtained messages, not distinct people.
* Existing collection work limits and image cooldown remain unchanged. Added
  diagnostics distinguish eligible image candidates and active cooldown.
  Important: two work slots per cycle and one image attempt per eight minutes
  do not cover every broadcaster; the preview reports observed, excluded,
  awaitingEvidence, article, paper and breaking counts separately.

## Still required before any release
No live upstream coverage or model accuracy is asserted from fixtures. Need
review of output quality, real source availability under existing limits,
integration and review of the isolated responsive preview renderer without recreating metadata-only articles, a publication
decision from the owner, and an independent production rollout plan. The pause
gate must not be removed in this draft.

## Offline preview second pass
The renderer is an isolated fixture-only module, not imported by the Worker or
existing public routes. It derives each section count from eligible distinct
content, not from observed slots, and shows checked-at JST, evidence source/time
and collected comment count. 1480, 390, and 320px Chromium passed with zero
requests and zero horizontal overflow. The preview is explicitly labelled as
synthetic / paused. It does not render actual thumbnails, comments or media.

Image attempts now alternate the last actually selected platform, not cron
round parity. Across 13 synthetic cycles at 150-second spacing (four cycles per
8-minute cooldown), the attempted platforms alternated Nico/Kick/Nico/Kick;
maximum one image and two comment reads per cycle remains unchanged. No attempt
is made for a platform without a new eligible frame; other platform may use the
existing budget. The existing image classification/anonymous count collection
limitations and production OFF gate are unchanged.
