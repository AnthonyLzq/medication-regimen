import type { RowDraft } from './rows';

export interface EditorState {
  rows: RowDraft[];
  startDate: string;
}

export interface SavedRegimen extends EditorState {
  id: string;
  name: string;
  updatedAt: number;
}

export interface RegimenCollection {
  activeId: string;
  regimens: SavedRegimen[];
}

/** Legacy single-editor key, kept for migration only. */
export const STORAGE_KEY = 'medication-regimen/editor/v1';
export const REGIMENS_KEY = 'medication-regimen/regimens/v1';

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

let idCounter = 0;

export function newRegimenId(): string {
  idCounter += 1;
  return `reg-${Date.now().toString(36)}-${idCounter}-${Math.random().toString(36).slice(2, 6)}`;
}

function isRowDraft(value: unknown): value is RowDraft {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.name === 'string' &&
    typeof row.dose === 'string' &&
    typeof row.hoursText === 'string' &&
    typeof row.durationText === 'string' &&
    (row.startDayText === undefined || typeof row.startDayText === 'string') &&
    (row.allowNight === undefined || typeof row.allowNight === 'boolean')
  );
}

function normalizeRows(value: unknown): RowDraft[] | null {
  if (!Array.isArray(value)) return null;
  const seen = new Set<string>();
  return value
    .filter(isRowDraft)
    .map((row, index) => {
      const normalized: RowDraft = {
        ...row,
        startDayText: row.startDayText ?? '',
        allowNight: row.allowNight ?? false,
      };
      if (seen.has(normalized.id)) {
        normalized.id = `${normalized.id}-dup-${index}`;
      }
      seen.add(normalized.id);
      return normalized;
    });
}

function normalizeRegimen(value: unknown, fallbackStartDate: string): SavedRegimen | null {
  if (typeof value !== 'object' || value === null) return null;
  const regimen = value as Record<string, unknown>;
  const rows = normalizeRows(regimen.rows);
  if (
    typeof regimen.id !== 'string' ||
    typeof regimen.name !== 'string' ||
    typeof regimen.updatedAt !== 'number' ||
    !Number.isFinite(regimen.updatedAt) ||
    rows === null
  ) {
    return null;
  }
  return {
    id: regimen.id,
    name: regimen.name,
    updatedAt: regimen.updatedAt,
    rows,
    startDate:
      typeof regimen.startDate === 'string' && ISO_DATE.test(regimen.startDate)
        ? regimen.startDate
        : fallbackStartDate,
  };
}

function loadLegacyState(storage: ReadableStorage, fallbackStartDate: string): EditorState | null {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    const rows = normalizeRows(record.rows);
    if (rows === null) return null;
    return {
      rows,
      startDate:
        typeof record.startDate === 'string' && ISO_DATE.test(record.startDate)
          ? record.startDate
          : fallbackStartDate,
    };
  } catch {
    return null;
  }
}

/** Reads the saved regimens; null when missing or unreadable. */
export function loadCollection(
  storage: ReadableStorage,
  fallbackStartDate: string,
  legacyName: string,
): RegimenCollection | null {
  const raw = storage.getItem(REGIMENS_KEY);
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null) return null;
      const record = parsed as Record<string, unknown>;
      if (!Array.isArray(record.regimens)) return null;
      const regimens = record.regimens
        .map((regimen) => normalizeRegimen(regimen, fallbackStartDate))
        .filter((regimen): regimen is SavedRegimen => regimen !== null);
      if (!regimens.length) return null;
      const activeId =
        typeof record.activeId === 'string' &&
        regimens.some((regimen) => regimen.id === record.activeId)
          ? record.activeId
          : regimens[0].id;
      return { activeId, regimens };
    } catch {
      return null;
    }
  }

  const legacy = loadLegacyState(storage, fallbackStartDate);
  if (!legacy) return null;
  const migrated: SavedRegimen = {
    id: newRegimenId(),
    name: legacyName,
    updatedAt: Date.now(),
    ...legacy,
  };
  return { activeId: migrated.id, regimens: [migrated] };
}

export function saveCollection(storage: WritableStorage, collection: RegimenCollection): void {
  storage.setItem(REGIMENS_KEY, JSON.stringify(collection));
}
