# A Garden Of Our Own — V9.5 review preview

This is the experimental expansion, NOT the live gift website. The production URL is unchanged.

## Play locally (Windows)
1. Extract the entire ZIP to a folder.
2. Double-click `Start-Preview.cmd` (requires Python 3 already installed). Or run `python preview.py` from this directory.
3. The browser opens http://127.0.0.1:8765/. Keep the command window open; Ctrl+C stops the server.
4. Reuse that exact address and the same browser profile to keep preview progress. A different port or browser has different storage.

macOS/Linux: `python3 preview.py`. Do not double-click index.html directly; file:// storage and browser behavior are inconsistent. The server binds only to loopback, not your network or the public internet. No paid service or third-party Python dependency. The existing Peach sticker may request its external GIF; it is not bundled. The rest of the garden uses local SVG/CSS/JS.

## Isolation
Preview saves use the V9 preview key on localhost. The live website uses a different origin and is not affected. No automatic transfer of the live garden's data into this localhost preview; tests used synthetic migration fixtures. Preview is a fresh game unless you previously played on the same origin. Saved collection is browser-local. Clearing site data can remove it.

## Review checklist
- Entrance, path, greenhouse doors, letter fold/unfold: check in normal/reduced motion.
- Grow the original six and confirm the letter unlocks without the extended nursery.
- Inspect all 18 flowers and all 58 palettes; compare distinguishing silhouettes and readability at small sizes.
- Arrange a mixed bouquet, switch layouts, recolor individual stems, add/position foliage, choose paper/ribbons, wrap, undo/redo.
- Save and duplicate arrangements; restore, rename, export PNG/SVG, reset and confirm collection survives.
- On a physical phone after a separately approved isolated deployment, check actual gallery saving, Safari/Chrome touch interactions, narrow viewport, text wrapping and performance. Localhost on the computer is not accessible from the phone. No public hosting or production merge authorized.

The QA artifacts contain actual Chromium screenshots and exported keepsakes. Automated tests do not substitute for human botanical/visual approval or native photo-library testing.
