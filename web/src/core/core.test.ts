import { describe, it, expect } from 'vitest';
import { createProject, createSpawn, createWave } from './defaults';
import { buildLevel, exportJson, projectCost, waveCost, zombiePool } from './export';
import { importLevel, cleanLevelCode } from './import';
import { validate } from './validate';

describe('level export', () => {
  it('emits one LevelDefinition with the expected modules', () => {
    const project = createProject('Test');
    const level = buildLevel(project);
    expect(level.version).toBe(1);
    const def = level.objects.find((o) => o.objclass === 'LevelDefinition');
    expect(def).toBeTruthy();
    const data = def!.objdata as Record<string, unknown>;
    expect(data.Name).toBe('Test');
    expect(data.StageModule).toBe('RTID(ModernStage@LevelModules)');
    expect(data.Loot).toBe('RTID(DefaultLoot@LevelModules)');
    const modules = data.Modules as string[];
    expect(modules).toContain('RTID(ModernMowers@LevelModules)');
    expect(modules).toContain('RTID(SeedBank@CurrentLevel)');
    expect(modules).toContain('RTID(NewWaves@CurrentLevel)');
    expect(modules).toContain('RTID(ZombiesDeadWinCon@LevelModules)');
  });

  it('emits the stage module object with resource groups', () => {
    const level = buildLevel(createProject());
    const stage = level.objects.find((o) => Array.isArray(o.aliases) && (o.aliases as string[])[0] === 'ModernStage');
    expect(stage).toBeTruthy();
    expect(stage!.objclass).toBe('ModernStageProperties');
    const groups = (stage!.objdata as { ResourceGroupNames: string[] }).ResourceGroupNames;
    expect(groups.length).toBeGreaterThan(0);
  });

  it('writes one wave object per wave plus the manager wave list', () => {
    const project = createProject();
    project.waveList = [createWave(0), createWave(1)];
    project.waveList[0].zombies = [createSpawn('mummy'), { ...createSpawn('mummy_armor1'), row: 2 }];
    const level = buildLevel(project);
    const waves = level.objects.filter((o) => o.objclass === 'SpawnZombiesJitteredWaveActionProps');
    expect(waves).toHaveLength(2);
    expect((waves[0].aliases as string[])[0]).toBe('Wave1');
    const zombies = (waves[0].objdata as { Zombies: Record<string, unknown>[] }).Zombies;
    expect(zombies[0].Type).toBe('RTID(mummy@ZombieTypes)');
    expect(zombies[0].Row).toBeUndefined();
    expect(zombies[1].Row).toBe(2);

    const manager = level.objects.find((o) => o.objclass === 'WaveManagerProperties');
    expect(manager).toBeTruthy();
    const mgr = manager!.objdata as Record<string, unknown>;
    expect(mgr.WaveCount).toBe(2);
    expect(mgr.Waves).toEqual([['RTID(Wave1@CurrentLevel)'], ['RTID(Wave2@CurrentLevel)']]);
  });

  it('collects a de-duplicated zombie pool for the escalation module', () => {
    const project = createProject();
    project.waveList = [createWave(0), createWave(1)];
    project.waveList[0].zombies = [createSpawn('mummy'), createSpawn('mummy_armor1')];
    project.waveList[1].zombies = [createSpawn('mummy')];
    expect(zombiePool(project)).toEqual(['mummy', 'mummy_armor1']);

    const level = buildLevel(project);
    const esc = level.objects.find((o) => o.objclass === 'LevelEscalationModuleProperties');
    const pool = (esc!.objdata as { ZombiePool: string[] }).ZombiePool;
    expect(pool).toEqual(['RTID(mummy@ZombieTypes)', 'RTID(mummy_armor1@ZombieTypes)']);
  });

  it('adds gravestone wave actions only when enabled', () => {
    const project = createProject();
    project.waveList = [createWave(0)];
    project.waveList[0].gravestones.enabled = true;
    project.waveList[0].gravestones.count = 4;
    const level = buildLevel(project);
    const graves = level.objects.find((o) => o.objclass === 'SpawnGravestonesWaveActionProps');
    expect(graves).toBeTruthy();
    const manager = level.objects.find((o) => o.objclass === 'WaveManagerProperties');
    expect((manager!.objdata as { Waves: string[][] }).Waves[0]).toEqual([
      'RTID(Wave1@CurrentLevel)',
      'RTID(Wave1Graves@CurrentLevel)',
    ]);
  });

  it('computes wave and project point cost from the Codenames table', () => {
    const project = createProject();
    project.waveList = [createWave(0), createWave(1)];
    project.waveList[0].zombies = [createSpawn('mummy'), createSpawn('mummy_armor1')]; // 1 + 2
    project.waveList[1].zombies = [createSpawn('mummy_armor2')]; // 4
    expect(waveCost(project.waveList[0])).toBe(3);
    expect(projectCost(project)).toBe(7);
  });
});

describe('level import', () => {
  it('round-trips a project through export and import', () => {
    const project = createProject('Round Trip');
    project.level.startingSun = 175;
    project.level.mower = 'EgyptMowers';
    project.level.stageModule = 'EgyptStage';
    project.seedBank.presetPlants = ['sunflower', 'peashooter'];
    project.seedBank.includeList = ['wallnut'];
    project.waveList = [createWave(0), createWave(1), createWave(2), createWave(3)];
    project.waveList[0].zombies = [createSpawn('mummy'), { ...createSpawn('mummy_armor1'), row: 3 }];
    project.waveList[1].zombies = [createSpawn('mummy')];
    project.waveList[2].zombies = [createSpawn('mummy_armor2')];
    project.waveList[3].zombies = [createSpawn('mummy_armor2')];
    project.waveList[3].plantfood = 2;

    const json = exportJson(project);
    const { project: back, warnings } = importLevel(json);

    expect(warnings).toEqual([]);
    expect(back.level.name).toBe('Round Trip');
    expect(back.level.startingSun).toBe(175);
    expect(back.level.stageModule).toBe('EgyptStage');
    expect(back.level.mower).toBe('EgyptMowers');
    expect(back.seedBank.presetPlants).toEqual(['sunflower', 'peashooter']);
    expect(back.seedBank.includeList).toEqual(['wallnut']);
    expect(back.waveList).toHaveLength(4);
    expect(back.waveList[0].zombies).toHaveLength(2);
    expect(back.waveList[0].zombies[1].row).toBe(3);
    expect(back.waveList[0].zombies[1].type).toBe('mummy_armor1');
    expect(back.waveList[3].plantfood).toBe(2);
    // flag waves are positional in PvZ2 (every FlagWaveInterval waves), not a per-wave flag
    expect(back.waveList[3].flag).toBe(true);
  });

  it('re-exports an imported project to the same level code', () => {
    const project = createProject('Stable');
    project.waveList = [createWave(0)];
    project.waveList[0].zombies = [createSpawn('mummy')];
    const once = exportJson(project);
    const twice = exportJson(importLevel(once).project);
    expect(twice).toBe(once);
  });

  it('accepts quotes and a leading equals sign from spreadsheet cells', () => {
    const project = createProject('Sheet Copy');
    const raw = exportJson(project, true);
    const quoted = `"${raw.replace(/"/g, '""')}"`;
    expect(cleanLevelCode(quoted).startsWith('{')).toBe(true);
    expect(importLevel(quoted).project.level.name).toBe('Sheet Copy');
    expect(importLevel(`=${raw}`).project.level.name).toBe('Sheet Copy');
  });

  it('rejects text that is not a level code', () => {
    expect(() => importLevel('not json')).toThrow();
    expect(() => importLevel('{"objects": []}')).toThrow();
  });
});

describe('validation', () => {
  it('reports empty waves and unknown codenames', () => {
    const project = createProject('Broken');
    project.waveList = [createWave(0)];
    project.waveList[0].zombies = [createSpawn('definitely_not_a_zombie')];
    const issues = validate(project);
    expect(issues.some((i) => i.title.includes('不在 ELM 参考表'))).toBe(true);
  });

  it('accepts the bundled demo project', () => {
    const issues = validate(createProject());
    expect(issues.filter((i) => i.severity === 'error')).toHaveLength(0);
  });
});
