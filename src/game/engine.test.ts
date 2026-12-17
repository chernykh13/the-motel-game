import { describe, expect, it } from 'vitest';
import {
  advanceNightTime, advanceShift, appendJournal, cleanRoom, createInitialState, loadGame,
  resolveGuest, resolveNightEvent, triggerParkingEvent, verifyGuestDocuments
} from './engine';

describe('THE MOTEL game loop', () => {
  it('starts with the first guest and a clean initial state', () => {
    const state = createInitialState();
    expect(state.day).toBe(1);
    expect(state.guest?.id).toBe('evelyn');
    expect(state.rooms['04']).toBe('free');
  });

  it('requires document verification before check-in and then advances to the next guest', () => {
    const initial = createInitialState();
    expect(resolveGuest(initial, 'accept').error).toMatch(/документы/i);
    const verified = verifyGuestDocuments(initial);
    const result = resolveGuest(verified, 'accept');
    expect(result.error).toBeUndefined();
    expect(result.state.rooms['04']).toBe('occupied');
    expect(result.state.money).toBe(154);
    expect(result.state.guest?.id).toBe('bell');
  });

  it('keeps suspicious guest decisions consequential', () => {
    let state = createInitialState();
    state = resolveGuest(state, 'refuse').state;
    state = resolveGuest(verifyGuestDocuments(state), 'accept').state;
    expect(state.flags).toContain('refused-stranger');
    expect(state.money).toBe(126);
  });

  it('checks out occupied rooms at dawn and allows cleaning them', () => {
    let state = createInitialState();
    state = resolveGuest(verifyGuestDocuments(state), 'accept').state;
    state = advanceShift(state);
    state = advanceShift(state);
    expect(state.rooms['04']).toBe('dirty');
    expect(cleanRoom(state, '04').rooms['04']).toBe('free');
    expect(state.day).toBe(2);
  });

  it('does not repeat the same night incident', () => {
    const night = advanceShift(createInitialState());
    const first = triggerParkingEvent(night);
    expect(first.eventSeen).toBe(true);
    expect(triggerParkingEvent(first)).toEqual(first);
  });

  it('recovers gracefully from malformed saves and migrates an unfinished old shift', () => {
    expect(loadGame('{broken').day).toBe(1);
    const old = { ...createInitialState(), guest: null, guestIndex: 1 };
    const migrated = loadGame(null, JSON.stringify(old));
    expect(migrated.guest?.id).toBe('bell');
  });

  it('caps the journal at forty entries', () => {
    let state = createInitialState();
    for (let i = 0; i < 50; i += 1) state = appendJournal(state, 'entry ' + i);
    expect(state.journal).toHaveLength(40);
  });

  it('triggers night events by clock time and pauses the clock until resolved', () => {
    let state = advanceShift(createInitialState());
    const first = advanceNightTime(state, 80);
    expect(first.event?.id).toBe('phone-whisper');
    expect(first.state.nightMinute).toBe(23 * 60 + 17);
    expect(advanceNightTime(first.state, 20).state).toEqual(first.state);
    state = resolveNightEvent(first.state);
    const second = advanceNightTime(state, 150);
    expect(second.event?.id).toBe('parking-figure');
    expect(second.state.flags).toContain('parking-figure');
  });

  it('lets an earlier suspicious decision change the later night schedule', () => {
    let state = createInitialState();
    state = resolveGuest(state, 'refuse').state;
    state = resolveGuest(state, 'refuse').state;
    state = advanceShift(state);
    state = { ...state, resolvedEvents: ['phone-whisper'] };
    const result = advanceNightTime(state, 240);
    expect(result.event).toBeNull();
    expect(result.state.activeEvent).toBeNull();
  });

  it('only schedules the room knocking event when a guest is still inside', () => {
    let empty = advanceShift(createInitialState());
    empty = { ...empty, nightMinute: 27 * 60 - 10, resolvedEvents: ['phone-whisper', 'parking-figure'] };
    expect(advanceNightTime(empty, 20).event).toBeNull();

    let occupied = createInitialState();
    occupied = resolveGuest(verifyGuestDocuments(occupied), 'accept').state;
    occupied = advanceShift(occupied);
    occupied = { ...occupied, nightMinute: 27 * 60 - 10, resolvedEvents: ['phone-whisper', 'parking-figure'] };
    expect(advanceNightTime(occupied, 20).event?.id).toBe('room-knock');
  });

});
