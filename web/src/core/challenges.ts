import type { Json } from './types';

/**
 * Objective challenge templates.
 *
 * Object classes and `objdata` keys were verified against pvsz2.ru's editor
 * export (see docs/research/online-editors.md §3.4).  `SaveMowers` is special:
 * it is a bare module reference, not an object.
 */
export interface ChallengeTemplate {
  id: string;
  group: string;
  label: string;
  hint: string;
  make: () => Json | string;
}

import { gridItems } from './libraries';

/** Grid item codes usable by `DestroyGridItemsChallengeProps.GridItemType`. */
export const GRID_ITEM_TYPES: string[] = gridItems.length
  ? gridItems.map((item) => item.code)
  : ['gravestone', 'gravestone_dark', 'gravestone_arena', 'surfboard', 'iceblock'];

export const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  {
    id: 'sunused',
    group: '星级挑战',
    label: '阳光上限 (SunUsed)',
    hint: '本关最多花费 N 阳光',
    make: () => ({
      aliases: ['SunUsed'],
      objclass: 'StarChallengeSunUsedProps',
      objdata: { MaximumSun: 2000 },
    }),
  },
  {
    id: 'sunproduced',
    group: '星级挑战',
    label: '产出阳光 (SunProduced)',
    hint: '至少产出 N 阳光',
    make: () => ({
      aliases: ['SunProduced'],
      objclass: 'StarChallengeSunProducedProps',
      objdata: { TargetSun: 2000 },
    }),
  },
  {
    id: 'sunholdout',
    group: '星级挑战',
    label: '不花阳光 (SunHoldout)',
    hint: 'N 秒内不花任何阳光',
    make: () => ({
      aliases: ['SunHoldout'],
      objclass: 'StarChallengeSpendSunHoldoutProps',
      objdata: { HoldoutSeconds: 30 },
    }),
  },
  {
    id: 'killzombies',
    group: '星级挑战',
    label: '限时击杀 (KillZombies)',
    hint: 'N 秒内击杀 M 只僵尸',
    make: () => ({
      aliases: ['KillZombies'],
      objclass: 'StarChallengeKillZombiesInTimeProps',
      objdata: { ZombiesToKill: 20, Time: 30 },
    }),
  },
  {
    id: 'plantslost',
    group: '星级挑战',
    label: '植物损失 (PlantsLost)',
    hint: '最多损失 N 株植物',
    make: () => ({
      aliases: ['PlantsLost'],
      objclass: 'StarChallengePlantsLostProps',
      objdata: { MaximumPlantsLost: 3 },
    }),
  },
  {
    id: 'simultaneous',
    group: '星级挑战',
    label: '同屏植物 (SimultaneousPlants)',
    hint: '同屏植物不超过 N 株',
    make: () => ({
      aliases: ['SimultaneousPlants'],
      objclass: 'StarChallengeSimultaneousPlantsProps',
      objdata: { MaximumPlants: 12 },
    }),
  },
  {
    id: 'score',
    group: '星级挑战',
    label: '达到分数 (ReachTheScore)',
    hint: '需要同时开启计分模块',
    make: () => ({
      aliases: ['ReachTheScore'],
      objclass: 'StarChallengeTargetScoreProps',
      objdata: {
        TargetScore: 5000,
        Description: '达到 5000 分',
        DescriptionFailure: '分数不足',
        DescriptiveName: 'Score',
      },
    }),
  },
  {
    id: 'zombiedistance',
    group: '星级挑战',
    label: '僵尸最远距离 (ZombieDistance)',
    hint: '僵尸推进不得超过 N',
    make: () => ({
      aliases: ['ZombieDistance'],
      objclass: 'StarChallengeZombieDistanceProps',
      objdata: { TargetDistance: 3 },
    }),
  },
  {
    id: 'fullrow',
    group: '星级挑战',
    label: '填满一行 (PlantFullRow)',
    hint: '在一行中种下 N 株植物',
    make: () => ({
      aliases: ['PlantFullRow'],
      objclass: 'PlantFullRowChallengeProps',
      objdata: { NumPlantsInRowNeeded: 5 },
    }),
  },
  {
    id: 'destroygi',
    group: '星级挑战',
    label: '摧毁场景物 (DestroyGridItems)',
    hint: 'GridItemType 用《障碍物代码》里的代号，例如 gravestone / surfboard',
    make: () => ({
      aliases: ['DestroyGridItems'],
      objclass: 'DestroyGridItemsChallengeProps',
      objdata: {
        GridItemType: 'gravestone',
        GridItemsToDestroy: 5,
        ChallengeDescription: '摧毁墓碑',
      },
    }),
  },
  {
    id: 'savemowers',
    group: '星级挑战',
    label: '保住小推车 (SaveMowers)',
    hint: '小推车不能被使用（StarChallengeSaveMowersProps）',
    make: () => ({
      aliases: ['SaveMowers'],
      objclass: 'StarChallengeSaveMowersProps',
      objdata: {},
    }),
  },
  {
    id: 'beathelevel',
    group: '星级挑战',
    label: '通关挑战 (BeatTheLevel)',
    hint: '自定义目标文案与显示名',
    make: () => ({
      aliases: ['BeatTheLevel'],
      objclass: 'StarChallengeBeatTheLevelProps',
      objdata: { Description: '完成本关', DescriptiveName: '通关' },
    }),
  },
  {
    id: 'killtype',
    group: '通用挑战',
    label: '击杀指定僵尸 (DefeatZombiesOfType)',
    hint: '白名单 / 黑名单',
    make: () => ({
      aliases: ['KillZombiesOfType'],
      objclass: 'DefeatZombiesOfTypeChallengeProps',
      objdata: {
        TypesToKill: { ListType: 'whitelist', List: ['tutorial'] },
        Description: '击败 10 只指定僵尸',
        NumZombiesToKill: 10,
      },
    }),
  },
  {
    id: 'conditions',
    group: '通用挑战',
    label: '施加僵尸条件 (ApplyZombieConditions)',
    hint: '冰冻/减速/魅惑等',
    make: () => ({
      aliases: ['ApplyZombieConditions'],
      objclass: 'ApplyZombieConditionsChallengeProps',
      objdata: {
        IncludeBurnedToAsh: false,
        IncludeElectrified: false,
        ConditionToInflict: ['chilled'],
        NumZombieConditionsToApply: 10,
      },
    }),
  },
  {
    id: 'protect',
    group: '通用挑战',
    label: '保护植物 (ProtectThePlant)',
    hint: '植物被吃掉即失败',
    make: () => ({
      aliases: ['ProtectThePlant'],
      objclass: 'ProtectThePlantChallengeProperties',
      objdata: {
        Plants: [{ GridX: 3, GridY: 2, PlantType: 'sunflower', Level: -1 }],
        MustProtectCount: 1,
      },
    }),
  },
  {
    id: 'mold',
    group: '通用挑战',
    label: '霉菌殖民地 (MoldColony)',
    hint: '需要配合 Mold 网格地图对象',
    make: () => ({
      aliases: ['MoldColonies'],
      objclass: 'MoldColonyChallengeProps',
      objdata: { Locations: 'RTID(Mold@CurrentLevel)' },
    }),
  },
  {
    id: 'sunbomb',
    group: '小游戏',
    label: '阳光炸弹 (SunBomb)',
    hint: '植物的阳光爆炸',
    make: () => ({
      aliases: ['SunBombs'],
      objclass: 'SunBombChallengeProperties',
      objdata: {
        PlantExplosionRadius: 25,
        PlantExplosionDamage: 1000,
        ZombieExplosionRadius: 80,
        ZombieExplosionDamage: 500,
      },
    }),
  },
  {
    id: 'custom',
    group: '其他',
    label: '自定义空对象',
    hint: '自由编辑 JSON',
    make: () => ({ objclass: 'CustomChallengeProperties', objdata: {} }),
  },
];

export function challengeGroups(): { group: string; items: ChallengeTemplate[] }[] {
  const map = new Map<string, ChallengeTemplate[]>();
  for (const template of CHALLENGE_TEMPLATES) {
    const list = map.get(template.group) ?? [];
    list.push(template);
    map.set(template.group, list);
  }
  return [...map.entries()].map(([group, items]) => ({ group, items }));
}
