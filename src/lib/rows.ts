import { parseSchedule, type MedicationRow } from './gantt';
import type { Locale } from './i18n';

export interface RowDraft {
  id: string;
  name: string;
  dose: string;
  hoursText: string;
  durationText: string;
  startDayText: string;
  allowNight: boolean;
}

let counter = 0;

export function createDraft(over: Partial<RowDraft> = {}): RowDraft {
  counter += 1;
  return {
    id: `row-${Date.now().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    dose: '',
    hoursText: '',
    durationText: '',
    startDayText: '',
    allowNight: false,
    ...over,
  };
}

export function isHoursTextInvalid(hoursText: string): boolean {
  return hoursText.trim() !== '' && parseSchedule(hoursText).length === 0;
}

export function toMedicationRows(drafts: RowDraft[]): MedicationRow[] {
  return drafts.map((draft) => {
    const duration = Number(draft.durationText);
    const startDay = Number(draft.startDayText);
    return {
      id: draft.id,
      name: draft.name.trim(),
      dose: draft.dose.trim(),
      hours: parseSchedule(draft.hoursText).filter((hour) => draft.allowNight || hour >= 6),
      durationDays:
        draft.durationText.trim() !== '' && Number.isFinite(duration) && duration > 0
          ? duration
          : null,
      startDay:
        draft.startDayText.trim() !== '' && Number.isFinite(startDay) && startDay > 1
          ? Math.floor(startDay) - 1
          : 0,
    };
  });
}

interface SampleRow {
  name: string;
  dose: string;
  hoursText: string;
  durationText: string;
}

const SAMPLES: Record<Locale, SampleRow[]> = {
  es: [
    { name: 'Salbutamol', dose: '2 inh', hoursText: '6,12,18,0', durationText: '14' },
    { name: 'Seretide', dose: '2 inh', hoursText: '7,19', durationText: '30' },
    { name: 'Bromuro de ipratropio', dose: '2 inh', hoursText: '6,10,14,18,22', durationText: '5' },
    { name: 'Prednisona', dose: '2 tab', hoursText: '8', durationText: '5' },
    { name: 'Prednisona', dose: '1 tab', hoursText: '16', durationText: '5' },
    { name: 'Montelukast', dose: '10 mg', hoursText: '20', durationText: '30' },
    { name: 'Cetirizina', dose: '10 mg', hoursText: '21', durationText: '10' },
    { name: 'Mometasona', dose: '2 toques', hoursText: '21', durationText: '' },
    { name: 'Acetilcisteína', dose: '1 sobre', hoursText: '6,14', durationText: '7' },
  ],
  en: [
    { name: 'Salbutamol', dose: '2 inh', hoursText: '6,12,18,0', durationText: '14' },
    { name: 'Seretide', dose: '2 inh', hoursText: '7,19', durationText: '30' },
    { name: 'Ipratropium bromide', dose: '2 inh', hoursText: '6,10,14,18,22', durationText: '5' },
    { name: 'Prednisone', dose: '2 tab', hoursText: '8', durationText: '5' },
    { name: 'Prednisone', dose: '1 tab', hoursText: '16', durationText: '5' },
    { name: 'Montelukast', dose: '10 mg', hoursText: '20', durationText: '30' },
    { name: 'Cetirizine', dose: '10 mg', hoursText: '21', durationText: '10' },
    { name: 'Mometasone', dose: '2 sprays', hoursText: '21', durationText: '' },
    { name: 'Acetylcysteine', dose: '1 sachet', hoursText: '6,14', durationText: '7' },
  ],
  pt: [
    { name: 'Salbutamol', dose: '2 inh', hoursText: '6,12,18,0', durationText: '14' },
    { name: 'Seretide', dose: '2 inh', hoursText: '7,19', durationText: '30' },
    { name: 'Brometo de ipratrópio', dose: '2 inh', hoursText: '6,10,14,18,22', durationText: '5' },
    { name: 'Prednisona', dose: '2 comp', hoursText: '8', durationText: '5' },
    { name: 'Prednisona', dose: '1 comp', hoursText: '16', durationText: '5' },
    { name: 'Montelukast', dose: '10 mg', hoursText: '20', durationText: '30' },
    { name: 'Cetirizina', dose: '10 mg', hoursText: '21', durationText: '10' },
    { name: 'Mometasona', dose: '2 jatos', hoursText: '21', durationText: '' },
    { name: 'Acetilcisteína', dose: '1 envelope', hoursText: '6,14', durationText: '7' },
  ],
};

export function sampleDrafts(locale: Locale): RowDraft[] {
  return SAMPLES[locale].map((item) => createDraft(item));
}
