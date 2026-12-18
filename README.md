# THE MOTEL — prototype 2.6

Portrait-first atmospheric horror game prototype built with React, TypeScript and Vite. The primary play surface targets a 9:16 phone viewport; desktop remains responsive. The current gameplay branch includes the motel management loop, guest investigations, night incidents, maintenance, laundry, a cash ledger and an evening cash-flow forecast.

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
- Portrait-first 9:16 motel scenes for the reception, corridor, guest room, parking and security room, with responsive desktop sizing.
- Direct in-scene object hotspots and contextual interaction cards.
- Guest conversations retain the character portrait beside the dialogue and registration controls, with a subtle idle animation and responsive phone layout.
- Purpose-built 9:16 illustrated reception, corridor, guest-room, parking and security-room backgrounds in `public/assets/backgrounds/`, with interactive doors and independent character/clock layers.
- Standalone illustrated guest assets for Evelyn Harper, Mr Bell and Thomas Miller in `public/assets/characters/`; all three portraits blink, the waiting guest has a subtle breathing/weight-shift idle, and Mr Bell shifts to a guarded expression after the player exposes his false document.
- Guest check-in with inspection, mandatory document review, acceptance and refusal.
- In-dialogue document assessment with a contextual confrontation action for Mr Bell; exposing the false paper adds a persistent case-file clue and changes his response.
- Six distinct guests per shift, with arrival order rotating by day; returning visitors remember the owner's previous decisions.
- Room occupancy, checkout at dawn, housekeeping and money tracking.
- Day/night progression and a one-time scripted parking-camera incident.
- Automatic browser save and manual save using localStorage.
- Optional procedural rain and low motel-room drone, generated locally with Web Audio; the telephone event adds an old-fashioned two-tone ring. Audio starts only after the player taps the sound control and shifts subtly between evening and night.
- Pure game rules separated into `src/game/engine.ts`, with automated tests.

## Current limitations
- Saves are local to one browser/device; no account or cross-device sync.
- Environment backgrounds and surveillance feeds use custom SVG/CSS prototype artwork; full painted character animation and authored audio recordings are not integrated. Current ambience is procedural Web Audio.
- Guest schedules and night events are prototype logic, not the complete narrative campaign.
- Telegram WebApp authentication and a backend are not connected.
- Dependencies currently use floating `latest` ranges for several packages and the repository has no committed lockfile; reproducible dependency installation is a remaining stabilization task.
- All 105 Vitest scenarios passed in the Render production build for commit `557329ef1ab4794fa020f528fcb5b0e65e721eb5`. TypeScript and the Vite production build also passed. GitHub Actions is still failing before runner allocation, so its independent CI result remains unresolved.


## Night event system

Night progression is clock-driven. From 22:00, checking the camera feeds advances the night in 20-minute steps. Scheduled incidents can interrupt the clock and must be acknowledged before time can move again:

- 23:17 — an unexplained phone call.
- 01:40 — a figure appears on the parking camera; the incident is recorded as a persistent flag.
- 03:10 — knocking is heard from an occupied room.

The schedule checks the current motel state and prior decisions. For example, refusing the suspicious stranger on the first day changes whether the parking incident occurs, and the room-knocking event requires an occupied room. Event timing, resolution, and journal entries are handled by the pure game engine and covered by tests.


### Ambient scene animation
- Animated rain on the reception window and motel parking.
- Subtle practical-light breathing in the corridor and reception.
- Moving rain streaks on the Room 07 window.
- Gentle guest idle movement and slow washing-machine drum rotation.
- Analog CRT reflection sweep in the security monitor.
- All ambient motion respects the operating system's reduced-motion preference.

- Add short procedural analog static bursts while the player is viewing the security monitors during scheduled interference windows; the effect follows the same opt-in sound control and stops outside those windows.

- Give guests reactive portrait expressions: Evelyn and Thomas shift to wary artwork after inspection or document checks, while Mr Bell's guarded portrait appears after scrutiny; all three have subtle blink animation.

- Validate inventory use against meaningful item-target combinations: irrelevant objects no longer consume items; matching the dry cigarette to the parked car reveals a new case-file clue, and the warning card can be prepared beside a phone.

- Separate three-slot manual saves from the continuous autosave; players can save a checkpoint, overwrite a slot, and load a previous local state.

- Charge daily motel overhead at dawn ($18 base plus $4 per occupied room), record the settlement in the journal, and charge $6 for each cleaned room; housekeeping is blocked when cash is insufficient.

- Add one-time guest service requests during check-in: Evelyn asks for discretion, Thomas can be served coffee for $3, and Mr Bell asks to avoid the guest ledger. Fulfilment/decline is recorded, takes five minutes, and affects guest trust; requests cannot be repeated.

- Add a persistent evening clock starting at 18:40. Daytime inspections, document checks, room entry and guest requests advance the clock; it stops at 21:59 until the player starts the night shift, and older saves migrate safely.


## Resident service loop
- Checking a guest in creates a persistent room-specific service request: Evelyn needs an extra blanket, Thomas needs a replacement bedside bulb, and Mr Bell reports a flickering bathroom light.
- The player visits the occupied room and resolves the request directly from its matching in-world object hotspot; there is no separate service menu.
- Repairs consume motel funds and ten minutes, and successful service increases the resident's trust.
- Unresolved requests are marked missed at dawn, lower the guest's trust and create a journal entry.
- Older saves safely migrate to an empty service-request list.


## Resident presence and conversations
- Checked-in guests now appear as character figures inside their occupied rooms during the evening and most of the night.
- The player can tap a resident in the room to open a contextual conversation card without leaving the scene.
- Asking whether everything is all right builds trust; choosing not to disturb the guest is neutral.
- A resident can be visited once per in-game day. Their dialogue reflects their room problem and remembers that a conversation already happened.
- Between 00:00 and 02:29 the resident may be heard moving around the room but is not visible; the room scene communicates the absence rather than opening a separate menu.
- Resident presence is derived from saved room occupancy and service history, so older save files remain compatible.


## Resident night behaviour
- At 00:20, if a guest is checked in, a deterministic incident is tied to the first occupied room; the description changes with the resident's trust.
- The room door remains subtly marked in the corridor. Inside the room, inspecting the bed can reveal a physical trace connected to the incident.
- The hallway camera can capture the movement after the player inspects its feed. The recording becomes a persistent case-file clue and cannot be duplicated.
- The event is driven by the in-game clock and saved flags, not real-time timers. Empty motels do not trigger it.


## Resident reactions to evidence
- If the player finds the physical trace left by the 00:20 room incident and speaks to the resident, the conversation changes into a contextual confrontation action.
- A resident with sufficient trust admits hearing movement beneath the bed; a wary resident denies the evidence and asks the owner to leave. Both outcomes are written to the journal and persisted as flags.
- The resident's reaction and the evidence-aware dialogue are derived from saved game state, so revisiting or reloading does not reset the branch.

- Returning guests remember the evidence confrontation: a guest who admitted hearing the movement returns with a guarded but trusting greeting, while a guest who denied it continues to insist nothing happened.



## Night corridor encounter
- After the 00:20 room incident, a second deterministic event can occur at 01:10 if the affected resident is still checked in.
- The resident appears as a subtle silhouette inside the corridor scene. Tap the figure itself to choose whether to call out or stay still; no detached action screen is opened.
- The response depends on the resident's trust and is written to the journal. The encounter can only be resolved once per in-game day.
- The hallway camera can preserve a separate one-time frame of the figure after its feed has been inspected.
- Both the encounter and camera evidence are driven by saved game flags and the in-game clock.


## Room lighting and resident reactions
- Each guest room has a clickable wall switch integrated into the scene. During the night, switching the light on or off advances the shift clock and records the interaction.
- Light state is stored in the save flags per room, so it survives reloads and manual saves.
- Occupants react differently depending on their remembered trust: a trusted guest may quietly welcome the darkness, while a hostile guest reacts with an abrupt impact behind the door.
- The room's own entrance door is also an interactive hotspot. Checking its handle at night triggers a one-time response based on the occupant's trust and whether the room is lit.
- The room art and resident silhouette respond visually to darkness; the switch remains directly selectable in the scene.


## Room access and recurring nights
- All eight guest-room doors use the same interaction: select a door, then tap it again to enter.
- Resident movement and corridor encounters are scheduled against the current night's resolved-event state, so they can recur on later shifts when rooms are occupied.


## Resident identity and room occupancy
- Current room occupants are tracked explicitly in `roomResidents` instead of inferring identity from historical service requests.
- Accepting a guest assigns their identity to the room; dawn checkout clears the assignments while marking occupied rooms dirty.
- Older saves migrate occupant identities from their latest service record, filling any missing room assignment without overwriting valid explicit assignments.


## Dynamic guest room allocation
- Guests keep their preferred room when it is prepared and free; otherwise the next prepared free room is assigned.
- If no prepared rooms are available, check-in is blocked with a clear message instead of overwriting an occupied or dirty room.
- Cleaning a room refreshes the waiting guest's assignment immediately, so the player can continue the check-in without reopening the conversation.

- On load, an older saved waiting guest is reassigned if their stored room is no longer prepared, preserving the current conversation while preventing a blocked stale assignment.


## Laundry room and linen stock
- Each occupied room that checks out at dawn adds one dirty laundry load.
- The laundry room is an interactive in-world scene. Select the washer and run a 30-minute cycle for $3 to turn one dirty load into one clean linen set.
- Cleaning a dirty guest room requires one clean linen set and the existing $6 housekeeping fee. Older saves receive a small initial clean-linen stock so the new system does not block existing playthroughs.
- Laundry quantities and wash costs persist in the save; washing and housekeeping are recorded in the journal.


## Former owner's room
- The owner's room is now an explorable scene available from the motel floor plan.
- Three clickable objects reveal persistent evidence: the former owner's ledger, a family photograph, and a sealed letter in a locked desk drawer.
- The drawer unlocks only after examining both the ledger and the photograph. The letter introduces a restrained first clue about room 08 without revealing the larger mystery.
- Evidence is stored in the existing case file and journal, so progress survives reloads and manual saves.


## Room 08 investigation
- The former owner's sealed letter unlocks a small in-world inspection hotspot on the room 08 door in the guest corridor.
- Touching the handle records a restrained anomaly: a quiet lock-like click answers from the other side, despite the room being marked closed and its key missing.
- The clue is one-time, appears in the case file and journal, and persists through existing saves. The door itself remains part of the normal room interaction system; this first clue does not reveal what is inside.


## Immersive game feel · 0.6
- Add a short dark reveal transition whenever the player changes location, so scenes feel like spaces in one game rather than instantly swapped web pages.
- Use Telegram Mini App light haptic feedback on in-world buttons, doors, hotspots and portals.
- Float the status HUD over the scene with a transparent gradient and compact diegetic status chips; remove the feel of a separate website header.
- Add pressed/focus states to interactive scene objects and portals, while respecting reduced-motion preferences.


## Living-world pass 0.7
- The reception guest has a subtle idle/breathing motion and changes ambience between evening and night.
- Resident figures in guest rooms have independent idle movement and soft grounded shadows.
- Night exterior scenes deepen the darkness and rain; the corridor has restrained light movement and a brief peripheral light sweep.
- CCTV interference now includes a short screen flicker while the signal is unstable.
- Motion effects respect `prefers-reduced-motion`.


## Character reaction pass 0.8
- Reception guests visibly shift their posture when wary or guarded, including after inspection and document confrontation.
- The guest conversation portrait now carries a small in-world reaction cue: waiting, tense, watching the player's hands, or refusing to break eye contact.
- Reactions are derived from existing persistent game state; no extra save fields or migration are required.
- Motion respects `prefers-reduced-motion`.


## Guest inspection and physical clues · 0.9
- A close inspection now records one distinct physical anomaly for each named guest: Evelyn's missing wet footprints, Bell's delayed reflection, or Miller's stopped watch at 02:17.
- Each observation is added to the case file and journal, appears in the guest conversation, and is recorded only once per guest per day.
- Clues use the existing evidence and save systems; no new save fields or migration are required.


## Guest testimony and trust-based dialogue · 1.0
- After inspecting a guest, the player can ask about the specific anomaly directly inside the conversation.
- Evelyn, Mr Bell and Thomas Miller each have distinct answers. Their wording changes according to remembered trust: a trusted guest may reveal a disturbing detail, while a wary guest deflects or warns the owner off.
- The answer is stored as testimony in the case file and journal, and can only be obtained once per guest per day.
- The feature reuses existing flags, evidence, guest memory and save serialization; no new save fields are introduced.


## Six visitors · 1.1
- The nightly reception roster now includes six named visitors instead of three: Evelyn Harper, Mr Bell, Thomas Miller, June Holloway, Frank Dwyer and Nora Whitcomb.
- June arrives with a dry suitcase despite being soaked by the rain; Frank carries a fresh smear of white paint; Nora already knows which room she wants.
- Each new visitor has a unique illustrated portrait, inspection clue, trust-sensitive testimony, personal request and room-service issue.
- Their details are saved through the existing guest-memory, evidence, journal and service systems; no new save fields or migration are required.
- The roster rotates by day, so the order changes while each shift remains finite. Six arrivals fit the motel's prepared-room capacity at the start of a shift.


## Guest-specific night incidents · 1.2
- June's suitcase can be left closed or opened when it begins making sounds at night. Keeping the promise protects trust; opening it after promising not to breaks the promise and reveals a physical clue.
- Frank's car starts by itself before dawn. The player can wake him as promised or ignore the incident; the outcome changes trust and records what was found outside.
- A second voice using Nora's voice asks for a room change. The player can keep the door closed or investigate, with trust and evidence consequences.
- Each incident is scheduled only when its named guest is actually assigned to an occupied room. Decisions are recorded in the existing journal, evidence, flags and guest-memory systems.
- Added regression coverage for all three event triggers, consequences, broken promises and invalid choices. The existing save schema is unchanged.


## Returning visitors · 1.3
- Returning guests now explicitly remember how many visits they have made, the outcome of the last stay, how they were treated, and how many in-game days have passed.
- Guest greetings distinguish a next-day return from a longer absence and react to trust, refusal, document checks and inspection history.
- June, Frank and Nora remember the specific choice made during their night incident. Their next arrival acknowledges whether the suitcase was kept closed, Frank was woken, or the second voice at Nora's door was ignored; broken promises produce different callbacks.
- The return dialogue uses the existing persistent guest-memory and flags, so no save migration is needed.
- Added regression coverage for guest-specific callbacks and elapsed-day greetings. Total test scenarios: 74.


## Guest interrogations · 1.4
- After inspecting a visitor and asking about a suspicious detail, the player can press for a fuller explanation directly in the in-world guest dialogue.
- Six distinct confession branches expand the existing mysteries: Evelyn's impossible arrival, Bell and the brass plaque, Miller's 02:17 radio call, June's suitcase, Frank's painted door, and Nora's unnumbered key.
- Interrogation is trust-gated. A guest who trusts the owner reveals a new piece of evidence; pressing a wary guest too early makes them withdraw and lowers trust.
- Each confrontation can happen only once per visit. Outcomes and evidence are recorded in the existing journal/evidence systems; no save migration is needed.
- Added regression coverage for successful disclosure, premature accusation backfire, and duplicate prevention. Total test scenarios: 76.


## Delayed confession consequences · 1.5
- A trusted confession can now return as a later-night manifestation, rather than ending as a journal entry.
- At 23:50, the motel produces one unresolved echo tied to a previous confession. Each of the six guests has a distinct manifestation linked to their testimony.
- The player can investigate the manifestation and preserve corroborating evidence, or stay at the desk and leave the source unresolved. Both choices are remembered and the same echo cannot repeat.
- The event uses existing flags, evidence, journal and resolved-event state; no save migration is required.
- Added regression coverage for guest-specific event selection, investigation, avoidance, save persistence and no-confession gating.


## Ordinary overnight guests · 1.6
- Each shift now mixes three story visitors with three ordinary travellers, rotating through a small pool of regular guests.
- Ordinary guests have their own portraits, valid ID documents and normal nightly rates. Checking them in immediately adds the room payment.
- They do not generate special requests, room-service chores, suspicious inspection clues, confessions or guest-specific night incidents.
- The existing story guests retain their investigation, trust, requests and consequences. The motel-wide atmosphere and independent events remain part of the night.
- Existing saves remain compatible; the shift roster is generated from the current day and existing guest index.
- Added regression coverage for roster balance, payment, no-service behaviour and no resident-night incidents for ordinary-only occupancy.


## Suspicious guest risk and reward · 1.7
- Mr Bell now offers $65 for one night, substantially above ordinary room rates, while presenting a paper that does not verify his identity.
- The guest dialogue explicitly frames the decision: take the unusually high payment and accept the overnight risk, or refuse and forfeit the money.
- Admitting Bell records his room assignment and changes the 03:10 room incident into a direct response from room 07. Refusing him records the refusal and forfeits the offered payment.
- Added regression scenarios for the financial trade-off, occupant assignment and Bell-specific overnight consequence.


## More suspicious high-paying guests · 1.8
- June Holloway offers $58/night. Her ID is valid, but her soaked clothes and completely dry suitcase contradict each other; she asks the owner not to open the luggage.
- Nora Whitcomb offers $52/night. Her ID is valid, but she knows room 06 before it is offered and carries an unnumbered key.
- Both guests are explicitly marked as suspicious in the check-in scene. The warning distinguishes behavioral anomalies from Bell's unverifiable identity document.
- Their existing night incidents remain conditional on accepting them: June's suitcase incident at 02:20 and Nora's knock at 02:50.
- Refusing either guest forfeits the offered payment; accepting records the room occupant and pays the nightly rate.
- Added regression coverage for valid documents, increased rates, refusal and admission.


## Motel maintenance and repairs · 1.9
- Added three persistent motel systems: heating, plumbing and electrical.
- Their condition declines after each night. A system below 50% increases the next operating settlement (heating +$8, plumbing +$7, electrical +$6).
- The owner can inspect the maintenance board in the former owner's room and repair a system for $24/$20/$18, restoring up to 45 condition points.
- Repairs consume the same guest income used for housekeeping, laundry and operating costs; insufficient funds block the action.
- Older saves migrate with all three systems at 100%. Added regression coverage for migration, repair costs, affordability, wear and operating surcharges.


## Visible maintenance consequences · 2.0
- Critical heating wear now creates a cold, desaturated haze in the guest corridor and occupied rooms.
- Critical plumbing wear adds visible pooled-water reflections in the laundry and guest-room scenes.
- Critical electrical wear causes brief, restrained light dips in the reception, corridor, rooms, laundry and security room.
- In-world warning labels identify the failing system without adding a separate management screen. The existing operating-cost surcharge remains the financial consequence.
- Effects respect reduced-motion preferences and do not intercept scene interactions.
- Added regression coverage for the exact critical threshold and combined system warnings.


## Electrical failures affect night surveillance · 2.1
- When electrical condition drops below 50%, all CCTV feeds temporarily lose signal from 01:30 to 01:50.
- The camera monitor and camera selector show the outage directly in the scene. Inspecting a blank feed does not mark it as reviewed.
- Once power returns, the player can inspect the feed normally; this outage does not permanently remove story evidence.
- The existing scheduled back-door camera outage remains independent of maintenance condition.
- Added regression coverage for the critical threshold, outage window, daytime behavior and the pre-existing back-door outage.


## Maintenance faults reach occupied guest rooms · 2.2
- Checking in while heating is below 50% creates an in-room cold complaint: bring a portable heater and extra blanket for $4.
- Checking in while plumbing is below 50% creates a bathroom leak task: temporarily patch the leak for $5.
- These tasks appear on the matching bed/bath hotspots and are handled one at a time alongside the guest's own request.
- They are temporary service fixes only; they do not restore the underlying maintenance condition or remove its operating-cost surcharge.
- Ordinary paying guests are affected too. Leaving a task unresolved at checkout lowers that resident's trust through the existing missed-service system.
- Added regression scenarios for task creation, in-scene task order, repair costs, persistent system condition and ordinary guest coverage.


## Motel cash book · 2.3
- The journal now includes an in-world cash book with the latest seven active ledger days.
- Every accepted guest records room income once at check-in; the dawn operating settlement records expenses against that same in-game day without charging guest income again.
- Housekeeping, laundry, guest service, guest requests, maintenance repairs and nightly operating costs are tracked as separate entries.
- Older saves migrate to an empty ledger and keep their existing balance unchanged. The ledger is capped at 120 entries to keep saves compact.


## Maintenance repair choices · 2.4
- The maintenance board now offers two repair approaches for each system.
- Temporary patch: heating $8, plumbing $7, electrical $6; restores 15 condition points and may leave a critical failure active if the system is badly worn.
- Full repair: heating $24, plumbing $20, electrical $18; restores 45 condition points.
- Both choices use the same cash balance and are recorded separately in the cash book and journal. Existing calls to the repair function retain full-repair behavior.
- Added regression scenarios for patch cost, condition gain, persistent critical status and insufficient funds.


## Evening cash-flow forecast · 2.5
- The in-game journal now shows a pre-night report with confirmed income, recorded expenses, projected overnight operating costs and estimated morning balance.
- The forecast applies the same maintenance wear and critical-system surcharge rules as the dawn settlement, and accounts for occupied-room costs.
- A waiting guest's payment is shown separately as a potential offer, not booked income; the accepted-offer estimate includes the additional occupied-room cost.
- The report also shows free, occupied and dirty rooms plus clean and dirty linen stock, with warnings for negative projected cash or insufficient clean linen.
- Forecasts exclude optional future service spending and unpredictable night incidents.
- Three regression scenarios cover the initial shift, a current offer after check-in, and a maintenance system crossing the critical threshold.


## Guest cash-flow decisions and work time · 2.6
- Every guest conversation now shows the exact nightly payment, the additional $4 operating cost for an occupied room, and the projected morning balance if the guest is accepted.
- Regular guest rates are visible before check-in, not only after payment is recorded. Suspicious guests keep their explicit risk warning, with the amount shown once in the shared cash-flow panel.
- The check-in action displays the exact income it will add. When no prepared room is available, the forecast explicitly withholds the hypothetical income estimate.
- Housekeeping now consumes 20 in-game minutes. Temporary maintenance patches consume 15 minutes; full repairs consume 45 minutes. Work duration is visible on the maintenance board and in the completion notice.
- Time-consuming work advances the active shift clock and can trigger scheduled night events while the owner is working.
- Added regression coverage for the no-room forecast and work-duration values. The current suite contains 105 scenarios.
- Render production build for commit `557329ef1ab4794fa020f528fcb5b0e65e721eb5` reached `live`; all 105 tests passed before TypeScript and Vite production build.
