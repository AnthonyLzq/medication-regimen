import type { Messages } from '../lib/i18n';
import type { SavedRegimen } from '../lib/storage';

interface Props {
  regimens: SavedRegimen[];
  activeId: string;
  onSelect: (id: string) => void;
  onRename: (name: string) => void;
  onAdd: () => void;
  onRemove: () => void;
  t: Messages;
}

export default function RegimenBar({
  regimens,
  activeId,
  onSelect,
  onRename,
  onAdd,
  onRemove,
  t,
}: Props) {
  const active = regimens.find((regimen) => regimen.id === activeId) ?? regimens[0];
  return (
    <div className="regimen-bar">
      <label className="regimen-field">
        {t.regimen.label}
        <select value={active.id} onChange={(event) => onSelect(event.target.value)}>
          {regimens.map((regimen) => (
            <option key={regimen.id} value={regimen.id}>
              {regimen.name}
            </option>
          ))}
        </select>
      </label>
      <input
        className="regimen-name"
        type="text"
        value={active.name}
        aria-label={t.regimen.name}
        onChange={(event) => onRename(event.target.value)}
      />
      <div className="regimen-actions">
        <button type="button" className="regimen-button" onClick={onAdd}>
          {t.regimen.add}
        </button>
        <button type="button" className="regimen-button danger" onClick={onRemove}>
          {t.regimen.remove}
        </button>
      </div>
    </div>
  );
}
