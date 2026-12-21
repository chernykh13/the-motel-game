# THE MOTEL — The Last Elevator visual direction

## Goal
Move the game away from clean UI-like illustrated panels toward a fixed-camera, atmospheric 2D horror presentation: deep perspective, worn surfaces, low-key lighting, ambiguous human silhouettes, and environmental storytelling. The reference is the *feeling* of The Last Elevator (Hirako), not its assets, layouts, characters, or scenes.

## Prototype scope
This branch replaces only the two most important location backplates:
- Reception: rain-streaked window, old desk, analog objects, warm lamp pool, dark entrance to the hall.
- Guest corridor: strong vanishing point, repeated doors, numbered plates, wet/worn floor, one distant ambiguous silhouette.

The existing React scene components remain responsible for characters, hotspots, portals, room state, and interactions. Artwork is a background layer; it must never contain baked-in UI labels or clickable controls.

## Visual rules
- Fixed camera and point-and-click navigation; no free 3D movement.
- Use perspective, scale falloff, occlusion, and lighting to imply space.
- Keep the palette restrained: dirty green-grey walls, tobacco wood, old brass, wet charcoal, weak tungsten light.
- Threats should read as almost-human at first glance. Their posture, shadow, and proportions should be more important than gore.
- Avoid clean gradients, glossy UI panels, bright saturated colors, and obvious fantasy-monster silhouettes.
- Preserve readability and touch targets on narrow phone screens.

## Current implementation status
- Added two authored SVG scene plates with layered architectural geometry, lighting gradients, surface grain, grime, rain, floor reflections, and vignette.
- Connected them to the existing reception and corridor React scenes.
- Existing game state, hotspot handlers, navigation, room selection, visitor dialogs, and night encounters remain in their original components.

## Known prototype limitations
These are composition prototypes, not final hand-painted pixel-art production assets. The next quality pass should replace or augment vector plates with layered raster/pixel-painted assets, then tune hotspot positions against actual phone screenshots. The corridor silhouette is intentionally static for now; later it should be driven by game state and appear only when an encounter is active.

## Validation checklist
- Build succeeds and both assets load.
- Reception character overlay remains correctly grounded on the floor plane.
- Corridor door hit areas remain aligned with visible doors.
- All existing navigation and scene interactions continue to work.
- Check 390px-wide and 430px-wide layouts, including Telegram's in-app browser.
- Verify contrast and touch targets without adding a free-movement control scheme.
