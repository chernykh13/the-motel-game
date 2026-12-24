# THE MOTEL — 3D rebuild

Separate Godot 4 project for the downloadable Windows game. The existing React/Vite prototype remains untouched.

## Current prototype

- First-person movement with WASD, mouse look and Shift sprint.
- Pause menu on Esc; settings for mouse sensitivity, field of view and fullscreen mode are saved.
- A toggleable flashlight on F.
- Interaction ray and contextual Russian prompts on E.
- A motel corridor with five room entrances.
- Room interiors with worn materials, bed dressing, curtains, bedside props and warm practical lighting.
- A compact tiled surface atlas supplies aged wallpaper, burgundy carpet, dark wood and stained plaster textures; shader detail adds grain, wear, roughness and subtle bump.
- Corridor dressing includes inset ceiling vents, service panels, utility pipes, wall lamps, timber trim and aged door frames.
- Room doors have recessed panels, peepholes, brass hardware and attached hinges that move with the door leaf.
- The reception counter has drawers, papers, a desk phone, cash box, work chair and warm task lighting.
- Doors open and close on animated hinges; wall openings allow the player to enter rooms.
- Five rooms track cleanliness, condition and occupancy.
- Cleaning and repair use limited supplies; completing a task makes a room ready for booking. Tasks cannot be used on occupied rooms, and unavailable resources are not consumed.
- Visitors are assigned to a specific available room; a room cannot be double-booked. Each successful check-in records the room-rate payment and updates persistent motel statistics.
- Guests can be checked out from the reception ledger. Checkout frees the room, clears the guest assignment and marks the room for turnover cleaning.
- Room-service tasks are spawned only when needed, skipped for occupied rooms and deduplicated so repeated ledger refreshes cannot create duplicate work items.
- Save files use a forward-compatible version check: the previous version remains readable, and the current version also stores check-in, checkout and lodging-revenue totals, day number, visitor sequence, danger level and night-patrol progress.
- The night-to-day loop continues indefinitely: overnight guests are checked out at dawn, rooms receive turnover wear and new numbered days begin with a fresh visitor sequence.
- If the game closes during a night patrol, the next session resumes from the last inspected incident rather than replaying the completed portion.
- The HUD shows cash, ready rooms, occupancy and remaining supplies.
- An interactive reception desk opens a ledger with room occupancy, guest assignments, room condition, supply counts, lodging revenue and check-in/check-out totals. Occupied rooms can be checked out directly from this ledger.
- Cleaning supplies and spare parts can be replenished from the ledger using motel cash; each stock type has a capacity limit.
- Cleaning and repair are timed actions (2.4 and 3.6 seconds) with an on-screen progress bar; the player cannot move while working.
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
- E — взаимодействие / открыть или закрыть дверь / начать уборку или ремонт / открыть журнал ресепшена
- 1–5 — выбрать готовый номер для посетителя
- 0 — отказать посетителю
- F — включить или выключить фонарик
- Esc — открыть паузу / продолжить игру

## Run locally

Install Godot 4.3 or newer, open `godot/project.godot`, and run the project. Export templates are required to create a Windows executable.

## Windows build

The repository includes a Windows x64 export preset. The CI workflow installs the Linux Godot editor and official export templates, then cross-exports the Windows build. The output package contains `THE_MOTEL.exe`, `THE_MOTEL.pck`, and a Russian instruction file.

## Not implemented yet

- Final visual polish: more unique hero props, a higher-resolution hand-authored PBR material set and a full visual review on a real Windows laptop. Current materials use an aged surface atlas, derivative-based bump response, per-surface roughness and selective dynamic shadows.
- Further variety in visitor behavior and additional player-approved content; no new story material is included in this management update.
- Full character animation and a more advanced creature model/AI; current visitor and shadow figures are detailed procedural prototypes.
- Sound design and music; positions and animation state of transient visual actors do not yet persist across sessions.
- Active visual actor state and the first corridor encounter do not yet persist across sessions. Management and current night-patrol progress are saved.
- Performance profiling on low-end laptops and full real Windows playtesting. The current headless CI validates startup and management tests, but does not replace a visual review on the target laptop.

This is an early greybox prototype, not a finished game or release candidate.
