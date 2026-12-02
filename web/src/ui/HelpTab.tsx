import { Card, Badge } from './primitives';
import { reference } from '../core/reference';
import { APP_VERSION } from '../core/version';
import { platform } from '../core/platform';
import type { Dict } from '../i18n';

export function HelpTab({ t }: { t: Dict }) {
  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.help.title}</h1>
          <p className="page__sub">{t.help.about}</p>
        </div>
      </div>

      <Card title={t.help.about}>
        <p className="dim" style={{ marginTop: 0 }}>
          {t.help.aboutBody}
        </p>
        <div className="grid grid--3">
          <div>
            <div className="stat__label">{t.help.version}</div>
            <div className="mono">ELM Studio {APP_VERSION}</div>
          </div>
          <div>
            <div className="stat__label">{t.help.dataVersion}</div>
            <div className="mono">{reference.source.version}</div>
          </div>
          <div>
            <div className="stat__label">{t.help.platforms}</div>
            <div className="mono">{platform}</div>
          </div>
        </div>
      </Card>

      <Card title={t.help.shortcuts}>
        <table className="table">
          <tbody>
            <tr>
              <td style={{ width: 180 }}>
                <kbd>Ctrl</kbd> + <kbd>Z</kbd>
              </td>
              <td className="dim">{t.help.shortcutUndo}</td>
            </tr>
            <tr>
              <td>
                <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd>
              </td>
              <td className="dim">{t.help.shortcutRedo}</td>
            </tr>
            <tr>
              <td>
                <kbd>Ctrl</kbd> + <kbd>S</kbd>
              </td>
              <td className="dim">{t.help.shortcutSave}</td>
            </tr>
          </tbody>
        </table>
      </Card>

      <Card title={t.help.platforms}>
        <div className="stack" style={{ gap: 8 }}>
          <div className="row">
            <Badge tone="accent">web</Badge>
            <span className="dim small">{t.help.platformWeb}</span>
          </div>
          <div className="row">
            <Badge tone="accent">desktop</Badge>
            <span className="dim small">{t.help.platformDesktop}</span>
          </div>
          <div className="row">
            <Badge tone="accent">android</Badge>
            <span className="dim small">{t.help.platformAndroid}</span>
          </div>
        </div>
      </Card>

      <Card title={t.help.credits}>
        <ul className="dim small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>
            ELM (Easy Level Maker) — 关卡数据、僵尸代号与点数表，来自工作表{' '}
            <span className="mono">{reference.source.workbook}</span>
          </li>
          <li>
            <a href="https://github.com/blazingzephyr/level-editor" target="_blank" rel="noreferrer">
              blazingzephyr/level-editor
            </a>{' '}
            — 关卡 JSON 格式参考（MIT）
          </li>
          <li>
            社区代码库：《障碍物代码》《事件代码》《代码收录 v4.1》《Timesair Disorderly Flow V2.7》《天黑僵尸代码》
            —— 障碍物 / 状态 / 事件模板与棋盘模块的数据来源
          </li>
          <li>模块库：42 个关卡模式 + 48 个模块对象（带中文字段表单）+ 16 种波次事件 + 79 个障碍物 + 状态代码</li>
          <li>React · Vite · Electron-free .NET WebView2 · Android WebView</li>
        </ul>
        <div className="divider" />
        <p className="faint small" style={{ margin: 0 }}>
          {t.help.licenseBody}
        </p>
      </Card>
    </div>
  );
}
