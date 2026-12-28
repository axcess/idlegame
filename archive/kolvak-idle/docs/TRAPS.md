# Traps, Lessons & Rejected Ideas

## Rejected Ideas (Do Not Re-Suggest)
- No 3D canvas or twitch-aiming mechanics; keep gameplay 100% menu-driven and idle/semi-idle.
- No manual one-by-one inventory deletion; auto-sell/filter rules are a core requirement.

## Technical Traps
- Always clamp offline simulation elapsed time (`SIM_CONFIG.maxOfflineSec` / `maxOfflineTicksPerCall`) to avoid freezing the browser on tab wake.
- Scope Vitest `include`/`exclude` in `vite.config.js` (`exclude: ['archive/**']`) so archived v0 `node:test` files aren't picked up as failing Vitest suites.
- Separate 100ms live bar/text DOM patches from structural panel re-renders so `<select>` dropdowns and buttons keep focus while combat ticks.
