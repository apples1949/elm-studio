import raw from '../data/libraries.json';

/**
 * Extra catalogues extracted by `tools/extract_code_libraries.py` from the
 * community libraries (obstacle codes, status/condition codes, level keys).
 */
export interface GridItemRef {
  code: string;
  name: string;
  note: string;
  unused: boolean;
}

export interface CodeEntry {
  code: string;
  name: string;
}

interface LibrariesData {
  source: string;
  gridItems: GridItemRef[];
  sections: Record<string, CodeEntry[]>;
  levelKeys: string[];
}

export const libraries = raw as unknown as LibrariesData;

export const gridItems: GridItemRef[] = libraries.gridItems;

const gridItemByCode = new Map<string, GridItemRef>();
for (const item of gridItems) gridItemByCode.set(item.code, item);

export function gridItem(code: string): GridItemRef | undefined {
  return gridItemByCode.get(code);
}

export function gridItemLabel(code: string): string {
  const item = gridItemByCode.get(code);
  return item ? `${item.name} · ${code}` : code;
}

/** Sections that look like real categories (skip one-off parser noise). */
export function conditionSections(): { name: string; entries: CodeEntry[] }[] {
  const out: { name: string; entries: CodeEntry[] }[] = [];
  for (const [name, entries] of Object.entries(libraries.sections)) {
    if (entries.length < 2 || name.length > 14) continue;
    out.push({ name, entries });
  }
  return out;
}

/** All status/condition codes, de-duplicated, for datalists and pickers. */
export function allConditions(): CodeEntry[] {
  const seen = new Set<string>();
  const out: CodeEntry[] = [];
  for (const section of conditionSections()) {
    for (const entry of section.entries) {
      if (seen.has(entry.code)) continue;
      seen.add(entry.code);
      out.push(entry);
    }
  }
  return out;
}

export function conditionName(code: string): string | undefined {
  for (const section of Object.values(libraries.sections)) {
    const hit = section.find((entry) => entry.code === code);
    if (hit) return hit.name;
  }
  return undefined;
}

/** Grid items that are gravestones — used by the gravestone module picker. */
export function gravestoneItems(): GridItemRef[] {
  return gridItems.filter((item) => item.code.startsWith('gravestone'));
}

export function filterGridItems(query: string): GridItemRef[] {
  const q = query.trim().toLowerCase();
  if (!q) return gridItems;
  return gridItems.filter(
    (item) => item.code.toLowerCase().includes(q) || item.name.includes(q) || item.note.includes(q),
  );
}
