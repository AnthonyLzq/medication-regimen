import { LOCALES, MESSAGES } from './i18n';
import { createDraft, type RowDraft } from './rows';

export interface ImportedRegimen {
  rows: RowDraft[];
  startDate: string;
}

export type ImportResult =
  | { ok: true; regimen: ImportedRegimen }
  | { ok: false; error: string };

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/;
const DURATION_RE = /^(\d+(?:\.\d+)?)([dwhms])$/;
const TAGS = new Set(['active', 'done', 'crit', 'milestone']);

const NO_DURATION_LABELS = new Set(
  LOCALES.map((locale) => normalizeText(MESSAGES[locale].gantt.noDuration)),
);

function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

interface ParsedLabel {
  hour: number | null;
  name: string;
  dose: string;
  noDuration: boolean;
}

interface Task {
  label: ParsedLabel;
  start: Date;
  durationDays: number;
}

function parseDate(token: string): Date | null {
  const match = token.trim().match(DATE_RE);
  if (!match) return null;
  const [, year, month, day, hours, minutes] = match;
  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hours ?? 0),
    Number(minutes ?? 0),
  );
}

function durationToDays(token: string): number | null {
  const match = token.trim().match(DURATION_RE);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) return null;
  switch (match[2]) {
    case 'd':
      return Math.max(1, Math.round(value));
    case 'w':
      return Math.max(1, Math.round(value * 7));
    case 'h':
      return Math.max(1, Math.round(value / 24));
    case 'm':
      return Math.max(1, Math.round(value / (24 * 60)));
    default:
      return Math.max(1, Math.round(value / (24 * 60 * 60)));
  }
}

function parseLabel(label: string): ParsedLabel {
  const trimmed = label.trim();
  const hourMatch = trimmed.match(/^(\d{1,2})h\s+/);
  const hour = hourMatch ? Number(hourMatch[1]) : null;
  let rest = hourMatch ? trimmed.slice(hourMatch[0].length) : trimmed;

  let noDuration = false;
  const dashIndex = rest.lastIndexOf(' - ');
  if (dashIndex !== -1) {
    const suffix = rest.slice(dashIndex + 3).trim();
    if (NO_DURATION_LABELS.has(normalizeText(suffix))) {
      noDuration = true;
      rest = rest.slice(0, dashIndex);
    } else if (/^\d+\s+\S+$/.test(suffix)) {
      rest = rest.slice(0, dashIndex);
    }
  }

  const words = rest.split(/\s+/).filter(Boolean);
  const doseStart = words.findIndex((word) => /^\d/.test(word));
  return {
    hour,
    name: (doseStart === -1 ? words : words.slice(0, doseStart)).join(' '),
    dose: doseStart === -1 ? '' : words.slice(doseStart).join(' '),
    noDuration,
  };
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function formatIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const SKIP_RE =
  /^(gantt|title|dateFormat|axisFormat|tickInterval|todayMarker|excludes|weekday|section|accTitle|accDescr|%%)\b/i;

export function importMermaidGantt(text: string): ImportResult {
  if (!/^\s*gantt\s*$/m.test(text)) {
    return { ok: false, error: 'Not a Mermaid gantt' };
  }
  const tasks: Task[] = [];
  const endsById = new Map<string, Date>();
  let cursor: Date | null = null;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || SKIP_RE.test(line)) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const label = line.slice(0, colon).trim();
    if (!label) continue;

    const parts = line
      .slice(colon + 1)
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    while (parts.length && TAGS.has(parts[0])) parts.shift();
    if (!parts.length) continue;

    let id: string | null = null;
    let startToken: string | null = null;
    let endToken: string;
    if (parts.length === 1) {
      endToken = parts[0];
    } else if (parts.length === 2) {
      [startToken, endToken] = parts;
    } else {
      [id, startToken, endToken] = parts;
    }

    let start: Date | null = null;
    if (startToken?.startsWith('after ')) {
      const ends = startToken
        .slice(6)
        .trim()
        .split(/\s+/)
        .map((ref) => endsById.get(ref))
        .filter((date): date is Date => date !== undefined);
      if (ends.length) start = new Date(Math.max(...ends.map((date) => date.getTime())));
    } else if (startToken) {
      start = parseDate(startToken);
    }
    if (!start && cursor) start = new Date(cursor);
    if (!start) continue;

    let durationDays: number | null = null;
    const endDate = parseDate(endToken);
    if (endDate) {
      durationDays = Math.max(
        1,
        Math.round((endDate.getTime() - start.getTime()) / 86_400_000),
      );
    } else {
      durationDays = durationToDays(endToken);
    }
    if (durationDays === null) continue;

    const end: Date = endDate ?? new Date(start.getTime() + durationDays * 86_400_000);
    if (id) endsById.set(id, end);
    cursor = end;
    tasks.push({ label: parseLabel(label), start, durationDays });
  }

  if (!tasks.length) return { ok: false, error: 'No gantt tasks with dates found' };

  const minStart = Math.min(...tasks.map((task) => startOfDay(task.start)));

  interface Group {
    label: ParsedLabel;
    durationDays: number;
    offsetDays: number;
    hours: Set<number>;
  }
  const groups = new Map<string, Group>();
  for (const task of tasks) {
    const offsetDays = Math.round((startOfDay(task.start) - minStart) / 86_400_000);
    const key = [task.label.name, task.label.dose, task.durationDays, offsetDays].join('|');
    let group = groups.get(key);
    if (!group) {
      group = { label: task.label, durationDays: task.durationDays, offsetDays, hours: new Set() };
      groups.set(key, group);
    }
    group.hours.add(task.label.hour ?? task.start.getHours());
  }

  const rows = [...groups.values()].map((group) =>
    createDraft({
      name: group.label.name,
      dose: group.label.dose,
      hoursText: [...group.hours].sort((a, b) => a - b).join(','),
      durationText: group.label.noDuration ? '' : String(group.durationDays),
      startDayText: group.offsetDays > 0 ? String(group.offsetDays + 1) : '',
    }),
  );

  return { ok: true, regimen: { rows, startDate: formatIsoDate(new Date(minStart)) } };
}
