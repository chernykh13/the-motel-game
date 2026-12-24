# THE MOTEL — 3D rebuild

Separate Godot 4 project for the downloadable Windows game. The existing React/Vite prototype remains untouched.

## Current prototype

- First-person movement with WASD, mouse look and Shift sprint.
- Mouse capture/release with Esc.
- A toggleable flashlight on F.
- Interaction ray and contextual Russian prompts on E.
- A motel corridor with five room entrances.
- Room interiors with basic furniture and warm practical lighting.
- Doors open and close on animated hinges; wall openings allow the player to enter rooms.
- A first scripted corridor encounter: corridor lights flicker, a tall shadow-like figure appears at the far end, approaches briefly, then vanishes. It triggers once when the player explores the corridor.
- Compatibility renderer and no real-time shadows to keep the first build suitable for older integrated GPUs.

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

The repository includes a Windows x64 export preset. The CI workflow installs the Linux Godot editor and official export templates, then cross-exports the Windows build. The output package contains `THE_MOTEL.exe`, `THE_MOTEL.pck`, and a Russian instruction file.

## Not implemented yet

- Final environment art, materials and detailed room props.
- Guest characters, dialogue, day/evening shift and motel economy.
- Full monster models, advanced animations and AI; the current corridor encounter is a scripted prototype.
- Sound design, music, voice and full save system.
- Performance profiling on low-end laptops and real Windows playtesting.

This is an early greybox prototype, not a finished game or release candidate.
