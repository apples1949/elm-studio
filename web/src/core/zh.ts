import zh from '../data/zh.json';

/**
 * Chinese display names, extracted from the community code compendium
 * (`tools/extract_zh_names.py`).  Every lookup falls back to the raw codename,
 * so the UI never shows `undefined`.
 */
interface ZhData {
  zombies: Record<string, string>;
  plants: Record<string, string>;
  sections: Record<string, string>;
  stages: Record<string, string>;
  mowers: Record<string, string>;
  loot: Record<string, string>;
  features: Record<string, string>;
  rewardParams: Record<string, string>;
  fallbacks?: Record<string, Record<string, string>>;
}

export const zhData = zh as unknown as ZhData;

function pick(map: Record<string, string> | undefined, code: string): string | undefined {
  if (!map) return undefined;
  const value = map[code];
  return value && value.trim() ? value : undefined;
}

export function zhZombie(code: string): string | undefined {
  return pick(zhData.zombies, code) ?? pick(zhData.fallbacks?.zombies, code);
}

export function zhPlant(code: string): string | undefined {
  return pick(zhData.plants, code) ?? pick(zhData.fallbacks?.plants, code);
}

export function zhSection(name: string): string | undefined {
  return pick(zhData.sections, name);
}

export function zhStage(name: string): string | undefined {
  return pick(zhData.stages, name);
}

export function zhMower(name: string): string | undefined {
  return pick(zhData.mowers, name);
}

export function zhLoot(name: string): string | undefined {
  return pick(zhData.loot, name);
}

export function zhFeature(name: string): string | undefined {
  return pick(zhData.features, name);
}

export function zhRewardParam(name: string): string | undefined {
  return pick(zhData.rewardParams, name);
}

/** `中文名（codename）`, or just the codename when no translation exists. */
export function withCode(zhName: string | undefined, code: string): string {
  if (!zhName) return code;
  return `${zhName} · ${code}`;
}

/** Display label for a zombie codename, e.g. `木乃伊普通僵尸`. */
export function zombieLabel(code: string): string {
  return zhZombie(code) ?? code;
}

/** Stage select label: `现代年华 (ModernStage)`. */
export function stageLabel(name: string): string {
  const label = zhStage(name);
  return label ? `${label} · ${name}` : name;
}

export function plantLabel(code: string): string {
  return zhPlant(code) ?? code;
}
