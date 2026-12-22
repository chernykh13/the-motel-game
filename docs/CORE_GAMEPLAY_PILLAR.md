# THE MOTEL — core gameplay pillar

Status: approved design direction, implementation target for `feat/gameplay-loop`.
Do not merge this PR into `main` without the user's explicit approval.

## The one-sentence promise

By day, keep a struggling roadside motel running and decide which strangers deserve a room; by night, patrol the place and deal with the consequences of those decisions before they become disasters.

Every system must strengthen this loop. If a feature does not create a meaningful daytime decision, a night consequence, a way to prevent/respond, or a recovery cost, it is secondary and must not distract from the core.

## The mandatory day → night → morning loop

1. **Day / evening service**
   - Maintain rooms, laundry and the three motel systems: electricity, plumbing and heating.
   - Visitors arrive gradually, not as a rapid queue.
   - Inspect the visitor, look at their portrait/body language, check documents, ask questions and decide to admit or refuse.
   - Ordinary guests provide modest, predictable income. Suspicious guests may offer more money, but create a specific risk.
   - Show the payment and likely operating cost before check-in. Never make the player accept a guest blindly.
2. **Night duty**
   - The player patrols the motel locations and checks cameras / listens for disturbances.
   - A guest admitted during the day may cause an incident in or near their room. Other entities can also appear independently.
   - Each incident must offer a readable warning and at least one possible response when the player has the relevant opportunity. Ignoring or mishandling it can cause damage, lost linen, guest harm/flight, escalating entity activity or death in exceptional high-risk situations.
   - Daytime decisions, guest memories, maintenance condition and patrol preparation influence the incident and its outcome.
3. **Morning aftermath**
   - Show what happened, who left, what was damaged, what evidence was found, and the financial result.
   - Convert unresolved incidents into concrete repair/service work. Preserve the causal link: the player should understand which event caused which damage.
   - The player chooses what to repair first with limited money and time, then begins the next service shift.

## Suspicious visitors: visual-first readability

The player must be able to notice that something is wrong from the 2D scene before reading a long description. Do not make every suspicious guest look like an obvious monster, and do not rely only on vague dialogue.

Use a three-layer language:

### A. Portrait / silhouette: one distinctive visual tell

Every suspicious visitor gets one authored, repeatable visual anomaly visible at reception:
- **Eyes / gaze:** pupils pointed in different directions, eyes reflecting light when the room is lit evenly, or a gaze that remains fixed while the head turns.
- **Face / expression:** smile that is too symmetrical or does not reach the eyes; one facial feature subtly misaligned; expression that holds for too long.
- **Shadow / reflection:** shadow points toward the light, reflection is delayed or has a different posture, or the silhouette has an impossible second outline.
- **Body / clothing:** wet clothes but dry hair or vice versa, coat folds moving without wind, fingers with an implausible joint, shoes that do not touch the floor by a few pixels.
- **Props:** a paper identity card with no photograph, an old key for a room that should not exist, luggage that subtly moves, or a ticket with impossible details.

Keep each guest's tell specific. Use restrained SVG/CSS animation (blink, eye drift, shadow offset, a one-frame pose shift), not 3D. The effect must remain legible on an iPhone-sized portrait screen and respect reduced-motion settings.

### B. Behaviour: a second, discoverable clue

Examples:
- answers a question before it is asked;
- reacts to a sound from a locked or empty room;
- avoids mirrors / bright light, or watches the corridor instead of the clerk;
- asks for a room that has not been offered;
- repeats a phrase heard from another guest;
- makes a movement that does not match the dialogue beat.

### C. Evidence: optional confirmation, not a mandatory checklist

Document checks, questions, camera footage and physical inspection can corroborate or contradict the first impression. A valid document does not automatically prove a person is human. A suspicious visual tell is a warning, not a guaranteed verdict.

### Fairness rules
- Every genuinely suspicious guest must have at least one visible tell before the admission decision.
- Story guests can be unsettling without being monsters; ordinary guests must sometimes look tired, odd or distressed without being suspicious.
- Do not make every clue equally obvious. Use a readable first tell plus optional corroboration.
- Never punish a player for missing a clue that was not actually shown.
- Refusing a suspicious guest avoids that guest's room incident but sacrifices their payment. Admitting them is a deliberate risk/reward decision, not an automatic mistake.
- A monster may be disguised as a guest and reveal its true form during the night. The reveal should reinterpret earlier visual clues.
- Do not encode suspicion only as a red badge, text label or UI meter. The player should read the character itself.

## Repair must close the loop

Repairs are the recovery and preparation layer, not a separate management minigame.

- Keep the existing interactive repair actions in the former owner's room/workbench.
- Show the actual consequences in the world: electrical failure means dark or flickering lights and dead CCTV screens; plumbing damage means a visible leak / wet floor / laundry impact; heating failure means cold breath, a struggling radiator and guest complaints.
- Add visible fault markers or changed scene art at the affected location. The workbench is where the player fixes the system; the damaged scene is where the player first understands the problem.
- Night incidents can damage a system, but the morning report must identify the cause and affected system.
- Temporary repairs are quick, cheaper, and unreliable; full repairs take more time/money and restore more condition.
- Repair decisions compete with operating costs and future guest income. Keep the economy survivable; avoid forcing repetitive repairs every single day.
- Repairs may restore tools needed for night duty (for example, working cameras or corridor lighting), creating a meaningful preparation choice.

## Incident design contract

Every major incident should define:
- trigger (guest admitted, maintenance threshold, night-only entity, or accumulated history);
- warning (sound, visual change, camera anomaly, guest reaction or journal cue);
- location and target (guest, room, system or player);
- player response(s), including the cost/risk;
- success outcome (prevented or contained);
- failure outcome (specific damage, loss, evidence or escalation);
- persistence (what changes tomorrow);
- fair counterplay (what a careful player could have noticed or prepared).

Incidents must be authored as consequences in the same simulation, not disconnected horror scenes.

## Priority order for implementation

1. **Visual suspicion pass:** distinct portraits / silhouette tells for all suspicious guests, with reduced-motion-safe animation and a short first-impression cue.
2. **Guest-to-night consequence audit:** ensure each admitted suspicious guest maps to a concrete night incident and refusal removes that guest-specific incident.
3. **Damage-to-repair bridge:** incidents produce explicit maintenance damage; morning report names it; affected locations show it; the workbench repairs it.
4. **Night patrol counterplay:** make the warning and response legible, with patrol/camera preparation influencing outcomes.
5. **Balance and mobile playtest:** test cautious, greedy and mixed play over multiple days on a phone-sized viewport.

## Out of scope until the core loop is solid

- More isolated monster lore that does not affect a shift.
- New currencies, crafting trees or resource-grinding.
- Complicated 3D movement or free-roaming character controls.
- Large narrative branches that bypass the motel-service / night-duty loop.
- Additional management dashboards that duplicate what can be shown in the scene or morning report.
