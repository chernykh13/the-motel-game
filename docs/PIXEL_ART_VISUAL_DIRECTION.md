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
