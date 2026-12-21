# THE MOTEL — Pixel Art Visual Direction

## Decision
The game moves to a detailed 2D pixel-art presentation. This is a visual-production change, not a gameplay rewrite. Preserve the existing React/TypeScript game systems, save format, branching, guest logic, maintenance, night patrol and Telegram/iPhone controls.

## Player-facing camera
- First-person environmental scenes, presented as authored 2D backgrounds.
- Point-and-click movement between reception, corridor, guest rooms, laundry, parking, security room and the former owner's room.
- Hotspots remain aligned to scene objects; dialogs and decisions overlay the world rather than replacing it with website-like cards.
- Use a consistent 16:9 composition on wider screens and crop/compose carefully for portrait iPhone screens. Keep tappable hotspots large enough for touch.

## Art direction
- Detailed, hand-authored-looking pixel art with controlled pixel clusters, deliberate dithering and readable silhouettes.
- Late-1980s roadside motel in a small American town.
- Palette: tobacco brown, dirty olive, charcoal, nicotine yellow, faded cream; restrained emergency red and cold CCTV green.
- Strong local light sources: desk lamp, failing fluorescent tubes, parking lamps, neon vacancy sign, television/CCTV glow.
- Weathered materials: damp wallpaper, stained carpet, chipped paint, oxidized brass, old wood, dirty glass and rain.
- Avoid glossy gradients, smooth vector shapes, clean modern UI, excessive bloom and generic fantasy-monster styling.

## Asset production rules
- Establish a fixed scene scale and perspective before producing room variants.
- Create each location as a layered scene: base background, foreground occluders, interactive props, lighting/weather overlays, character/creature sprites and optional animation frames.
- Keep gameplay hotspots as separate HTML hit areas; never bake controls into the artwork.
- Characters and entities need transparent sprite sheets or individual transparent sprites with consistent feet/pivot points and scale.
- Build animation from short frame sequences: idle, subtle movement, flicker, apparition shift, door movement and rain. Respect reduced-motion settings.
- Prefer reusable prop and character assets over repainting the same objects in every scene.
- Do not use generated text inside art assets for signs, labels or UI. Render all readable text in the game UI.

## Implementation order
1. Establish the shared palette, pixel typography, hard-edged UI framing and responsive scene canvas.
2. Replace reception with the first final-quality pixel-art scene and validate hotspot alignment on iPhone.
3. Build corridor and one representative guest room using the same scale and palette.
4. Convert remaining locations, then create visitor and entity sprite sets.
5. Add restrained frame-based animation and scene-specific lighting/weather.
6. Verify all existing interactions, save compatibility, reduced motion, Telegram viewport and production build.

## Non-goals
- No 3D world or free character movement.
- No change to the story, economy, visitor schedule, repair mechanics, night-duty rules or save schema as part of the art pass.
- No merge to main without explicit approval.


## Current implementation status — 2026-12-21

The first playable scene pass is now wired into the existing point-and-click scenes:
- Reception and corridor use dedicated crisp-edge backgrounds.
- Guest rooms 01–07 share a new pixel-art room background while keeping the existing object hotspots, resident interaction, cleaning and night logic.
- The sealed anomaly room 08 has its own pixel-art background; all five investigation hotspots remain separate.
- Parking, laundry, owner's room and security/CCTV room now use dedicated pixel-art backgrounds.
- The visual pass does not alter game state, save data, guest logic, repair actions, evidence collection or navigation.

These are hand-authored, crisp-edge SVG scene prototypes built from pixel-like clusters and hard-edged shapes. They establish the scene composition and palette, but are not yet a final raster/sprite-sheet art pack. Visitor portraits and entity silhouettes are retained and receive a pixel-edge presentation pass; a consistent set of purpose-built transparent pixel sprites and animation frames is still a separate production task.

## Remaining before calling the visual pass complete
1. Inspect every hotspot against the new backgrounds on iPhone-sized viewports and adjust coordinates where needed.
2. Replace/upgrade visitor portraits and the visible intruder silhouettes with consistent dedicated pixel sprites.
3. Add a small number of restrained animation frames for practical lights, rain, camera interference and creature idle movement.
4. Run the production test/build pipeline and verify the Telegram viewport and reduced-motion behavior.


### Follow-up sprite pass
Three transparent pixel-style apparition sprites are now wired into the parking, hallway and CCTV intruder silhouettes. The existing named guest portraits remain compatible with their current dialogue and state variants; they receive crisp pixel rendering, but still need a unified bespoke pixel-sprite redesign.


## Visual pass checkpoint

All existing explorable locations now point to the pixel-art scene direction: reception, corridor, standard guest rooms, anomaly room 08, parking, laundry, owner's room and security/CCTV. Three transparent apparition sprites are connected to the existing night sightings. Visitor portraits remain behavior-compatible and are rendered with nearest-neighbour pixel treatment.

A source-level asset audit confirmed that all 11 newly added SVG assets have balanced XML tags and crisp-edge metadata, and all 11 scene/style references resolve to the intended asset paths. This is a source audit, not a substitute for an actual browser/device visual review.

The visual conversion pass is ready for review as a draft. It should not be described as final production art until the named visitor portraits are redrawn as a consistent sprite family and the scene compositions are reviewed on a real iPhone/Telegram viewport. GitHub Actions currently exits before reporting any job steps, so the production build remains unverified.


### Named visitor sprite pass
Added dedicated crisp-edge pixel portraits for the core named visitors: Mr. Bell (neutral/guarded), Thomas Miller (neutral/wary), Evelyn Harper (neutral/wary), June Holloway, Frank Dwyer, Nora Whitcomb and Silas Reed. The lobby, room-resident and guest-dialogue components now use these variants. Returning regular guests keep their existing art for compatibility and use the pixel rendering treatment.
