import { describe, expect, it } from 'vitest';
import { createInitialState } from './engine';
import { getTutorialHint, INTRO_PAGES } from './onboarding';

describe('new player onboarding', () => {
  it('introduces the setting and ends with a practical four-part gameplay guide', () => {
    expect(INTRO_PAGES).toHaveLength(4);
    expect(INTRO_PAGES[0].body).toContain('1989 год');
    expect(INTRO_PAGES[2].body).toContain('первая вечерняя смена');
    expect(INTRO_PAGES[3].kicker).toContain('КАК УСТРОЕНА СМЕНА');
  });

  it('guides a new player from the first guest to document verification, inspection and the decision', () => {
    const initial = createInitialState();
    expect(getTutorialHint({ game: initial, modal: null, screen: 'desk' })?.id).toBe('first-arrival');
    expect(getTutorialHint({ game: initial, modal: 'guest', screen: 'desk' })?.id).toBe('first-docs');

    const checked = { ...initial, docs: true };
    expect(getTutorialHint({ game: checked, modal: 'guest', screen: 'desk' })?.id).toBe('first-inspect');
    const inspected = { ...checked, inspected: true };
    expect(getTutorialHint({ game: inspected, modal: 'guest', screen: 'desk' })?.id).toBe('first-decision');
  });

  it('explains the quiet interval and motel upkeep after the first guest leaves', () => {
    const betweenArrivals = {
      ...createInitialState(), guest: null, guestIndex: 1, nextGuestMinute: 19 * 60 + 25
    };
    expect(getTutorialHint({ game: betweenArrivals, modal: null, screen: 'desk' })?.body).toContain('До следующей машины');
    expect(getTutorialHint({ game: betweenArrivals, modal: null, screen: 'rooms' })?.body).toContain('чистого белья');
  });

  it('explains the first night and still hides hints already dismissed this session', () => {
    const night = { ...createInitialState(), night: true };
    const hint = getTutorialHint({ game: night, modal: null, screen: 'cameras' });
    expect(hint?.id).toBe('first-night-parking');
    expect(getTutorialHint({ game: night, modal: null, screen: 'cameras', dismissedIds: ['first-night-parking'] })).toBeNull();
  });

  it('keeps the existing former-owner investigation prompts available', () => {
    const ownerRoom = { ...createInitialState(), night: true };
    expect(getTutorialHint({ game: ownerRoom, modal: null, screen: 'owner-room' })?.id).toBe('owner-room-first-look');
    const withOneClue = { ...ownerRoom, evidence: [{ id: 'owner-ledger-fragment', title: '', detail: '', location: '' }] };
    expect(getTutorialHint({ game: withOneClue, modal: null, screen: 'owner-room' })?.id).toBe('owner-room-second-look');
  });
});
