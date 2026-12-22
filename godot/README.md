# THE MOTEL — 3D rebuild

This folder begins the standalone Godot 4 project. The existing React/Vite game remains untouched.

## First prototype
- Windows desktop application target.
- First-person walking: WASD, mouse look, Shift, E to interact, Esc to release/capture the mouse.
- One motel corridor with five room doors, warm practical lights and restrained ambient illumination.
- Godot Compatibility renderer for older integrated GPUs and weak laptops.
- No real-time shadow casting, global illumination, volumetrics or expensive post-processing.

## Run
Install Godot 4.3 or newer, open godot/project.godot, then run the project. Export templates are needed to create a Windows executable.

## Conversion roadmap
1. Profile the corridor on low-end hardware.
2. Add room interiors, working doors, reception, parking and laundry as connected 3D spaces.
3. Port guest screening, repairs, money, day/night shifts, evidence and adaptive night threats.
4. Replace blockout geometry with a coherent worn late-1980s motel art set and authored monster models/animations.
5. Add audio, save migration and accessibility settings.
6. Build and test a Windows release on low-spec hardware.

The original browser game is preserved as a reference and fallback; this is a separate game client.
