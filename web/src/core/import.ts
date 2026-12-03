import type { Json, Project, Row, Wave, ZombieSpawn } from './types';
import { createConveyorPlant, createProject, createSpawn, createWave, uid } from './defaults';
import { decodeRton, isRton } from './rton';
import { parseWaveEventAlias } from './waveEvents';
import { parseJsonLoose } from './jsonLoose';

export interface ImportResult {
  project: Project;
  warnings: string[];
}

const asObj = (v: unknown): Json => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {});
const asArr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const asNum = (v: unknown, fallback: number): number => {
  if (v === null || v === undefined || v === '') return fallback;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const asBool = (v: unknown, fallback = false): boolean =>
  typeof v === 'boolean' ? v : v === 'true' ? true : v === 'false' ? false : fallback;
const asStr = (v: unknown, fallback = ''): string =>
  typeof v === 'string' ? v : typeof v === 'number' ? String(v) : fallback;

/** `RTID(Name@Group)` / `Name@Group` → `{ name, group }`. */
export function parseRtid(value: string): { name: string; group: string } | null {
  const m = /^(?:RTID\()?\s*([^@()]+?)\s*@\s*([^()]+?)\s*\)?$/.exec(value.trim());
  if (!m) return null;
  return { name: m[1], group: m[2] };
}

/** Backwards-compatible helper: the reference RTID name, or the raw string. */
export function rtidName(value: string): string {
  return parseRtid(value)?.name ?? value;
}

/** Strip the way an ELM cell is copied out of Google Sheets. */
export function cleanLevelCode(input: string): string {
  let text = input.trim();
  if (text.startsWith('=')) text = text.slice(1).trim();
  if (text.startsWith('"') && text.endsWith('"')) text = text.slice(1, -1);
  text = text.replace(/""/g, '"');
  return text.trim();
}

/** Level object classes the editor models itself (everything else is preserved). */
const OWN_CLASSES = new Set<string>([
  'LevelDefinition',
  'SeedBankProperties',
  'ConveyorSeedBankProperties',
  'GravestoneProperties',
  'InitialPlantProperties',
  'InitialGridItemProperties',
  'InitialZombieProperties',
  'LastStandMinigameProperties',
  'LevelEscalationModuleProperties',
  'WaveManagerModuleProperties',
  'WaveManagerProperties',
  'SunDropperProperties',
  'LevelMutatorStartingPlantfoodProps',
  'SpawnZombiesJitteredWaveActionProps',
  'SpawnZombiesWaveActionProps',
  'SpawnGravestonesWaveActionProps',
  'StarChallengeModuleProperties',
  'PlantCooldownModifierProperties',
  'LevelDifficultyScalingModuleProperties',
  'BoosteramaModuleProperties',
  'InvisighoulMinigameProperties',
  'BowlingMinigameProperties',
  'ColumnMinigameProperties',
  'CowboyMinigameProperties',
  'LootOverrideModuleProperties',
  'LevelScoringModuleProperties',
  'PowerTileProperties',
  'PiratePlankProperties',
  'RailcartProperties',
  'ZombiesAteYourBrainsProperties',
  'MusicalJamProperties',
]);

/** Decode RTON/zlib bytes into a JS value, or return null when not binary. */
async function decodeBinary(bytes: Uint8Array): Promise<unknown> {
  if (isRton(bytes)) return decodeRton(bytes).value;

  // zlib-wrapped RTON (some mod packs compress leveldefs).
  if (bytes[0] === 0x78) {
    try {
      const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('deflate'));
      const buffer = await new Response(stream).arrayBuffer();
      const inflated = new Uint8Array(buffer);
      if (isRton(inflated)) return decodeRton(inflated).value;
      const text = new TextDecoder('utf-8').decode(inflated);
      return parseJsonLoose(cleanLevelCode(text));
    } catch {
      throw new Error('文件看起来是压缩数据，但不是可解压的 zlib/RTON');
    }
  }

  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  if (text.trimStart().startsWith('{') || text.trimStart().startsWith('=')) {
    return parseJsonLoose(cleanLevelCode(text));
  }
  const head = Array.from(bytes.slice(0, 8))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');
  throw new Error(`无法识别的文件格式（文件头: ${head}）—— 支持 ELM 关卡代码 JSON 与 PvZ2 RTON`);
}

/** Parse an ELM level code (text) or a PvZ2 .rton/.json file (bytes). */
export async function importLevel(input: string | Uint8Array): Promise<ImportResult> {
  let parsed: unknown;
  if (input instanceof Uint8Array) {
    parsed = await decodeBinary(input);
  } else {
    const text = cleanLevelCode(input);
    try {
      parsed = parseJsonLoose(text);
    } catch (err) {
      throw new Error(`JSON 解析失败 / invalid JSON: ${(err as Error).message}`);
    }
  }
  return importParsed(parsed);
}

export function importParsed(parsed: unknown): ImportResult {
  const warnings: string[] = [];
  const project = createProject('Imported Level');
  project.meta.name = 'Imported Level';

  let objects: Json[] = [];
  if (Array.isArray(parsed)) {
    objects = asArr(parsed).map(asObj);
  } else {
    const root = asObj(parsed);
    objects = asArr(root.objects).map(asObj);
    const comment = asStr(root['#comment']);
    if (comment) project.meta.description = comment;
  }

  // Some RTON level files store the object list under a wrapper key.
  if (objects.length === 0) {
    const root = asObj(parsed);
    for (const key of ['objects', 'level', 'LevelDefinition', 'Data', 'data']) {
      const candidate = root[key];
      if (Array.isArray(candidate) && candidate.length > 0) {
        objects = candidate.map(asObj);
        break;
      }
    }
  }
  if (objects.length === 0) throw new Error('关卡数据中没有 objects 数组 / no objects array found');

  const byClass = new Map<string, Json[]>();
  for (const obj of objects) {
    const cls = asStr(obj.objclass);
    if (!cls) continue;
    const list = byClass.get(cls) ?? [];
    list.push(obj);
    byClass.set(cls, list);
  }
  const first = (cls: string): Json | undefined => byClass.get(cls)?.[0];
  const aliasesOf = (obj: Json): string[] => asArr(obj.aliases).map((a) => asStr(a));

  // ---------------------------------------------------------------- level
  const def = first('LevelDefinition');
  if (!def) throw new Error('缺少 LevelDefinition / no LevelDefinition object');
  const d = asObj(def.objdata);
  const level = project.level;
  level.name = asStr(d.Name, project.meta.name);
  level.description = asStr(d.Description, 'Custom Level');
  const nameMulti = asObj(d.NameMultiLanguage);
  project.meta.nameEn = asStr(nameMulti.en);
  project.meta.nameZh = asStr(nameMulti.zh) || asStr(nameMulti['zh-CN']);
  project.meta.writenBy = asStr(d.WrittenBy) || asStr(d.WritenBy);
  project.meta.uuid = asStr(d.LevelUUID) || asStr(d.UUID);
  level.startingSun = asNum(d.StartingSun, 50);
  level.addBonusStartingSun = asBool(d.AddBonusStartingSun, true);
  level.plantLevel = asNum(d.PlantLevel, 1);
  level.zombieLevel = asNum(d.ZombieLevel, 1);
  level.gridItemLevel = asNum(d.GridItemLevel, 1);
  level.levelNumber = d.LevelNumber === undefined ? null : asNum(d.LevelNumber, 1);
  level.firstRewardType = asStr(d.FirstRewardType);
  level.firstRewardParam = asStr(d.FirstRewardParam);
  level.replayRewardType = asStr(d.ReplayRewardType);
  level.replayRewardParam = asStr(d.ReplayRewardParam);
  level.normalPresentTable = asStr(d.NormalPresentTable);
  level.shinyPresentTable = asStr(d.ShinyPresentTable);
  level.forceToWorldMap = asBool(d.ForceToWorldMap);
  level.repeatPlayForceToWorldMap = asBool(d.RepeatPlayForceToWorldMap);
  level.forceWarpTunnel = asBool(d.ForceWarpTunnel);
  level.disableRestart = asBool(d.DisableRestart);
  level.disableSaveGame = asBool(d.DisableSaveGame);
  level.suppressPlantfoodPurchase = asBool(d.SuppressPlantfoodPurchase);
  level.disablePlantBoosts = asBool(d.DisablePlantBoosts);
  level.suppressSunSpawn = asBool(d.SuppressSunSpawn);
  level.gameOverDialogShowBrain = asBool(d.GameOverDialogShowBrain);
  const rtid = (value: unknown): string => parseRtid(asStr(value))?.name ?? '';
  level.victoryModule = rtid(d.VictoryModule);
  level.lossModule = rtid(d.LossModule);
  level.levelMutator = rtid(d.LevelMutator);
  level.perksDisabledInLevel = asArr(d.PerksDisabledInLevel).map((v) => asStr(v)).filter(Boolean);
  level.isLevelOfTheDay = asBool(d.IsLevelOfTheDay);
  level.suppressAccountUpgrades = asBool(d.SuppressAccountUpgrades);
  level.suppressDynamicTutorial = asBool(d.SuppressDynamicTutorial);
  level.completionAchievement = asStr(d.CompletionAchievement);
  level.isVasebreaker = asBool(d.IsVasebreaker);
  level.isDangerRoom = asBool(d.IsDangerRoom);
  level.fixedPlantLevel = d.FixedPlantLevel === undefined ? null : asNum(d.FixedPlantLevel, 1);
  level.doMusicChanges = d.DoMusicChanges === undefined ? null : asBool(d.DoMusicChanges);
  level.showZombieThreatAlerts =
    d.ShowZombieThreatAlerts === undefined ? null : asBool(d.ShowZombieThreatAlerts);
  level.mainObjective = asStr(d.MainObjective);
  level.draperPromo = asStr(d.DraperPromo);
  level.flickPowerupRightEdgeOffset =
    d.FlickPowerupRightEdgeOffset === undefined ? null : asNum(d.FlickPowerupRightEdgeOffset, 0);
  level.replayForceToWorldMap = asBool(d.ReplayForceToWorldMap);
  level.randomLevelSet = asArr(d.RandomLevelSet).map((v) => asStr(v)).filter(Boolean);
  level.useTutorialOutro = asBool(d.UseTutorialOutro);
  level.suppressAwardScreen = asBool(d.SuppressAwardScreen);
  level.levelPowerupSet = asStr(d.LevelPowerupSet);
  level.forceNextLevel = asStr(d.ForceNextLevel);
  level.firstIntroNarrative = asStr(d.FirstIntroNarrative);
  level.repeatIntroNarrative = asStr(d.RepeatIntroNarrative);
  level.firstOutroNarrative = asStr(d.FirstOutroNarrative);
  level.repeatOutroNarrative = asStr(d.RepeatOutroNarrative);
  level.gameFeatures = asArr(d.GameFeaturesToUnlock).map((v) => asStr(v)).filter(Boolean);
  level.resourceGroups = asArr(d.ResourceGroupNames).map((v) => asStr(v)).filter(Boolean);
  const music = asStr(d.MusicType);
  if (music === 'MiniGame_A') level.music = 'ultimate';
  else if (music === 'MiniGame_B') level.music = 'minigame';
  else level.music = 'normal';

  const loot = parseRtid(asStr(d.Loot));
  if (loot) level.loot = loot.name;

  const stageRtid = parseRtid(asStr(d.StageModule));
  if (stageRtid) level.stageModule = stageRtid.name;
  else warnings.push('LevelDefinition 没有 StageModule，已回退到 ModernStage');

  const OWN_MODULES = new Set([
    'SeedBank', 'Conveyor', 'Gravestones', 'InitialPlants', 'InitialGridItems', 'InitialZombies',
    'LastStand', 'StartingPF', 'NewWaves', 'ChallengeModule', 'Escalation', 'WaveManager',
    'ZombiesDeadWinCon', 'DefaultZombieWinCondition',
  ]);
  const extraModules: string[] = [];
  for (const mod of asArr(d.Modules)) {
    const raw = asStr(mod);
    const rtid = parseRtid(raw);
    if (!rtid) continue;
    if (rtid.group === 'LevelModules') {
      if (/Mowers$/.test(rtid.name)) {
        level.mower = rtid.name;
        continue;
      }
      if (/Intro$/.test(rtid.name)) {
        level.intro = rtid.name;
        continue;
      }
      if (/SunDropper$/.test(rtid.name)) {
        level.sunDropper = rtid.name;
        continue;
      }
      if (/Loot$/.test(rtid.name)) {
        level.loot = rtid.name;
        continue;
      }
    }
    if (!OWN_MODULES.has(rtid.name)) extraModules.push(raw);
  }
  level.extraModules = [...new Set(extraModules)];

  // ---------------------------------------------------------------- seed bank
  const sbObj = first('SeedBankProperties');
  if (sbObj) {
    const b = asObj(sbObj.objdata);
    project.seedBank.enabled = true;
    const method = asStr(b.SelectionMethod, 'chooser');
    project.seedBank.selectionMethod = (
      ['chooser', 'preset', 'include', 'exclude'].includes(method) ? method : 'chooser'
    ) as Project['seedBank']['selectionMethod'];
    project.seedBank.presetPlants = asArr(b.PresetPlantList)
      .map((p) => (typeof p === 'string' ? p : asStr(asObj(p).PlantType)))
      .filter(Boolean);
    // `Level: -1` (follow player level) is preserved by the exporter.
    project.seedBank.includeList = asArr(b.PlantIncludeList).map((p) => asStr(p)).filter(Boolean);
    project.seedBank.excludeList = asArr(b.PlantExcludeList).map((p) => asStr(p)).filter(Boolean);
  } else {
    project.seedBank.enabled = false;
  }

  const cvObj = first('ConveyorSeedBankProperties');
  if (cvObj) {
    const c = asObj(cvObj.objdata);
    project.seedBank.conveyor.enabled = true;
    project.seedBank.enabled = true;
    if (asArr(c.SpeedConditions).length > 0) {
      project.seedBank.conveyor.speedConditions = asArr(c.SpeedConditions).map((raw) => {
      const entry = asObj(raw);
      return {
        id: uid('cs'),
        speed: entry.Speed === undefined ? null : asNum(entry.Speed, 2.5),
        maxPackets: entry.MaxPackets === undefined ? null : asNum(entry.MaxPackets, 8),
      };
    });
    project.seedBank.conveyor.dropDelayConditions = asArr(c.DropDelayConditions).map((raw) => {
      const entry = asObj(raw);
      return {
        id: uid('cd'),
        delay: entry.Delay === undefined ? null : asNum(entry.Delay, 4),
        maxPackets: entry.MaxPackets === undefined ? null : asNum(entry.MaxPackets, 0),
      };
    });
    project.seedBank.conveyor.manualPacketSpawning = asBool(c.ManualPacketSpawning);
    if (project.seedBank.conveyor.speedConditions.length === 0) {
      project.seedBank.conveyor.speedConditions = [{ id: uid('cs'), speed: 2.5, maxPackets: 8 }];
    }
    }
    project.seedBank.conveyor.plants = asArr(c.InitialPlantList).map((p) => {
      const o = asObj(p);
      const plant = createConveyorPlant(asStr(o.PlantType));
      plant.level = o.Level === undefined ? null : asNum(o.Level, -1);
      plant.weight = o.Weight === undefined ? null : asNum(o.Weight, 1);
      plant.minCount = o.MinCount === undefined ? null : asNum(o.MinCount, 0);
      plant.maxCount = o.MaxCount === undefined ? null : asNum(o.MaxCount, 1);
      plant.minWeightFactor = o.MinWeightFactor === undefined ? null : asNum(o.MinWeightFactor, 0);
      plant.maxWeightFactor = o.MaxWeightFactor === undefined ? null : asNum(o.MaxWeightFactor, 0);
      plant.maxCountCooldownSeconds =
        o.MaxCountCooldownSeconds === undefined ? null : asNum(o.MaxCountCooldownSeconds, 0);
      plant.maxDelivered = o.MaxDelivered === undefined ? null : asNum(o.MaxDelivered, 0);
      plant.forceBoosted = asBool(o.ForceBoosted);
      return plant;
    });
  }

  // ------------------------------------------------------------ escalation
  const escObj = first('LevelEscalationModuleProperties');
  if (escObj) {
    const e = asObj(escObj.objdata);
    project.escalation.enabled = true;
    project.escalation.flagCount = asNum(e.FlagCount, 2);
    project.escalation.wavesPerFlag = asNum(e.WavesPerFlag, 4);
    project.escalation.startingPoints = asNum(e.StartingPoints, 0);
    project.escalation.pointIncrementPerWave = asNum(e.PointIncrementPerWave, 0);
    project.escalation.plantfoodToSpawn = asNum(e.PlantfoodToSpawnCount, 0);
    project.escalation.pool = asArr(e.ZombiePool)
      .map((z) => parseRtid(asStr(z)))
      .filter((z): z is { name: string; group: string } => !!z)
      .map((z) => z.name);
  } else {
    project.escalation.enabled = false;
  }

  const newWaves = first('WaveManagerModuleProperties');
  if (newWaves) {
    const data = asObj(newWaves.objdata);
    project.escalation.dynamicZombies = asArr(data.DynamicZombies).map(asObj);
  }

  // ---------------------------------------------------------- wave manager
  const wmObj = first('WaveManagerProperties');
  if (wmObj) {
    const w = asObj(wmObj.objdata);
    project.waves.flagWaveInterval = asNum(w.FlagWaveInterval, 4);
    project.waves.zombieCountdownFirstWaveSecs = asNum(w.ZombieCountdownFirstWaveSecs, 4);
    project.waves.waveSpendingPoints = asNum(w.WaveSpendingPoints, 0);
    project.waves.waveSpendingPointIncrement = asNum(w.WaveSpendingPointIncrement, 0);
    project.waves.suppressFlagZombie = asBool(w.SuppressFlagZombie, asBool(w.SupressFlagZombie));
    project.waves.minNextWaveHealthPercentage = asNum(w.MinNextWaveHealthPercentage, 0.5);
    project.waves.maxNextWaveHealthPercentage = asNum(w.MaxNextWaveHealthPercentage, 1);
    project.waves.wavesAlwaysRandomized = asBool(w.WavesAlwaysRandomized);
    level.levelJam = asStr(w.LevelJam);
    if (asArr(w.Waves).length === 0) warnings.push('WaveManagerProperties 的 Waves 为空，未导入任何波次');
  }

  // ---------------------------------------------------------------- waves
  const waveObjects = [
    ...(byClass.get('SpawnZombiesJitteredWaveActionProps') ?? []),
    ...(byClass.get('SpawnZombiesWaveActionProps') ?? []),
  ];
  const parsedWaves = new Map<number, Wave>();
  const graveWaves = new Map<number, Json>();
  // Gravestone actions live in their own object class; collect them by alias.
  for (const obj of objects) {
    for (const alias of aliasesOf(obj)) {
      const graveMatch = /^Wave(\d+)(?:Graves|GravestoneEvent\d+)$/.exec(alias);
      if (!graveMatch) continue;
      graveWaves.set(Number(graveMatch[1]), asObj(obj.objdata));
      break;
    }
  }

  // Wave event actions (storm / tide / conveyor / ...) attach to their wave by alias.
  const eventsByWave = new Map<number, { kind: string; objclass: string; objdata: Json }[]>();
  for (const obj of objects) {
    const aliases = aliasesOf(obj);
    for (const alias of aliases) {
      const parsedAlias = parseWaveEventAlias(alias);
      if (!parsedAlias) continue;
      const list = eventsByWave.get(parsedAlias.wave) ?? [];
      list.push({
        kind: parsedAlias.kind,
        objclass: asStr(obj.objclass),
        objdata: asObj(obj.objdata),
      });
      eventsByWave.set(parsedAlias.wave, list);
      break;
    }
  }
  for (const obj of waveObjects) {
    const alias = aliasesOf(obj).find((a) => /^Wave(\d+)/.test(a));
    if (!alias) continue;
    const idx = Number(/^Wave(\d+)/.exec(alias)?.[1] ?? 0);
    if (idx <= 0) continue;
    const data = asObj(obj.objdata);
    const zombies: ZombieSpawn[] = asArr(data.Zombies).map((zRaw) => {
      const z = asObj(zRaw);
      const type = rtidName(asStr(z.Type));
      const row =
        z.Row === undefined || z.Row === null
          ? null
          : (Math.max(0, Math.min(4, asNum(z.Row, 0))) as Row);
      return { ...createSpawn(type), row };
    });
    const wave = createWave(idx - 1);
    wave.id = uid('w');
    wave.zombies = zombies;
    wave.plantfood = asNum(data.AdditionalPlantfood, 0);
    wave.dynamicPlantfood = asArr(data.DynamicPlantfood).map((v) => asNum(v, 0));
    const forced = asObj(data.ForcedCondition);
    wave.forcedCondition = asStr(forced.Condition);
    wave.notificationEvents = asArr(data.NotificationEvents).map((v) => asStr(v)).filter(Boolean);
    parsedWaves.set(idx, wave);
  }
  if (parsedWaves.size > 0) {
    const maxIdx = Math.max(...parsedWaves.keys());
    const list: Wave[] = [];
    for (let i = 1; i <= maxIdx; i += 1) {
      const w = parsedWaves.get(i) ?? createWave(i - 1);
      w.flag = project.waves.flagWaveInterval > 0 && i % project.waves.flagWaveInterval === 0;
      const events = eventsByWave.get(i) ?? [];
      if (events.length > 0) {
        w.events = events.map((event) => ({
          id: uid('ev'),
          kind: event.kind,
          objclass: event.objclass,
          objdata: event.objdata,
        }));
      }
      const g = graveWaves.get(i);
      if (g) {
        const pool = asArr(g.GravestonePool).map(asObj)[0];
        w.gravestones = {
          enabled: true,
          count: asNum(pool?.Count, 3),
          columnStart: 3,
          columnEnd: 6,
          itemType: rtidName(asStr(pool?.Type)) || 'gravestone',
        };
      }
      list.push(w);
    }
    project.waveList = list;
  } else {
    warnings.push('没有找到任何 Wave 对象，波次列表保持默认');
  }

  // -------------------------------------------------------------- modules
  const graves = first('GravestoneProperties');
  if (graves) {
    const g = asObj(graves.objdata);
    level.gravestones = {
      enabled: true,
      count: asNum(g.GravestoneCount, 6),
      columnStart: asNum(g.SpawnColumnStart, 3),
      columnEnd: asNum(g.SpawnColumnEnd, 6),
    };
  }

  const placements = (obj: Json | undefined, key: string) =>
    asArr(asObj(obj?.objdata)[key]).map((p) => {
      const o = asObj(p);
      return {
        id: uid('i'),
        type: rtidName(asStr(o.TypeName)),
        x: asNum(o.GridX, 0),
        y: asNum(o.GridY, 0),
      };
    });

  const ip = first('InitialPlantProperties');
  if (ip) project.initial.plants = placements(ip, 'InitialPlantPlacements');
  const ig = first('InitialGridItemProperties');
  if (ig) project.initial.gridItems = placements(ig, 'InitialGridItemPlacements');
  const iz = first('InitialZombieProperties');
  if (iz) project.initial.zombies = placements(iz, 'InitialZombiePlacements');

  const tiles = first('PowerTileProperties');
  if (tiles) {
    project.initial.powerTiles = asArr(asObj(tiles.objdata).LinkedTiles).map((raw) => {
      const tile = asObj(raw);
      const location = asObj(tile.Location);
      return {
        id: uid('pt'),
        group: asStr(tile.Group, 'alpha'),
        x: asNum(location.mX, 0),
        y: asNum(location.mY, 0),
        propagationDelay: asNum(tile.PropagationDelay, 0.25),
      };
    });
  }

  const planks = first('PiratePlankProperties');
  if (planks) {
    project.level.planks = {
      enabled: true,
      rows: asArr(asObj(planks.objdata).PlankRows).map((row) => asNum(row, 0)),
    };
  }

  const rails = first('RailcartProperties');
  if (rails) {
    const data = asObj(rails.objdata);
    project.level.railcarts = {
      enabled: true,
      type: asStr(data.RailcartType, 'railcart_tutorial'),
      carts: asArr(data.Railcarts).map((raw) => {
        const cart = asObj(raw);
        return { id: uid('rc'), column: asNum(cart.Column, 0), row: asNum(cart.Row, 0) };
      }),
      rails: asArr(data.Rails).map((raw) => {
        const track = asObj(raw);
        return {
          id: uid('rt'),
          column: asNum(track.Column, 0),
          rowStart: asNum(track.RowStart, 0),
          rowEnd: asNum(track.RowEnd, 4),
        };
      }),
    };
  }

  const brains = first('ZombiesAteYourBrainsProperties');
  if (brains) {
    const x = asObj(brains.objdata).ZombieWinPositionX;
    project.level.zombieWinPositionX = x === undefined ? null : asNum(x, -80);
  }

  project.level.musicalJams = !!first('MusicalJamProperties');

  const ls = first('LastStandMinigameProperties');
  if (ls) {
    const o = asObj(ls.objdata);
    level.lastStand = {
      enabled: true,
      startingSun: asNum(o.StartingSun, 1000),
      startingPlantfood: asNum(o.StartingPlantfood, 2),
    };
  }

  const pf = first('LevelMutatorStartingPlantfoodProps');
  if (pf) level.startingPlantfood = asNum(asObj(pf.objdata).StartingPlantfoodOverride, 0);

  // ----------------------------------------------------------- objectives
  const challenge = first('StarChallengeModuleProperties');
  if (challenge) {
    const c = asObj(challenge.objdata);
    const groups = asArr(c.Challenges);
    const flat = groups.flatMap((g) => asArr(g));
    project.objectives = {
      enabled: true,
      challenges: flat.filter(
        (c2): c2 is Json | string => typeof c2 === 'string' || (!!c2 && typeof c2 === 'object'),
      ),
      challengesAlwaysAvailable: asBool(c.challengesAlwaysAvailable, true),
    };
  }

  // ------------------------------------------------ advanced level modules
  const cooldown = first('PlantCooldownModifierProperties');
  if (cooldown) {
    const o = asObj(cooldown.objdata);
    level.cooldownMultiplier = asNum(o.CooldownMultiplier, 1);
    level.cooldownHomeworldExclude = asStr(o.HomeworldToExcludeFromOverride);
  }

  const scaling = first('LevelDifficultyScalingModuleProperties');
  if (scaling) {
    level.difficultyRulesType = asStr(asObj(scaling.objdata).DifficultyRulesType);
  }

  const scoring = first('LevelScoringModuleProperties');
  if (scoring) {
    const o = asObj(scoring.objdata);
    level.scoring = {
      enabled: true,
      scoringRulesType: asStr(o.ScoringRulesType, 'Rift'),
      plantBonusMultiplier: asNum(o.PlantBonusMultiplier, 0),
      startingPlantfood: asNum(o.StartingPlantfood, 0),
    };
  }

  level.minigames.boosterama = !!first('BoosteramaModuleProperties');
  level.minigames.invisighoul = !!first('InvisighoulMinigameProperties');
  level.minigames.columnMinigame = !!first('ColumnMinigameProperties');
  const bowling = first('BowlingMinigameProperties');
  if (bowling) {
    level.minigames.bowlingLine = true;
    const o = asObj(bowling.objdata);
    level.minigames.bowlingFoulLine = o.BowlingFoulLine === undefined ? null : asNum(o.BowlingFoulLine, 0);
  }
  const corral = first('CowboyMinigameProperties');
  if (corral) {
    level.minigames.notOKCorral = true;
    level.minigames.notOKCorralBeginString = asStr(asObj(corral.objdata).BeginString);
  }

  // ------------------------------------------- preserve everything else
  project.extraObjects = objects.filter((obj) => {
    const cls = asStr(obj.objclass);
    if (!cls) return false; // empty placeholder objects from ELM
    if (OWN_CLASSES.has(cls)) return false;
    // The stage module is regenerated from the reference data.
    const aliases = aliasesOf(obj);
    if (aliases.includes(level.stageModule)) return false;
    // Wave objects (spawn actions, gravestones, event actions) are rebuilt from the model.
    if (aliases.some((a) => /^Wave\d+/.test(a))) return false;
    return true;
  });
  if (project.extraObjects.length > 0) {
    warnings.push(
      `保留了 ${project.extraObjects.length} 个未建模的对象（会原样导出）：` +
        [...new Set(project.extraObjects.map((o) => asStr(o.objclass)))].slice(0, 6).join(', '),
    );
  }

  project.meta.name = level.name;
  project.meta.description = level.description;
  return { project, warnings };
}
