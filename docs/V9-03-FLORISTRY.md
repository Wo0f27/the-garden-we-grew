# V9.3 — Floristry customization

2026-12-01. Owner requested next phase. V9.2 Chromium QA run 45856579684 verified successful. Changes restricted to v9-expansion; production main remains 8.20.

## Features
- Five individually selectable foliage types: classic leaves, eucalyptus, fern, olive sprig and ruscus. Count per type (classic 0–4, others 0–3), total bounded at 16; master greenery toggle hides without deleting selections. Foliage layers behind flower stems, independent of 12-stem cap, not draggable individually yet.
- Eight wrapping colors, seven paper patterns, eight ribbon colors, six ribbon forms, four finishes (satin, matte, organza-inspired weave, lace). Original material defaults and geometry retained. All new artwork independently authored SVG; no new third-party code/assets or runtime requests. Finishes are stylized textures rather than physical material simulation.
- Live preview, undo/redo and persisted bouquet snapshot include foliage and ribbon finish; PNG and SVG share the existing renderer. Existing additive schema v2, isolated preview key, original six gate, original and extended flowers retained. Legacy v1/v2 missing foliage receives four classic sprigs, missing ribbon finish satin; greenery=false still respected.
- Preserved every previous personal text field and existing material label; added neutral functional copy only.

## Verification
Prior renderer exact-match checks: 324 legacy material/visibility/wrap combinations with a 12-stem test bouquet, independent prior/new JS evaluation. 2668 model assertions passed in V8 harness (native Node/Chromium CI pending). Expanded tests include bounds, invalid inputs, independent counts, master toggle, undo/redo, distinct patterns/forms/finishes, 448 new color-pattern combinations, simulated mobile preview, SVG/PNG export and reload/reset. Max-foliage sample SVG 224711 chars / 838 paths; no real device timings inferred. Physical-device and visual review pending. No preview publication or production merge approved.

## Next phase
9.4 advanced bouquet arrangement, including foliage placement if approved. 9.5 saved bouquet collection.
