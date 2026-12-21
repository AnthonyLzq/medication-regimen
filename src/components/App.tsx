import { useEffect, useMemo, useState } from 'react';
import { buildGanttCode } from '../lib/gantt';
import type { ImportedRegimen } from '../lib/import-mermaid';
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
import {
  loadCollection,
  newRegimenId,
  saveCollection,
  type RegimenCollection,
  type SavedRegimen,
} from '../lib/storage';
import GanttPreview from './GanttPreview';
import ImportMermaid from './ImportMermaid';
import MedicationTable from './MedicationTable';
import RegimenBar from './RegimenBar';

function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function readInitialCollection(locale: Locale): RegimenCollection {
  const t = MESSAGES[locale];
  try {
    const stored = loadCollection(window.localStorage, todayIso(), t.regimen.defaultName(1));
    if (stored) return stored;
  } catch {
    // Storage unavailable (private mode, quota): keep the editor usable.
  }
  const first: SavedRegimen = {
    id: newRegimenId(),
    name: t.regimen.defaultName(1),
    updatedAt: Date.now(),
    rows: sampleDrafts(locale),
    startDate: todayIso(),
  };
  return { activeId: first.id, regimens: [first] };
}

interface Props {
  locale: Locale;
}

export default function App({ locale: initialLocale }: Props) {
  const [collection, setCollection] = useState<RegimenCollection>(() =>
    readInitialCollection(initialLocale),
  );
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const t = MESSAGES[locale];

  const active =
    collection.regimens.find((regimen) => regimen.id === collection.activeId) ??
    collection.regimens[0];
  const { rows, startDate } = active;

  useEffect(() => {
    try {
      saveCollection(window.localStorage, collection);
    } catch {
      // Storage unavailable: edits stay in memory only.
    }
  }, [collection]);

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

  const patchActive = (patch: Partial<SavedRegimen>) =>
    setCollection((current) => ({
      ...current,
      regimens: current.regimens.map((regimen) =>
        regimen.id === current.activeId
          ? { ...regimen, ...patch, updatedAt: Date.now() }
          : regimen,
      ),
    }));

  const setRows = (next: RowDraft[]) => patchActive({ rows: next });
  const setStartDate = (value: string) => patchActive({ startDate: value });
  const selectRegimen = (id: string) => setCollection((current) => ({ ...current, activeId: id }));
  const renameRegimen = (name: string) => patchActive({ name });

  const addRegimen = () =>
    setCollection((current) => {
      const regimen: SavedRegimen = {
        id: newRegimenId(),
        name: t.regimen.defaultName(current.regimens.length + 1),
        updatedAt: Date.now(),
        rows: [],
        startDate: todayIso(),
      };
      return { activeId: regimen.id, regimens: [...current.regimens, regimen] };
    });

  const removeRegimen = () => {
    if (!window.confirm(t.regimen.confirmRemove)) return;
    setCollection((current) => {
      const rest = current.regimens.filter((regimen) => regimen.id !== current.activeId);
      if (rest.length) return { activeId: rest[0].id, regimens: rest };
      const fresh: SavedRegimen = {
        id: newRegimenId(),
        name: t.regimen.defaultName(1),
        updatedAt: Date.now(),
        rows: [],
        startDate: todayIso(),
      };
      return { activeId: fresh.id, regimens: [fresh] };
    });
  };

  const importRegimen = (imported: ImportedRegimen) =>
    setCollection((current) => {
      const saved: SavedRegimen = {
        id: newRegimenId(),
        name: t.regimen.importedName(current.regimens.length + 1),
        updatedAt: Date.now(),
        ...imported,
      };
      return { activeId: saved.id, regimens: [...current.regimens, saved] };
    });

  const code = useMemo(
    () => buildGanttCode(toMedicationRows(rows), startDate, locale),
    [rows, startDate, locale],
  );

  return (
    <main className="app">
      <header className="app-header">
        <div className="app-title">
          <img src="/favicon.svg" alt="" width={36} height={36} />
          <div>
            <h1>{t.app.title}</h1>
            <p className="subtitle">{t.app.subtitle}</p>
          </div>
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
        <div className="table-card">
          <RegimenBar
            regimens={collection.regimens}
            activeId={active.id}
            onSelect={selectRegimen}
            onRename={renameRegimen}
            onAdd={addRegimen}
            onRemove={removeRegimen}
            t={t}
          />
          <MedicationTable rows={rows} onChange={setRows} t={t} />
          <ImportMermaid onImport={importRegimen} t={t} />
        </div>
        <GanttPreview code={code} startDate={startDate} t={t} />
      </div>
    </main>
  );
}
