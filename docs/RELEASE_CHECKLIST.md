# THE MOTEL — release readiness checklist

This checklist is for the final release candidate. A green build is necessary but does not replace hands-on playtesting.

## Release blockers

- [ ] Decide on save portability: implement export/import or authenticated cross-device saves. Current saves are browser/device-local.
- [ ] Define Telegram identity and backend architecture before promising account sync.
- [ ] Complete an end-to-end playthrough on a real iPhone inside Telegram.
- [ ] Complete a separate Safari playthrough and verify that browser storage behaves as expected.
- [x] Automated regression: malformed saves, backup/legacy recovery, blocked browser storage and stale guest-room assignments are handled without a crash or a blocked shift.
- [ ] Verify save recovery and export/import manually on an iPhone inside Telegram and in Safari.
- [ ] Resolve independent CI verification; Render build is currently the known passing build gate.
- [ ] Confirm the final privacy notice and explain what data stays on-device versus what is transmitted.

## Automated gameplay regression — verified 22 December 2026

- [x] Simulate all six scheduled arrivals, admission/refusal decisions, a complete night-event pass, dawn settlement, laundry and room recovery.
- [x] Verify the finance report reconciles with the ledger after actual night progression and dawn settlement.
- [x] Verify the guest flow stays playable when no room is ready at opening: first arrival is delayed to 20:15, and late save restoration schedules a valid future arrival.
- [x] Verify older saves with a missing guest or invalid room assignment are normalized instead of leaving the arrival button disabled.
- [x] Verify a negative dawn balance persists a terminal game-over state through save/load, while an exact zero balance is not treated as bankruptcy.
- [x] Guard lazy-loaded scene failures with a visible recovery screen.
- [x] Verify high-risk guest retaliation is gated by minimum trust, warned about at reception, offers a safe lock-in decision, prevents same-night repeats and persists fatal outcomes through save/load.
- [x] Run a 100-shift high-risk simulation with actual night events and temporary maintenance repairs; all 100 finance reports reconcile and the strategy stays solvent.
- [x] Preview build: 257/257 tests across 16 files, TypeScript check and Vite production build passed for commit `972d438f65b7ccd7218d32260880284e73e847ff`.

## iPhone / Telegram QA

- [ ] First launch, intro, tutorial dismissal and tutorial replay.
- [ ] Continue an existing save; start a new game only after the overwrite confirmation.
- [ ] Verify safe areas, viewport resizing, keyboard behavior and portrait layout.
- [ ] Tap every hotspot, scene portal, room door, camera feed and modal action.
- [ ] Verify no important controls sit beneath Telegram's bottom bar or iOS home indicator.
- [ ] Test audio opt-in, mute behavior, haptics and reduced-motion behavior.
- [ ] Background Telegram, return to the game and confirm progress is intact.

## Gameplay and balance

- [ ] Play at least three complete day/night cycles without using developer shortcuts.
- [ ] Check that the arrival timetable leaves enough time for housekeeping and maintenance.
- [x] Automated ten-shift full-cycle simulation: a cautious policy remains solvent, resolves nightly incidents and restores rooms.
- [ ] Manually check cash flow for a player who accepts mostly ordinary guests on iPhone/Telegram.
- [x] Automated 100-shift full-cycle simulation: risk-taking policy remains solvent with temporary system maintenance.
- [ ] Manually check whether the risk/reward feels fair during a real playthrough.
- [ ] Verify that a player can recover from a poor financial decision and that failure feels fair.
- [ ] Confirm night patrol and camera checks are understandable without a walkthrough.
- [ ] Confirm a missed clue does not make the game unwinnable or block all forward progress.
- [ ] Verify death, restart, manual save and load behavior at different points in a shift.
- [ ] Verify the dawn report matches the finance ledger and room/laundry state.

## Technical and accessibility QA

- [ ] Run `npm ci`, `npm test` and `npm run build` from a clean checkout.
- [ ] Confirm no console errors during a full playthrough.
- [ ] Test narrow 320px width and common iPhone viewport sizes.
- [ ] Test keyboard navigation and visible focus on desktop.
- [ ] Verify reduced-motion mode removes nonessential movement.
- [ ] Verify audio does not start before player interaction.
- [ ] Check image loading, font fallback and offline/poor-network behavior.
- [ ] Verify all external links and Telegram launch behavior.

## Release process

- [ ] Freeze new features while fixing only release-blocking defects.
- [ ] Record the exact release commit and successful build.
- [ ] Test the release candidate on the preview deployment.
- [ ] Review the open PR diff and confirm no secrets or debug artifacts are included.
- [ ] Obtain explicit approval before merging the gameplay branch into `main`.
- [ ] Verify the production deployment after merge and keep a rollback commit ready.

## Current known limitations

- Saves are local to the current browser/device; there is no account-backed synchronization.
- Telegram launch integration exists, but Telegram identity authentication and a backend are not connected.
- The current game is a playable gameplay prototype, not yet a complete long-form campaign with all chapters and endings.
