import type { RowDraft } from './rows';

export interface EditorState {
  rows: RowDraft[];
  startDate: string;
}

export const STORAGE_KEY = 'medication-regimen/editor/v1';

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

function isRowDraft(value: unknown): value is RowDraft {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.name === 'string' &&
    typeof row.dose === 'string' &&
    typeof row.hoursText === 'string' &&
    typeof row.durationText === 'string' &&
    (row.startDayText === undefined || typeof row.startDayText === 'string')
  );
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Reads the persisted editor state; null when missing or unreadable. */
export function loadEditorState(
  storage: ReadableStorage,
  fallbackStartDate: string,
): EditorState | null {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    if (!Array.isArray(record.rows)) return null;
    return {
      rows: record.rows.filter(isRowDraft).map((row) => ({
        ...row,
        startDayText: row.startDayText ?? '',
      })),
      startDate:
        typeof record.startDate === 'string' && ISO_DATE.test(record.startDate)
          ? record.startDate
          : fallbackStartDate,
    };
  } catch {
    return null;
  }
}

export function saveEditorState(storage: WritableStorage, state: EditorState): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}
