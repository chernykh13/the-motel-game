# THE MOTEL — 3D rebuild

Separate Godot 4 project for the downloadable Windows game. The existing React/Vite prototype remains untouched.

## Current prototype

- First-person movement with WASD, mouse look and Shift sprint.
- Mouse capture/release with Esc.
- A toggleable flashlight on F.
- Interaction ray with contextual Russian prompts on E.
- Focused inspection of room doors, drawers and light switches on Q, with a contextual description panel.
- Room-by-room reports on R, available while standing inside a room.
- A motel inspection journal on J: inspected rooms show their current door, drawer and lighting states; changing a room resets its inspection status.
- A manual night-patrol route: start at reception with P, then confirm rooms 01–05, the service room, parking and the return to reception. Each checkpoint is recorded only when the player is physically in its area; room checkpoints also mark the room as inspected.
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
- Q — осмотреть выбранный объект
- R — открыть отчёт текущего номера (только внутри комнаты)
- J — открыть общий журнал осмотра мотеля
- P — начать ночной обход у ресепшена / отметить текущую контрольную точку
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


### Night patrol tablet
- The player takes a physical tablet from the reception counter with E.
- Taking it starts the patrol and opens the motel floor plan.
- Press M to open or close the map while carrying the tablet.
- Patrol checkpoints are registered automatically when the player enters the required area in route order.
- Return to reception to finish the route. The tablet remains visible in the player's hands.
