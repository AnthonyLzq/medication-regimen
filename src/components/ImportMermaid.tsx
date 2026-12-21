import { useState } from 'react';
import { importMermaidGantt, type ImportedRegimen } from '../lib/import-mermaid';
import type { Messages } from '../lib/i18n';

interface Props {
  onImport: (regimen: ImportedRegimen) => void;
  t: Messages;
}

export default function ImportMermaid({ onImport, t }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState(false);

  const run = () => {
    const result = importMermaidGantt(text);
    if (result.ok) {
      onImport(result.regimen);
      setText('');
      setError(false);
    } else {
      setError(true);
    }
  };

  return (
    <details className="help import">
      <summary>{t.import.title}</summary>
      <textarea
        className="import-textarea"
        rows={6}
        value={text}
        placeholder={t.import.placeholder}
        aria-label={t.import.title}
        onChange={(event) => {
          setText(event.target.value);
          setError(false);
        }}
      />
      <div className="import-actions">
        <button
          type="button"
          className="import-button"
          onClick={run}
          disabled={!text.trim()}
        >
          {t.import.button}
        </button>
        <label className="import-file">
          {t.import.file}
          <input
            type="file"
            accept=".mmd,.md,.txt,text/plain"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setText(await file.text());
              setError(false);
              event.target.value = '';
            }}
          />
        </label>
      </div>
      <p className="import-hint">{t.import.hint}</p>
      {error && <p className="field-error">{t.import.error}</p>}
    </details>
  );
}
