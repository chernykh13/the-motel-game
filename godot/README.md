# THE MOTEL — 3D rebuild

Separate Godot 4 project for the downloadable Windows game. The existing React/Vite prototype remains untouched.

## Current prototype

- First-person movement with WASD, mouse look and Shift sprint.
- Pause menu on Esc; settings for mouse sensitivity, field of view and fullscreen mode are saved.
- A toggleable flashlight on F.
- Interaction ray and contextual Russian prompts on E.
- A motel corridor with five room entrances.
- Room interiors with worn materials, bed dressing, curtains, bedside props and warm practical lighting.
- Doors open and close on animated hinges; wall openings allow the player to enter rooms.
- Five rooms track cleanliness, condition and occupancy.
- Cleaning and repair use limited supplies; completing a task makes a room ready for booking.
- Visitors are assigned to a specific available room; successful check-ins add to the cash balance.
- The HUD shows cash, ready rooms, occupancy and remaining supplies.
- An interactive reception desk opens a ledger with room occupancy, guest assignments, room condition and supply counts.
- Cleaning supplies and spare parts can be replenished from the ledger using motel cash; each stock type has a capacity limit.
- Rooms that need both cleaning and repair spawn two separate service tasks.
- Motel management state is automatically saved to the user's Godot data folder after room service and booking.
- A first daytime shift loop with three visitors arriving at intervals. Choose a ready room for a visitor or refuse the booking.
- Visitors have distinct dialogue and suspicious clues; accepting suspicious visitors increases the night danger level.
- Night patrol: the corridor lighting changes, two strange incidents appear near room doors, and the player must inspect them with E. If the danger level is above zero, the second inspection triggers the shadow figure.
- A first scripted corridor encounter: corridor lights flicker, a tall shadow-like figure appears at the far end, approaches briefly, then vanishes. It triggers once when the player explores the corridor.
- Compatibility renderer, restrained glow and selective dynamic shadows to keep the game suitable for older integrated GPUs.

## Controls

- WASD — движение
- Мышь — осмотр
- Shift — бег
- E — взаимодействие / открыть или закрыть дверь / открыть журнал ресепшена
- 1–5 — выбрать готовый номер для посетителя
- 0 — отказать посетителю
- F — включить или выключить фонарик
- Esc — открыть паузу / продолжить игру

## Run locally

Install Godot 4.3 or newer, open `godot/project.godot`, and run the project. Export templates are required to create a Windows executable.

## Windows build

The repository includes a Windows x64 export preset. The CI workflow installs the Linux Godot editor and official export templates, then cross-exports the Windows build. The output package contains `THE_MOTEL.exe`, `THE_MOTEL.pck`, and a Russian instruction file.

## Not implemented yet

- Final environment art, materials and detailed room props.
- Persistent consequences for guest decisions, a full reception desk/guest ledger, motel economy and a longer multi-night progression.
- Full monster models, advanced animations and AI; the current corridor encounter is a scripted prototype.
- Sound design, music and full save of the complete shift/mission state.
- Persistent motel management data is saved; shift progression and transient encounters currently restart with a new session.
- Performance profiling on low-end laptops and real Windows playtesting.

This is an early greybox prototype, not a finished game or release candidate.
