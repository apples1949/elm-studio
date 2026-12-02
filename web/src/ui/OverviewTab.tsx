import { useMemo } from 'react';
import { Card, Stat, Badge, IconChevron } from './primitives';
import { useEditor } from '../core/store';
import { projectCost, zombieCount, zombiePool, exportLevelCode } from '../core/export';
import { validate, summarize } from '../core/validate';
import type { Dict } from '../i18n';
import type { TabId } from './nav';

export function OverviewTab({ t, go }: { t: Dict; go: (tab: TabId) => void }) {
  const { project } = useEditor();
  const issues = useMemo(() => validate(project), [project]);
  const summary = useMemo(() => summarize(issues), [issues]);
  const pool = useMemo(() => zombiePool(project), [project]);
  const code = useMemo(() => exportLevelCode(project), [project]);
  const flagged = project.waveList.filter((w) => w.flag).length;

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.overview.title}</h1>
          <p className="page__sub">{t.overview.subtitle}</p>
        </div>
        <div className="page__actions">
          <button type="button" className="btn" onClick={() => go('waves')}>
            {t.nav.waves} <IconChevron size={14} />
          </button>
          <button type="button" className="btn btn--primary" onClick={() => go('export')}>
            {t.nav.export}
          </button>
        </div>
      </div>

      <div className="stats" style={{ marginBottom: 16 }}>
        <Stat label={t.overview.waves} value={project.waveList.length} hint={`${flagged} flag`} />
        <Stat label={t.overview.zombies} value={zombieCount(project)} hint={`${pool.length} ${t.overview.types}`} />
        <Stat label={t.overview.points} value={projectCost(project)} hint={project.level.stageModule} />
        <Stat
          label={t.overview.checks}
          value={
            summary.errors > 0 ? (
              <span style={{ color: 'var(--danger)' }}>{summary.errors}</span>
            ) : summary.warnings > 0 ? (
              <span style={{ color: 'var(--amber)' }}>{summary.warnings}</span>
            ) : (
              <span style={{ color: 'var(--accent)' }}>✓</span>
            )
          }
          hint={
            summary.errors > 0
              ? t.status.errors.replace('{n}', String(summary.errors))
              : summary.warnings > 0
                ? t.status.warnings.replace('{n}', String(summary.warnings))
                : t.status.ok
          }
        />
      </div>

      <div className="grid grid--2" style={{ alignItems: 'start' }}>
        <Card title={t.overview.checks} actions={<button type="button" className="btn btn--sm" onClick={() => go('export')}>{t.status.view}</button>}>
          {issues.length === 0 && <p className="dim small">{t.overview.noIssues}</p>}
          {issues.map((issue, i) => (
            <div className="issue" key={`${issue.title}-${i}`}>
              <Badge tone={issue.severity === 'error' ? 'error' : issue.severity === 'warning' ? 'warning' : 'info'}>
                {t.severity[issue.severity]}
              </Badge>
              <div className="issue__body">
                <div className="issue__title">{issue.title}</div>
                {issue.detail && <div className="issue__detail">{issue.detail}</div>}
              </div>
            </div>
          ))}
        </Card>

        <div className="stack">
          <Card title={t.overview.quick}>
            <div className="btn-row">
              <button type="button" className="btn" onClick={() => go('level')}>
                {t.nav.level}
              </button>
              <button type="button" className="btn" onClick={() => go('seedbank')}>
                {t.nav.seedbank}
              </button>
              <button type="button" className="btn" onClick={() => go('reference')}>
                {t.nav.reference}
              </button>
              <button type="button" className="btn" onClick={() => go('export')}>
                {t.nav.export}
              </button>
            </div>
            <p className="faint small" style={{ marginTop: 12, marginBottom: 0 }}>
              {t.overview.tip}
            </p>
          </Card>

          <Card title={t.overview.codePreview}>
            <pre
              className="mono small"
              style={{
                margin: 0,
                maxHeight: 220,
                overflow: 'auto',
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                color: 'var(--text-dim)',
                background: 'var(--bg-input)',
                border: '1px solid var(--line)',
                borderRadius: 8,
                padding: 12,
              }}
            >
              {code.slice(0, 1200)}
              {code.length > 1200 ? '\n…' : ''}
            </pre>
          </Card>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card__head">
          <h2>ELM</h2>
          <span className="spacer" />
          <span className="faint small">{project.meta.elmVersion}</span>
        </div>
        <div className="card__body grid grid--3">
          <div>
            <div className="stat__label">Name</div>
            <div className="mono small">{project.level.name || '—'}</div>
          </div>
          <div>
            <div className="stat__label">Stage</div>
            <div className="mono small">{project.level.stageModule}</div>
          </div>
          <div>
            <div className="stat__label">Mowers</div>
            <div className="mono small">{project.level.mower || t.common.none}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
