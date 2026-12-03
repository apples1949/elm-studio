import { useSyncExternalStore } from 'react';
import builtin from '../data/gameCodex.json';
import { parseJsonLoose } from './jsonLoose';
import { reference } from './reference';
import { gridItems as communityGridItems } from './libraries';
import type { GridItemRef } from './libraries';
import type { ZombieRef } from './types';

/**
 * Game data codex.
 *
 * PvZ2 loads entity definitions from JSON files such as `ZOMBIETYPES.json`,
 * `PLANTTYPES.json` and `GRIDITEMTYPES.json` (the same `{objects:[...]}` layout
 * as levels).  Those files — vanilla or from a mod (ECLISE, GT, …) — are the
 * authoritative source of codenames, so the editor can import them at runtime.
 */
export interface CodexZombie {
  code: string;
  class: string;
  homeWorld?: string;
}
export interface CodexPlant {
  code: string;
  class: string;
  framework?: string;
}
export interface CodexGridItem {
  code: string;
  class: string;
}
export interface CodexModule {
  alias: string;
  aliases?: string[];
  objclass: string;
  fields?: string[];
}

export interface CodexBundle {
  source: string;
  zombies: CodexZombie[];
  plants: CodexPlant[];
  gridItems: CodexGridItem[];
  presentTables: { code: string }[];
  gameFeatures: { code: string; typeName?: string }[];
  collectables: { code: string; class?: string }[];
  powerups: { code: string; class?: string }[];
  plantFamilies: { code: string }[];
  scoringRules: { code: string }[];
  levelModules: CodexModule[];
  mutatorModules: CodexModule[];
  difficultyModules: CodexModule[];
  worlds: { code: string; class?: string; file?: string }[];
  levelStats?: { levels: number; stages: Record<string, number> };
  counts?: Record<string, number>;
}

export const builtinCodex = builtin as unknown as CodexBundle;

const EMPTY: CodexBundle = {
  source: '',
  zombies: [],
  plants: [],
  gridItems: [],
  presentTables: [],
  gameFeatures: [],
  collectables: [],
  powerups: [],
  plantFamilies: [],
  scoringRules: [],
  levelModules: [],
  mutatorModules: [],
  difficultyModules: [],
  worlds: [],
};

const STORAGE_KEY = 'elm-studio:gamecodex:v1';
const MAX_PER_CATEGORY = 6000;

function emptyBundle(source = ''): CodexBundle {
  return { ...EMPTY, source };
}

function mergeArrays<T extends { code: string }>(base: T[], extra: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of base) map.set(item.code, item);
  for (const item of extra) {
    if (!item || !item.code) continue;
    const existing = map.get(item.code);
    map.set(item.code, existing ? { ...existing, ...item } : item);
  }
  return [...map.values()].slice(0, MAX_PER_CATEGORY);
}

function mergeModules(base: CodexModule[], extra: CodexModule[]): CodexModule[] {
  const map = new Map<string, CodexModule>();
  for (const item of base) map.set(item.alias, item);
  for (const item of extra) {
    if (!item || !item.alias) continue;
    map.set(item.alias, { ...(map.get(item.alias) ?? {}), ...item });
  }
  return [...map.values()].slice(0, MAX_PER_CATEGORY);
}

/** Merge two codex bundles; `extra` wins on conflicts. */
export function mergeCodex(base: CodexBundle, extra: CodexBundle): CodexBundle {
  const stages = { ...(base.levelStats?.stages ?? {}) };
  for (const [name, count] of Object.entries(extra.levelStats?.stages ?? {})) {
    stages[name] = (stages[name] ?? 0) + count;
  }
  return {
    source: [base.source, extra.source].filter(Boolean).join(' + '),
    zombies: mergeArrays(base.zombies, extra.zombies),
    plants: mergeArrays(base.plants, extra.plants),
    gridItems: mergeArrays(base.gridItems, extra.gridItems),
    presentTables: mergeArrays(base.presentTables, extra.presentTables),
    gameFeatures: mergeArrays(base.gameFeatures, extra.gameFeatures),
    collectables: mergeArrays(base.collectables, extra.collectables),
    powerups: mergeArrays(base.powerups, extra.powerups),
    plantFamilies: mergeArrays(base.plantFamilies, extra.plantFamilies),
    scoringRules: mergeArrays(base.scoringRules, extra.scoringRules),
    levelModules: mergeModules(base.levelModules, extra.levelModules),
    mutatorModules: mergeModules(base.mutatorModules, extra.mutatorModules),
    difficultyModules: mergeModules(base.difficultyModules, extra.difficultyModules),
    worlds: mergeArrays(base.worlds, extra.worlds),
    levelStats: {
      levels: (base.levelStats?.levels ?? 0) + (extra.levelStats?.levels ?? 0),
      stages,
    },
  };
}

/* -------------------------------------------------------------------------- */
/* parsing game JSON files                                                     */
/* -------------------------------------------------------------------------- */

const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

function typeName(obj: Record<string, unknown>): string {
  const data = (obj.objdata ?? {}) as Record<string, unknown>;
  const direct = str(data.TypeName) || str(data.Type) || str(data.Feature) || str(data.FeatureType);
  if (direct) return direct;
  const aliases = Array.isArray(obj.aliases) ? obj.aliases : [];
  for (const alias of aliases) {
    if (typeof alias === 'string' && alias) return alias;
  }
  return '';
}

/** Classify one `{objects:[...]}` document into codex categories. */
export function classifyObjects(
  objects: Record<string, unknown>[],
  bundle: CodexBundle,
): void {
  for (const obj of objects) {
    const cls = str(obj.objclass);
    const code = typeName(obj);
    if (!cls || !code) continue;
    const data = (obj.objdata ?? {}) as Record<string, unknown>;
    if (cls.startsWith('ZombieType')) {
      bundle.zombies.push({ code, class: cls, homeWorld: str(data.HomeWorld) });
    } else if (cls.startsWith('PlantType')) {
      bundle.plants.push({ code, class: cls, framework: str(data.PlantFramework) });
    } else if (cls.startsWith('GridItemType')) {
      bundle.gridItems.push({ code, class: cls });
    } else if (cls === 'PresentTable') {
      bundle.presentTables.push({ code });
    } else if (cls === 'GameFeatureType') {
      bundle.gameFeatures.push({ code: str(data.Feature) || code, typeName: code });
    } else if (cls.startsWith('Collectable')) {
      bundle.collectables.push({ code, class: cls });
    } else if (cls.startsWith('Powerup')) {
      bundle.powerups.push({ code, class: cls });
    } else if (cls === 'PlantFamilyType') {
      bundle.plantFamilies.push({ code });
    } else if (cls === 'LevelScoringRules') {
      bundle.scoringRules.push({ code });
    }
  }
}

function classifyModules(objects: Record<string, unknown>[], bundle: CodexBundle, kind: 'level' | 'mutator' | 'difficulty'): void {
  for (const obj of objects) {
    const aliases = Array.isArray(obj.aliases) ? obj.aliases.filter((a): a is string => typeof a === 'string') : [];
    const objclass = str(obj.objclass);
    if (!aliases.length || !objclass) continue;
    const entry: CodexModule = {
      alias: aliases[0],
      aliases,
      objclass,
      fields: Object.keys((obj.objdata ?? {}) as Record<string, unknown>).slice(0, 24),
    };
    if (kind === 'level') bundle.levelModules.push(entry);
    else if (kind === 'mutator') bundle.mutatorModules.push(entry);
    else bundle.difficultyModules.push(entry);
  }
}

const MODULE_FILES: Record<string, 'level' | 'mutator' | 'difficulty'> = {
  levelmodules: 'level',
  levelmutatormodules: 'mutator',
  levelmodulesdifficulty: 'difficulty',
};

/** Parse one text file into `bundle`; returns false when it is not game JSON. */
export function ingestText(name: string, text: string, bundle: CodexBundle): boolean {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    try {
      data = parseJsonLoose(text);
    } catch {
      return false;
    }
  }
  const objects = Array.isArray(data)
    ? (data as Record<string, unknown>[])
    : ((data as { objects?: unknown }).objects as Record<string, unknown>[] | undefined);
  if (!Array.isArray(objects) || objects.length === 0) return false;

  const base = name.split(/[\\/]/).pop()?.toLowerCase() ?? '';
  const moduleKind = Object.entries(MODULE_FILES).find(([key]) => base.includes(key))?.[1];
  if (moduleKind) {
    classifyModules(objects, bundle, moduleKind);
    return true;
  }
  if (base.includes('worldmap')) {
    for (const obj of objects) {
      const folder = name.split(/[\\/]/).slice(-2, -1)[0] ?? '';
      const code = (folder || typeName(obj)).toLowerCase();
      if (code) bundle.worlds.push({ code, class: str(obj.objclass), file: name });
    }
    return true;
  }
  if (/level/i.test(name) && !/(modules|types|props|properties)/i.test(name)) {
    // A level file: count it and remember its stage for the stage picker.
    bundle.levelStats = bundle.levelStats ?? { levels: 0, stages: {} };
    bundle.levelStats.levels += 1;
    for (const obj of objects) {
      if (str(obj.objclass) !== 'LevelDefinition') continue;
      const stage = str((obj.objdata as Record<string, unknown> | undefined)?.StageModule);
      const match = /^RTID\((.+?)@/.exec(stage);
      if (match) {
        bundle.levelStats.stages[match[1]] = (bundle.levelStats.stages[match[1]] ?? 0) + 1;
      }
    }
    return true;
  }

  const before =
    bundle.zombies.length + bundle.plants.length + bundle.gridItems.length + bundle.levelModules.length;
  classifyObjects(objects, bundle);
  const after =
    bundle.zombies.length + bundle.plants.length + bundle.gridItems.length + bundle.levelModules.length;
  return after > before;
}

/* -------------------------------------------------------------------------- */
/* zip reading (no dependencies)                                                */
/* -------------------------------------------------------------------------- */

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  localOffset: number;
}

function readZipEntries(buffer: ArrayBuffer): ZipEntry[] {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const maxComment = Math.min(0xffff, bytes.length);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= bytes.length - 22 - maxComment && i >= 0; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return [];
  const count = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  const entries: ZipEntry[] = [];
  for (let i = 0; i < count; i += 1) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) break;
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = new TextDecoder('utf-8').decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
    entries.push({ name, method, compressedSize, localOffset });
    offset += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const copy = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const out = await new Response(stream).arrayBuffer();
  return new Uint8Array(out);
}

/** Read every .json member of a zip file (game dumps are ~100 MB). */
export async function readZipJson(file: File): Promise<{ name: string; text: string }[]> {
  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const entries = readZipEntries(buffer);
  const out: { name: string; text: string }[] = [];
  let total = 0;
  for (const entry of entries) {
    if (!entry.name.toLowerCase().endsWith('.json')) continue;
    if (out.length >= 4000) break;
    if (entry.compressedSize > 64 * 1024 * 1024) continue;
    if (total > 256 * 1024 * 1024) break;
    const header = entry.localOffset;
    if (header + 30 > bytes.length || view.getUint32(header, true) !== 0x04034b50) continue;
    const nameLen = view.getUint16(header + 26, true);
    const extraLen = view.getUint16(header + 28, true);
    const start = header + 30 + nameLen + extraLen;
    const raw = bytes.subarray(start, start + entry.compressedSize);
    if (raw.length === 0) continue;
    try {
      const payload = entry.method === 8 ? await inflateRaw(raw) : raw;
      total += payload.length;
      out.push({ name: entry.name, text: new TextDecoder('utf-8').decode(payload) });
    } catch {
      /* skip unreadable member */
    }
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* store                                                                      */
/* -------------------------------------------------------------------------- */

interface StoredState {
  sources: string[];
  imported: CodexBundle;
}

function loadStored(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { sources: [], imported: emptyBundle() };
    const parsed = JSON.parse(raw) as StoredState;
    return {
      sources: Array.isArray(parsed.sources) ? parsed.sources : [],
      imported: mergeCodex(emptyBundle(), parsed.imported ?? emptyBundle()),
    };
  } catch {
    return { sources: [], imported: emptyBundle() };
  }
}

let state: StoredState = typeof localStorage === 'undefined' ? { sources: [], imported: emptyBundle() } : loadStored();
let mergedCache: CodexBundle | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  mergedCache = null;
  for (const listener of listeners) listener();
}

function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full — imported codex stays for this session only */
  }
}

export function getImportedCodex(): CodexBundle {
  return state.imported;
}

export function getCodex(): CodexBundle {
  if (!mergedCache) mergedCache = mergeCodex(builtinCodex, state.imported);
  return mergedCache;
}

export function getCodexSources(): string[] {
  return state.sources;
}

/** Import parsed files (already read to text). Returns the new totals. */
export function importCodexFiles(files: { name: string; text: string }[], sourceLabel?: string): {
  accepted: number;
  totals: Record<string, number>;
} {
  const bundle = emptyBundle(sourceLabel ?? `导入 ${files.length} 个文件`);
  let accepted = 0;
  for (const file of files) {
    if (ingestText(file.name, file.text, bundle)) accepted += 1;
  }
  if (accepted > 0) {
    state = {
      sources: [...state.sources, bundle.source].filter(Boolean).slice(-8),
      imported: mergeCodex(state.imported, bundle),
    };
    persist();
    emit();
  }
  const codex = getCodex();
  return {
    accepted,
    totals: {
      zombies: codex.zombies.length,
      plants: codex.plants.length,
      gridItems: codex.gridItems.length,
      modules: codex.levelModules.length + codex.mutatorModules.length + codex.difficultyModules.length,
      levels: codex.levelStats?.levels ?? 0,
    },
  };
}

export function clearImportedCodex(): void {
  state = { sources: [], imported: emptyBundle() };
  persist();
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** React hook: merged codex, re-renders after imports. */
export function useCodex(): CodexBundle {
  return useSyncExternalStore(subscribe, getCodex, getCodex);
}

export function codexZombieCodes(codex: CodexBundle): string[] {
  return codex.zombies.map((z) => z.code);
}

const IMPORTED_WORLD = '导入数据';

/** Built-in zombie names/costs merged with codenames from imported game data. */
export function mergeZombies(codex: CodexBundle): ZombieRef[] {
  const out: ZombieRef[] = reference.zombies.map((z) => ({ ...z }));
  const known = new Set(out.map((z) => z.code));
  for (const zombie of codex.zombies) {
    if (known.has(zombie.code)) continue;
    known.add(zombie.code);
    out.push({
      code: zombie.code,
      name: zombie.code,
      cost: null,
      world: zombie.homeWorld || IMPORTED_WORLD,
    });
  }
  return out;
}

/** Built-in plant list merged with codenames from imported game data. */
export function mergePlants(codex: CodexBundle): string[] {
  const out = new Set(reference.plants);
  for (const plant of codex.plants) out.add(plant.code);
  return [...out];
}

/** Community obstacle list merged with `GRIDITEMTYPES.json` codenames. */
export function mergeGridItems(codex: CodexBundle): GridItemRef[] {
  const out: GridItemRef[] = communityGridItems.map((item) => ({ ...item }));
  const known = new Set(out.map((item) => item.code));
  for (const item of codex.gridItems) {
    if (known.has(item.code)) continue;
    known.add(item.code);
    out.push({ code: item.code, name: item.code, note: item.class, unused: false });
  }
  return out;
}

export function isKnownZombieCode(code: string): boolean {
  return mergeZombies(getCodex()).some((z) => z.code === code);
}

export function isKnownGridItemCode(code: string): boolean {
  return mergeGridItems(getCodex()).some((item) => item.code === code);
}

/** Stage names ordered by how often they appear in the imported levels. */
export function codexStages(codex: CodexBundle): { name: string; count: number }[] {
  return Object.entries(codex.levelStats?.stages ?? {})
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}
