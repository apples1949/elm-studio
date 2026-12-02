import raw from '../data/modules.json';
import type { Json } from './types';
import { fieldLabel } from './fieldLabels';

/**
 * Module library extracted from the community code references
 * (`tools/extract_module_library.py`).
 *
 * Each entry is either:
 *  - `mode`   — a module registration (`RTID(alias@group)`) for LevelDefinition.Modules
 *  - `setting`— an object with a typed `objdata` template (rendered as a form)
 */
export interface ModuleField {
  key: string;
  label: string;
  type: 'boolean' | 'number' | 'string' | 'array' | 'object';
  default: unknown;
  itemKeys?: string[];
}

export interface ModuleEntry {
  id: string;
  kind: 'mode' | 'setting';
  nameZh: string;
  group: string;
  aliases: string[];
  source?: string;
  objclass?: string;
  objdata?: Json;
  fields: ModuleField[];
}

interface ModulesData {
  source: string;
  modules: ModuleEntry[];
}

export const moduleLibrary = raw as unknown as ModulesData;
export const modules: ModuleEntry[] = moduleLibrary.modules;

export const MODULE_GROUPS: string[] = [...new Set(modules.map((m) => m.group))];

export function modulesByGroup(): { group: string; items: ModuleEntry[] }[] {
  const map = new Map<string, ModuleEntry[]>();
  for (const entry of modules) {
    const list = map.get(entry.group) ?? [];
    list.push(entry);
    map.set(entry.group, list);
  }
  return [...map.entries()].map(([group, items]) => ({ group, items }));
}

export function filterModules(query: string, group?: string): ModuleEntry[] {
  const q = query.trim().toLowerCase();
  return modules.filter((entry) => {
    if (group && entry.group !== group) return false;
    if (!q) return true;
    return (
      entry.nameZh.toLowerCase().includes(q) ||
      (entry.objclass ?? '').toLowerCase().includes(q) ||
      entry.aliases.some((alias) => alias.toLowerCase().includes(q))
    );
  });
}

/** Build the object JSON for a settings module (deep clone of the template). */
export function instantiateModule(entry: ModuleEntry): Json {
  const aliases = entry.aliases.length > 0 ? entry.aliases : [suggestAlias(entry)];
  return {
    aliases: [...aliases],
    objclass: entry.objclass ?? 'CustomModuleProperties',
    objdata: structuredClone(entry.objdata ?? {}),
  };
}

/** `RTID(alias@group)` strings for a mode module (one per alias). */
export function modeRegistrations(entry: ModuleEntry): string[] {
  return entry.aliases.map((alias) => (alias.includes('@') ? `RTID(${alias})` : `RTID(${alias}@CurrentLevel)`));
}

function suggestAlias(entry: ModuleEntry): string {
  const base = (entry.nameZh || entry.objclass || 'Custom').replace(/[^\w\u4e00-\u9fa5]/g, '');
  return `${base || 'Custom'}Module`;
}

/** Turn a raw objdata object into editable fields (used for imported objects). */
export function fieldsOf(objdata: Json): ModuleField[] {
  return Object.entries(objdata).map(([key, value]) => {
    const type: ModuleField['type'] =
      typeof value === 'boolean'
        ? 'boolean'
        : typeof value === 'number'
          ? 'number'
          : Array.isArray(value)
            ? 'array'
            : value && typeof value === 'object'
              ? 'object'
              : 'string';
    return { key, label: fieldLabel(key), type, default: value };
  });
}
