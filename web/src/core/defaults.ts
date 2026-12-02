import type { ConveyorPlant, Project, Wave, ZombieSpawn } from './types';

let counter = 0;

/** Stable-enough unique id for editor entities (no crypto dependency). */
export function uid(prefix = 'id'): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter.toString(36)}`;
}

export function createSpawn(type = 'tutorial'): ZombieSpawn {
  return { id: uid('z'), type, row: null, column: null };
}

export function createConveyorPlant(type = ''): ConveyorPlant {
  return {
    id: uid('cv'),
    type,
    weight: null,
    maxCount: null,
    maxWeightFactor: null,
    maxCountCooldownSeconds: null,
    maxDelivered: null,
    forceBoosted: false,
  };
}

export function createWave(index = 0): Wave {
  const flag = (index + 1) % 4 === 0;
  return {
    id: uid('w'),
    flag,
    plantfood: flag ? 1 : 0,
    randomiseRows: true,
    zombies: [],
    gravestones: { enabled: false, count: 3, columnStart: 5, columnEnd: 7 },
    dynamicPlantfood: [],
    comment: '',
  };
}

/** A ready-to-edit demo: 8 waves of Modern Day zombies with two flag waves. */
function demoWaves(): Wave[] {
  const plan: { flag: boolean; pf: number; zombies: [string, number | null][] }[] = [
    { flag: false, pf: 0, zombies: [['tutorial', null], ['tutorial', null]] },
    { flag: false, pf: 0, zombies: [['tutorial', null], ['tutorial_armor1', null], ['tutorial', null]] },
    { flag: false, pf: 0, zombies: [['tutorial_armor1', null], ['tutorial', null], ['tutorial_armor1', 2]] },
    {
      flag: true,
      pf: 1,
      zombies: [
        ['tutorial_flag', null],
        ['tutorial_armor2', null],
        ['tutorial_armor1', null],
        ['tutorial_armor1', null],
      ],
    },
    { flag: false, pf: 0, zombies: [['tutorial_armor1', null], ['tutorial_armor2', null], ['tutorial', null]] },
    { flag: false, pf: 0, zombies: [['tutorial_armor2', null], ['tutorial_armor2', null], ['tutorial_armor1', null]] },
    { flag: false, pf: 0, zombies: [['tutorial_armor2', null], ['tutorial_armor1', null], ['tutorial_flag', null]] },
    {
      flag: true,
      pf: 2,
      zombies: [
        ['tutorial_gargantuar', null],
        ['tutorial_armor2', null],
        ['tutorial_armor2', null],
        ['tutorial_armor1', null],
        ['tutorial_armor1', null],
      ],
    },
  ];
  return plan.map((entry, index) => {
    const wave = createWave(index);
    wave.flag = entry.flag;
    wave.plantfood = entry.pf;
    wave.zombies = entry.zombies.map(([type, row]) => ({ ...createSpawn(type), row: row as Wave['zombies'][number]['row'] }));
    return wave;
  });
}

export function createProject(name = 'My Level'): Project {
  return {
    schema: 2,
    meta: {
      name,
      description: 'Custom Level',
      author: '',
      elmVersion: 'ELM Ver-10.3 · VNL v11.5',
      nameZh: '',
      nameEn: '',
      writenBy: '',
      uuid: '',
    },
    level: {
      name,
      description: 'Custom Level',
      music: 'normal',
      startingSun: 50,
      startingPlantfood: 0,
      addBonusStartingSun: true,
      plantLevel: 1,
      zombieLevel: 1,
      gridItemLevel: 1,
      levelNumber: null,
      stageModule: 'ModernStage',
      mower: 'ModernMowers',
      intro: 'StandardIntro',
      sunDropper: 'DefaultSunDropper',
      loot: 'DefaultLoot',
      firstRewardType: '',
      firstRewardParam: 'moneybag',
      replayRewardType: '',
      replayRewardParam: '',
      normalPresentTable: 'egypt_normal_01',
      shinyPresentTable: 'egypt_shiny_01',
      forceToWorldMap: false,
      repeatPlayForceToWorldMap: false,
      forceWarpTunnel: false,
      disableRestart: false,
      gravestones: { enabled: false, count: 6, columnStart: 3, columnEnd: 6 },
      lastStand: { enabled: false, startingSun: 1000, startingPlantfood: 2 },
      gameFeatures: [],
      resourceGroups: [],
      levelJam: '',
      firstIntroNarrative: '',
      repeatIntroNarrative: '',
      firstOutroNarrative: '',
      repeatOutroNarrative: '',
      forceNextLevel: '',
      suppressAwardScreen: false,
      disableSaveGame: false,
      suppressPlantfoodPurchase: false,
      disablePlantBoosts: false,
      suppressSunSpawn: false,
      levelPowerupSet: '',
      cooldownMultiplier: null,
      cooldownHomeworldExclude: '',
      difficultyRulesType: '',
      extraModules: [],
      minigames: {
        boosterama: false,
        invisighoul: false,
        bowlingLine: false,
        bowlingFoulLine: null,
        columnMinigame: false,
        notOKCorral: false,
        notOKCorralBeginString: '',
      },
      scoring: {
        enabled: false,
        scoringRulesType: 'Rift',
        plantBonusMultiplier: 0,
        startingPlantfood: 0,
      },
    },
    escalation: {
      enabled: true,
      flagCount: 2,
      wavesPerFlag: 4,
      startingPoints: 0,
      pointIncrementPerWave: 0,
      plantfoodToSpawn: 0,
      pool: [],
      dynamicZombies: [],
    },
    waves: {
      flagWaveInterval: 4,
      zombieCountdownFirstWaveSecs: 4,
      waveSpendingPoints: 0,
      waveSpendingPointIncrement: 0,
      minNextWaveHealthPercentage: 0.5,
      maxNextWaveHealthPercentage: 1,
      suppressFlagZombie: false,
      wavesAlwaysRandomized: false,
      budget: { startingPoints: 0, incrementPerWave: 0 },
    },
    waveList: demoWaves(),
    seedBank: {
      enabled: true,
      selectionMethod: 'chooser',
      presetPlants: [],
      includeList: [],
      excludeList: [],
      conveyor: { enabled: false, speed: 2.5, maxPackets: 8, plants: [] },
    },
    initial: { plants: [], gridItems: [], zombies: [] },
    objectives: { enabled: false, challenges: [], challengesAlwaysAvailable: true },
    extraObjects: [],
  };
}

/** Fill in fields that older saved projects may not have. */
export function migrateProject(input: unknown): Project {
  const base = createProject();
  if (!input || typeof input !== 'object') return base;
  const p = input as Partial<Project> & { seedBank?: Record<string, unknown> };
  const merged: Project = {
    ...base,
    ...p,
    schema: 2,
    meta: { ...base.meta, ...(p.meta ?? {}) },
    level: {
      ...base.level,
      ...(p.level ?? {}),
      gravestones: { ...base.level.gravestones, ...(p.level?.gravestones ?? {}) },
      lastStand: { ...base.level.lastStand, ...(p.level?.lastStand ?? {}) },
      minigames: { ...base.level.minigames, ...(p.level?.minigames ?? {}) },
      scoring: { ...base.level.scoring, ...(p.level?.scoring ?? {}) },
      gameFeatures: p.level?.gameFeatures ?? [],
      resourceGroups: p.level?.resourceGroups ?? [],
    },
    escalation: {
      ...base.escalation,
      ...(p.escalation ?? {}),
      dynamicZombies: p.escalation?.dynamicZombies ?? [],
    },
    waves: {
      ...base.waves,
      ...(p.waves ?? {}),
      budget: { ...base.waves.budget, ...(p.waves?.budget ?? {}) },
    },
    waveList: Array.isArray(p.waveList) && p.waveList.length > 0 ? p.waveList : base.waveList,
    seedBank: {
      ...base.seedBank,
      ...(p.seedBank ?? {}),
      conveyor: { ...base.seedBank.conveyor, ...(p.seedBank?.conveyor ?? {}) },
      presetPlants: p.seedBank?.presetPlants ?? [],
      includeList: p.seedBank?.includeList ?? [],
      excludeList: p.seedBank?.excludeList ?? [],
    },
    initial: {
      plants: p.initial?.plants ?? [],
      gridItems: p.initial?.gridItems ?? [],
      zombies: p.initial?.zombies ?? [],
    },
    objectives: {
      enabled: p.objectives?.enabled ?? false,
      challenges: p.objectives?.challenges ?? [],
      challengesAlwaysAvailable: p.objectives?.challengesAlwaysAvailable ?? true,
    },
    extraObjects: p.extraObjects ?? [],
  };
  const rawPlants = (p.seedBank as { conveyor?: { plants?: unknown[] } } | undefined)?.conveyor?.plants ?? [];
  merged.seedBank.conveyor.plants = rawPlants.map((item) =>
    typeof item === 'string' ? createConveyorPlant(item) : (item as ConveyorPlant),
  );
  merged.waveList = merged.waveList.map((w) => ({
    ...createWave(0),
    ...w,
    zombies: (w.zombies ?? []).map((z) => ({ ...createSpawn(z.type), ...z })),
    dynamicPlantfood: w.dynamicPlantfood ?? [],
    gravestones: { ...createWave(0).gravestones, ...(w.gravestones ?? {}) },
  }));
  return merged;
}
