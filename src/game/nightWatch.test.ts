import { describe, expect, it } from 'vitest';
import { createInitialState, inspectCamera, recordNightPatrol } from './engine';

describe('night duty tracking', () => {
  it('records each patrol location once per night', () => {
    const night = { ...createInitialState(), night: true, nightMinute: 22 * 60 };
    const first = recordNightPatrol(night, 'corridor');
    const repeated = recordNightPatrol(first, 'corridor');

    expect(first.flags).toContain('night-patrol-1-corridor');
    expect(first.journal).toHaveLength(night.journal.length + 1);
    expect(repeated).toBe(first);
  });

  it('does not record patrols during the evening shift', () => {
    const evening = createInitialState();
    expect(recordNightPatrol(evening, 'parking')).toBe(evening);
  });

  it('tracks camera inspections separately for each day while keeping legacy evidence flags', () => {
    const nightOne = { ...createInitialState(), night: true, day: 1 };
    const inspected = inspectCamera(nightOne, 'parking');
    expect(inspected.flags).toContain('camera-viewed-parking');
    expect(inspected.flags).toContain('camera-viewed-1-parking');

    const nightTwo = { ...inspected, day: 2, nightMinute: 22 * 60 };
    const inspectedAgain = inspectCamera(nightTwo, 'parking');
    expect(inspectedAgain.flags).toContain('camera-viewed-2-parking');
    expect(inspectedAgain.flags).toContain('camera-viewed-parking');
  });
});
