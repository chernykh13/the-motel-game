import { describe, expect, it } from 'vitest';
import {
  advanceDayTime,
  advanceNightTime,
  advanceShift,
  cleanRoom,
  createInitialState,
  getLastShiftReport,
  resolveGuest,
  resolveNightEvent,
  resolveCorridorIntruder,
  resolveEmptyRoomVisitor,
  resolveGuestMimic,
  resolveGuestNightIncident,
  resolveMaintenanceNightEvent,
  resolvePhoneWhisper,
  resolveParkingFigure,
  resolveRoom08NightEvent,
  resolveConfessionEcho,
  repairMaintenance,
  ROOM_CLEANING_COST,
  verifyGuestDocuments,
  washLaundry
} from './engine';

const END_OF_NIGHT = 29 * 60 + 59;

function resolveScheduledEvent(state: ReturnType<typeof createInitialState>) {
  switch (state.activeEvent) {
    case 'phone-whisper': return resolvePhoneWhisper(state, 'ignore');
    case 'corridor-intruder': return resolveCorridorIntruder(state, 'lock');
    case 'guest-mimic': return resolveGuestMimic(state, 'check-register');
    case 'empty-room-visitor': return resolveEmptyRoomVisitor(state, 'ignore');
    case 'parking-figure': return resolveParkingFigure(state, 'look-away');
    case 'june-suitcase': return resolveGuestNightIncident(state, 'keep');
    case 'frank-engine': return resolveGuestNightIncident(state, 'wake');
    case 'nora-knock': return resolveGuestNightIncident(state, 'leave');
    case 'bell-reflection': return resolveGuestNightIncident(state, 'keep');
    case 'silas-ticket': return resolveGuestNightIncident(state, 'check');
    case 'electrical-failure': return resolveMaintenanceNightEvent(state, 'stay');
    case 'plumbing-leak': return resolveMaintenanceNightEvent(state, 'shut');
    case 'heating-failure': return resolveMaintenanceNightEvent(state, 'ignore');
    case 'confession-echo': return resolveConfessionEcho(state, 'stay');
    case 'room-08-camera': return resolveRoom08NightEvent(state, 'switch');
    case 'room-08-knock': return resolveRoom08NightEvent(state, 'leave');
    case 'room-08-call': return resolveRoom08NightEvent(state, 'hangup');
    case 'room-08-aftercall':
      return state.flags.includes('room-08-call-answered')
        ? resolveRoom08NightEvent(state, 'stay-owner-room')
        : resolveRoom08NightEvent(state, 'leave-line');
    default: return resolveNightEvent(state);
  }
}

function finishNight(state: ReturnType<typeof createInitialState>) {
  let next = advanceShift(state);
  let attempts = 0;
  while (next.nightMinute < END_OF_NIGHT && attempts < 80) {
    const previousMinute = next.nightMinute;
    const result = advanceNightTime(next, 20);
    next = result.state;
    if (result.event) {
      const resolved = resolveScheduledEvent(next);
      if (resolved === next || resolved.activeEvent) {
        throw new Error('Night event could not be resolved: ' + result.event.id);
      }
      next = resolved;
    } else if (next.nightMinute === previousMinute) {
      throw new Error('Night simulation stopped before dawn.');
    }
    attempts += 1;
  }
  if (next.nightMinute < END_OF_NIGHT || next.activeEvent) {
    throw new Error('Night simulation did not reach dawn.');
  }
  return next;
}

type PolicyResult = {
  balance: number;
  lowestBalance: number;
  accepted: number;
  suspiciousAccepted: number;
  day: number;
  dirtyRooms: number;
  reports: ReturnType<typeof getLastShiftReport>[];
};

function simulatePolicy(acceptSuspicious: boolean, shifts: number, maintainSystems = false): PolicyResult {
  let state = createInitialState();
  let lowestBalance = state.money;
  let accepted = 0;
  let suspiciousAccepted = 0;
  const reports: PolicyResult['reports'] = [];

  for (let shift = 0; shift < shifts; shift += 1) {
    for (let guestIndex = 0; guestIndex < 6; guestIndex += 1) {
      if (!state.guest) break;
      const guest = state.guest;
      const canAccept = (!guest.suspicious || acceptSuspicious) &&
        Object.values(state.rooms).some(status => status === 'free') &&
        state.rooms[guest.room] === 'free';
      const result = resolveGuest(verifyGuestDocuments(state), canAccept ? 'accept' : 'refuse');
      expect(result.error).toBeUndefined();
      state = result.state;
      if (state.nextGuestMinute !== null) {
        state = advanceDayTime(state, state.nextGuestMinute - state.shiftMinute);
      }
      if (canAccept) {
        accepted += 1;
        if (guest.suspicious) suspiciousAccepted += 1;
      }
      lowestBalance = Math.min(lowestBalance, state.money);
    }

    if (maintainSystems) {
      for (const system of ['heating', 'plumbing', 'electrical'] as const) {
        if (state.maintenance[system] >= 50) continue;
        const repair = repairMaintenance(state, system, 'temporary');
        if (!repair.error) state = repair.state;
      }
    }

    const nightEnd = finishNight(state);
    state = advanceShift(nightEnd);
    const report = getLastShiftReport(state);
    if (report) reports.push(report);
    lowestBalance = Math.min(lowestBalance, state.money);

    for (const [roomId, status] of Object.entries(state.rooms)) {
      if (status !== 'dirty') continue;
      while (state.cleanLaundry < 1 && state.dirtyLaundry > 0 && state.money >= 3) {
        const washed = washLaundry(state);
        if (washed.error) break;
        state = washed.state;
      }
      if (state.cleanLaundry < 1 || state.money < ROOM_CLEANING_COST) break;
      state = cleanRoom(state, roomId);
      lowestBalance = Math.min(lowestBalance, state.money);
    }
  }

  return {
    balance: state.money,
    lowestBalance,
    accepted,
    suspiciousAccepted,
    day: state.day,
    dirtyRooms: Object.values(state.rooms).filter(status => status === 'dirty').length,
    reports
  };
}

describe('long-run economy balance', () => {
  it('supports thirty cautious shifts when the player patches critical systems', () => {
    const maintained = simulatePolicy(false, 30, true);

    expect(maintained.day).toBe(31);
    expect(maintained.reports).toHaveLength(30);
    expect(maintained.balance).toBeGreaterThan(0);
    expect(maintained.lowestBalance).toBeGreaterThan(0);
    expect(maintained.dirtyRooms).toBe(0);
    for (const report of maintained.reports) {
      expect(report).not.toBeNull();
      if (!report) continue;
      expect(report.openingBalance + report.net).toBe(report.closingBalance);
      expect(report.closingBalance).toBeGreaterThan(0);
    }
  });

  it('survives one hundred high-risk shifts when the player keeps critical systems patched', () => {
    const maintained = simulatePolicy(true, 100, true);

    expect(maintained.day).toBe(101);
    expect(maintained.reports).toHaveLength(100);
    expect(maintained.balance).toBeGreaterThan(0);
    expect(maintained.lowestBalance).toBeGreaterThan(0);
    expect(maintained.accepted).toBeGreaterThan(0);
    expect(maintained.suspiciousAccepted).toBeGreaterThan(0);
    expect(maintained.dirtyRooms).toBe(0);
    for (const report of maintained.reports) {
      expect(report).not.toBeNull();
      if (!report) continue;
      expect(report.openingBalance + report.net).toBe(report.closingBalance);
      expect(report.operatingCost).toBeGreaterThan(0);
      expect(report.closingBalance).toBeGreaterThan(0);
    }
  });

  it('keeps cautious and risk-taking strategies playable for ten complete shifts', () => {
    const cautious = simulatePolicy(false, 10);
    const riskTaking = simulatePolicy(true, 10);

    expect(cautious.day).toBe(11);
    expect(riskTaking.day).toBe(11);
    expect(cautious.reports).toHaveLength(10);
    expect(riskTaking.reports).toHaveLength(10);
    for (const report of [...cautious.reports, ...riskTaking.reports]) {
      expect(report).not.toBeNull();
      if (!report) continue;
      expect(report.openingBalance + report.net).toBe(report.closingBalance);
      expect(report.operatingCost).toBeGreaterThan(0);
      expect(report.closingBalance).toBeGreaterThan(0);
    }
    expect(cautious.accepted).toBeGreaterThan(0);
    expect(riskTaking.accepted).toBeGreaterThan(cautious.accepted);
    expect(riskTaking.suspiciousAccepted).toBeGreaterThan(0);
    expect(cautious.lowestBalance).toBeGreaterThan(0);
    expect(riskTaking.lowestBalance).toBeGreaterThan(0);
    expect(cautious.dirtyRooms).toBe(0);
    expect(riskTaking.dirtyRooms).toBe(0);
  });
});
