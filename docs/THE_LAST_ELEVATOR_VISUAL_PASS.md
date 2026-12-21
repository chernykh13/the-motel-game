# THE MOTEL — The Last Elevator visual pass

## Direction
Move away from geometric placeholder SVG scenes toward atmospheric, detailed 2D pixel-art environments with strong perspective, low-key lighting, textured decay, and readable silhouettes. The reference is the mood and visual language of The Last Elevator; do not copy its compositions, assets, characters, or layouts.

## Scene 01 — Reception
Composition: fixed viewpoint from the public side of the lobby, with the reception counter in the foreground, a rain-streaked window and key rack to one side, and the corridor opening visible in the background. Warm desk lamp light contrasts with cold fluorescent spill from the corridor. Surfaces are stained, scratched, damp, and worn. Interactive objects remain separate from the artwork.

Gameplay readability:
- Keep the guest standing area clear so a full-body visitor sprite can be layered over the scene.
- Keep the phone, ledger, keys, window, and owner's-room doorway as independent hotspots.
- Keep the time display, dialogue, buttons, and navigation UI out of the background image.
- Use subtle rain and light flicker as separate overlays, not baked into UI.

## Scene 02 — Corridor
Composition: long central perspective, repeated doors and ceiling lights converging toward a dark vanishing point. Worn carpet and water stains create a readable path. The far end must have enough contrast for a visitor silhouette to be noticed without making it obvious at first glance.

Gameplay readability:
- Keep each door hotspot independent of the art.
- Reserve a silhouette layer at the vanishing point and optional shadow/limb overlays for anomalies.
- Preserve the existing room status and click-to-enter behavior.

## Technical constraints
- Preserve the existing point-and-click navigation, scene transitions, hotspots, dialogs, game state, and save schema.
- Art must not contain text labels, UI controls, hotspot buttons, or gameplay state.
- Build and verify mobile crops before replacing production scene assets.
- Treat generated reception concepts as art-direction explorations until integrated and tested in the app.

## Current status
- New direction established.
- Two reception art explorations generated for comparison.
- Next: select a composition, prepare a mobile-safe crop and a separate corridor scene, then integrate both on a dedicated branch and deploy a preview.
