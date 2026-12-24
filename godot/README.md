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
- A first daytime shift loop with three visitors arriving at intervals. Talk to each visitor and choose whether to check them in or refuse them (keys 1 and 2); after the third decision, the shift changes to night duty.
- Visitors have distinct dialogue and suspicious clues; accepting suspicious visitors increases the night danger level.
- Night patrol: the corridor lighting changes, two strange incidents appear near room doors, and the player must inspect them with E. If the danger level is above zero, the second inspection triggers the shadow figure.
- A first scripted corridor encounter: corridor lights flicker, a tall shadow-like figure appears at the far end, approaches briefly, then vanishes. It triggers once when the player explores the corridor.
- Compatibility renderer and no real-time shadows to keep the first build suitable for older integrated GPUs.

## Controls

- WASD — движение
- Мышь — осмотр
- Shift — бег
- E — взаимодействие / открыть или закрыть дверь
- 1 — заселить посетителя
- 2 — отказать посетителю
- F — включить или выключить фонарик
- Esc — освободить или захватить курсор

## Run locally

Install Godot 4.3 or newer, open `godot/project.godot`, and run the project. Export templates are required to create a Windows executable.

## Windows build

The repository includes a Windows x64 export preset. The CI workflow installs the Linux Godot editor and official export templates, then cross-exports the Windows build. The output package contains `THE_MOTEL.exe`, `THE_MOTEL.pck`, and a Russian instruction file.

## Not implemented yet

- Final environment art, materials and detailed room props.
- Persistent consequences for guest decisions, a full reception desk/guest ledger, motel economy and a longer multi-night progression.
- Full monster models, advanced animations and AI; the current corridor encounter is a scripted prototype.
- Sound design, music, voice and full save system.
- Performance profiling on low-end laptops and real Windows playtesting.

This is an early greybox prototype, not a finished game or release candidate.
