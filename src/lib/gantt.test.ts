import { describe, expect, it } from 'vitest';
import {
  buildGanttCode,
  formatDurationLabel,
  parseHours,
  parseSchedule,
  type MedicationRow,
} from './gantt';

const row = (over: Partial<MedicationRow> = {}): MedicationRow => ({
  id: 'r1',
  name: 'Salbutamol',
  dose: '2 inh',
  hours: [6, 12, 18, 0],
  durationDays: 14,
  startDay: 0,
  ...over,
});

function sectionLines(code: string, name: string): string[] {
  const lines = code.split('\n');
  const start = lines.findIndex((line) => line.trim() === `section ${name}`);
  if (start === -1) return [];
  const out: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.trim().startsWith('section ')) break;
    if (line.trim()) out.push(line.trim());
  }
  return out;
}

describe('parseHours', () => {
  it('accepts comma, dash and space separated hours, dedupes and sorts', () => {
    expect(parseHours('6 - 12 - 6 - 12')).toEqual([6, 12]);
    expect(parseHours('18, 0, 6')).toEqual([0, 6, 18]);
  });

  it('drops out-of-range values', () => {
    expect(parseHours('6, 24, 25, 7')).toEqual([6, 7]);
  });

  it('returns an empty list for empty text', () => {
    expect(parseHours('')).toEqual([]);
  });
});

describe('parseSchedule', () => {
  it('expands N times a day with the medical defaults', () => {
    expect(parseSchedule('1x')).toEqual([8]);
    expect(parseSchedule('2x')).toEqual([8, 20]);
    expect(parseSchedule('3 veces al día')).toEqual([0, 8, 16]);
    expect(parseSchedule('4 veces al dia')).toEqual([0, 6, 12, 18]);
  });

  it('expands every-N-hours starting at 6am', () => {
    expect(parseSchedule('cada 8 horas')).toEqual([6, 14, 22]);
    expect(parseSchedule('cada 4 horas')).toEqual([2, 6, 10, 14, 18, 22]);
  });

  it('keeps explicit hours working (previous behavior)', () => {
    expect(parseSchedule('6,12,18,0')).toEqual([0, 6, 12, 18]);
  });

  it('returns an empty list for text it cannot understand', () => {
    expect(parseSchedule('mañana')).toEqual([]);
  });
});

describe('formatDurationLabel', () => {
  it('uses singular for one day', () => {
    expect(formatDurationLabel(1)).toBe('1 dia');
  });

  it('uses plural for several days', () => {
    expect(formatDurationLabel(14)).toBe('14 dias');
  });

  it('marks a missing duration', () => {
    expect(formatDurationLabel(null)).toBe('duración no indicada');
  });
});

describe('parseSchedule multilingual', () => {
  it('accepts English and Portuguese frequency phrases', () => {
    expect(parseSchedule('every 6 hours')).toEqual([0, 6, 12, 18]);
    expect(parseSchedule('3 times a day')).toEqual([0, 8, 16]);
    expect(parseSchedule('3 vezes ao dia')).toEqual([0, 8, 16]);
    expect(parseSchedule('a cada 8 horas')).toEqual([6, 14, 22]);
  });
});

describe('buildGanttCode localization', () => {
  it('keeps Spanish as the default', () => {
    expect(buildGanttCode([row()], '2026-12-19')).toContain(
      'title Tratamiento desde sab 19/12/2026',
    );
  });

  it('localizes the English gantt', () => {
    const code = buildGanttCode([row()], '2026-12-19', 'en');
    expect(code).toContain(
      'title Treatment starting Sat 19/12/2026 - Morning 6-12h, Afternoon 12-18h, Evening 18-24h',
    );
    expect(code).toContain('section Morning');
    expect(code).toContain('section Afternoon');
    expect(code).toContain('section Evening');
    expect(code).toContain('section Night');
    expect(code).toContain('06h Salbutamol 2 inh - 14 days :');
  });

  it('localizes the Portuguese gantt', () => {
    const code = buildGanttCode([row()], '2026-12-19', 'pt');
    expect(code).toContain('title Tratamento desde');
    expect(code).toContain('section Manhã');
    expect(code).toContain('06h Salbutamol 2 inh - 14 dias :');
  });

  it('marks the missing duration in the selected language', () => {
    expect(buildGanttCode([row({ durationDays: null })], '2026-12-19', 'en')).toContain(
      'duration not indicated',
    );
    expect(buildGanttCode([row({ durationDays: null })], '2026-12-19', 'pt')).toContain(
      'duração não indicada',
    );
  });
});

describe('buildGanttCode', () => {
  it('writes the gantt header with the fixed config and Spanish title', () => {
    const code = buildGanttCode([row()], '2026-12-19');
    expect(code).toContain('gantt');
    expect(code).toContain('dateFormat YYYY-MM-DD HH:mm');
    expect(code).toContain('axisFormat %d/%m');
    expect(code).toContain('tickInterval 1day');
    expect(code).toContain('todayMarker off');
    expect(code).toContain(
      'title Tratamiento desde sab 19/12/2026 - Mañana 6-12h, Tarde 12-18h, Noche 18-24h',
    );
  });

  it('groups each hour into its matching section, in fixed order', () => {
    const code = buildGanttCode([row()], '2026-12-19');
    expect(sectionLines(code, 'Mañana')).toHaveLength(1);
    expect(sectionLines(code, 'Tarde')).toHaveLength(1);
    expect(sectionLines(code, 'Noche')).toHaveLength(1);
    expect(sectionLines(code, 'Madrugada')).toHaveLength(1);
    expect(code.indexOf('section Mañana')).toBeLessThan(code.indexOf('section Tarde'));
    expect(code.indexOf('section Tarde')).toBeLessThan(code.indexOf('section Noche'));
    expect(code.indexOf('section Noche')).toBeLessThan(code.indexOf('section Madrugada'));
  });

  it('writes one task per hour with padded hour, label and anchored start', () => {
    const code = buildGanttCode([row()], '2026-12-19');
    const morning = sectionLines(code, 'Mañana')[0];
    expect(morning).toMatch(
      /^06h Salbutamol 2 inh - 14 dias :\w+, 2026-12-19 06:00, 14d$/,
    );
    expect(sectionLines(code, 'Madrugada')[0]).toContain('00h Salbutamol 2 inh - 14 dias');
  });

  it('sorts tasks by hour inside a section', () => {
    const code = buildGanttCode(
      [row({ id: 'a', name: 'Cetirizina', hours: [9, 6] })],
      '2026-12-19',
    );
    const morning = sectionLines(code, 'Mañana');
    expect(morning[0].startsWith('06h')).toBe(true);
    expect(morning[1].startsWith('09h')).toBe(true);
  });

  it('keeps task ids unique when names and hours collide', () => {
    const code = buildGanttCode(
      [
        row({ id: 'a', name: 'Montelukast', hours: [20] }),
        row({ id: 'b', name: 'Mometasona', hours: [20] }),
        row({ id: 'c', name: 'Montelukast', hours: [20] }),
      ],
      '2026-12-19',
    );
    const ids = [...code.matchAll(/:(\w+), \d{4}-\d{2}-\d{2}/g)].map((match) => match[1]);
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
  });

  it('uses the longest known duration as fallback for missing durations', () => {
    const code = buildGanttCode(
      [row({ id: 'a', durationDays: 14 }), row({ id: 'b', name: 'Mometasona', hours: [21], durationDays: null })],
      '2026-12-19',
    );
    const night = sectionLines(code, 'Noche');
    expect(night.some((line) => line.includes('Mometasona 2 inh - duración no indicada'))).toBe(true);
    expect(night.find((line) => line.includes('Mometasona'))).toMatch(/, 14d$/);
  });

  it('falls back to 30 days when no row has a duration', () => {
    const code = buildGanttCode([row({ durationDays: null })], '2026-12-19');
    expect(sectionLines(code, 'Mañana')[0]).toMatch(/, 30d$/);
  });

  it('sanitizes colons and commas from labels so the task line stays valid', () => {
    const code = buildGanttCode([row({ name: 'Vitamina: D, forte' })], '2026-12-19');
    const morning = sectionLines(code, 'Mañana')[0];
    expect((morning.match(/:/g) ?? []).length).toBe(2);
  });

  it('sorts tasks by hour inside a section regardless of row order', () => {
    const code = buildGanttCode(
      [
        row({ id: 'a', name: 'Ipratropio', hours: [18, 22] }),
        row({ id: 'b', name: 'Seretide', hours: [19, 20] }),
      ],
      '2026-12-19',
    );
    const night = sectionLines(code, 'Noche');
    expect(night.map((line) => line.slice(0, 2))).toEqual(['18', '19', '20', '22']);
  });

  it('renders just the header for an empty regimen', () => {
    const code = buildGanttCode([], '2026-12-19');
    expect(code).not.toContain('section');
    expect(code).toContain('dateFormat YYYY-MM-DD HH:mm');
  });

  it('shifts a row start by its start day offset', () => {
    const code = buildGanttCode(
      [
        row({ id: 'a', name: 'Saxenda', dose: '0.6 mg', hours: [14], durationDays: 7, startDay: 0 }),
        row({ id: 'b', name: 'Saxenda', dose: '1.2 mg', hours: [14], durationDays: 10, startDay: 7 }),
      ],
      '2026-12-19',
    );
    const afternoon = sectionLines(code, 'Tarde');
    expect(afternoon[0]).toContain('2026-12-19 06:00, 7d');
    expect(afternoon[1]).toContain('2026-12-26 06:00, 10d');
  });

  it('handles month and year boundaries in the start day offset', () => {
    const code = buildGanttCode(
      [row({ name: 'Saxenda', hours: [14], durationDays: 10, startDay: 19 })],
      '2026-12-19',
    );
    expect(sectionLines(code, 'Tarde')[0]).toContain('2027-01-07 06:00, 10d');
  });
});
