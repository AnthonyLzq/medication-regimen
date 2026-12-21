import { MESSAGES, type Locale, type SectionKey } from './i18n';

export interface MedicationRow {
  id: string;
  name: string;
  dose: string;
  hours: number[];
  durationDays: number | null;
  /** Days after the treatment start when this row begins (titration phases). */
  startDay: number;
}

interface GanttSection {
  key: SectionKey;
  fromHour: number;
  toHour: number;
}

const SECTIONS: GanttSection[] = [
  { key: 'morning', fromHour: 6, toHour: 12 },
  { key: 'afternoon', fromHour: 12, toHour: 18 },
  { key: 'evening', fromHour: 18, toHour: 24 },
  { key: 'night', fromHour: 0, toHour: 6 },
];

const FALLBACK_DURATION_DAYS = 30;

const WEEKDAY_LOCALE_TAGS: Record<Locale, string> = {
  es: 'es-AR',
  en: 'en-US',
  pt: 'pt-BR',
};

// Medical defaults for "N times a day" when no exact hours are given.
export const TIMES_A_DAY_DEFAULTS: Record<number, number[]> = {
  1: [8],
  2: [8, 20],
  3: [8, 16, 0],
  4: [6, 12, 18, 0],
};

function normalizeScheduleText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Expands a frequency expression ("4x", "3 veces al día", "cada 6 horas")
 * into dose hours. Returns null when the text is not a frequency.
 */
export function expandFrequency(text: string): number[] | null {
  const normalized = normalizeScheduleText(text);

  const timesMatch = normalized.match(
    /^(\d{1,2})\s*(?:x|veces?|times?|vezes?)(?:\s+(?:(?:al|por|a|ao|per)\s+)?d(?:ia|ay))?$/,
  );
  if (timesMatch) {
    const times = Number(timesMatch[1]);
    if (times < 1 || times > 24) return null;
    const preset = TIMES_A_DAY_DEFAULTS[times];
    const hours = preset
      ? [...preset]
      : Array.from({ length: times }, (_, i) => Math.round((6 + (i * 24) / times) % 24));
    return [...new Set(hours)].sort((a, b) => a - b);
  }

  const everyMatch = normalized.match(/^(?:cada|every|a cada)\s+(\d{1,2})\s*(?:h|horas?|hours?)$/);
  if (everyMatch) {
    const step = Number(everyMatch[1]);
    if (step < 1 || step > 24) return null;
    const count = Math.max(1, Math.round(24 / step));
    const hours = Array.from({ length: count }, (_, i) => (6 + i * step) % 24);
    return [...new Set(hours)].sort((a, b) => a - b);
  }

  return null;
}

/**
 * Parses the hours column: either a frequency ("4x", "cada 6 horas") or an
 * explicit hour list ("6,12,18,0").
 */
export function parseSchedule(text: string): number[] {
  return expandFrequency(text) ?? parseHours(text);
}

export function parseHours(text: string): number[] {
  const hours = text
    .split(/[^0-9]+/)
    .filter((part) => part !== '')
    .map(Number)
    .filter((hour) => hour >= 0 && hour <= 23);
  return [...new Set(hours)].sort((a, b) => a - b);
}

export function formatDurationLabel(days: number | null, locale: Locale = 'es'): string {
  if (days === null) return MESSAGES[locale].gantt.noDuration;
  return MESSAGES[locale].gantt.day(days);
}

function sectionForHour(hour: number): GanttSection {
  const section = SECTIONS.find((s) => hour >= s.fromHour && hour < s.toHour);
  if (!section) throw new Error(`No section for hour ${hour}`);
  return section;
}

function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}

function formatTitleDate(iso: string, locale: Locale): string {
  const date = parseIsoDate(iso);
  const weekday = new Intl.DateTimeFormat(WEEKDAY_LOCALE_TAGS[locale], {
    weekday: 'short',
  })
    .format(date)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${weekday} ${dd}/${mm}/${date.getFullYear()}`;
}

function sanitizeLabel(text: string): string {
  return text.replace(/[:,;\n\r]/g, ' ').replace(/\s+/g, ' ').trim();
}

function idPrefix(name: string): string {
  const normalized = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return normalized.slice(0, 2) || 'tx';
}

export function buildGanttCode(
  rows: MedicationRow[],
  startDate: string,
  locale: Locale = 'es',
): string {
  const messages = MESSAGES[locale].gantt;
  const knownDurations = rows
    .map((row) => row.durationDays)
    .filter((days): days is number => days !== null);
  const fallbackDuration = knownDurations.length
    ? Math.max(...knownDurations)
    : FALLBACK_DURATION_DAYS;

  const usedIds = new Map<string, number>();

  const tasksBySection = new Map<SectionKey, { hour: number; startDay: number; line: string }[]>();
  for (const row of rows) {
    const name = sanitizeLabel(row.name);
    const dose = sanitizeLabel(row.dose);
    const label = [name, dose].filter(Boolean).join(' ');
    const duration = row.durationDays ?? fallbackDuration;
    const startDay = row.startDay ?? 0;
    const anchor = `${addDays(startDate, startDay)} 06:00`;
    for (const hour of [...new Set(row.hours)].sort((a, b) => a - b)) {
      const hh = String(hour).padStart(2, '0');
      const baseId = `${idPrefix(row.name)}${hh}`;
      const seen = (usedIds.get(baseId) ?? 0) + 1;
      usedIds.set(baseId, seen);
      const taskId = seen === 1 ? baseId : `${baseId}_${seen}`;
      const line = `    ${hh}h ${label} - ${formatDurationLabel(row.durationDays, locale)} :${taskId}, ${anchor}, ${duration}d`;
      const section = sectionForHour(hour);
      const tasks = tasksBySection.get(section.key) ?? [];
      tasks.push({ hour, startDay, line });
      tasksBySection.set(section.key, tasks);
    }
  }

  const lines = [
    'gantt',
    `  title ${messages.titlePrefix} ${formatTitleDate(startDate, locale)} - ${messages.titleSummary}`,
    '  dateFormat YYYY-MM-DD HH:mm',
    '  axisFormat %d/%m',
    '  tickInterval 1day',
    '  todayMarker off',
  ];

  for (const section of SECTIONS) {
    const tasks = tasksBySection.get(section.key);
    if (!tasks?.length) continue;
    lines.push(`  section ${messages.sections[section.key]}`);
    lines.push(
      ...tasks
        .sort((a, b) => a.hour - b.hour || a.startDay - b.startDay)
        .map((task) => task.line),
    );
  }

  return lines.join('\n');
}
