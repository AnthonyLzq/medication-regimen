import { useEffect, useRef, useState } from 'react';
import { downloadBlob, svgToPngBlob } from '../lib/export-png';
import type { Messages } from '../lib/i18n';

interface Props {
  code: string;
  startDate: string;
  t: Messages;
}

let renderSeq = 0;
let renderChain: Promise<void> = Promise.resolve();

export default function GanttPreview({ code, startDate, t }: Props) {
  const [svg, setSvg] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const latestSvg = useRef('');

  useEffect(() => {
    let cancelled = false;
    const id = `gantt-${++renderSeq}`;
    const timer = window.setTimeout(() => {
      // Serialize renders: mermaid keeps global state, concurrent renders can
      // corrupt each other's SVG (missing labels, half-drawn tasks).
      renderChain = renderChain.then(async () => {
        if (cancelled) return;
        try {
          const mermaid = (await import('mermaid')).default;
          mermaid.initialize({
            startOnLoad: false,
            securityLevel: 'strict',
            gantt: { useWidth: 1400, useMaxWidth: false, fontSize: 11 },
          });
          const result = await mermaid.render(id, code);
          if (cancelled) return;
          latestSvg.current = result.svg;
          setSvg(result.svg);
          setError(null);
        } catch (err) {
          document.getElementById(`d${id}`)?.remove();
          if (cancelled) return;
          setError(err instanceof Error ? err.message : String(err));
        }
      });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [code]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setExportError(t.preview.copyError);
    }
  };

  const exportPng = async () => {
    if (!latestSvg.current) return;
    setExporting(true);
    setExportError(null);
    try {
      const blob = await svgToPngBlob(latestSvg.current, 1920);
      downloadBlob(blob, `regimen-${startDate}.png`);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : String(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="preview-card">
      <div className="preview-toolbar">
        <button type="button" className="primary" onClick={exportPng} disabled={!svg || exporting}>
          {exporting ? t.preview.generating : t.preview.download}
        </button>
        <button type="button" onClick={copyCode}>
          {copied ? t.preview.copied : t.preview.copy}
        </button>
        <button type="button" onClick={() => setShowCode((value) => !value)}>
          {showCode ? t.preview.hideCode : t.preview.showCode}
        </button>
      </div>

      {error && (
        <p className="banner error" role="alert">
          {t.preview.renderError} {error}
        </p>
      )}
      {exportError && (
        <p className="banner error" role="alert">
          {exportError}
        </p>
      )}

      <div className="gantt-canvas" aria-label="Gantt preview">
        {svg ? (
          <div dangerouslySetInnerHTML={{ __html: svg }} />
        ) : (
          <p className="placeholder">{t.preview.empty}</p>
        )}
      </div>

      {showCode && <pre className="code-block">{code}</pre>}
    </div>
  );
}
