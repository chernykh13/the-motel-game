# THE MOTEL — 3D rebuild

Separate Godot 4 project for the downloadable Windows game. The existing React/Vite prototype remains untouched.

## Current prototype

- First-person movement with WASD, mouse look and Shift sprint.
- Mouse capture/release with Esc.
- A toggleable flashlight on F.
- Interaction ray with contextual Russian prompts on E.\n- Focused inspection of room doors, drawers and light switches on Q, with a contextual description panel.
- A motel corridor with five room entrances.
- Room interiors with basic furniture and warm practical lighting.
- Doors open and close on animated hinges; wall openings allow the player to enter rooms.
- Compatibility renderer, dynamic shadows from the player flashlight, and restrained ambient lighting.

## Controls

- WASD — движение
- Мышь — осмотр
- Shift — бег
- E — открыть или закрыть дверь
- F — включить или выключить фонарик
- Esc — освободить или захватить курсор

## Run locally

Install Godot 4.3 or newer, open `godot/project.godot`, and run the project. Export templates are required to create a Windows executable.

## Windows build

The repository includes a Windows x64 export preset. Each successful export validates the Godot project and smoke-tests the playable scene before packaging. The CI workflow installs the Linux Godot editor and official export templates, then cross-exports the Windows build. The output package contains `THE_MOTEL.exe`, `THE_MOTEL.pck`, and a Russian instruction file.

## Not implemented yet

- Final environment art, materials and detailed room props.
- Guest characters, dialogue, day/evening shift and motel economy.
- Monster models, animations, AI and encounter logic.
- Sound design, music, voice and full save system.
- Performance profiling on low-end laptops and real Windows playtesting.

This is an early greybox prototype, not a finished game or release candidate.
