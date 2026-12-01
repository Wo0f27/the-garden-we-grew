# V9.4 — Advanced bouquet arrangement

2026-12-01. Owner directed next phase. V9.3 Chromium QA 46544668837 confirmed success. Production main remains 8.20. Expansion branch only.

## Features
- Four flower layout presets: original fan, compact, airy fan, asymmetric. Selecting a different preset resets manual flower positions, preserves foliage positions and order. Existing 12-stem cap and flower angle/scale bounds retained. Arrange automatically resets both placement maps and original fan.
- Separate flower/foliage editing selector; each sprig receives a stable instance ID, independent bounded angle and scale, touch/mouse marker drag and existing accessible nudge buttons. Foliage editing markers distinguished and filtered by scope to limit overlap. All foliage behind flowers; no freeform XY or front/back foliage layer editing. Original tied-stem anchor retained. Foliage bounds ±58 degrees and 1.0–1.45 scale. Reducing quantity removes positions of deleted sprigs; disabling greenery keeps existing placements. Wrapping locks position controls.
- Additive v2 schema: arrangement and foliagePlacements, defaults original/empty, no preview key change; snapshots, undo/redo, reset, PNG/SVG and local save use same geometry. Editing instance metadata and markers excluded from standalone exports. No new external code/art or personal text changes.

## Verification
2690 assertions passed in V8 in-process harness. 80 exact legacy SVG comparisons across foliage counts, wrapping and greenery visibility with 12-stem bouquet and prior customization. Updated browser QA tests include mobile foliage marker dragging, preset, undo/redo, export and persistence; actual CI result and physical phone review pending. No public preview or merge approved.

## Next
9.5 saved bouquet collection, then visual review/release gating. No manual action required until preview review.
