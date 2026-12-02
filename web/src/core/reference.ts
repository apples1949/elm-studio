import raw from '../data/reference.json';
import type { ReferenceData, ZombieRef, StageRef } from './types';

export const reference = raw as unknown as ReferenceData;

export const zombies: ZombieRef[] = reference.zombies;
export const plants: string[] = reference.plants;
export const stages: StageRef[] = reference.stages;

const zombieByCode = new Map<string, ZombieRef>();
for (const z of zombies) zombieByCode.set(z.code, z);

const stageByName = new Map<string, StageRef>();
for (const s of stages) stageByName.set(s.name, s);

export function zombie(code: string): ZombieRef | undefined {
  return zombieByCode.get(code);
}

export function stage(name: string): StageRef | undefined {
  return stageByName.get(name);
}

export function zombieCost(code: string): number {
  return zombieByCode.get(code)?.cost ?? 0;
}

export function zombieLabel(code: string): string {
  const z = zombieByCode.get(code);
  return z ? z.name : code;
}

export function isKnownZombie(code: string): boolean {
  return zombieByCode.has(code);
}

/** Group zombies by their ELM section (world / category). */
export function zombiesBySection(): { section: string; items: ZombieRef[] }[] {
  const map = new Map<string, ZombieRef[]>();
  for (const z of zombies) {
    const list = map.get(z.world) ?? [];
    list.push(z);
    map.set(z.world, list);
  }
  const ordered: { section: string; items: ZombieRef[] }[] = [];
  for (const s of reference.sections) {
    const items = map.get(s);
    if (items?.length) {
      ordered.push({ section: s, items });
      map.delete(s);
    }
  }
  for (const [section, items] of map) ordered.push({ section, items });
  return ordered;
}

/** Simple fuzzy filter used by every picker. */
export function filterZombies(query: string): ZombieRef[] {
  const q = query.trim().toLowerCase();
  if (!q) return zombies;
  return zombies.filter(
    (z) => z.code.includes(q) || z.name.toLowerCase().includes(q) || z.world.toLowerCase().includes(q),
  );
}
