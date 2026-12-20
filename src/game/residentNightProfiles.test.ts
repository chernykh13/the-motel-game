import { describe, expect, it } from 'vitest';
import { createInitialState, getActiveNightEvent, type GameState } from './engine';

const profiles = [
  { id: 'regular-margaret', room: '01', movement: 'Тихая песня', corridor: 'Пакет у двери', clue: 'задом наперёд' },
  { id: 'regular-daniel', room: '02', movement: 'Звук в наушниках', corridor: 'Чужой плейлист', clue: 'второй голос' },
  { id: 'regular-robert', room: '03', movement: 'Шаги рабочей смены', corridor: 'Дорожная форма', clue: 'белой краски' },
  { id: 'regular-susan', room: '08', movement: 'Зеркальный стук', corridor: 'Улыбка Сьюзен', clue: 'отражение' },
  { id: 'regular-linda', room: '05', movement: 'Звон посуды', corridor: 'Разбитая коробка', clue: 'под кроватью' }
] as const;

function residentState(id: string, room: string, event: 'resident-movement' | 'resident-corridor', trust = 0): GameState {
  const initial = createInitialState();
  const flag = event === 'resident-movement' ? 'resident-movement-room-' : 'resident-corridor-room-';
  return {
    ...initial,
    night: true,
    activeEvent: event,
    rooms: { ...initial.rooms, [room]: 'occupied' },
    roomResidents: { [room]: id },
    flags: [flag + room],
    guestMemory: {
      [id]: { visits: 1, lastOutcome: 'accepted', lastDay: 1, trust, wasInspected: true, documentsChecked: true }
    }
  };
}

describe('personal night behavior for returning guests', () => {
  it.each(profiles)('$id has a recognizable room movement', profile => {
    const event = getActiveNightEvent(residentState(profile.id, profile.room, 'resident-movement'));
    expect(event?.title).toContain(profile.movement);
    expect(event?.description).toContain(profile.clue);
  });

  it.each(profiles)('$id has a distinct corridor sighting', profile => {
    const event = getActiveNightEvent(residentState(profile.id, profile.room, 'resident-corridor'));
    expect(event?.title).toContain(profile.corridor);
    expect(event?.description.length).toBeGreaterThan(80);
  });

  it('lets trust alter the same guest scene without erasing the guest-specific detail', () => {
    const trusted = getActiveNightEvent(residentState('regular-margaret', '01', 'resident-movement', 2));
    const distrusted = getActiveNightEvent(residentState('regular-margaret', '01', 'resident-movement', -2));
    expect(trusted?.description).toContain('задом наперёд');
    expect(trusted?.description).toContain('произносят твоё имя');
    expect(distrusted?.description).toContain('задом наперёд');
    expect(distrusted?.description).toContain('замок медленно поворачивается');
  });

  it('keeps the existing generic encounter for story guests', () => {
    const event = getActiveNightEvent(residentState('evelyn', '04', 'resident-movement'));
    expect(event?.title).toContain('Шаги за дверью');
    expect(event?.description).toContain('скрип пола');
  });
});
