# THE MOTEL — prototype 2.9

A portrait-first atmospheric horror game about running a small family motel on the edge of an American town in the late 1980s. Built with React, TypeScript and Vite. The primary target is an iPhone-sized vertical screen, with a responsive desktop web version and Telegram Mini App integration.

## Core gameplay loop

1. **Evening preparation** — inspect the motel, prepare rooms, wash linen, repair equipment and review the cash-flow forecast.
2. **Guest registration** — inspect visitors, verify documents, listen to their stories, fulfil requests and decide whom to admit.
3. **Night shift** — monitor cameras, respond to disturbances and deal with consequences of the guests admitted earlier.
4. **Morning settlement** — guests check out, rooms become dirty, operating costs are charged and the owner prepares for the next shift.

The central dilemma is financial: ordinary guests provide predictable income, while suspicious visitors may offer unusually high payment in exchange for a greater risk of night incidents.

## Implemented systems

- Full-screen, portrait-first scenes: reception, corridor, guest rooms, parking, security room, laundry and the former owner's room.
- In-world hotspots, doors, scene portals and contextual interactions; the interface is designed as a game rather than a conventional website.
- Six story visitors and a rotating pool of ordinary paying guests. Returning characters remember previous visits, trust, inspections and broken promises; accepted repeat guests are assigned their previous room again when it is available.
- Guest inspection, document verification, questioning, contradictions, personal requests and persistent case-file evidence.
- Suspicious check-in decisions with explicit payment and overnight risk.
- Clock-driven night incidents, surveillance cameras, resident movement, corridor encounters, confession echoes and the room 08 mystery.
- Motel finances: guest income, operating costs, housekeeping, laundry, maintenance repairs, cash ledger, evening cash-flow forecast and an in-world morning settlement report.
- Guest-room housekeeping consumes 20 in-game minutes. Temporary repairs consume 15 minutes; full repairs consume 45 minutes. Laundry cycles consume 30 minutes. A dawn report summarises income, expenses, operating costs, closing balance, room cleaning and linen needs.
- Heating, plumbing and electrical condition affect operating costs, room service and the visual atmosphere.
- Automatic browser saves and three manual save slots. Existing save data has backwards-compatible migrations.
- Procedural rain, low ambience, phone ring and camera interference through Web Audio. Audio starts only after the player enables it.
- Reduced-motion support and Telegram Mini App viewport, color and haptic integration.

## Project structure

- `src/App.tsx` — React game shell, scenes, overlays and interaction handlers.
- `src/game/engine.ts` — game state, rules, economy, events, save migration and pure gameplay functions.
- `src/game/engine.test.ts` — Vitest regression suite.
- `src/styles.css` — scene layout, in-world interface and ambient effects.
- `public/assets/backgrounds/` — illustrated environment assets.
- `public/assets/characters/` — guest portraits and character variants.

## Local development

Use Node.js 24.

```bash
npm install
npm run dev
```

## Verification

```bash
npm test
npm run build
```

The production build runs the regression suite first, then TypeScript project checks and the Vite production build. The current suite contains **108 test scenarios**.

Latest verified production build:
- Commit: `f51ab149e92fdf2cce6b574b9a3e6b14b47b1d63`
- Vitest: 106 passed
- TypeScript: passed
- Vite: passed
- Render deployment: live

GitHub Actions currently fails before allocating a runner; the job reports no runner and executes no workflow steps. Render's production build is therefore currently the verified test/build gate. The GitHub Actions runner issue remains open.

## Current limitations

- Saves are local to the current browser/device. There is no account system or cross-device synchronisation yet.
- Telegram launch integration is present, but Telegram identity authentication and a backend are not connected.
- Character/environment art uses custom SVG and CSS illustration. Full hand-painted animation and authored audio recordings are not yet integrated.
- Guest schedules and night events are prototype logic, not the complete long-form narrative campaign.
- Several dependencies still use floating `latest` versions and the repository does not yet contain a committed lockfile. Reproducible dependency pinning remains part of technical stabilisation.

## Development status

The active development branch is `feat/gameplay-loop`. Pull request #1 is open against `main` and intentionally unmerged. Do not merge it without explicit approval.

Next major work:
1. Finish dependency pinning and restore reliable GitHub Actions runner execution.
2. Balance the full evening / guest / night / morning economy loop.
3. Expand guest behaviour and long-term consequences.
4. Expand the night horror event system and narrative campaign.
5. Upgrade final art, animation and authored sound.
6. Implement cross-device saves and prepare the release build.


## Morning settlement report · 2.7
- After each night, an in-world report summarises the completed shift's income, expenses, net result, opening and closing cash, operating cost, rooms to clean and linen stock.
- The report highlights maintenance systems that need attention and appears over the reception scene before the player continues the next shift.
- The report is derived from the existing finance ledger; no additional save fields or migration are needed.
- Added regression coverage for check-in income, dawn operating settlement, net result, closing balance and room/laundry state.
- Render build for commit `cbe4d97280969a128323cf44c8d3cf53eecfe131` reached `live`; all 106 tests passed, TypeScript and Vite build succeeded.

- The current guest cannot be checked in when there is no prepared room; the action is visibly disabled instead of allowing a doomed attempt.


## Returning guest continuity · 2.9
- Ordinary guests now remember previous visits and react differently to a previous acceptance or refusal without gaining special requests or story-night incidents.
- Story and ordinary guests who were previously accepted are assigned their last room again when it is prepared and free. If that room is occupied or dirty, the system falls back to the guest's preferred room or the first available prepared room.
- Refused guests do not claim their previous room automatically.
- Added regression scenarios for ordinary guest memory, trust-sensitive greetings, remembered-room preference and fallback allocation.
- Render production build for commit `f51ab149e92fdf2cce6b574b9a3e6b14b47b1d63` reached `live`; all 108 tests passed, TypeScript and Vite succeeded.
