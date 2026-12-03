import type { Project, Wave } from './types';
import { stage as stageRef, zombieCost } from './reference';
import { waveEventAlias } from './waveEvents';

import { APP_VERSION } from './version';

export { APP_VERSION };
const RTID = (name: string, group: string) => `RTID(${name}@${group})`;

type Json = Record<string, unknown>;

function cloneJson<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

function asAliasList(obj: Json): string[] {
  const aliases = obj.aliases;
  if (!Array.isArray(aliases)) return [];
  return aliases.filter((a): a is string => typeof a === 'string');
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
    // `Level: -1` means "follow the player's plant level".
    PresetPlantList: sb.presetPlants.map((p) => ({ Level: -1, PlantType: p })),
    // The include list only matters for the chooser; keep keys stable like ELM.
    PlantIncludeList: sb.includeList,
    PlantExcludeList: sb.excludeList,
    SelectionMethod: sb.selectionMethod,
  };
  return { aliases: ['SeedBank'], objclass: 'SeedBankProperties', objdata };
}

function conveyorModule(project: Project): Json | null {
  const cv = project.seedBank.conveyor;
  if (!cv.enabled) return null;

  const objdata: Json = { ManualPacketSpawning: cv.manualPacketSpawning };

  if (cv.speedConditions.length > 0) {
    objdata.SpeedConditions = cv.speedConditions.map((condition) => {
      const entry: Json = {};
      if (condition.speed !== null) entry.Speed = condition.speed;
      if (condition.maxPackets !== null) entry.MaxPackets = condition.maxPackets;
      return entry;
    });
  }

  if (cv.dropDelayConditions.length > 0) {
    objdata.DropDelayConditions = cv.dropDelayConditions.map((condition) => {
      const entry: Json = {};
      if (condition.delay !== null) entry.Delay = condition.delay;
      if (condition.maxPackets !== null) entry.MaxPackets = condition.maxPackets;
      return entry;
    });
  }

  objdata.InitialPlantList = cv.plants.map((p) => {
    const entry: Json = { PlantType: p.type };
    if (p.level !== null) entry.Level = p.level;
    if (p.weight !== null) entry.Weight = p.weight;
    if (p.minCount !== null) entry.MinCount = p.minCount;
    if (p.maxCount !== null) entry.MaxCount = p.maxCount;
    if (p.minWeightFactor !== null) entry.MinWeightFactor = p.minWeightFactor;
    if (p.maxWeightFactor !== null) entry.MaxWeightFactor = p.maxWeightFactor;
    if (p.maxCountCooldownSeconds !== null) entry.MaxCountCooldownSeconds = p.maxCountCooldownSeconds;
    if (p.maxDelivered !== null) entry.MaxDelivered = p.maxDelivered;
    if (p.forceBoosted) entry.ForceBoosted = true;
    return entry;
  });

  return { aliases: ['ConveyorBelt'], objclass: 'ConveyorSeedBankProperties', objdata };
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
    aliases: ['FrozenPlantPlacement'],
    objclass: 'InitialPlantProperties',
    objdata: {
      InitialPlantPlacements: list.map((p) => ({
        GridX: p.x,
        GridY: p.y,
        TypeName: p.type,
        Level: -1,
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
    aliases: ['FrozenZombiePlacement'],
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

function powerTileModule(project: Project): Json | null {
  const tiles = project.initial.powerTiles;
  if (tiles.length === 0) return null;
  return {
    aliases: ['FutureLinkedTileGroups'],
    objclass: 'PowerTileProperties',
    objdata: {
      LinkedTiles: tiles.map((tile) => ({
        Group: tile.group,
        Location: { mX: tile.x, mY: tile.y },
        PropagationDelay: tile.propagationDelay,
      })),
    },
  };
}

function piratePlanksModule(project: Project): Json | null {
  if (!project.level.planks.enabled) return null;
  return {
    aliases: ['PiratePlanks'],
    objclass: 'PiratePlankProperties',
    objdata: { PlankRows: project.level.planks.rows },
  };
}

function railcartModule(project: Project): Json | null {
  const rail = project.level.railcarts;
  if (!rail.enabled) return null;
  return {
    aliases: ['Rails'],
    objclass: 'RailcartProperties',
    objdata: {
      RailcartType: rail.type,
      Railcarts: rail.carts.map((cart) => ({ Column: cart.column, Row: cart.row })),
      Rails: rail.rails.map((track) => ({ Column: track.column, RowStart: track.rowStart, RowEnd: track.rowEnd })),
    },
  };
}

function zombiesAteBrainsModule(project: Project): Json | null {
  const x = project.level.zombieWinPositionX;
  if (x === null) return null;
  return {
    aliases: ['ZA'],
    objclass: 'ZombiesAteYourBrainsProperties',
    objdata: { ZombieWinPositionX: x },
  };
}

function musicalJamsModule(project: Project): Json | null {
  if (!project.level.musicalJams) return null;
  return {
    aliases: ['MusicalJams'],
    objclass: 'MusicalJamProperties',
    objdata: {
      JamsToMusicSwitches: {
        jam_ballad: 'Genre_Eighties_PowerBallad',
        jam_pop: 'Genre_Eighties_SynthPop',
        jam_metal: 'Genre_Eighties_HairMetal',
        jam_punk: 'Genre_Eighties_PostPunk',
        jam_rap: 'Genre_Eighties_Rap',
        jam_8bit: 'Genre_Eighties_8Bit',
      },
      JamsToMusicEnterEvents: {
        jam_ballad: 'Play_Eighties_Genre_Transition_PowerBallad',
        jam_pop: 'Play_Eighties_Genre_Transition_SynthPop',
        jam_metal: 'Play_Eighties_Genre_Transition_HairMetal',
        jam_punk: 'Play_Eighties_Genre_Transition_Punk',
        jam_rap: 'Play_Eighties_Genre_Transition_Rap',
        jam_8bit: 'Play_Eighties_Genre_Transition_8bit',
      },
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
  if (wave.dynamicPlantfood.length > 0) objdata.DynamicPlantfood = wave.dynamicPlantfood;
  if (wave.forcedCondition) objdata.ForcedCondition = { Condition: wave.forcedCondition };
  if (wave.notificationEvents.length > 0) objdata.NotificationEvents = wave.notificationEvents;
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
    aliases: [`Wave${index + 1}GravestoneEvent0`],
    objclass: 'SpawnGravestonesWaveActionProps',
    objdata: {
      GravestonePool: [{ Count: g.count, Type: RTID(g.itemType || 'gravestone', 'GridItemTypes') }],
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
  if (project.seedBank.conveyor.enabled) modules.push(RTID('ConveyorBelt', 'CurrentLevel'));
  if (level.gravestones.enabled) modules.push(RTID('Gravestones', 'CurrentLevel'));
  if (project.initial.plants.length) modules.push(RTID('FrozenPlantPlacement', 'CurrentLevel'));
  if (project.initial.gridItems.length) modules.push(RTID('InitialGridItems', 'CurrentLevel'));
  if (project.initial.zombies.length) modules.push(RTID('FrozenZombiePlacement', 'CurrentLevel'));
  if (project.initial.powerTiles.length) modules.push(RTID('FutureLinkedTileGroups', 'CurrentLevel'));
  if (level.planks.enabled) modules.push(RTID('PiratePlanks', 'CurrentLevel'));
  if (level.railcarts.enabled) modules.push(RTID('Rails', 'CurrentLevel'));
  if (level.zombieWinPositionX !== null) modules.push(RTID('ZA', 'CurrentLevel'));
  if (level.musicalJams) modules.push(RTID('MusicalJams', 'CurrentLevel'));
  if (level.sunDropper) modules.push(RTID(level.sunDropper, 'LevelModules'));
  if (level.lastStand.enabled) modules.push(RTID('LastStand', 'CurrentLevel'));
  if (level.startingPlantfood > 0) modules.push(RTID('StartingPF', 'CurrentLevel'));
  if (project.objectives.enabled && project.objectives.challenges.length > 0) {
    modules.push(RTID('ChallengeModule', 'CurrentLevel'));
  }
  if (level.cooldownMultiplier !== null && level.cooldownMultiplier >= 0) {
    modules.push(RTID('CooldownMultiplier', 'CurrentLevel'));
  }
  if (level.difficultyRulesType) modules.push(RTID('LevelDifficultyScaling', 'CurrentLevel'));
  if (level.minigames.boosterama) modules.push(RTID('Boosterama', 'CurrentLevel'));
  if (level.minigames.invisighoul) modules.push(RTID('InvisiGhoul', 'CurrentLevel'));
  if (level.minigames.bowlingLine) modules.push(RTID('BowlingLine', 'CurrentLevel'));
  if (level.minigames.columnMinigame) modules.push(RTID('ColumnMinigame', 'CurrentLevel'));
  if (level.minigames.notOKCorral) modules.push(RTID('NotOKCorral', 'CurrentLevel'));
  if (level.scoring.enabled) modules.push(RTID('LevelScoring', 'CurrentLevel'));
  if (escalation.enabled) modules.push(RTID('LevelEscalationModule', 'CurrentLevel'));
  modules.push(RTID('ZombiesDeadWinCon', 'LevelModules'));
  modules.push(RTID('DefaultZombieWinCondition', 'LevelModules'));
  if (waveList.length) modules.push(RTID('NewWaves', 'CurrentLevel'));
  // Keep module registrations from an imported level that we do not generate.
  for (const extra of level.extraModules) {
    if (!modules.includes(extra)) modules.push(extra);
  }

  const definition: Json = {
    StartingSun: level.startingSun,
    Description: level.description,
    Name: level.name,
    Loot: RTID(level.loot || 'DefaultLoot', 'LevelModules'),
    StageModule: RTID(level.stageModule, 'LevelModules'),
    ResourceGroupNames: resourceGroups(project),
    Modules: modules,
  };
  if (!level.addBonusStartingSun) definition.AddBonusStartingSun = false;
  const nameZh = project.meta.nameZh || (project.level.name.match(/[\u4e00-\u9fff]/) ? project.level.name : '');
  const nameEn = project.meta.nameEn || (/[\u4e00-\u9fff]/.test(project.level.name) ? '' : project.level.name);
  if (nameZh || nameEn) {
    definition.NameMultiLanguage = {
      ...(nameEn ? { en: nameEn } : {}),
      ...(nameZh ? { zh: nameZh } : {}),
    };
  }
  if (project.meta.writenBy) definition.WrittenBy = project.meta.writenBy;
  else if (project.meta.author) definition.WrittenBy = project.meta.author;
  if (project.meta.uuid) definition.LevelUUID = project.meta.uuid;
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
  if (level.levelPowerupSet) definition.LevelPowerupSet = level.levelPowerupSet;
  if (level.forceNextLevel) definition.ForceNextLevel = level.forceNextLevel;
  if (level.firstIntroNarrative) definition.FirstIntroNarrative = level.firstIntroNarrative;
  if (level.repeatIntroNarrative) definition.ReplayIntroNarrative = level.repeatIntroNarrative;
  if (level.firstOutroNarrative) definition.FirstOutroNarrative = level.firstOutroNarrative;
  if (level.repeatOutroNarrative) definition.ReplayOutroNarrative = level.repeatOutroNarrative;
  if (level.suppressAwardScreen) definition.SuppressAwardScreen = true;
  if (level.disableSaveGame) definition.DisableSaveGame = true;
  if (level.suppressPlantfoodPurchase) definition.SuppressPlantfoodPurchase = true;
  if (level.disablePlantBoosts) definition.DisablePlantBoosts = true;
  if (level.suppressSunSpawn) definition.SuppressSunSpawn = true;
  if (level.gameOverDialogShowBrain) definition.GameOverDialogShowBrain = true;
  if (level.victoryModule) definition.VictoryModule = RTID(level.victoryModule, 'LevelModules');
  if (level.lossModule) definition.LossModule = RTID(level.lossModule, 'LevelModules');
  if (level.levelMutator) definition.LevelMutator = RTID(level.levelMutator, 'CurrentLevel');
  if (level.perksDisabledInLevel.length) definition.PerksDisabledInLevel = level.perksDisabledInLevel;
  if (level.isLevelOfTheDay) definition.IsLevelOfTheDay = true;
  if (level.suppressAccountUpgrades) definition.SuppressAccountUpgrades = true;
  if (level.suppressDynamicTutorial) definition.SuppressDynamicTutorial = true;
  if (level.completionAchievement) definition.CompletionAchievement = level.completionAchievement;
  if (level.isVasebreaker) definition.IsVasebreaker = true;
  if (level.isDangerRoom) definition.IsDangerRoom = true;
  if (level.fixedPlantLevel !== null) definition.FixedPlantLevel = level.fixedPlantLevel;
  if (level.doMusicChanges !== null) definition.DoMusicChanges = level.doMusicChanges;
  if (level.showZombieThreatAlerts !== null) definition.ShowZombieThreatAlerts = level.showZombieThreatAlerts;
  if (level.mainObjective) definition.MainObjective = level.mainObjective;
  if (level.draperPromo) definition.DraperPromo = level.draperPromo;
  if (level.replayForceToWorldMap) definition.ReplayForceToWorldMap = true;
  if (level.randomLevelSet.length) definition.RandomLevelSet = level.randomLevelSet;
  if (level.useTutorialOutro) definition.UseTutorialOutro = true;
  if (level.flickPowerupRightEdgeOffset !== null) {
    definition.FlickPowerupRightEdgeOffset = level.flickPowerupRightEdgeOffset;
  }
  if (level.forceToWorldMap) definition.ForceToWorldMap = true;
  if (level.repeatPlayForceToWorldMap) definition.RepeatPlayForceToWorldMap = true;
  if (level.forceWarpTunnel) definition.ForceWarpTunnel = true;
  if (level.disableRestart) definition.DisableRestart = true;
  if (level.gameFeatures.length) definition.GameFeaturesToUnlock = level.gameFeatures;

  const objects: Json[] = [];
  objects.push({ objclass: 'LevelDefinition', objdata: definition });

  const stage = stageObject(level.stageModule);
  if (stage) objects.push(stage);

  // Every wave is a list of actions: the zombie spawn plus optional
  // gravestones and any number of event actions (storm, tide, ...).
  const waveActions: string[][] = waveList.map((w, i) => {
    const refs = [RTID(`Wave${i + 1}`, 'CurrentLevel')];
    if (w.gravestones.enabled) refs.push(RTID(`Wave${i + 1}GravestoneEvent0`, 'CurrentLevel'));
    w.events.forEach((event, ordinal) => {
      refs.push(RTID(waveEventAlias(i + 1, event, ordinal), 'CurrentLevel'));
    });
    return refs;
  });

  const waveManager: Json = {
    ZombieCountdownFirstWaveSecs: waves.zombieCountdownFirstWaveSecs,
    FlagWaveInterval: waves.flagWaveInterval,
    WaveCount: waveList.length,
    SuppressFlagZombie: waves.suppressFlagZombie,
    Waves: waveActions,
  };
  if (waves.minNextWaveHealthPercentage !== 0.5) {
    waveManager.MinNextWaveHealthPercentage = waves.minNextWaveHealthPercentage;
  }
  if (waves.maxNextWaveHealthPercentage !== 1) {
    waveManager.MaxNextWaveHealthPercentage = waves.maxNextWaveHealthPercentage;
  }
  if (waves.waveSpendingPoints > 0) waveManager.WaveSpendingPoints = waves.waveSpendingPoints;
  if (waves.waveSpendingPointIncrement > 0) {
    waveManager.WaveSpendingPointIncrement = waves.waveSpendingPointIncrement;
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
  const powerTiles = powerTileModule(project);
  if (powerTiles) extras.push(powerTiles);
  const planks = piratePlanksModule(project);
  if (planks) extras.push(planks);
  const railcarts = railcartModule(project);
  if (railcarts) extras.push(railcarts);
  const brains = zombiesAteBrainsModule(project);
  if (brains) extras.push(brains);
  const jams = musicalJamsModule(project);
  if (jams) extras.push(jams);
  const dropper = sunDropperModule(project);
  if (dropper) extras.push(dropper);
  const lastStand = lastStandModule(project);
  if (lastStand) extras.push(lastStand);
  const pf = startingPlantfoodModule(project);
  if (pf) extras.push(pf);

  // Objective challenges (StarChallenge module).
  if (project.objectives.enabled && project.objectives.challenges.length > 0) {
    extras.push({
      aliases: ['ChallengeModule'],
      objclass: 'StarChallengeModuleProperties',
      objdata: {
        Challenges: [project.objectives.challenges.filter((c) => typeof c === 'string' || (c && typeof c === 'object'))],
        ChallengesAlwaysAvailable: project.objectives.challengesAlwaysAvailable,
      },
    });
  }

  // Advanced level modules from the ELM "Advanced Settings" panel.
  if (level.cooldownMultiplier !== null && level.cooldownMultiplier >= 0) {
    const objdata: Json = { CooldownMultiplier: level.cooldownMultiplier };
    if (level.cooldownHomeworldExclude) {
      objdata.HomeworldToExcludeFromOverride = level.cooldownHomeworldExclude;
    }
    extras.push({ aliases: ['CooldownMultiplier'], objclass: 'PlantCooldownModifierProperties', objdata });
  }
  if (level.difficultyRulesType) {
    extras.push({
      aliases: ['LevelDifficultyScaling'],
      objclass: 'LevelDifficultyScalingModuleProperties',
      objdata: { DifficultyRulesType: level.difficultyRulesType },
    });
  }
  if (level.minigames.boosterama) {
    extras.push({ aliases: ['Boosterama'], objclass: 'BoosteramaModuleProperties', objdata: {} });
  }
  if (level.minigames.invisighoul) {
    extras.push({ aliases: ['InvisiGhoul'], objclass: 'InvisighoulMinigameProperties', objdata: {} });
  }
  if (level.minigames.bowlingLine) {
    extras.push({
      aliases: ['BowlingLine'],
      objclass: 'BowlingMinigameProperties',
      objdata: { BowlingFoulLine: level.minigames.bowlingFoulLine ?? 20 },
    });
  }
  if (level.minigames.columnMinigame) {
    extras.push({ aliases: ['ColumnMinigame'], objclass: 'ColumnMinigameProperties', objdata: {} });
  }
  if (level.minigames.notOKCorral) {
    extras.push({
      aliases: ['NotOKCorral'],
      objclass: 'CowboyMinigameProperties',
      objdata: { BeginString: level.minigames.notOKCorralBeginString || 'Plant the plant to begin' },
    });
  }
  if (level.scoring.enabled) {
    extras.push({
      aliases: ['LevelScoring'],
      objclass: 'LevelScoringModuleProperties',
      objdata: {
        PlantBonusMultiplier: level.scoring.plantBonusMultiplier,
        PlantBonuses: [],
        ScoringRulesType: level.scoring.scoringRulesType || 'Rift',
        StartingPlantfood: level.scoring.startingPlantfood,
      },
    });
  }

  if (escalation.enabled) {
    extras.push({
      aliases: ['LevelEscalationModule'],
      objclass: 'LevelEscalationModuleProperties',
      objdata: {
        FlagCount: escalation.flagCount,
        WavesPerFlag: escalation.wavesPerFlag,
        PlantfoodToSpawnCount: escalation.plantfoodToSpawn,
        StartingPoints: escalation.startingPoints,
        PointIncrementPerWave: escalation.pointIncrementPerWave,
        WaveManagerProps: RTID('WaveManagerProps', 'CurrentLevel'),
        ZombiePool: pool.map((z) => RTID(z, 'ZombieTypes')),
      },
    });
  }

  const newWavesData: Json = escalation.enabled
    ? { WaveManagerProps: RTID('WaveManagerProps', 'CurrentLevel') }
    : {};
  if (escalation.dynamicZombies.length > 0) newWavesData.DynamicZombies = escalation.dynamicZombies;
  extras.push({ aliases: ['NewWaves'], objclass: 'WaveManagerModuleProperties', objdata: newWavesData });
  extras.push({ aliases: ['WaveManagerProps'], objclass: 'WaveManagerProperties', objdata: waveManager });
  waveList.forEach((w, i) => {
    extras.push(waveObject(w, i));
    const g = gravestoneWaveObject(w, i);
    if (g) extras.push(g);
    w.events.forEach((event, ordinal) => {
      extras.push({
        aliases: [waveEventAlias(i + 1, event, ordinal)],
        objclass: event.objclass,
        objdata: event.objdata,
      });
    });
  });

  objects.push(...extras);

  // Re-emit objects from an imported level that the editor does not model.
  const usedAliases = new Set<string>();
  for (const obj of objects) for (const a of asAliasList(obj)) usedAliases.add(a);
  for (const obj of project.extraObjects) {
    const aliases = asAliasList(obj);
    if (aliases.some((a) => usedAliases.has(a))) continue;
    objects.push(cloneJson(obj));
    for (const a of aliases) usedAliases.add(a);
  }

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
