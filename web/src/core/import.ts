import type { Project, Row, Wave, ZombieSpawn } from './types';
import { createProject, createSpawn, createWave, uid } from './defaults';

type Json = Record<string, unknown>;

export interface ImportResult {
  project: Project;
  warnings: string[];
}

const asObj = (v: unknown): Json => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {});
const asArr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const asNum = (v: unknown, fallback: number): number => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const asBool = (v: unknown, fallback = false): boolean =>
  typeof v === 'boolean' ? v : v === 'true' ? true : v === 'false' ? false : fallback;
const asStr = (v: unknown, fallback = ''): string =>
  typeof v === 'string' ? v : typeof v === 'number' ? String(v) : fallback;

/** `RTID(Name@Group)` / `Name@Group` → `{ name, group }`. */
function parseRtid(value: string): { name: string; group: string } | null {
  const m = /^(?:RTID\()?\s*([^@()]+?)\s*@\s*([^()]+?)\s*\)?$/.exec(value.trim());
  if (!m) return null;
  return { name: m[1], group: m[2] };
}

/** Strip the way an ELM cell is copied out of Google Sheets. */
export function cleanLevelCode(input: string): string {
  let text = input.trim();
  if (text.startsWith('=')) text = text.slice(1).trim();
  if (text.startsWith('"') && text.endsWith('"')) text = text.slice(1, -1);
  text = text.replace(/""/g, '"');
  return text.trim();
}

export function importLevel(raw: string): ImportResult {
  const text = cleanLevelCode(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new Error(
      `JSON 解析失败 / invalid JSON: ${(err as Error).message}`,
    );
  }

  const warnings: string[] = [];
  const project = createProject('Imported Level');
  project.meta.name = 'Imported Level';

  let objects: Json[] = [];
  if (Array.isArray(parsed)) {
    objects = asArr(parsed).map(asObj);
  } else {
    const root = asObj(parsed);
    objects = asArr(root.objects).map(asObj);
    if (objects.length === 0 && Array.isArray(root.LevelDefinition)) {
      throw new Error('这不是 ELM 关卡代码 / not an ELM level code');
    }
    const meta = asObj(root);
    if (typeof meta['#zombies'] === 'string') project.meta.elmVersion = project.meta.elmVersion;
    const comment = asStr(meta['#comment']);
    if (comment) project.meta.description = comment;
  }
  if (objects.length === 0) throw new Error('关卡代码中没有 objects 数组 / no objects array found');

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

  for (const mod of asArr(d.Modules)) {
    const rtid = parseRtid(asStr(mod));
    if (!rtid) continue;
    if (rtid.group === 'LevelModules') {
      if (/Mowers$/.test(rtid.name)) level.mower = rtid.name;
      else if (/Intro$/.test(rtid.name) || rtid.name === 'Intro') level.intro = rtid.name;
      else if (/SunDropper$/.test(rtid.name)) level.sunDropper = rtid.name;
      else if (/Loot$/.test(rtid.name)) level.loot = rtid.name;
    }
  }

  // ---------------------------------------------------------------- seed bank
  const sbObj = first('SeedBankProperties');
  if (sbObj) {
    const b = asObj(sbObj.objdata);
    project.seedBank.enabled = true;
    project.seedBank.selectionMethod = (asStr(b.SelectionMethod, 'chooser') as Project['seedBank']['selectionMethod']) ?? 'chooser';
    project.seedBank.presetPlants = asArr(b.PresetPlantList)
      .map((p) => asStr(asObj(p).PlantType))
      .filter(Boolean);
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
    const speeds = asArr(c.SpeedConditions).map(asObj);
    if (speeds[0]) {
      project.seedBank.conveyor.speed = asNum(speeds[0].Speed, 2.5);
      project.seedBank.conveyor.maxPackets = asNum(speeds[0].MaxPackets, 8);
    }
    project.seedBank.conveyor.plants = asArr(c.InitialPlantList)
      .map((p) => asStr(asObj(p).PlantType))
      .filter(Boolean);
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

  // ---------------------------------------------------------- wave manager
  const wmObj = first('WaveManagerProperties');
  if (wmObj) {
    const w = asObj(wmObj.objdata);
    project.waves.flagWaveInterval = asNum(w.FlagWaveInterval, 4);
    project.waves.suppressFlagZombie = asBool(w.SuppressFlagZombie, asBool(w.SupressFlagZombie));
    project.waves.minNextWaveHealthPercentage = asNum(w.MinNextWaveHealthPercentage, 0.5);
    project.waves.maxNextWaveHealthPercentage = asNum(w.MaxNextWaveHealthPercentage, 1);
    project.waves.wavesAlwaysRandomized = asBool(w.WavesAlwaysRandomized);
    level.levelJam = asStr(w.LevelJam);
    if (asArr(w.Waves).length === 0) warnings.push('WaveManagerProperties 的 Waves 为空，未导入任何波次');
  }

  // ---------------------------------------------------------------- waves
  const waveObjects = (byClass.get('SpawnZombiesJitteredWaveActionProps') ?? [])
    .concat(byClass.get('SpawnZombiesWaveActionProps') ?? [])
    .concat(byClass.get('WaveProperties') ?? []);
  const parsedWaves = new Map<number, Wave>();
  const graveWaves = new Map<number, Json>();
  for (const obj of waveObjects) {
    const alias = aliasesOf(obj).find((a) => /^Wave(\d+)/.test(a));
    if (!alias) continue;
    const graveMatch = /^Wave(\d+)Graves$/.exec(alias);
    if (graveMatch) {
      graveWaves.set(Number(graveMatch[1]), asObj(obj.objdata));
      continue;
    }
    const idx = Number(/^Wave(\d+)/.exec(alias)?.[1] ?? 0);
    const data = asObj(obj.objdata);
    const zombies: ZombieSpawn[] = asArr(data.Zombies).map((zRaw) => {
      const z = asObj(zRaw);
      const type = parseRtid(asStr(z.Type))?.name ?? asStr(z.Type);
      const row = z.Row === undefined || z.Row === null ? null : (Math.max(0, Math.min(4, asNum(z.Row, 0))) as Row);
      return { ...createSpawn(type), row };
    });
    const wave = createWave(idx - 1);
    wave.id = uid('w');
    wave.zombies = zombies;
    wave.plantfood = asNum(data.AdditionalPlantfood, 0);
    parsedWaves.set(idx, wave);
  }
  if (parsedWaves.size > 0) {
    const maxIdx = Math.max(...parsedWaves.keys());
    const list: Wave[] = [];
    for (let i = 1; i <= maxIdx; i += 1) {
      const w = parsedWaves.get(i) ?? createWave(i - 1);
      w.flag = project.waves.flagWaveInterval > 0 && i % project.waves.flagWaveInterval === 0;
      const g = graveWaves.get(i);
      if (g) {
        const pool = asArr(g.GravestonePool).map(asObj)[0];
        w.gravestones = {
          enabled: true,
          count: asNum(pool?.Count, 3),
          columnStart: 3,
          columnEnd: 6,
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

  const ip = first('InitialPlantProperties');
  if (ip) {
    project.initial.plants = asArr(asObj(ip.objdata).InitialPlantPlacements).map((p) => {
      const o = asObj(p);
      const type = parseRtid(asStr(o.TypeName))?.name ?? asStr(o.TypeName);
      return { id: uid('p'), type, x: asNum(o.GridX, 0), y: asNum(o.GridY, 0) };
    });
  }
  const ig = first('InitialGridItemProperties');
  if (ig) {
    project.initial.gridItems = asArr(asObj(ig.objdata).InitialGridItemPlacements).map((p) => {
      const o = asObj(p);
      const type = parseRtid(asStr(o.TypeName))?.name ?? asStr(o.TypeName);
      return { id: uid('g'), type, x: asNum(o.GridX, 0), y: asNum(o.GridY, 0) };
    });
  }
  const iz = first('InitialZombieProperties');
  if (iz) {
    project.initial.zombies = asArr(asObj(iz.objdata).InitialZombiePlacements).map((p) => {
      const o = asObj(p);
      const type = parseRtid(asStr(o.TypeName))?.name ?? asStr(o.TypeName);
      return { id: uid('z'), type, x: asNum(o.GridX, 0), y: asNum(o.GridY, 0) };
    });
  }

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

  project.meta.name = level.name;
  project.meta.description = level.description;
  return { project, warnings };
}
