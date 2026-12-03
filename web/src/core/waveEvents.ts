import { uid } from './defaults';
import type { Json, WaveEvent } from './types';

/**
 * Wave event (action) templates.
 *
 * PvZ2 waves are lists of actions: a wave can spawn zombies *and* trigger a
 * sandstorm, raise the tide, spawn gravestones, ...  The object classes and
 * `objdata` keys below are taken from the community "事件代码" reference
 * (`事件代码.txt`, by 超级电磁炮) and cross-checked against the ELM workbook.
 */
export interface WaveEventTemplate {
  kind: string;
  label: string;
  hint: string;
  objclass: string;
  /** Default objdata; `Zombies` entries are normalised on export. */
  defaultData: () => Json;
}

export const WAVE_EVENT_TEMPLATES: WaveEventTemplate[] = [
  {
    kind: 'Storm',
    label: '沙尘暴 / 暴风雪',
    hint: 'StormZombieSpawnerProps · 按列区间分批刷僵尸',
    objclass: 'StormZombieSpawnerProps',
    defaultData: () => ({
      AdditionalPlantfood: '0',
      ColumnStart: 9,
      ColumnEnd: 9,
      GroupSize: 2,
      TimeBetweenGroups: 1.5,
      Type: 'sandstorm',
      WaveStartMessage: '',
      Zombies: [{ Row: 2, Type: 'RTID(mummy@ZombieTypes)' }],
    }),
  },
  {
    kind: 'RaidingParty',
    label: '海盗登船 (Raiding Party)',
    hint: 'RaidingPartyZombieSpawnerProps · 飞索僵尸荡上甲板',
    objclass: 'RaidingPartyZombieSpawnerProps',
    defaultData: () => ({ GroupSize: 3, SwashbucklerCount: 2, TimeBetweenGroups: 1 }),
  },
  {
    kind: 'ModConveyor',
    label: '修改传送带植物',
    hint: 'ModifyConveyorWaveActionProps · 增删卡槽里的植物',
    objclass: 'ModifyConveyorWaveActionProps',
    defaultData: () => ({
      Add: [
        {
          MaxCount: 2,
          MinCount: 0,
          MaxWeightFactor: 1,
          MinWeightFactor: 0.5,
          Type: 'RTID(sunflower@PlantTypes)',
          Weight: 1,
        },
      ],
      Remove: [{ Type: 'RTID(peashooter@PlantTypes)' }],
    }),
  },
  {
    kind: 'SpiderRain',
    label: '小鬼雨 (Spider Rain)',
    hint: 'SpiderRainZombieSpawnerProps · 小鬼从天上落下',
    objclass: 'SpiderRainZombieSpawnerProps',
    defaultData: () => ({
      ColumnStart: 4,
      ColumnEnd: 8,
      GroupSize: 4,
      SpiderCount: 6,
      SpiderZombieName: 'future_imp',
      TimeBeforeFullSpawn: '',
      TimeBetweenGroups: 1,
      WaveStartMessage: '',
      ZombieFallTime: 1.5,
    }),
  },
  {
    kind: 'Gravestone',
    label: '生成障碍物 (墓碑)',
    hint: 'SpawnGravestonesWaveActionProps · 生成墓碑/其他场景物',
    objclass: 'SpawnGravestonesWaveActionProps',
    defaultData: () => ({
      GravestonePool: [{ Count: 5, Type: 'RTID(gravestone@GridItemTypes)' }],
      SpawnEffectAnimID: '',
      SpawnPositionsPool: [],
      DisplacePlants: false,
      RandomPlacement: true,
      GridClassesToDestroy: [],
      SpawnSoundID: 'Play_Zomb_Egypt_Tomb_Raiser_Grave_Rise',
    }),
  },
  {
    kind: 'GraveSpawn',
    label: '障碍物出僵尸',
    hint: 'SpawnZombiesFromGridItemSpawnerProps · 从墓碑里钻出僵尸',
    objclass: 'SpawnZombiesFromGridItemSpawnerProps',
    defaultData: () => ({
      AdditionalPlantfood: '0',
      GridTypes: ['RTID(gravestone@GridItemTypes)'],
      WaveStartMessage: '',
      ZombieSpawnWaitTime: 0,
      SuppressActionIfNoGridItemsFound: false,
      Zombies: [{ Row: 1, Type: 'RTID(tutorial@ZombieTypes)' }],
    }),
  },
  {
    kind: 'TidalChange',
    label: '涨潮 / 退潮',
    hint: 'TidalChangeWaveActionProps · ChangeType 为 absolute',
    objclass: 'TidalChangeWaveActionProps',
    defaultData: () => ({ TidalChange: { ChangeAmount: 5, ChangeType: 'absolute' } }),
  },
  {
    kind: 'LowTide',
    label: '退潮出僵尸',
    hint: 'BeachStageEventZombieSpawnerProps · 沙滩退潮僵尸',
    objclass: 'BeachStageEventZombieSpawnerProps',
    defaultData: () => ({
      ColumnStart: 0,
      ColumnEnd: 2,
      GroupSize: 3,
      TimeBeforeFullSpawn: 0.5,
      TimeBetweenGroups: 1,
      WaveStartMessage: '',
      ZombieCount: 4,
      ZombieName: 'beach',
    }),
  },
  {
    kind: 'FrostWind',
    label: '冰风 (Frost Wind)',
    hint: 'FrostWindWaveActionProps · 指定行刮冰风',
    objclass: 'FrostWindWaveActionProps',
    defaultData: () => ({
      Winds: [
        { Direction: 'right', Row: 1 },
        { Direction: 'right', Row: 3 },
      ],
    }),
  },
  {
    kind: 'ParachuteRain',
    label: '空降僵尸 (Parachute Rain)',
    hint: 'ParachuteRainZombieSpawnerProps · 失落飞行员空降',
    objclass: 'ParachuteRainZombieSpawnerProps',
    defaultData: () => ({
      ColumnStart: 4,
      ColumnEnd: 8,
      GroupSize: 4,
      SpiderCount: 6,
      SpiderZombieName: 'lostcity_lostpilot',
      TimeBeforeFullSpawn: '1',
      TimeBetweenGroups: 1,
      WaveStartMessage: '',
      ZombieFallTime: 1.5,
    }),
  },
  {
    kind: 'SunDropper',
    label: '阳光掉落',
    hint: 'SunDropperWaveActionProps · 本波额外掉阳光',
    objclass: 'SunDropperWaveActionProps',
    defaultData: () => ({ SunAmountToDrop: 100 }),
  },
  {
    kind: 'DinoTime',
    label: '恐龙事件',
    hint: 'DinoWaveActionProps · 指定恐龙与行',
    objclass: 'DinoWaveActionProps',
    defaultData: () => ({ DinoRow: 2, DinoType: 'raptor', DinoWaveDuration: 2 }),
  },
  {
    kind: 'Portals',
    label: '时空裂缝 (Portals)',
    hint: 'SpawnModernPortalsWaveActionProps · 开传送门',
    objclass: 'SpawnModernPortalsWaveActionProps',
    defaultData: () => ({
      PortalColumn: 8,
      PortalRow: 2,
      PortalType: '',
      SpawnEffectAnimID: '',
      SpawnSoundID: '',
    }),
  },
  {
    kind: 'GroundSpawn',
    label: '僵尸突然出现 (Ground Spawn)',
    hint: 'SpawnZombiesFromGroundSpawnerProps · 从地面钻出',
    objclass: 'SpawnZombiesFromGroundSpawnerProps',
    defaultData: () => ({
      AdditionalPlantfood: '0',
      ColumnStart: 3,
      ColumnEnd: 6,
      WaveStartMessage: '',
      Zombies: [{ Row: 2, Type: 'RTID(tutorial@ZombieTypes)' }],
    }),
  },
  {
    kind: 'HamsterStorm',
    label: '仓鼠球 (Hamster Ball)',
    hint: 'HamsterZombieSpawnerProps · 僵尸坐仓鼠球冲锋',
    objclass: 'HamsterZombieSpawnerProps',
    defaultData: () => ({
      ColumnStart: 9,
      ColumnEnd: 9,
      GroupSize: 1,
      TimeBetweenGroups: 1,
      Zombies: [
        {
          Type: 'RTID(hamster_ball@ZombieTypes)',
          ZombieInsideBallType: 'RTID(tutorial@ZombieTypes)',
          HasPlantfood: true,
          Behavior: 1,
          SpeedBeforeImpact: 0.5,
        },
      ],
    }),
  },
  {
    kind: 'Custom',
    label: '自定义事件对象',
    hint: '任意 objclass / objdata，用于参考表里没有的动作',
    objclass: 'SpawnZombiesJitteredWaveActionProps',
    defaultData: () => ({ AdditionalPlantfood: 0, Zombies: [] }),
  },
];

const byKind = new Map<string, WaveEventTemplate>();
for (const template of WAVE_EVENT_TEMPLATES) byKind.set(template.kind, template);

export function waveEventTemplate(kind: string): WaveEventTemplate | undefined {
  return byKind.get(kind);
}

export function createWaveEvent(kind: string): WaveEvent {
  const template = byKind.get(kind) ?? WAVE_EVENT_TEMPLATES[0];
  return {
    id: uid('ev'),
    kind: template.kind,
    objclass: template.objclass,
    objdata: template.defaultData(),
  };
}

/** Alias for a wave event: `Wave3StormEvent0` (matches the community format). */
export function waveEventAlias(waveIndex: number, event: WaveEvent, ordinal: number): string {
  return `Wave${waveIndex}${event.kind}Event${ordinal}`;
}

const EVENT_ALIAS = /^Wave(\d+)([A-Za-z]+)Event(\d+)$/;

/** Recognise a wave-event alias; returns `{ wave, kind }` or null. */
export function parseWaveEventAlias(alias: string): { wave: number; kind: string } | null {
  const match = EVENT_ALIAS.exec(alias);
  if (!match) return null;
  return { wave: Number(match[1]), kind: match[2] };
}
