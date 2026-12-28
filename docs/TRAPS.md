# Traps, Lessons & Rejected Ideas

## Rejected Ideas (Do Not Re-Suggest)
- No isometric grid or hallway/classroom tile-building; use Campus Program Slots & Synergies instead.
- No fast-twitch clicker mechanics; keep pacing slow, cozy, and multi-day zen.
- Do not pull code or styling from `/archive/`.

## Technical Traps
- Always clamp offline catch-up elapsed time (`CALENDAR_CONFIG.maxOfflineSec`) to prevent tab-wake freezes.
- Keep `exclude: ['archive/**']` in `vite.config.js` so Vitest ignores archived `node:test` files.
- Set `flex-shrink: 0` on scrollable journal log rows so entries never collapse at the log cap.
- Separate live progress-bar DOM updates from structural panel re-renders so `<select>` dropdowns never lose focus.
