import { useState } from 'react';
import { Card, Badge, IconPlus, IconTrash, useToast } from './primitives';
import {
  builtinCodex,
  clearImportedCodex,
  getCodex,
  getCodexSources,
  importCodexFiles,
  readZipJson,
  useCodex,
} from '../core/gameCodex';
import type { Dict } from '../i18n';

const CODEX_FILES = [
  'ZOMBIETYPES.json',
  'PLANTTYPES.json',
  'GRIDITEMTYPES.json',
  'LEVELMODULES.json',
  'LEVELMUTATORMODULES.json',
  'PRESENTTABLES.json',
  'GAMEFEATURES.json',
  'COLLECTABLETYPES.json',
  'POWERUPTYPES.json',
  'PLANTFAMILYTYPES.json',
  'LEVELS/*.json',
];

export function GameDataTab({ t }: { t: Dict }) {
  const codex = useCodex();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const sources = getCodexSources();

  const pickFiles = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.multiple = true;
    input.style.display = 'none';
    document.body.appendChild(input);
    input.onchange = async () => {
      const files = [...(input.files ?? [])];
      input.remove();
      if (files.length === 0) return;
      setBusy(true);
      setMessage(t.gamedata.importing);
      try {
        const entries = await Promise.all(
          files.map(async (file) => ({ name: file.name, text: await file.text() })),
        );
        const result = importCodexFiles(entries, `${t.gamedata.filesSource} (${files.length})`);
        setMessage(
          `${t.gamedata.accepted.replace('{n}', String(result.accepted))} · ${t.gamedata.zombies} ${result.totals.zombies} / ${t.gamedata.plants} ${result.totals.plants}`,
        );
        toast(`${t.gamedata.imported}: ${result.accepted}/${files.length}`, result.accepted ? 'ok' : 'err');
      } catch (err) {
        setMessage(`${t.gamedata.failed}: ${(err as Error).message}`);
        toast(t.gamedata.failed, 'err');
      } finally {
        setBusy(false);
      }
    };
    input.click();
  };

  const pickZip = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.zip,application/zip';
    input.style.display = 'none';
    document.body.appendChild(input);
    input.onchange = async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return;
      setBusy(true);
      setMessage(t.gamedata.importing);
      try {
        const entries = await readZipJson(file);
        const result = importCodexFiles(entries.length ? entries : [], file.name);
        setMessage(
          `${file.name}: ${t.gamedata.accepted.replace('{n}', String(entries.length))} · ${t.gamedata.zombies} ${result.totals.zombies} / ${t.gamedata.plants} ${result.totals.plants} / ${t.gamedata.modules} ${result.totals.modules}`,
        );
        toast(`${file.name}: ${entries.length} json`, 'ok');
      } catch (err) {
        setMessage(`${t.gamedata.failed}: ${(err as Error).message}`);
        toast(t.gamedata.failed, 'err');
      } finally {
        setBusy(false);
      }
    };
    input.click();
  };

  const rows: { label: string; builtin: number; merged: number }[] = [
    { label: t.gamedata.zombies, builtin: builtinCodex.zombies.length, merged: codex.zombies.length },
    { label: t.gamedata.plants, builtin: builtinCodex.plants.length, merged: codex.plants.length },
    { label: t.gamedata.gridItems, builtin: builtinCodex.gridItems.length, merged: codex.gridItems.length },
    {
      label: t.gamedata.modules,
      builtin:
        builtinCodex.levelModules.length + builtinCodex.mutatorModules.length + builtinCodex.difficultyModules.length,
      merged: codex.levelModules.length + codex.mutatorModules.length + codex.difficultyModules.length,
    },
    { label: t.gamedata.gameFeatures, builtin: builtinCodex.gameFeatures.length, merged: codex.gameFeatures.length },
    { label: t.gamedata.presentTables, builtin: builtinCodex.presentTables.length, merged: codex.presentTables.length },
    { label: t.gamedata.collectables, builtin: builtinCodex.collectables.length, merged: codex.collectables.length },
  ];

  const stages = Object.entries(codex.levelStats?.stages ?? {}).sort((a, b) => b[1] - a[1]);
  const imported = getCodex() !== builtinCodex && sources.length > 0;

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.gamedata.title}</h1>
          <p className="page__sub">{t.gamedata.subtitle}</p>
        </div>
        <div className="page__actions">
          <Badge tone={imported ? 'accent' : 'muted'}>
            {imported ? t.gamedata.customActive : t.gamedata.builtinActive}
          </Badge>
        </div>
      </div>

      <Card title={t.gamedata.sourcesTitle}>
        <p className="dim small" style={{ marginTop: 0 }}>
          {t.gamedata.sourcesHint}
        </p>
        <div className="chips" style={{ marginBottom: 12 }}>
          {CODEX_FILES.map((name) => (
            <span className="chip mono" key={name}>
              {name}
            </span>
          ))}
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn--primary" onClick={pickFiles} disabled={busy}>
            <IconPlus size={14} /> {t.gamedata.pickFiles}
          </button>
          <button type="button" className="btn" onClick={pickZip} disabled={busy}>
            <IconPlus size={14} /> {t.gamedata.pickZip}
          </button>
          <button
            type="button"
            className="btn btn--danger"
            disabled={busy || sources.length === 0}
            onClick={() => {
              clearImportedCodex();
              setMessage(t.gamedata.cleared);
              toast(t.gamedata.cleared, 'ok');
            }}
          >
            <IconTrash size={14} /> {t.gamedata.clear}
          </button>
        </div>
        {message && <p className="small dim" style={{ marginBottom: 0, marginTop: 10 }}>{message}</p>}
        {sources.length > 0 && (
          <div className="chips" style={{ marginTop: 10 }}>
            {sources.map((source, index) => (
              <Badge key={`${source}-${index}`} tone="info">
                {source}
              </Badge>
            ))}
          </div>
        )}
      </Card>

      <Card title={t.gamedata.totals}>
        <div className="table-wrap" style={{ maxHeight: 'none' }}>
          <table className="table">
            <thead>
              <tr>
                <th>{t.gamedata.category}</th>
                <th className="num">{t.gamedata.builtin}</th>
                <th className="num">{t.gamedata.merged}</th>
                <th className="num">{t.gamedata.imported}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} style={{ cursor: 'default' }}>
                  <td>{row.label}</td>
                  <td className="num faint">{row.builtin}</td>
                  <td className="num">{row.merged}</td>
                  <td className="num">
                    {row.merged - row.builtin > 0 ? (
                      <Badge tone="accent">+{row.merged - row.builtin}</Badge>
                    ) : (
                      <span className="faint">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="faint small" style={{ marginBottom: 0, marginTop: 8 }}>
          {t.gamedata.totalsHint}
        </p>
      </Card>

      <Card title={`${t.gamedata.stages} · ${stages.length}`}>
        <div className="chips">
          {stages.map(([name, count]) => (
            <span className="chip mono" key={name} title={`${count} ${t.gamedata.levels}`}>
              {name} <span className="faint">×{count}</span>
            </span>
          ))}
          {stages.length === 0 && <span className="faint small">—</span>}
        </div>
        <p className="faint small" style={{ marginBottom: 0, marginTop: 8 }}>
          {t.gamedata.stagesHint}
        </p>
      </Card>

      <Card title={t.gamedata.modulesTitle}>
        <div className="grid grid--3">
          <div>
            <div className="stat__label">{t.gamedata.levelModules}</div>
            <div className="mono">{codex.levelModules.length}</div>
          </div>
          <div>
            <div className="stat__label">{t.gamedata.mutatorModules}</div>
            <div className="mono">{codex.mutatorModules.length}</div>
          </div>
          <div>
            <div className="stat__label">{t.gamedata.difficultyModules}</div>
            <div className="mono">{codex.difficultyModules.length}</div>
          </div>
        </div>
        <p className="faint small" style={{ marginBottom: 0 }}>
          {t.gamedata.modulesHint}
        </p>
      </Card>
    </div>
  );
}
