# LITTLE FARM

Cozy first-person 3D farming game for Windows, built with Godot 4.3 and the Compatibility renderer.

## Controls
- WASD — move
- Mouse — look around
- Shift — sprint
- Left mouse — use selected tool
- E — interact with the market or livestock
- 1–5 — hoe, seeds, watering can, harvest, mower
- Tab — inventory and tool levels
- Esc — pause menu and graphics settings
- F5 — save

## Game flow and presentation
- Animated title screen with Continue, guided start, graphics quality selection and exit.
- Russian onboarding card that advances through preparing soil, planting, watering, growth, harvesting, market sales, livestock and expansion.
- Action feedback: tool swing, floating feedback markers, lightweight particle bursts and crop-stage pop animations.
- The world simulation stays paused behind menus; pause and market screens release mouse capture.

## Playable systems
- First-person controller, visible hands and tool-swing animation.
- Farmhouse, market, fenced fields, orchard trees, pond, shed, flower beds, paths and unlockable greenhouse.
- Four crop types with soil preparation, planting, watering, growth, harvesting and persistent crop state.
- Grass cutting, rain that waters growing crops, and a day/night cycle.
- Chickens, a cow and a sheep; feed livestock with cut grass to collect eggs, milk and wool.
- Market economy: sell produce and animal products, buy seeds, improve tools and expand the land.
- Tool upgrades affect hoeing radius, seed refund chance, crop growth time, harvest yield and grass yield.
- Inventory, guided first-farm tutorial, pause menu, graphics presets, autosave and persistent user data.

The farm uses bundled low-poly Quaternius CC0 models for its buildings, fence and livestock. The build downloads them before import; the installed game runs fully offline. The current build still needs hands-on validation on target Windows hardware for frame rate, control feel, display scaling and longer save/load sessions before a public 1.0 release.
