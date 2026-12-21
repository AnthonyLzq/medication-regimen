import { describe, expect, it } from 'vitest';
import { loadEditorState, saveEditorState, STORAGE_KEY, type EditorState } from './storage';

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    dump: () => Object.fromEntries(data),
  };
}

const state: EditorState = {
  rows: [
    {
      id: 'row-1',
      name: 'Salbutamol',
      dose: '2 inh',
      hoursText: '6,12',
      durationText: '14',
      startDayText: '7',
    },
  ],
  startDate: '2026-12-21',
};

describe('editor storage', () => {
  it('round-trips the editor state', () => {
    const storage = fakeStorage();
    saveEditorState(storage, state);
    expect(storage.dump()[STORAGE_KEY]).toBe(JSON.stringify(state));
    expect(loadEditorState(storage, '2026-01-01')).toEqual(state);
  });

  it('returns null for empty storage', () => {
    expect(loadEditorState(fakeStorage(), '2026-01-01')).toBeNull();
  });

  it('returns null for corrupted JSON', () => {
    expect(loadEditorState(fakeStorage({ [STORAGE_KEY]: '{nope' }), '2026-01-01')).toBeNull();
  });

  it('drops malformed rows and falls back for an invalid start date', () => {
    const storage = fakeStorage({
      [STORAGE_KEY]: JSON.stringify({
        rows: [state.rows[0], { id: 1, name: 'x' }, 'garbage'],
        startDate: '21/12/2026',
      }),
    });
    expect(loadEditorState(storage, '2026-01-01')).toEqual({
      rows: [state.rows[0]],
      startDate: '2026-01-01',
    });
  });

  it('keeps an intentionally empty table', () => {
    const storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify({ rows: [], startDate: '2026-02-02' }) });
    expect(loadEditorState(storage, '2026-01-01')).toEqual({ rows: [], startDate: '2026-02-02' });
  });

  it('migrates legacy rows saved before the start day column', () => {
    const legacy = { id: 'row-9', name: 'Saxenda', dose: '0.6', hoursText: '14', durationText: '7' };
    const storage = fakeStorage({
      [STORAGE_KEY]: JSON.stringify({ rows: [legacy], startDate: '2026-02-02' }),
    });
    expect(loadEditorState(storage, '2026-01-01')).toEqual({
      rows: [{ ...legacy, startDayText: '' }],
      startDate: '2026-02-02',
    });
  });
});
