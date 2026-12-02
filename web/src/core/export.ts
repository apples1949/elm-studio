import type { Project, Wave } from './types';
import { stage as stageRef, zombieCost } from './reference';

export const APP_VERSION = '1.0.0';
const RTID = (name: string, group: string) => `RTID(${name}@${group})`;

type Json = Record<string, unknown>;

function cloneJson<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

function stageObject(name: string): Json | null {
  const ref = stageRef(name);
  if (!ref) return null;
  return cloneJson(ref.module) as Json;
}

/** All zombie codenames referenced by a project, in first-use order. */
export function zombiePool(project: Project): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const push = (t: string) => {
    if (t && !seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  };
  for (const w of project.waveList) for (const z of w.zombies) push(z.type);
  for (const z of project.initial.zombies) push(z.type);
  if (project.escalation.enabled) for (const t of project.escalation.pool) push(t);
  return out;
}

/** Wave point cost in ELM units (sum of the Codenames cost column). */
export function waveCost(wave: Wave): number {
  let sum = 0;
  for (const z of wave.zombies) sum += zombieCost(z.type);
  return Math.round(sum * 100) / 100;
}

export function projectCost(project: Project): number {
  return Math.round(project.waveList.reduce((a, w) => a + waveCost(w), 0) * 100) / 100;
}

export function zombieCount(project: Project): number {
  return project.waveList.reduce((a, w) => a + w.zombies.length, 0);
}

/** Resource groups the level needs: explicit + stage + gravestone specials. */
function resourceGroups(project: Project): string[] {
  const groups = new Set<string>(project.level.resourceGroups.map((g) => g.trim()).filter(Boolean));
  const stage = stageRef(project.level.stageModule);
  if (stage) for (const g of stage.resourceGroups) groups.add(g);
  if (project.level.gravestones.enabled) {
    groups.add('Tombstone_Dark_Special');
    groups.add('Tombstone_Dark_Effects');
  }
  return [...groups];
}

function seedBankModule(project: Project): Json | null {
  const sb = project.seedBank;
  if (!sb.enabled) return null;
  const objdata: Json = {
    PresetPlantList: sb.presetPlants.map((p) => ({ PlantType: p })),
    // The include list only matters for the chooser; keep keys stable like ELM.
    PlantIncludeList: sb.includeList,
    PlantExcludeList: sb.excludeList,
    SelectionMethod: sb.selectionMethod === 'preset' ? 'chooser' : sb.selectionMethod,
  };
  return { aliases: ['SeedBank'], objclass: 'SeedBankProperties', objdata };
}

function conveyorModule(project: Project): Json | null {
  const cv = project.seedBank.conveyor;
  if (!cv.enabled) return null;
  return {
    aliases: ['Conveyor'],
    objclass: 'ConveyorSeedBankProperties',
    objdata: {
      ManualPacketSpawning: false,
      SpeedConditions: [{ Speed: cv.speed, MaxPackets: cv.maxPackets }],
      InitialPlantList: cv.plants.map((p) => ({ PlantType: p, Weight: 1 })),
    },
  };
}

function gravestoneLevelModule(project: Project): Json | null {
  const g = project.level.gravestones;
  if (!g.enabled) return null;
  return {
    aliases: ['Gravestones'],
    objclass: 'GravestoneProperties',
    objdata: {
      GravestoneCount: g.count,
      SpawnColumnStart: g.columnStart,
      SpawnColumnEnd: g.columnEnd,
    },
  };
}

function initialPlantsModule(project: Project): Json | null {
  const list = project.initial.plants;
  if (list.length === 0) return null;
  return {
    aliases: ['InitialPlants'],
    objclass: 'InitialPlantProperties',
    objdata: {
      InitialPlantPlacements: list.map((p) => ({
        GridX: p.x,
        GridY: p.y,
        TypeName: p.type,
      })),
    },
  };
}

function initialGridItemsModule(project: Project): Json | null {
  const list = project.initial.gridItems;
  if (list.length === 0) return null;
  return {
    aliases: ['InitialGridItems'],
    objclass: 'InitialGridItemProperties',
    objdata: {
      InitialGridItemPlacements: list.map((p) => ({
        GridX: p.x,
        GridY: p.y,
        TypeName: p.type,
      })),
    },
  };
}

function initialZombiesModule(project: Project): Json | null {
  const list = project.initial.zombies;
  if (list.length === 0) return null;
  return {
    aliases: ['InitialZombies'],
    objclass: 'InitialZombieProperties',
    objdata: {
      InitialZombiePlacements: list.map((p) => ({
        GridX: p.x,
        GridY: p.y,
        TypeName: p.type,
      })),
    },
  };
}

function sunDropperModule(project: Project): Json | null {
  if (!project.level.sunDropper) return null;
  if (project.level.sunDropper !== 'CustomSunDropper') return null;
  return {
    aliases: ['CustomSunDropper'],
    objclass: 'SunDropperProperties',
    objdata: {
      InitialSunDropDelay: 2,
      SunCountdownBase: 4,
      SunCountdownIncreasePerSun: 0,
      SunCountdownMax: 4,
      SunCountdownRange: 0,
    },
  };
}

function startingPlantfoodModule(project: Project): Json | null {
  if (project.level.startingPlantfood <= 0) return null;
  return {
    aliases: ['StartingPF'],
    objclass: 'LevelMutatorStartingPlantfoodProps',
    objdata: { StartingPlantfoodOverride: project.level.startingPlantfood },
  };
}

function lastStandModule(project: Project): Json | null {
  if (!project.level.lastStand.enabled) return null;
  return {
    aliases: ['LastStand'],
    objclass: 'LastStandMinigameProperties',
    objdata: {
      StartingSun: project.level.lastStand.startingSun,
      StartingPlantfood: project.level.lastStand.startingPlantfood,
    },
  };
}

function waveObject(wave: Wave, index: number): Json {
  const zombies = wave.zombies.map((z) => {
    const entry: Json = { Type: RTID(z.type, 'ZombieTypes') };
    if (z.row !== null) entry.Row = z.row;
    return entry;
  });
  const objdata: Json = { AdditionalPlantfood: wave.plantfood, Zombies: zombies };
  return {
    aliases: [`Wave${index + 1}`],
    objclass: 'SpawnZombiesJitteredWaveActionProps',
    objdata,
  };
}

function gravestoneWaveObject(wave: Wave, index: number): Json | null {
  const g = wave.gravestones;
  if (!g.enabled) return null;
  return {
    aliases: [`Wave${index + 1}Graves`],
    objclass: 'SpawnGravestonesWaveActionProps',
    objdata: {
      GravestonePool: [{ Count: g.count, Type: RTID('gravestone', 'GridItemTypes') }],
      SpawnPositionsPool: [],
      SpawnEffectAnimID: 'gravestone_rise',
      SpawnSoundID: 'Play_Zomb_Egypt_TombRaiser_Grave_Rise',
      DisplacePlants: false,
      RandomPlacement: true,
      GridClassesToDestroy: [],
    },
  };
}

export interface LevelCode {
  '#comment': string;
  '#zombies': string;
  objects: Json[];
  version: 1;
}

export function buildLevel(project: Project): LevelCode {
  const { level, escalation, waves, waveList } = project;
  const pool = zombiePool(project);

  const modules: string[] = [];
  if (level.mower) modules.push(RTID(level.mower, 'LevelModules'));
  if (level.intro) modules.push(RTID(level.intro, 'LevelModules'));
  if (project.seedBank.enabled) modules.push(RTID('SeedBank', 'CurrentLevel'));
  if (project.seedBank.conveyor.enabled) modules.push(RTID('Conveyor', 'CurrentLevel'));
  if (level.gravestones.enabled) modules.push(RTID('Gravestones', 'CurrentLevel'));
  if (project.initial.plants.length) modules.push(RTID('InitialPlants', 'CurrentLevel'));
  if (project.initial.gridItems.length) modules.push(RTID('InitialGridItems', 'CurrentLevel'));
  if (project.initial.zombies.length) modules.push(RTID('InitialZombies', 'CurrentLevel'));
  if (level.sunDropper) modules.push(RTID(level.sunDropper, 'LevelModules'));
  if (level.lastStand.enabled) modules.push(RTID('LastStand', 'CurrentLevel'));
  if (level.startingPlantfood > 0) modules.push(RTID('StartingPF', 'CurrentLevel'));
  modules.push(RTID('ZombiesDeadWinCon', 'LevelModules'));
  modules.push(RTID('DefaultZombieWinCondition', 'LevelModules'));
  if (waveList.length) modules.push(RTID('NewWaves', 'CurrentLevel'));

  const definition: Json = {
    StartingSun: level.startingSun,
    Description: level.description,
    Name: level.name,
    Loot: RTID(level.loot || 'DefaultLoot', 'LevelModules'),
    StageModule: RTID(level.stageModule, 'LevelModules'),
    ResourceGroupNames: resourceGroups(project),
    Modules: modules,
    AddBonusStartingSun: level.addBonusStartingSun,
  };
  if (level.music === 'ultimate') definition.MusicType = 'MiniGame_A';
  if (level.music === 'minigame') {
    definition.MusicType = 'MiniGame_B';
    definition.LoadDefaultMusic = false;
  }
  if (level.levelNumber !== null) definition.LevelNumber = level.levelNumber;
  if (level.firstRewardType) definition.FirstRewardType = level.firstRewardType;
  if (level.firstRewardParam) definition.FirstRewardParam = level.firstRewardParam;
  if (level.replayRewardType) definition.ReplayRewardType = level.replayRewardType;
  if (level.replayRewardParam) definition.ReplayRewardParam = level.replayRewardParam;
  if (level.normalPresentTable) definition.NormalPresentTable = level.normalPresentTable;
  if (level.shinyPresentTable) definition.ShinyPresentTable = level.shinyPresentTable;
  if (level.plantLevel !== 1) definition.PlantLevel = level.plantLevel;
  if (level.zombieLevel !== 1) definition.ZombieLevel = level.zombieLevel;
  if (level.gridItemLevel !== 1) definition.GridItemLevel = level.gridItemLevel;
  if (level.forceToWorldMap) definition.ForceToWorldMap = true;
  if (level.repeatPlayForceToWorldMap) definition.RepeatPlayForceToWorldMap = true;
  if (level.forceWarpTunnel) definition.ForceWarpTunnel = true;
  if (level.disableRestart) definition.DisableRestart = true;
  if (level.gameFeatures.length) definition.GameFeaturesToUnlock = level.gameFeatures;

  const objects: Json[] = [];
  objects.push({ objclass: 'LevelDefinition', objdata: definition });

  const stage = stageObject(level.stageModule);
  if (stage) objects.push(stage);

  const waveRefs: string[] = [];
  waveList.forEach((w, i) => {
    const refs = [RTID(`Wave${i + 1}`, 'CurrentLevel')];
    if (w.gravestones.enabled) refs.push(RTID(`Wave${i + 1}Graves`, 'CurrentLevel'));
    waveRefs.push(refs.join(', '));
  });

  const waveManager: Json = {
    FlagWaveInterval: waves.flagWaveInterval,
    WaveCount: waveList.length,
    SuppressFlagZombie: waves.suppressFlagZombie,
    Waves: waveList.map((_, i) => [
      RTID(`Wave${i + 1}`, 'CurrentLevel'),
      ...(waveList[i].gravestones.enabled ? [RTID(`Wave${i + 1}Graves`, 'CurrentLevel')] : []),
    ]),
  };
  if (waves.minNextWaveHealthPercentage !== 0.5) {
    waveManager.MinNextWaveHealthPercentage = waves.minNextWaveHealthPercentage;
  }
  if (waves.maxNextWaveHealthPercentage !== 1) {
    waveManager.MaxNextWaveHealthPercentage = waves.maxNextWaveHealthPercentage;
  }
  if (waves.wavesAlwaysRandomized) waveManager.WavesAlwaysRandomized = true;
  if (level.levelJam) waveManager.LevelJam = level.levelJam;

  const extras: Json[] = [];
  const seedBank = seedBankModule(project);
  if (seedBank) extras.push(seedBank);
  const conveyor = conveyorModule(project);
  if (conveyor) extras.push(conveyor);
  const graves = gravestoneLevelModule(project);
  if (graves) extras.push(graves);
  const iPlants = initialPlantsModule(project);
  if (iPlants) extras.push(iPlants);
  const iGrid = initialGridItemsModule(project);
  if (iGrid) extras.push(iGrid);
  const iZombies = initialZombiesModule(project);
  if (iZombies) extras.push(iZombies);
  const dropper = sunDropperModule(project);
  if (dropper) extras.push(dropper);
  const lastStand = lastStandModule(project);
  if (lastStand) extras.push(lastStand);
  const pf = startingPlantfoodModule(project);
  if (pf) extras.push(pf);

  if (escalation.enabled) {
    extras.push({
      aliases: ['Escalation'],
      objclass: 'LevelEscalationModuleProperties',
      objdata: {
        FlagCount: escalation.flagCount,
        WavesPerFlag: escalation.wavesPerFlag,
        PlantfoodToSpawnCount: escalation.plantfoodToSpawn,
        StartingPoints: escalation.startingPoints,
        PointIncrementPerWave: escalation.pointIncrementPerWave,
        WaveManagerProps: RTID('WaveManager', 'CurrentLevel'),
        ZombiePool: pool.map((z) => RTID(z, 'ZombieTypes')),
      },
    });
  }

  extras.push({
    aliases: ['NewWaves'],
    objclass: 'WaveManagerModuleProperties',
    objdata: escalation.enabled ? { WaveManagerProps: RTID('WaveManager', 'CurrentLevel') } : {},
  });
  extras.push({ aliases: ['WaveManager'], objclass: 'WaveManagerProperties', objdata: waveManager });
  waveList.forEach((w, i) => {
    extras.push(waveObject(w, i));
    const g = gravestoneWaveObject(w, i);
    if (g) extras.push(g);
  });

  objects.push(...extras);

  return {
    '#comment': `${project.meta.name} | ELM: ${project.meta.elmVersion} | ELM Studio ${APP_VERSION}`,
    '#zombies': pool.join(', '),
    objects,
    version: 1,
  };
}

export function exportJson(project: Project, pretty = false): string {
  return JSON.stringify(buildLevel(project), null, pretty ? 2 : undefined);
}

/** Format a level code the way ELM presents it: one copyable JSON blob. */
export function exportLevelCode(project: Project): string {
  return exportJson(project, false);
}
