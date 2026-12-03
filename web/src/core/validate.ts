import type { Project } from './types';
import { isKnownZombieCode, isKnownGridItemCode } from './gameCodex';
import { stage as stageRef } from './reference';
import { exportLevelCode, projectCost, waveCost, zombiePool } from './export';
import { conditionName } from './libraries';

export type Severity = 'error' | 'warning' | 'info';

export interface Issue {
  severity: Severity;
  title: string;
  detail?: string;
  tab?: 'level' | 'seedbank' | 'waves' | 'initial' | 'advanced' | 'export';
}

/** Human-readable, actionable diagnostics for the current project. */
export function validate(project: Project): Issue[] {
  const issues: Issue[] = [];
  const { level, waveList, waves, seedBank, escalation } = project;

  if (!level.name.trim()) {
    issues.push({ severity: 'error', title: '关卡名称为空', detail: 'Name 为空会导致关卡列表无法辨认', tab: 'level' });
  }
  if (!stageRef(level.stageModule)) {
    issues.push({
      severity: 'error',
      title: `未知舞台模块：${level.stageModule}`,
      detail: 'Stage 必须是 ELM 参考数据中的舞台（如 ModernStage）',
      tab: 'level',
    });
  }
  if (waveList.length === 0) {
    issues.push({ severity: 'error', title: '没有任何波次', detail: '至少需要一波僵尸', tab: 'waves' });
  }

  const emptyWaves = waveList
    .map((w, i) => ({ w, i }))
    .filter(({ w }) => w.zombies.length === 0);
  if (emptyWaves.length > 0 && waveList.length > 0) {
    issues.push({
      severity: 'warning',
      title: `${emptyWaves.length} 个波次没有僵尸`,
      detail: `波次 ${emptyWaves.slice(0, 6).map(({ i }) => i + 1).join(', ')}${emptyWaves.length > 6 ? '…' : ''} 为空，游戏里会跳过`,
      tab: 'waves',
    });
  }

  const unknown = new Set<string>();
  for (const w of waveList) for (const z of w.zombies) if (!isKnownZombieCode(z.type)) unknown.add(z.type);
  if (unknown.size) {
    issues.push({
      severity: 'warning',
      title: `${unknown.size} 个僵尸代号不在 ELM 参考表中`,
      detail: `${[...unknown].slice(0, 5).join(', ')}${unknown.size > 5 ? '…' : ''} —— 请确认拼写，否则游戏会报错`,
      tab: 'waves',
    });
  }

  if (waveList.length > 0 && waves.flagWaveInterval > 0 && waveList.length % waves.flagWaveInterval !== 0) {
    issues.push({
      severity: 'info',
      title: '旗标间隔不能整除波次总数',
      detail: `共 ${waveList.length} 波 / 每 ${waves.flagWaveInterval} 波一旗，最后一组不满`,
      tab: 'waves',
    });
  }

  if (escalation.enabled) {
    const pool = zombiePool(project);
    if (pool.length === 0) {
      issues.push({ severity: 'warning', title: 'ZombiePool 为空', detail: '升级模块需要一个非空僵尸池', tab: 'waves' });
    }
    if (escalation.flagCount > 0 && escalation.wavesPerFlag > 0) {
      const expected = escalation.flagCount * escalation.wavesPerFlag;
      if (waveList.length !== expected) {
        issues.push({
          severity: 'info',
          title: 'FlagCount × WavesPerFlag 与波次总数不一致',
          detail: `${escalation.flagCount} × ${escalation.wavesPerFlag} = ${expected}，实际 ${waveList.length} 波`,
          tab: 'level',
        });
      }
    }
  }

  if (seedBank.enabled && seedBank.includeList.length > 0 && seedBank.excludeList.length > 0) {
    issues.push({
      severity: 'warning',
      title: '同时设置了植物白名单与黑名单',
      detail: 'ELM 只使用其中一个，建议只保留一项',
      tab: 'seedbank',
    });
  }

  const dupPreset = seedBank.presetPlants.filter((p, i) => seedBank.presetPlants.indexOf(p) !== i);
  if (dupPreset.length) {
    issues.push({
      severity: 'info',
      title: '预设植物中有重复项',
      detail: [...new Set(dupPreset)].join(', '),
      tab: 'seedbank',
    });
  }

  const cost = projectCost(project);
  const budget = waves.budget.startingPoints + waves.budget.incrementPerWave * Math.max(0, waveList.length - 1);
  if (budget > 0 && cost > budget) {
    issues.push({
      severity: 'warning',
      title: '波次点数超出预算',
      detail: `已用 ${cost} / 预算 ${budget}`,
      tab: 'waves',
    });
  }

  const code = exportLevelCode(project);
  issues.push({
    severity: 'info',
    title: `关卡代码 ${code.length.toLocaleString()} 字符`,
    detail: 'ELM 单元格上限约 50,000 字符，超出请精简',
    tab: 'export',
  });

  for (const w of waveList) {
    if (w.gravestones.enabled && w.gravestones.itemType && !isKnownGridItemCode(w.gravestones.itemType)) {
      issues.push({
        severity: 'info',
        title: `未知障碍物代码：${w.gravestones.itemType}`,
        detail: '不在社区《障碍物代码》列表中，游戏里可能不显示',
        tab: 'waves',
      });
      break;
    }
  }

  for (const w of waveList) {
    if (w.forcedCondition && !conditionName(w.forcedCondition)) {
      issues.push({
        severity: 'info',
        title: `未知僵尸状态：${w.forcedCondition}`,
        detail: '不在状态代码表中；拼错会导致该波僵尸没有效果',
        tab: 'waves',
      });
      break;
    }
    if (w.events.some((e) => !e.objclass)) {
      issues.push({
        severity: 'error',
        title: '波次事件缺少 objclass',
        detail: '每个事件动作必须有 objclass，否则关卡无法解析',
        tab: 'waves',
      });
      break;
    }
  }

  for (const w of waveList) {
    if (w.gravestones.enabled && w.gravestones.columnStart > w.gravestones.columnEnd) {
      issues.push({
        severity: 'warning',
        title: '墓碑波次的列范围反了',
        detail: `第 ${waveList.indexOf(w) + 1} 波：起始列大于结束列`,
        tab: 'waves',
      });
      break;
    }
  }

  if (waveList.some((w) => w.zombies.length > 60)) {
    issues.push({
      severity: 'info',
      title: '单波僵尸数量很多',
      detail: '超过 60 只可能导致卡顿或掉帧',
      tab: 'waves',
    });
  }

  if (project.objectives.enabled && project.objectives.challenges.length === 0) {
    issues.push({
      severity: 'warning',
      title: '启用了目标模块但没有挑战',
      detail: 'StarChallengeModuleProperties 的空 Challenges 可能让关卡不显示目标',
      tab: 'advanced',
    });
  }

  if (project.seedBank.selectionMethod === 'preset' && project.seedBank.presetPlants.length === 0) {
    issues.push({
      severity: 'warning',
      title: '选择方式为「固定预设」但预设植物为空',
      detail: '游戏会没有卡槽可选，请添加植物或改回 chooser',
      tab: 'seedbank',
    });
  }
  if (project.seedBank.selectionMethod === 'include' && project.seedBank.includeList.length === 0) {
    issues.push({
      severity: 'warning',
      title: '选择方式为「白名单」但白名单为空',
      detail: '这通常会让种子包为空，请添加植物',
      tab: 'seedbank',
    });
  }

  // ---------------------------------------------------------------- conveyor
  const cv = project.seedBank.conveyor;
  if (cv.enabled) {
    if (cv.plants.length === 0) {
      issues.push({
        severity: 'warning',
        title: '传送带已启用但没有植物',
        detail: '游戏会掉落空包，请在「卡槽与植物 → 传送带植物」里添加',
        tab: 'seedbank',
      });
    }
    if (cv.speedConditions.length === 0) {
      issues.push({
        severity: 'warning',
        title: '传送带没有速度条件',
        detail: '至少需要一条 SpeedConditions（速度 + 最大包数）',
        tab: 'seedbank',
      });
    }
    const dupes = cv.plants.filter((p, i) => cv.plants.findIndex((x) => x.type === p.type) !== i);
    if (dupes.length > 0) {
      issues.push({
        severity: 'info',
        title: '传送带里有重复植物',
        detail: [...new Set(dupes.map((p) => p.type))].join(', '),
        tab: 'seedbank',
      });
    }
    let reported = 0;
    for (const plant of cv.plants) {
      if (reported >= 5) break;
      if (!plant.type.trim()) {
        issues.push({ severity: 'error', title: '传送带植物代号为空', detail: '删除该行或填入代号', tab: 'seedbank' });
        reported += 1;
        continue;
      }
      if (plant.minCount !== null && plant.maxCount !== null && plant.minCount > plant.maxCount) {
        issues.push({
          severity: 'warning',
          title: `传送带植物 ${plant.type}：最小数量大于最大数量`,
          detail: `MinCount ${plant.minCount} > MaxCount ${plant.maxCount}，可能永不掉落`,
          tab: 'seedbank',
        });
        reported += 1;
      }
      if (plant.weight !== null && plant.weight <= 0) {
        issues.push({
          severity: 'warning',
          title: `传送带植物 ${plant.type}：权重为 ${plant.weight}`,
          detail: '权重 ≤ 0 会让该植物几乎不出现，留空即用默认值 1',
          tab: 'seedbank',
        });
        reported += 1;
      }
      if (
        plant.minWeightFactor !== null &&
        plant.maxWeightFactor !== null &&
        plant.minWeightFactor > plant.maxWeightFactor
      ) {
        issues.push({
          severity: 'warning',
          title: `传送带植物 ${plant.type}：最小权重系数大于最大系数`,
          detail: '这两个系数是针对“到达数量上限后”的权重比例',
          tab: 'seedbank',
        });
        reported += 1;
      }
    }
    const speeds = cv.speedConditions.filter((c) => c.speed !== null && c.speed <= 0);
    if (speeds.length > 0) {
      issues.push({
        severity: 'warning',
        title: '传送带速度 ≤ 0',
        detail: '速度必须大于 0，否则传送带不动',
        tab: 'seedbank',
      });
    }
    const negativeDelay = cv.dropDelayConditions.filter((c) => c.delay !== null && c.delay < 0);
    if (negativeDelay.length > 0) {
      issues.push({
        severity: 'warning',
        title: '掉落延迟为负数',
        detail: 'Delay 必须 ≥ 0',
        tab: 'seedbank',
      });
    }
  }

  if (project.level.scoring.enabled) {
    const hasScore = project.objectives.challenges.some(
      (c) => typeof c === 'object' && c !== null && String((c as Record<string, unknown>).objclass ?? '').includes('TargetScore'),
    );
    if (!hasScore) {
      issues.push({
        severity: 'info',
        title: '开启了计分模块但没有「达到分数」目标',
        detail: '计分通常配合 StarChallengeTargetScoreProps 使用',
        tab: 'advanced',
      });
    }
  }

  if (project.meta.nameZh && !project.meta.nameEn) {
    issues.push({
      severity: 'info',
      title: '只填了中文关卡名',
      detail: 'NameMultiLanguage 缺 en，海外分发时建议补英文名',
      tab: 'level',
    });
  }

  if (project.level.minigames.notOKCorral && !project.level.minigames.notOKCorralBeginString) {
    issues.push({
      severity: 'info',
      title: 'Not OK Corral 没有开场提示语',
      detail: '会使用默认值 "Plant the plant to begin"',
      tab: 'level',
    });
  }

  if (project.extraObjects.length > 0) {
    issues.push({
      severity: 'info',
      title: `保留了 ${project.extraObjects.length} 个未建模对象`,
      detail: '这些对象会原样导出；可在「高级模块」中编辑或删除',
      tab: 'advanced',
    });
  }

  const total = waveList.reduce((a, w) => a + waveCost(w), 0);
  issues.push({
    severity: 'info',
    title: `总计 ${waveList.length} 波 · ${waveList.reduce((a, w) => a + w.zombies.length, 0)} 只僵尸 · ${Math.round(total * 100) / 100} 点数`,
    tab: 'overview' as never,
  });

  return issues;
}

export function summarize(issues: Issue[]): { errors: number; warnings: number; infos: number } {
  return issues.reduce(
    (acc, i) => {
      if (i.severity === 'error') acc.errors += 1;
      else if (i.severity === 'warning') acc.warnings += 1;
      else acc.infos += 1;
      return acc;
    },
    { errors: 0, warnings: 0, infos: 0 },
  );
}
