/**
 * ELM Studio data model.
 *
 * One `Project` is one PvZ2 level.  It maps 1:1 onto the JSON level definition
 * that the game loads (the same object list ELM (Easy Level Maker) and
 * blazingzephyr/level-editor write), but keeps the authoring data separate from
 * the emitted objects so the editor can offer pickers, cost accounting and
 * validation.
 */

export type Row = 0 | 1 | 2 | 3 | 4;

export interface ZombieSpawn {
  id: string;
  /** Zombie codename, e.g. `mummy_armor1`. */
  type: string;
  /** 0-4, or `null` for "random row". */
  row: Row | null;
  /** Spawn column override (rarely used). */
  column: number | null;
}

export interface GravestoneWave {
  enabled: boolean;
  count: number;
  columnStart: number;
  columnEnd: number;
}

export interface Wave {
  id: string;
  /** Flag (huge) wave: banner, no wave fade, usually a Gargantuar. */
  flag: boolean;
  /** Extra plant food granted on this wave. */
  plantfood: number;
  /** Randomise the row of spawns that were left on "random". */
  randomiseRows: boolean;
  zombies: ZombieSpawn[];
  gravestones: GravestoneWave;
  comment: string;
}

export type SeedSelectionMethod = 'chooser' | 'preset' | 'include' | 'exclude';

export interface SeedBankSettings {
  enabled: boolean;
  selectionMethod: SeedSelectionMethod;
  /** Plants forced into the seed bank ("preset"). */
  presetPlants: string[];
  /** Only these plants may appear ("include"). */
  includeList: string[];
  /** These plants are removed ("exclude"). */
  excludeList: string[];
  /** Conveyor-belt bank instead of a chooser. */
  conveyor: {
    enabled: boolean;
    speed: number;
    maxPackets: number;
    /** Plants on the belt, in order. */
    plants: string[];
  };
}

export type MusicType = 'normal' | 'ultimate' | 'minigame';

export interface LevelSettings {
  name: string;
  description: string;
  /** Music variant written as `MusicType` / `LoadDefaultMusic`. */
  music: MusicType;
  startingSun: number;
  startingPlantfood: number;
  addBonusStartingSun: boolean;
  plantLevel: number;
  zombieLevel: number;
  gridItemLevel: number;
  levelNumber: number | null;
  stageModule: string;
  mower: string;
  intro: string;
  sunDropper: string;
  loot: string;
  firstRewardType: string;
  firstRewardParam: string;
  replayRewardType: string;
  replayRewardParam: string;
  normalPresentTable: string;
  shinyPresentTable: string;
  forceToWorldMap: boolean;
  repeatPlayForceToWorldMap: boolean;
  forceWarpTunnel: boolean;
  disableRestart: boolean;
  gravestones: {
    enabled: boolean;
    count: number;
    columnStart: number;
    columnEnd: number;
  };
  lastStand: {
    enabled: boolean;
    startingSun: number;
    startingPlantfood: number;
  };
  gameFeatures: string[];
  resourceGroups: string[];
  /** Suffix for RTID targets; `CurrentLevel` for most modules. */
  levelJam: string;
}

export interface EscalationSettings {
  enabled: boolean;
  /** How many flag waves the level has. */
  flagCount: number;
  /** Waves between two flags. */
  wavesPerFlag: number;
  startingPoints: number;
  pointIncrementPerWave: number;
  plantfoodToSpawn: number;
  /** Zombie pool written into the escalation module. */
  pool: string[];
}

export interface WaveSettings {
  flagWaveInterval: number;
  minNextWaveHealthPercentage: number;
  maxNextWaveHealthPercentage: number;
  suppressFlagZombie: boolean;
  wavesAlwaysRandomized: boolean;
  /** Manual wave point budget (used by the editor's cost meter). */
  budget: {
    startingPoints: number;
    incrementPerWave: number;
  };
}

export interface GridPlacement {
  id: string;
  type: string;
  x: number;
  y: number;
}

export interface InitialSettings {
  plants: GridPlacement[];
  gridItems: GridPlacement[];
  zombies: GridPlacement[];
}

export interface ProjectMeta {
  name: string;
  description: string;
  author: string;
  /** ELM revision the reference data came from. */
  elmVersion: string;
}

export interface Project {
  /** Schema version of this editor's own format. */
  schema: 1;
  meta: ProjectMeta;
  level: LevelSettings;
  escalation: EscalationSettings;
  waves: WaveSettings;
  waveList: Wave[];
  seedBank: SeedBankSettings;
  initial: InitialSettings;
}

/* ------------------------------------------------------------------ */
/* Reference data (extracted from the ELM workbook by tools/)          */
/* ------------------------------------------------------------------ */

export interface ZombieRef {
  code: string;
  name: string;
  cost: number | null;
  world: string;
}

export interface StageRef {
  name: string;
  label: string;
  objclass: string;
  resourceGroups: string[];
  module: Record<string, unknown>;
}

export interface ReferenceData {
  source: { workbook: string; version: string; sheets: string[] };
  sections: string[];
  zombies: ZombieRef[];
  plants: string[];
  stages: StageRef[];
  mowers: string[];
  presentTables: { normal: string[]; shiny: string[] };
  gameFeatures: string[];
  rewardParams: string[];
  waveModules: { id: string; label: string; objclass?: string }[];
}
