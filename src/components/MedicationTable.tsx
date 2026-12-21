import { expandFrequency, TIMES_A_DAY_DEFAULTS } from '../lib/gantt';
import type { Messages } from '../lib/i18n';
import type { RowDraft } from '../lib/rows';
import { createDraft, isHoursTextInvalid } from '../lib/rows';

interface Props {
  rows: RowDraft[];
  onChange: (rows: RowDraft[]) => void;
  t: Messages;
}

function formatHours(hours: number[]): string {
  return hours.map((hour) => String(hour).padStart(2, '0')).join(', ');
}

export default function MedicationTable({ rows, onChange, t }: Props) {
  const update = (id: string, patch: Partial<RowDraft>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const remove = (id: string) => onChange(rows.filter((row) => row.id !== id));

  return (
    <>
      <div className="table-scroll">
        <table className="med-table">
          <thead>
            <tr>
              <th>{t.table.med}</th>
              <th>{t.table.dose}</th>
              <th>{t.table.hours}</th>
              <th>{t.table.days}</th>
              <th>{t.table.startDay}</th>
              <th title={t.table.madrugadaHint}>{t.table.madrugada}</th>
              <th aria-label={t.table.actions} />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td data-label={t.table.med}>
                  <input
                    type="text"
                    value={row.name}
                    placeholder={t.table.medPlaceholder}
                    aria-label={t.table.med}
                    onChange={(event) => update(row.id, { name: event.target.value })}
                  />
                </td>
                <td data-label={t.table.dose}>
                  <input
                    type="text"
                    value={row.dose}
                    placeholder={t.table.dosePlaceholder}
                    aria-label={t.table.dose}
                    onChange={(event) => update(row.id, { dose: event.target.value })}
                  />
                </td>
                <td data-label={t.table.hours}>
                  <input
                    type="text"
                    value={row.hoursText}
                    placeholder="6,12,18,0 · 4x"
                    aria-label={t.table.hours}
                    aria-invalid={isHoursTextInvalid(row.hoursText)}
                    onChange={(event) => update(row.id, { hoursText: event.target.value })}
                  />
                  {isHoursTextInvalid(row.hoursText) && (
                    <span className="field-error">{t.table.invalidHours}</span>
                  )}
                  {(() => {
                    const derived = expandFrequency(row.hoursText)?.filter(
                      (hour) => row.allowNight || hour >= 6,
                    );
                    if (!derived) return null;
                    const text = formatHours(derived);
                    return (
                      <span className="field-derived" title={text}>
                        → {text}
                      </span>
                    );
                  })()}
                </td>
                <td data-label={t.table.days}>
                  <input
                    type="number"
                    min={1}
                    value={row.durationText}
                    placeholder={t.table.daysPlaceholder}
                    aria-label={t.table.days}
                    onChange={(event) => update(row.id, { durationText: event.target.value })}
                  />
                </td>
                <td data-label={t.table.startDay}>
                  <input
                    type="number"
                    min={0}
                    value={row.startDayText}
                    placeholder="1"
                    aria-label={t.table.startDay}
                    onChange={(event) => update(row.id, { startDayText: event.target.value })}
                  />
                </td>
                <td className="night-cell" data-label={t.table.madrugada}>
                  <input
                    type="checkbox"
                    checked={row.allowNight}
                    aria-label={t.table.madrugada}
                    title={t.table.madrugadaHint}
                    onChange={(event) => update(row.id, { allowNight: event.target.checked })}
                  />
                </td>
                <td className="actions-cell">
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={t.table.remove(row.name || 'fila')}
                    onClick={() => remove(row.id)}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-actions">
        <button
          type="button"
          className="add-button"
          onClick={() => onChange([...rows, createDraft()])}
        >
          {t.table.add}
        </button>
        <button
          type="button"
          className="clear-button"
          disabled={rows.length === 0}
          onClick={() => {
            if (rows.length === 0 || window.confirm(t.table.confirmClear)) onChange([]);
          }}
        >
          {t.table.clear}
        </button>
      </div>
      <p className="table-hint">{t.table.rowHint}</p>

      <details className="help">
        <summary>{t.table.helpTitle}</summary>
        <ul>
          <li>
            {t.table.helpHours} <code>6,12,18,0</code>
          </li>
          <li>
            {t.table.helpFrequency} <code>4x</code> · <code>{t.table.helpEveryExample}</code>
          </li>
          <li>
            {t.table.helpTimesADay}:{' '}
            {Object.entries(TIMES_A_DAY_DEFAULTS).map(([times, hours]) => (
              <span key={times} className="help-chip">
                {times}× → {formatHours([...hours].sort((a, b) => a - b))}
              </span>
            ))}
          </li>
          <li>{t.table.helpEveryNote}</li>
          <li>{t.table.helpNoDuration}</li>
        </ul>
      </details>
    </>
  );
}
