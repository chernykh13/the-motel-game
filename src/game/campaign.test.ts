import { describe, expect, it } from 'vitest';
import { advanceShift, createInitialState } from './engine';
import { getCampaignProgress } from './campaign';

describe('campaign progression', () => {
  it('starts with the opening shift as the active chapter', () => {
    const progress = getCampaignProgress(createInitialState());
    expect(progress.completed).toBe(0);
    expect(progress.activeChapter?.id).toBe('opening-shift');
    expect(progress.chapters[1].status).toBe('locked');
  });

  it('unlocks the investigation after the first shift', () => {
    const game = { ...createInitialState(), day: 2 };
    const progress = getCampaignProgress(game);
    expect(progress.completed).toBe(1);
    expect(progress.activeChapter?.id).toBe('unlisted-room');
  });

  it('requires both the letter and the response at room 08', () => {
    const base = { ...createInitialState(), day: 2 };
    const letterOnly = { ...base, evidence: [{ id: 'owner-letter-sealed', title: '', detail: '', location: '' }] };
    expect(getCampaignProgress(letterOnly).activeChapter?.id).toBe('unlisted-room');
    const both = { ...base, evidence: [
      { id: 'owner-letter-sealed', title: '', detail: '', location: '' },
      { id: 'room-08-door-anomaly', title: '', detail: '', location: '' }
    ] };
    expect(getCampaignProgress(both).activeChapter?.id).toBe('blind-camera');
  });

  it('advances through the camera, call and aftermath beats', () => {
    const game = {
      ...createInitialState(),
      day: 2,
      evidence: [
        { id: 'owner-letter-sealed', title: '', detail: '', location: '' },
        { id: 'room-08-door-anomaly', title: '', detail: '', location: '' }
      ],
      flags: ['room-08-camera-resolved', 'room-08-night-chain-complete', 'room-08-call-resolved', 'room-08-aftercall-resolved']
    };
    const progress = getCampaignProgress(game);
    expect(progress.completed).toBe(5);
    expect(progress.activeChapter).toBeNull();
    expect(progress.chapters.every(chapter => chapter.status === 'complete')).toBe(true);
  });
});


describe('opening chapter conclusion', () => {
  it('records a different dawn beat when the player answered the first call', () => {
    const next = advanceShift({ ...createInitialState(), night: true, flags: ['answered-phone'] });
    expect(next.flags).toContain('chapter-1-complete');
    expect(next.journal.find(entry => entry.text.includes('Почерк похож на твой'))).toBeDefined();
  });

  it('records the warning path when the player followed the note', () => {
    const next = advanceShift({ ...createInitialState(), night: true, flags: ['followed-warning'] });
    expect(next.journal.find(entry => entry.text.includes('отпечаток ладони снаружи'))).toBeDefined();
  });

  it('records the unanswered-call path without forcing the player to investigate', () => {
    const next = advanceShift({ ...createInitialState(), night: true, flags: ['ignored-phone'] });
    expect(next.journal.find(entry => entry.text.includes('пустой крючок под номером 08'))).toBeDefined();
  });
});
