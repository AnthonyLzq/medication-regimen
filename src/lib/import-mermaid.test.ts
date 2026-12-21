import { describe, expect, it } from 'vitest';
import { buildGanttCode, parseSchedule } from './gantt';
import { importMermaidGantt } from './import-mermaid';
import { createDraft, toMedicationRows } from './rows';

const SAMPLE = `gantt
  title Tratamiento
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %d/%m
  todayMarker off

  section Mañana
    06h Salbutamol 2 inh - 14 dias :s06, 2026-12-19 06:00, 14d
    06h Ipratropio 2 inh - 5 dias :i06, 2026-12-19 06:00, 5d

  section Tarde
    12h Salbutamol 2 inh - 14 dias :s12, 2026-12-19 06:00, 14d
`;

function importOk(text: string) {
  const result = importMermaidGantt(text);
  if (!result.ok) throw new Error(`import failed: ${result.error}`);
  return result.regimen;
}

describe('importMermaidGantt', () => {
  it('imports tasks grouped by medication with their hours', () => {
    const regimen = importOk(SAMPLE);
    expect(regimen.startDate).toBe('2026-12-19');
    expect(regimen.rows).toHaveLength(2);
    expect(regimen.rows[0]).toMatchObject({
      name: 'Salbutamol',
      dose: '2 inh',
      hoursText: '6,12',
      durationText: '14',
      startDayText: '',
    });
    expect(regimen.rows[1]).toMatchObject({ name: 'Ipratropio', hoursText: '6' });
  });

  it('derives the start day from the task dates', () => {
    const regimen = importOk(`gantt
  dateFormat YYYY-MM-DD
  section A
  Saxenda 0.6 :a1, 2026-12-19, 7d
  Saxenda 1.2 :a2, 2026-12-26, 10d
`);
    expect(regimen.rows[0].startDayText).toBe('');
    expect(regimen.rows[1].startDayText).toBe('8');
  });

  it('resolves after references and sequential tasks', () => {
    const regimen = importOk(`gantt
  dateFormat YYYY-MM-DD
  section A
  First :a1, 2026-01-01, 5d
  Second :after a1, 3d
  Third :2d
`);
    expect(regimen.rows.map((row) => row.startDayText)).toEqual(['', '6', '9']);
  });

  it('accepts week durations and explicit end dates', () => {
    const regimen = importOk(`gantt
  dateFormat YYYY-MM-DD
  section A
  Weeks :w1, 2026-01-01, 2w
  Range :r1, 2026-01-01, 2026-01-08
`);
    expect(regimen.rows.map((row) => row.durationText)).toEqual(['14', '7']);
  });

  it('round-trips the generated gantt code', () => {
    const drafts = [
      createDraft({ name: 'Salbutamol', dose: '2 inh', hoursText: '6,12,18,0', durationText: '14' }),
      createDraft({ name: 'Saxenda', dose: '1.2', hoursText: '14', durationText: '10', startDayText: '8' }),
      createDraft({ name: 'Mometasona', dose: '2 toques', hoursText: '21', durationText: '' }),
    ];
    const code = buildGanttCode(toMedicationRows(drafts), '2026-12-19', 'es');
    const regimen = importOk(code);
    const normalize = (rows: typeof drafts) =>
      rows.map(({ id, hoursText, allowNight, ...rest }) => ({
        ...rest,
        allowNight,
        hours: parseSchedule(hoursText).filter((hour) => allowNight || hour >= 6),
      }));
    expect(regimen.startDate).toBe('2026-12-19');
    expect(normalize(regimen.rows)).toEqual(normalize(drafts));
  });

  it('accepts end dates and no-duration labels without accents', () => {
    const regimen = importOk(`gantt
  dateFormat YYYY-MM-DD
  section A
  Mometasona 2 toques - duracion no indicada :m1, 2026-01-01, 30d
`);
    expect(regimen.rows[0]).toMatchObject({ name: 'Mometasona', dose: '2 toques', durationText: '' });
  });

  it('fails when there is nothing to import', () => {
    expect(importMermaidGantt('hola mundo').ok).toBe(false);
    expect(importMermaidGantt('gantt\n  title solo titulo').ok).toBe(false);
  });

  it('rejects other mermaid diagram types', () => {
    expect(importMermaidGantt('flowchart TD\n  A --> B').ok).toBe(false);
  });
});
