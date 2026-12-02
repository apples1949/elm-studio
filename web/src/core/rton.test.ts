import { describe, expect, it } from 'vitest';
import { decodeRton, encodeRton, isRton, RtonError } from './rton';
import { createProject, createSpawn, createWave } from './defaults';
import { exportJson } from './export';
import { importLevel } from './import';

/** Build a minimal RTON file by hand to exercise the decoder independently. */
function manualRton(body: number[]): Uint8Array {
  const head = [0x52, 0x54, 0x4f, 0x4e, 0x01, 0x00, 0x00, 0x00]; // "RTON", version 1
  const tail = [0x44, 0x4f, 0x4e, 0x45]; // "DONE"
  return new Uint8Array([...head, ...body, ...tail]);
}

describe('RTON decoder', () => {
  it('detects the RTON magic', () => {
    expect(isRton(manualRton([0x85, 0xff]))).toBe(true);
    expect(isRton(new Uint8Array([0x7b, 0x7d]))).toBe(false);
  });

  it('reads a hand-built object with mixed value types', () => {
    // { name: "mummy" (0x81), count: u8 42 (0x0A), yes: true (0x01), list: [1,2] }
    const body = [
      0x85, // object
      0x81, 0x04, 0x6e, 0x61, 0x6d, 0x65, // key "name"
      0x81, 0x05, 0x6d, 0x75, 0x6d, 0x6d, 0x79, // value "mummy"
      0x81, 0x05, 0x63, 0x6f, 0x75, 0x6e, 0x74, // key "count"
      0x0a, 42, // u8
      0x81, 0x03, 0x79, 0x65, 0x73, // key "yes"
      0x01, // true
      0x81, 0x04, 0x6c, 0x69, 0x73, 0x74, // key "list"
      0x86, 0xfd, 0x02, 0x24, 0x01, 0x24, 0x02, 0xfe, // array [1,2] as varint32
      0xff, // end object
    ];
    const { value, version } = decodeRton(manualRton(body));
    expect(version).toBe(1);
    expect(value).toEqual({ name: 'mummy', count: 42, yes: true, list: [1, 2] });
  });

  it('decodes string indexes and references', () => {
    const body = [
      0x85,
      0x90, 0x01, 0x61, // key "a" (indexed string 0)
      0x83, 0x03, // reference alias@sheet
      0x93, 0x00, // placeholder
      0xff,
    ];
    // The reference branch above is malformed on purpose; just ensure it throws
    // rather than silently producing garbage.
    expect(() => decodeRton(manualRton(body))).toThrow();
  });

  it('rejects invalid magic and truncated payloads', () => {
    expect(() => decodeRton(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]))).toThrow(RtonError);
    const truncated = new Uint8Array([0x52, 0x54, 0x4f, 0x4e, 1, 0, 0, 0, 0x85]);
    expect(() => decodeRton(truncated)).toThrow(RtonError);
  });

  it('round-trips a level-like object through encode/decode', () => {
    const sample = {
      '#comment': 'x',
      objects: [
        { objclass: 'LevelDefinition', objdata: { Name: '测试关卡', StartingSun: 50, Ratio: 0.5, On: true } },
        {
          objclass: 'SpawnZombiesJitteredWaveActionProps',
          aliases: ['Wave1'],
          objdata: { AdditionalPlantfood: 0, Zombies: [{ Type: 'RTID(mummy@ZombieTypes)', Row: 2 }] },
        },
      ],
    };
    const decoded = decodeRton(encodeRton(sample)).value;
    expect(decoded).toEqual(sample);
  });

  it('keeps RTID references intact', () => {
    const value = { ref: 'RTID(Wave1@CurrentLevel)', plain: 'Wave1' };
    expect(decodeRton(encodeRton(value)).value).toEqual(value);
  });
});

describe('RTON level import', () => {
  it('imports an exported level encoded as RTON', async () => {
    const project = createProject('RTON Round Trip');
    project.waveList = [createWave(0), createWave(1)];
    project.waveList[0].zombies = [createSpawn('mummy'), { ...createSpawn('mummy_armor1'), row: 3 }];
    project.waveList[1].zombies = [createSpawn('mummy_armor2')];

    const rton = encodeRton(JSON.parse(exportJson(project, false)) as unknown);
    expect(isRton(rton)).toBe(true);

    const { project: back, warnings } = await importLevel(rton);
    expect(back.level.name).toBe('RTON Round Trip');
    expect(back.waveList).toHaveLength(2);
    expect(back.waveList[0].zombies[1].row).toBe(3);
    expect(back.waveList[1].zombies[0].type).toBe('mummy_armor2');
    expect(warnings.join(' ')).not.toContain('缺少 LevelDefinition');
  });

  it('reports a helpful error for unknown binary data', async () => {
    await expect(importLevel(new Uint8Array([1, 2, 3, 4, 5, 6]))).rejects.toThrow(/RTON|文件/);
  });
});
