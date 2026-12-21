import { describe, expect, it } from 'vitest';
import { createDraft, toMedicationRows } from './rows';

function row(startDayText: string) {
  return createDraft({ name: 'Saxenda', dose: '0.6', hoursText: '14', startDayText });
}

describe('createDraft', () => {
  it('generates unique ids across many drafts', () => {
    const ids = Array.from({ length: 500 }, () => createDraft().id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('does not use a session-resetting sequential id', () => {
    expect(createDraft().id).not.toMatch(/^row-\d+$/);
  });
});

describe('toMedicationRows madrugada', () => {
  it('keeps overnight hours when allowed', () => {
    const draft = createDraft({ name: 'Ipratropio', hoursText: '0,6,14', allowNight: true });
    expect(toMedicationRows([draft])[0].hours).toEqual([0, 6, 14]);
  });

  it('excludes overnight hours by default', () => {
    const draft = createDraft({ name: 'Ipratropio', hoursText: '0,6,14' });
    expect(draft.allowNight).toBe(false);
    expect(toMedicationRows([draft])[0].hours).toEqual([6, 14]);
  });

  it('drops 00-05h hours when not allowed', () => {
    const draft = createDraft({ name: 'Ipratropio', hoursText: '0,6,14,2', allowNight: false });
    expect(toMedicationRows([draft])[0].hours).toEqual([6, 14]);
  });
});

describe('toMedicationRows start day', () => {
  it('counts days from 1: day 8 starts after a 7 day phase', () => {
    expect(toMedicationRows([row('8')])[0].startDay).toBe(7);
  });

  it('treats empty, 1 and 0 as the treatment start', () => {
    expect(toMedicationRows([row('')])[0].startDay).toBe(0);
    expect(toMedicationRows([row('1')])[0].startDay).toBe(0);
    expect(toMedicationRows([row('0')])[0].startDay).toBe(0);
  });

  it('ignores invalid values', () => {
    expect(toMedicationRows([row('abc')])[0].startDay).toBe(0);
    expect(toMedicationRows([row('-3')])[0].startDay).toBe(0);
  });
});
