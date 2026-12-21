import { useEffect, useMemo, useState } from 'react';
import { buildGanttCode } from '../lib/gantt';
import {
  localeFromPath,
  LOCALE_FLAGS,
  LOCALE_NAMES,
  LOCALES,
  MESSAGES,
  pathForLocale,
  type Locale,
} from '../lib/i18n';
import { sampleDrafts, toMedicationRows, type RowDraft } from '../lib/rows';
import { loadEditorState, saveEditorState, type EditorState } from '../lib/storage';
import GanttPreview from './GanttPreview';
import MedicationTable from './MedicationTable';

function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function readInitialState(locale: Locale): EditorState {
  try {
    const stored = loadEditorState(window.localStorage, todayIso());
    if (stored) return stored;
  } catch {
    // Storage unavailable (private mode, quota): keep the editor usable.
  }
  return { rows: sampleDrafts(locale), startDate: todayIso() };
}

interface Props {
  locale: Locale;
}

export default function App({ locale: initialLocale }: Props) {
  const [editor, setEditor] = useState<EditorState>(() => readInitialState(initialLocale));
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const t = MESSAGES[locale];
  const { rows, startDate } = editor;

  useEffect(() => {
    try {
      saveEditorState(window.localStorage, editor);
    } catch {
      // Storage unavailable: edits stay in memory only.
    }
  }, [editor]);

  useEffect(() => {
    const onPopState = () => setLocale(localeFromPath(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const changeLocale = (next: Locale) => {
    setLocale(next);
    const path = pathForLocale(next);
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
  };

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = `${t.app.title} · Gantt`;
  }, [locale, t]);

  const setRows = (next: RowDraft[]) =>
    setEditor((current) => ({ ...current, rows: next }));
  const setStartDate = (value: string) =>
    setEditor((current) => ({ ...current, startDate: value }));

  const code = useMemo(
    () => buildGanttCode(toMedicationRows(rows), startDate, locale),
    [rows, startDate, locale],
  );

  return (
    <main className="app">
      <header className="app-header">
        <div>
          <h1>{t.app.title}</h1>
          <p className="subtitle">{t.app.subtitle}</p>
        </div>
        <div className="header-fields">
          <label className="header-field">
            {t.app.startDate}
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value || todayIso())}
            />
          </label>
          <label className="header-field">
            {t.app.language}
            <select
              value={locale}
              onChange={(event) => changeLocale(event.target.value as Locale)}
            >
              {LOCALES.map((option) => (
                <option key={option} value={option}>
                  {LOCALE_FLAGS[option]} {LOCALE_NAMES[option]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <div className="layout">
        <MedicationTable rows={rows} onChange={setRows} t={t} />
        <GanttPreview code={code} startDate={startDate} t={t} />
      </div>
    </main>
  );
}
