import { useEffect, useMemo, useState } from 'react';
import { useEditor } from './core/store';
import { getDict } from './i18n';
import type { Locale } from './i18n';
import {
  IconLeaf,
  IconGrid,
  IconSliders,
  IconSprout,
  IconLayers,
  IconTarget,
  IconBook,
  IconCode,
  IconHelp,
  IconUndo,
  IconRedo,
  IconSave,
  IconFilePlus,
  IconFolder,
  IconTheme,
  IconDownload,
  IconPuzzle,
  IconDatabase,
  useToast,
} from './ui/primitives';
import { OverviewTab } from './ui/OverviewTab';
import { LevelTab } from './ui/LevelTab';
import { SeedBankTab } from './ui/SeedBankTab';
import { WavesTab } from './ui/WavesTab';
import { InitialTab } from './ui/InitialTab';
import { AdvancedTab } from './ui/AdvancedTab';
import { ModuleLibraryTab } from './ui/ModuleLibraryTab';
import { GameDataTab } from './ui/GameDataTab';
import { ReferenceTab } from './ui/ReferenceTab';
import { ExportTab } from './ui/ExportTab';
import { HelpTab } from './ui/HelpTab';
import { createProject } from './core/defaults';
import { APP_VERSION } from './core/version';
import { exportJson } from './core/export';
import { importLevel } from './core/import';
import { validate, summarize } from './core/validate';
import { openFile, saveTextFile } from './core/platform';
import type { TabId } from './ui/nav';
import './styles.css';

const TABS: { id: TabId; icon: (p: { size?: number }) => JSX.Element }[] = [
  { id: 'overview', icon: IconGrid },
  { id: 'level', icon: IconSliders },
  { id: 'seedbank', icon: IconSprout },
  { id: 'waves', icon: IconLayers },
  { id: 'initial', icon: IconTarget },
  { id: 'advanced', icon: IconCode },
  { id: 'modules', icon: IconPuzzle },
  { id: 'gamedata', icon: IconDatabase },
  { id: 'reference', icon: IconBook },
  { id: 'export', icon: IconDownload },
  { id: 'help', icon: IconHelp },
];

const THEME_KEY = 'elm-studio:theme';
const LOCALE_KEY = 'elm-studio:locale';

export default function App() {
  const { project, update, replace, reset, undo, redo, canUndo, canRedo, saveState } = useEditor();
  const toast = useToast();
  const [tab, setTab] = useState<TabId>(() => (location.hash.slice(1) as TabId) || 'overview');
  const [locale, setLocale] = useState<Locale>(() => (localStorage.getItem(LOCALE_KEY) as Locale) || 'zh');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem(THEME_KEY) as 'dark' | 'light') || 'dark');

  const t = useMemo(() => getDict(locale), [locale]);
  const issues = useMemo(() => validate(project), [project]);
  const summary = useMemo(() => summarize(issues), [issues]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(LOCALE_KEY, locale);
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
  }, [locale]);

  useEffect(() => {
    if (location.hash.slice(1) !== tab) location.hash = tab;
  }, [tab]);

  useEffect(() => {
    const onHash = () => {
      const next = location.hash.slice(1) as TabId;
      if (next && next !== tab) setTab(next);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [tab]);

  const save = async () => {
    const name = `${(project.level.name || 'level').replace(/[^\w\u4e00-\u9fa5.-]+/g, '_')}.json`;
    const result = await saveTextFile(name, exportJson(project, true));
    toast(result.ok ? `${t.common.savedTo} ${result.path ?? name}` : t.common.importFailed, result.ok ? 'ok' : 'err');
  };

  const open = async () => {
    const file = await openFile();
    if (!file) return;
    try {
      const result = await importLevel(file.bytes);
      replace(result.project);
      toast(`${file.name} ✓`, 'ok');
    } catch (err) {
      toast(`${t.common.importFailed}: ${(err as Error).message}`, 'err');
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.ctrlKey || e.metaKey;
      if (!meta) return;
      if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Native shell menu commands (desktop): new / open / save.
  useEffect(() => {
    const onHost = (event: MessageEvent) => {
      const data = event.data as { __host?: { cmd?: string } } | undefined;
      const cmd = data?.__host?.cmd;
      if (!cmd) return;
      if (cmd === 'new') {
        if (confirm(t.common.resetConfirm)) reset();
      } else if (cmd === 'open') {
        void open();
      } else if (cmd === 'save') {
        void save();
      }
    };
    window.addEventListener('message', onHost);
    return () => window.removeEventListener('message', onHost);
  });

  const go = (next: TabId) => {
    setTab(next);
    document.querySelector('.main')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const badges: Partial<Record<TabId, string>> = {
    waves: String(project.waveList.length),
    seedbank: project.seedBank.conveyor.enabled ? 'CV' : project.seedBank.enabled ? 'SB' : '—',
    advanced: project.extraObjects.length
      ? String(project.extraObjects.length)
      : project.objectives.challenges.length
        ? String(project.objectives.challenges.length)
        : '',
    modules: project.level.extraModules.length ? String(project.level.extraModules.length) : '',
    export: summary.errors ? String(summary.errors) : summary.warnings ? String(summary.warnings) : '✓',
  };

  return (
    <div className="app">
      <div className="brand">
        <span className="brand__mark">
          <IconLeaf size={18} />
        </span>
        <span className="brand__text">
          <span className="brand__name">{t.appName}</span>
          <span className="brand__tag">{t.appTagline}</span>
        </span>
      </div>

      <header className="topbar">
        <div className="topbar__title">
          <input
            className="project-name"
            value={project.level.name}
            aria-label={t.level.name}
            onChange={(e) =>
              update((p) => {
                p.level.name = e.target.value;
                p.meta.name = e.target.value;
              }, 'project.name')
            }
          />
          <span className="save-dot" data-state={saveState}>
            <span>{saveState === 'saved' ? t.common.saved : t.common.saving}</span>
          </span>
        </div>

        <div className="btn-row">
          <button type="button" className="btn btn--ghost btn--icon" onClick={undo} disabled={!canUndo} title={`${t.common.undo} (Ctrl+Z)`}>
            <IconUndo size={16} />
          </button>
          <button type="button" className="btn btn--ghost btn--icon" onClick={redo} disabled={!canRedo} title={`${t.common.redo} (Ctrl+Shift+Z)`}>
            <IconRedo size={16} />
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            onClick={() => {
              if (confirm(t.common.resetConfirm)) reset();
            }}
            title={t.common.newLevel}
          >
            <IconFilePlus size={16} />
          </button>
          <button type="button" className="btn btn--ghost btn--icon" onClick={open} title={t.common.openLevel}>
            <IconFolder size={16} />
          </button>
          <button type="button" className="btn btn--icon" onClick={save} title={`${t.common.save} (Ctrl+S)`}>
            <IconSave size={16} />
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title={t.theme}
          >
            <IconTheme size={16} />
          </button>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => setLocale(locale === 'zh' ? 'en' : 'zh')}
            title={t.lang}
          >
            {locale === 'zh' ? 'EN' : '中'}
          </button>
          <button type="button" className="btn btn--primary" onClick={() => go('export')}>
            {t.nav.export}
          </button>
        </div>
      </header>

      <nav className="nav" aria-label="main">
        <div className="nav__group">{t.appName}</div>
        {TABS.slice(0, 5).map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className="nav__item"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => go(id)}
          >
            <Icon size={17} />
            <span>{(t.nav as Record<string, string>)[id]}</span>
            {badges[id] && <span className="nav__badge">{badges[id]}</span>}
          </button>
        ))}
        <div className="nav__group">Library</div>
        {TABS.slice(5).map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className="nav__item"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => go(id)}
          >
            <Icon size={17} />
            <span>{(t.nav as Record<string, string>)[id]}</span>
            {badges[id] && <span className="nav__badge">{badges[id]}</span>}
          </button>
        ))}
        <span className="nav__spacer" />
        <div className="nav__foot">
          <span className="faint small mono">v{APP_VERSION}</span>
        </div>
      </nav>

      <main className="main">
        {tab === 'overview' && <OverviewTab t={t} go={go} />}
        {tab === 'level' && <LevelTab t={t} />}
        {tab === 'seedbank' && <SeedBankTab t={t} />}
        {tab === 'waves' && <WavesTab t={t} />}
        {tab === 'initial' && <InitialTab t={t} />}
        {tab === 'advanced' && <AdvancedTab t={t} />}
        {tab === 'modules' && <ModuleLibraryTab t={t} />}
        {tab === 'gamedata' && <GameDataTab t={t} />}
        {tab === 'reference' && <ReferenceTab t={t} />}
        {tab === 'export' && <ExportTab t={t} />}
        {tab === 'help' && <HelpTab t={t} />}
      </main>
    </div>
  );
}

/** Exposed for the shells: create an empty project or import a code file. */
export const api = { createProject, importLevel };
