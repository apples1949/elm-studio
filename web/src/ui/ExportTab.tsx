import { useMemo, useState } from 'react';
import { Card, Field, Toggle, Badge, IconCopy, IconDownload, IconUpload, useToast } from './primitives';
import { useEditor } from '../core/store';
import { exportJson } from '../core/export';
import { encodeRton } from '../core/rton';
import { saveBytes } from '../core/platform';
import { importLevel } from '../core/import';
import { validate, summarize } from '../core/validate';
import { copyToClipboard, openFile, saveTextFile, platform } from '../core/platform';
import type { Dict } from '../i18n';

export function ExportTab({ t }: { t: Dict }) {
  const { project, replace } = useEditor();
  const toast = useToast();
  const [pretty, setPretty] = useState(false);
  const [importText, setImportText] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState('');

  const code = useMemo(() => exportJson(project, pretty), [project, pretty]);
  const objectCount = useMemo(() => {
    try {
      return (JSON.parse(exportJson(project, false)) as { objects: unknown[] }).objects.length;
    } catch {
      return 0;
    }
  }, [project]);
  const issues = useMemo(() => validate(project), [project]);
  const summary = useMemo(() => summarize(issues), [issues]);
  const fileName = `${(project.level.name || 'level').replace(/[^\w\u4e00-\u9fa5.-]+/g, '_')}.json`;

  const copy = async () => {
    const ok = await copyToClipboard(code);
    toast(ok ? t.common.copied : 'copy failed', ok ? 'ok' : 'err');
  };

  const download = async () => {
    const result = await saveTextFile(fileName, code);
    if (result.ok) toast(`${t.common.savedTo} ${result.path ?? fileName}`, 'ok');
    else toast(t.common.importFailed, 'err');
  };

  const downloadRton = async () => {
    try {
      const bytes = encodeRton(JSON.parse(exportJson(project, false)) as unknown);
      const name = fileName.replace(/\.json$/i, '.rton');
      const result = await saveBytes(name, bytes);
      toast(
        result.ok ? `${t.advanced.exported}: ${result.path ?? name} (${bytes.length} B)` : t.common.importFailed,
        result.ok ? 'ok' : 'err',
      );
    } catch (err) {
      toast(`${t.common.importFailed}: ${(err as Error).message}`, 'err');
    }
  };

  const doImport = async (text: string) => {
    try {
      const result = await importLevel(text);
      replace(result.project);
      setWarnings(result.warnings);
      setError('');
      toast(`${t.nav.overview} ✓`, 'ok');
    } catch (err) {
      setError((err as Error).message);
      setWarnings([]);
      toast(t.common.importFailed, 'err');
    }
  };

  const importFile = async () => {
    const file = await openFile();
    if (!file) return;
    const isBinary = file.name.toLowerCase().endsWith('.rton');
    if (!isBinary) {
      const text = new TextDecoder('utf-8').decode(file.bytes);
      setImportText(text.length > 200_000 ? text.slice(0, 200_000) : text);
    } else {
      setImportText(`[RTON 二进制文件: ${file.name}]`);
    }
    await doImport(file.bytes as unknown as string);
  };

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.export.title}</h1>
          <p className="page__sub">{t.export.subtitle}</p>
        </div>
        <div className="page__actions">
          <Badge tone={summary.errors ? 'error' : summary.warnings ? 'warning' : 'accent'}>
            {summary.errors
              ? t.status.errors.replace('{n}', String(summary.errors))
              : summary.warnings
                ? t.status.warnings.replace('{n}', String(summary.warnings))
                : t.status.ok}
          </Badge>
        </div>
      </div>

      <Card
        title={t.export.code}
        actions={
          <>
            <Toggle checked={pretty} onChange={setPretty} label={pretty ? t.export.pretty : t.export.compact} />
            <button type="button" className="btn btn--sm" onClick={copy}>
              <IconCopy size={14} /> {t.export.copyCode}
            </button>
            <button type="button" className="btn btn--sm btn--primary" onClick={download}>
              <IconDownload size={14} /> {t.export.downloadJson}
            </button>
            <button type="button" className="btn btn--sm" onClick={downloadRton} title={t.advanced.rtonHint}>
              <IconDownload size={14} /> .rton
            </button>
          </>
        }
      >
        <div className="code-meta">
          <span>{t.export.stats.replace('{chars}', code.length.toLocaleString()).replace('{objects}', String(objectCount))}</span>
          <span className="faint">·</span>
          <span className="mono">{platform}</span>
          <span className="faint">·</span>
          <span className="mono">{fileName}</span>
        </div>
        <textarea className="code-area" readOnly value={code} spellCheck={false} onFocus={(e) => e.currentTarget.select()} />
        <p className="faint small" style={{ marginBottom: 0 }}>
          {t.overview.tip}
        </p>
      </Card>

      <Card title={t.export.importTitle}>
        <p className="dim small" style={{ marginTop: 0 }}>
          {t.export.importHint}
          <br />
          {t.advanced.rtonHint}
        </p>
        <Field label={t.export.importTitle} hint="EQ: 支持 ELM 导出的单行 JSON、带引号的表格单元格，或完整 {objects:[…]}">
          <textarea
            className="code-area"
            style={{ minHeight: 160 }}
            placeholder='{"#comment": "...", "objects": [...]}  或直接把 .rton 拖进「从文件导入」'
            value={importText}
            spellCheck={false}
            onChange={(e) => setImportText(e.target.value)}
          />
        </Field>
        <div className="btn-row" style={{ marginTop: 10 }}>
          <button type="button" className="btn btn--primary" disabled={!importText.trim()} onClick={() => void doImport(importText)}>
            <IconUpload size={14} /> {t.export.importButton}
          </button>
          <button type="button" className="btn" onClick={importFile}>
            <IconUpload size={14} /> {t.export.importFile}
          </button>
          {importText && (
            <button type="button" className="btn btn--ghost" onClick={() => { setImportText(''); setError(''); setWarnings([]); }}>
              {t.common.clear}
            </button>
          )}
        </div>
        {error && (
          <p style={{ color: 'var(--danger)', marginBottom: 0 }} className="small">
            {t.export.invalid}
            {error}
          </p>
        )}
        {warnings.length > 0 && (
          <div style={{ marginTop: 10 }}>
            <div className="stat__label">{t.export.warnings}</div>
            {warnings.map((w) => (
              <div key={w} className="issue small">
                <Badge tone="warning">{t.severity.warning}</Badge>
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title={t.export.howto}>
        <p className="dim small" style={{ marginTop: 0 }}>
          {t.export.howtoBody}
        </p>
        <div className="grid grid--2">
          <Field label={t.level.name}>
            <div className="mono small" style={{ padding: '8px 0' }}>
              {project.level.name || '—'}
            </div>
          </Field>
          <Field label="Stage">
            <div className="mono small" style={{ padding: '8px 0' }}>
              {project.level.stageModule}
            </div>
          </Field>
        </div>
      </Card>
    </div>
  );
}
