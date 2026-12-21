import { describe, expect, it } from 'vitest';
import type { RowDraft } from './rows';
import {
  loadCollection,
  saveCollection,
  STORAGE_KEY,
  REGIMENS_KEY,
  type RegimenCollection,
} from './storage';

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    dump: () => Object.fromEntries(data),
  };
}

const rows: RowDraft[] = [
  {
    id: 'row-1',
    name: 'Salbutamol',
    dose: '2 inh',
    hoursText: '6,12',
    durationText: '14',
    startDayText: '',
    allowNight: true,
  },
];

const collection: RegimenCollection = {
  activeId: 'reg-1',
  regimens: [
    { id: 'reg-1', name: 'Respiratorio', updatedAt: 1, rows, startDate: '2026-12-21' },
    { id: 'reg-2', name: 'Saxenda', updatedAt: 2, rows: [], startDate: '2026-12-01' },
  ],
};

describe('regimen collection storage', () => {
  it('round-trips the collection', () => {
    const storage = fakeStorage();
    saveCollection(storage, collection);
    expect(storage.dump()[REGIMENS_KEY]).toBe(JSON.stringify(collection));
    expect(loadCollection(storage, '2026-01-01', 'Régimen 1')).toEqual(collection);
  });

  it('returns null for empty storage', () => {
    expect(loadCollection(fakeStorage(), '2026-01-01', 'Régimen 1')).toBeNull();
  });

  it('returns null for corrupted JSON', () => {
    expect(loadCollection(fakeStorage({ [REGIMENS_KEY]: '{nope' }), '2026-01-01', 'Régimen 1')).toBeNull();
  });

  it('migrates the legacy single editor state', () => {
    const legacy = JSON.stringify({ rows, startDate: '2026-12-21' });
    const result = loadCollection(fakeStorage({ [STORAGE_KEY]: legacy }), '2026-01-01', 'Mi régimen');
    expect(result?.regimens).toHaveLength(1);
    expect(result?.regimens[0]).toMatchObject({
      name: 'Mi régimen',
      rows,
      startDate: '2026-12-21',
    });
    expect(result?.activeId).toBe(result?.regimens[0].id);
  });

  it('drops invalid regimens and normalizes legacy rows', () => {
    const legacyRow = { id: 'r', name: 'X', dose: '', hoursText: '6', durationText: '2' };
    const storage = fakeStorage({
      [REGIMENS_KEY]: JSON.stringify({
        activeId: 'reg-ok',
        regimens: [
          { id: 'reg-ok', name: 'OK', updatedAt: 1, rows: [legacyRow, 'garbage'], startDate: '2026-12-21' },
          { id: 42, name: 'bad' },
          'garbage',
        ],
      }),
    });
    const result = loadCollection(storage, '2026-01-01', 'Régimen 1');
    expect(result?.regimens).toHaveLength(1);
    expect(result?.regimens[0].rows).toEqual([
      { ...legacyRow, startDayText: '', allowNight: false },
    ]);
  });

  it('repairs a missing active id', () => {
    const storage = fakeStorage({
      [REGIMENS_KEY]: JSON.stringify({ activeId: 'gone', regimens: collection.regimens }),
    });
    expect(loadCollection(storage, '2026-01-01', 'Régimen 1')?.activeId).toBe('reg-1');
  });

  it('dedupes duplicate row ids on load', () => {
    const dup = { id: 'row-1', name: 'A', dose: '', hoursText: '6', durationText: '2', startDayText: '' };
    const storage = fakeStorage({
      [REGIMENS_KEY]: JSON.stringify({
        activeId: 'reg-1',
        regimens: [
          { id: 'reg-1', name: 'X', updatedAt: 1, rows: [dup, { ...dup, name: 'B' }], startDate: '2026-12-21' },
        ],
      }),
    });
    const rows = loadCollection(storage, '2026-01-01', 'Régimen 1')?.regimens[0].rows ?? [];
    expect(rows).toHaveLength(2);
    expect(new Set(rows.map((row) => row.id)).size).toBe(2);
    expect(rows[0].id).toBe('row-1');
    expect(rows[1].name).toBe('B');
  });
});
