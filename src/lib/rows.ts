import { parseSchedule, type MedicationRow } from './gantt';

export interface RowDraft {
  id: string;
  name: string;
  dose: string;
  hoursText: string;
  durationText: string;
}

let counter = 0;

export function createDraft(over: Partial<RowDraft> = {}): RowDraft {
  counter += 1;
  return {
    id: `row-${counter}`,
    name: '',
    dose: '',
    hoursText: '',
    durationText: '',
    ...over,
  };
}

export function isHoursTextInvalid(hoursText: string): boolean {
  return hoursText.trim() !== '' && parseSchedule(hoursText).length === 0;
}

export function toMedicationRows(drafts: RowDraft[]): MedicationRow[] {
  return drafts.map((draft) => {
    const duration = Number(draft.durationText);
    return {
      id: draft.id,
      name: draft.name.trim(),
      dose: draft.dose.trim(),
      hours: parseSchedule(draft.hoursText),
      durationDays:
        draft.durationText.trim() !== '' && Number.isFinite(duration) && duration > 0
          ? duration
          : null,
    };
  });
}

export const SAMPLE_DRAFTS: RowDraft[] = [
  { name: 'Salbutamol', dose: '2 inh', hoursText: '6,12,18,0', durationText: '14' },
  { name: 'Seretide', dose: '2 inh', hoursText: '7,19', durationText: '30' },
  { name: 'Bromuro de ipratropio', dose: '2 inh', hoursText: '6,10,14,18,22', durationText: '5' },
  { name: 'Prednisona', dose: '2 tab', hoursText: '8', durationText: '5' },
  { name: 'Prednisona', dose: '1 tab', hoursText: '16', durationText: '5' },
  { name: 'Montelukast', dose: '10 mg', hoursText: '20', durationText: '30' },
  { name: 'Cetirizina', dose: '10 mg', hoursText: '21', durationText: '10' },
  { name: 'Mometasona', dose: '2 toques', hoursText: '21', durationText: '' },
  { name: 'Acetilcisteína', dose: '1 sobre', hoursText: '6,14', durationText: '7' },
].map((item) => createDraft(item));
