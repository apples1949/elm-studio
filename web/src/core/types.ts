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

/** A raw JSON object (level definition entry). */
export type Json = Record<string, unknown>;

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
  /** Grid item codename, e.g. `gravestone_egypt`. */
  itemType: string;
}

/** One extra wave action (sandstorm, tide, gravestones, conveyor change, ...). */
export interface WaveEvent {
  id: string;
  /** Template kind, e.g. `Storm` / `Tidal`; also used in the alias. */
  kind: string;
  objclass: string;
  objdata: Json;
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
  /** Per-difficulty plant food array written as `DynamicPlantfood`. */
  dynamicPlantfood: number[];
  /** Extra wave actions beyond the zombie spawn itself. */
  events: WaveEvent[];
  /** `ForcedCondition.Condition` applied to spawned zombies (e.g. `shrunken`). */
  forcedCondition: string;
  /** `NotificationEvents` (music / sound codes) triggered with this wave. */
  notificationEvents: string[];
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
  conveyor: ConveyorSettings;
}

export interface ConveyorPlant {
  id: string;
  type: string;
  /** Plant level (null = engine default, -1 = follow player level). */
  level: number | null;
  /** Relative drop weight (empty = engine default). */
  weight: number | null;
  /** Minimum simultaneously present packets. */
  minCount: number | null;
  /** Maximum simultaneously present packets. */
  maxCount: number | null;
  /** Weight factor once `minCount`/`maxCount` is reached. */
  minWeightFactor: number | null;
  maxWeightFactor: number | null;
  /** Cooldown override once `maxCount` is reached, in seconds. */
  maxCountCooldownSeconds: number | null;
  /** Total packets this plant may ever deliver. */
  maxDelivered: number | null;
  forceBoosted: boolean;
}

/** One `SpeedConditions` entry: belt speed and the packet cap it applies to. */
export interface ConveyorSpeedCondition {
  id: string;
  speed: number | null;
  maxPackets: number | null;
}

/** One `DropDelayConditions` entry: delay before the next packet is dropped. */
export interface ConveyorDropDelay {
  id: string;
  delay: number | null;
  maxPackets: number | null;
}

export interface ConveyorSettings {
  enabled: boolean;
  /** `ManualPacketSpawning`: the player taps to release packets. */
  manualPacketSpawning: boolean;
  /** Ordered `SpeedConditions` (first match wins in game). */
  speedConditions: ConveyorSpeedCondition[];
  /** Ordered `DropDelayConditions`. */
  dropDelayConditions: ConveyorDropDelay[];
  /** Plants on the belt, in order. */
  plants: ConveyorPlant[];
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
  /* ---- level definition extras (ELM "Advanced Settings") ---- */
  firstIntroNarrative: string;
  repeatIntroNarrative: string;
  firstOutroNarrative: string;
  repeatOutroNarrative: string;
  forceNextLevel: string;
  suppressAwardScreen: boolean;
  disableSaveGame: boolean;
  suppressPlantfoodPurchase: boolean;
  disablePlantBoosts: boolean;
  suppressSunSpawn: boolean;
  levelPowerupSet: string;
  /** Plant cooldown multiplier (0 disables the module). */
  cooldownMultiplier: number | null;
  /** Homeworld excluded from the cooldown override. */
  cooldownHomeworldExclude: string;
  /** LevelDifficultyScalingModuleProperties.DifficultyRulesType. */
  difficultyRulesType: string;
  /** `GameOverDialogShowBrain` — show the zombie-brain game over dialog. */
  gameOverDialogShowBrain: boolean;
  /* ---- keys observed in real vanilla levels (see docs/level-keys.md) ---- */
  victoryModule: string;
  lossModule: string;
  levelMutator: string;
  perksDisabledInLevel: string[];
  isLevelOfTheDay: boolean;
  suppressAccountUpgrades: boolean;
  suppressDynamicTutorial: boolean;
  completionAchievement: string;
  isVasebreaker: boolean;
  isDangerRoom: boolean;
  fixedPlantLevel: number | null;
  doMusicChanges: boolean | null;
  showZombieThreatAlerts: boolean | null;
  mainObjective: string;
  draperPromo: string;
  flickPowerupRightEdgeOffset: number | null;
  replayForceToWorldMap: boolean;
  randomLevelSet: string[];
  useTutorialOutro: boolean;
  /** Module RTIDs from an imported level that this editor does not generate. */
  extraModules: string[];
  /** Pirate planks (`PiratePlankProperties.PlankRows`). */
  planks: {
    enabled: boolean;
    rows: number[];
  };
  /** Mine carts (`RailcartProperties`). */
  railcarts: {
    enabled: boolean;
    type: string;
    carts: Railcart[];
    rails: RailTrack[];
  };
  /** `ZombiesAteYourBrainsProperties.ZombieWinPositionX`. */
  zombieWinPositionX: number | null;
  /** Eighties `MusicalJamProperties` mapping. */
  musicalJams: boolean;
  /** LevelScoringModuleProperties (score objectives). */
  scoring: {
    enabled: boolean;
    scoringRulesType: string;
    plantBonusMultiplier: number;
    startingPlantfood: number;
  };
  minigames: {
    boosterama: boolean;
    invisighoul: boolean;
    /** "Replace plants with bowling wallnuts along this column" minigame. */
    bowlingLine: boolean;
    bowlingFoulLine: number | null;
    columnMinigame: boolean;
    /** Not OK Corral (cowboy minigame) begin message. */
    notOKCorral: boolean;
    notOKCorralBeginString: string;
  };
}

/** Objectives live in a StarChallengeModuleProperties module. */
export interface ObjectiveSettings {
  enabled: boolean;
  /** Raw challenge objects, or bare RTID strings such as SaveMowers. */
  challenges: (Json | string)[];
  challengesAlwaysAvailable: boolean;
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
  /**
   * Per-difficulty auto-wave tables (`DynamicZombies`), kept as raw objects:
   * `{ PointIncrementPerWave, StartingPoints, StartingWave, ZombiePool }`.
   */
  dynamicZombies: Json[];
}

export interface WaveSettings {
  flagWaveInterval: number;
  /** Seconds before the first wave (pvsz2.ru always exports this). */
  zombieCountdownFirstWaveSecs: number;
  /** Auto wave point budget (`WaveSpendingPoints` / `...Increment`). */
  waveSpendingPoints: number;
  waveSpendingPointIncrement: number;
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

/** Far Future power tile (`PowerTileProperties.LinkedTiles`). */
export interface PowerTile {
  id: string;
  /** alpha / beta / gamma / delta / epsilon */
  group: string;
  x: number;
  y: number;
  propagationDelay: number;
}

/** Mine cart (`RailcartProperties`). */
export interface Railcart {
  id: string;
  column: number;
  row: number;
}

export interface RailTrack {
  id: string;
  column: number;
  rowStart: number;
  rowEnd: number;
}

export interface InitialSettings {
  plants: GridPlacement[];
  gridItems: GridPlacement[];
  zombies: GridPlacement[];
  powerTiles: PowerTile[];
}

export interface ProjectMeta {
  name: string;
  description: string;
  author: string;
  /** ELM revision the reference data came from. */
  elmVersion: string;
  /** `NameMultiLanguage` — Chinese/English distribution names. */
  nameZh: string;
  nameEn: string;
  /** `WritenBy` in the game format (the misspelling is official). */
  writenBy: string;
  uuid: string;
}

export interface Project {
  /** Schema version of this editor's own format. */
  schema: 2;
  meta: ProjectMeta;
  level: LevelSettings;
  escalation: EscalationSettings;
  waves: WaveSettings;
  waveList: Wave[];
  seedBank: SeedBankSettings;
  initial: InitialSettings;
  objectives: ObjectiveSettings;
  /**
   * Objects the editor does not model itself (imported from an existing level,
   * or authored by hand). They are re-emitted verbatim so opening and saving a
   * real level never drops modules such as vasebreaker, zomboss or events.
   */
  extraObjects: Json[];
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
