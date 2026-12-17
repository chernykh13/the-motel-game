# THE MOTEL — prototype 0.4

Mobile-first atmospheric horror prototype built with React, TypeScript and Vite.

## Run locally
```bash
npm install
npm run dev
```

## Verify
```bash
npm test
npm run build
```

## Prototype systems
- Responsive motel interface: lobby, rooms, cameras, phone, journal and floor plan.
- Guest check-in with inspection, mandatory document review, acceptance and refusal.
- Three guests per shift, with guest order rotating by day.
- Room occupancy, checkout at dawn, housekeeping and money tracking.
- Day/night progression and a one-time scripted parking-camera incident.
- Automatic browser save and manual save using localStorage.
- Pure game rules separated into `src/game/engine.ts`, with automated tests.

## Current limitations
- Saves are local to one browser/device; no account or cross-device sync.
- Scene and camera visuals are CSS placeholders; final character/background artwork and audio are not integrated.
- Guest schedules and night events are prototype logic, not the complete narrative system.
- Telegram WebApp authentication and a backend are not connected.
