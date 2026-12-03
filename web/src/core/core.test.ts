import { describe, it, expect } from 'vitest';
import { createConveyorPlant, createProject, createSpawn, createWave } from './defaults';
import { buildLevel, exportJson, projectCost, waveCost, zombiePool } from './export';
import { importLevel, cleanLevelCode } from './import';
import { validate } from './validate';
import { CHALLENGE_TEMPLATES } from './challenges';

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
      'RTID(Wave1GravestoneEvent0@CurrentLevel)',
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
  it('round-trips a project through export and import', async () => {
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
    const { project: back, warnings } = await importLevel(json);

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

  it('re-exports an imported project to the same level code', async () => {
    const project = createProject('Stable');
    project.waveList = [createWave(0)];
    project.waveList[0].zombies = [createSpawn('mummy')];
    const once = exportJson(project);
    const twice = exportJson((await importLevel(once)).project);
    expect(twice).toBe(once);
  });

  it('accepts quotes and a leading equals sign from spreadsheet cells', async () => {
    const project = createProject('Sheet Copy');
    const raw = exportJson(project, true);
    const quoted = `"${raw.replace(/"/g, '""')}"`;
    expect(cleanLevelCode(quoted).startsWith('{')).toBe(true);
    expect((await importLevel(quoted)).project.level.name).toBe('Sheet Copy');
    expect((await importLevel(`=${raw}`)).project.level.name).toBe('Sheet Copy');
  });

  it('rejects text that is not a level code', async () => {
    await expect(importLevel('not json')).rejects.toThrow();
    await expect(importLevel('{"objects": []}')).rejects.toThrow();
  });
});

describe('advanced modules', () => {
  it('emits and re-imports objective challenges', async () => {
    const project = createProject('Objectives');
    project.objectives.enabled = true;
    project.objectives.challenges = [
      {
        aliases: ['ProtectThePlant'],
        objclass: 'ProtectThePlantChallengeProperties',
        objdata: { Plants: [{ GridX: 3, GridY: 2, PlantType: 'sunflower' }], MustProtectCount: 1 },
      },
    ];
    const level = buildLevel(project);
    const challenge = level.objects.find((o) => o.objclass === 'StarChallengeModuleProperties');
    expect(challenge).toBeTruthy();
    expect((challenge!.objdata as { Challenges: unknown[][] }).Challenges[0]).toHaveLength(1);
    const def = level.objects.find((o) => o.objclass === 'LevelDefinition');
    expect((def!.objdata as { Modules: string[] }).Modules).toContain('RTID(ChallengeModule@CurrentLevel)');

    const back = await importLevel(exportJson(project));
    expect(back.project.objectives.challenges).toHaveLength(1);
    expect(back.project.objectives.enabled).toBe(true);
  });

  it('preserves unknown objects and module registrations across a round trip', async () => {
    const project = createProject('Preserve Me');
    project.extraObjects = [
      { aliases: ['MyCustomModule'], objclass: 'CustomModuleProperties', objdata: { Value: 7 } },
    ];
    project.level.extraModules = ['RTID(MyCustomModule@CurrentLevel)'];

    const once = exportJson(project);
    expect(once).toContain('CustomModuleProperties');
    expect(once).toContain('RTID(MyCustomModule@CurrentLevel)');

    const { project: back } = await importLevel(once);
    expect(back.extraObjects).toHaveLength(1);
    expect(back.extraObjects[0].objclass).toBe('CustomModuleProperties');
    expect(back.level.extraModules).toContain('RTID(MyCustomModule@CurrentLevel)');

    const twice = exportJson(back);
    expect(twice).toContain('CustomModuleProperties');
    expect(twice).toContain('RTID(MyCustomModule@CurrentLevel)');
  });

  it('emits conveyor per-plant settings and level extras', async () => {
    const project = createProject('Extras');
    project.seedBank.conveyor.enabled = true;
    project.seedBank.conveyor.plants = [
      {
        ...createConveyorPlant('sunflower'),
        weight: 3,
        minCount: 0,
        maxCount: 2,
        minWeightFactor: 0.2,
        maxWeightFactor: 0.5,
        maxCountCooldownSeconds: 4,
        maxDelivered: 9,
        forceBoosted: true,
      },
    ];
    project.seedBank.conveyor.speedConditions = [{ id: 's1', speed: 3, maxPackets: 6 }];
    project.seedBank.conveyor.dropDelayConditions = [{ id: 'd1', delay: 4, maxPackets: 2 }];
    project.level.suppressAwardScreen = true;
    project.level.firstIntroNarrative = 'egypt_intro';
    project.level.cooldownMultiplier = 0.5;
    project.level.minigames.boosterama = true;

    const json = exportJson(project);
    const level = JSON.parse(json) as { objects: { objclass: string; objdata: Record<string, unknown> }[] };
    const conveyor = level.objects.find((o) => o.objclass === 'ConveyorSeedBankProperties');
    const plants = (conveyor!.objdata.InitialPlantList as Record<string, unknown>[])[0];
    expect(plants.Weight).toBe(3);
    expect(plants.MinCount).toBe(0);
    expect(plants.MinWeightFactor).toBe(0.2);
    expect(plants.MaxCount).toBe(2);
    expect(plants.MaxDelivered).toBe(9);
    expect(plants.ForceBoosted).toBe(true);

    const def = level.objects.find((o) => o.objclass === 'LevelDefinition');
    expect(def!.objdata.SuppressAwardScreen).toBe(true);
    expect(def!.objdata.FirstIntroNarrative).toBe('egypt_intro');
    expect(level.objects.some((o) => o.objclass === 'PlantCooldownModifierProperties')).toBe(true);
    expect(level.objects.some((o) => o.objclass === 'BoosteramaModuleProperties')).toBe(true);

    const { project: back } = await importLevel(json);
    expect(back.seedBank.conveyor.plants[0].weight).toBe(3);
    expect(back.level.cooldownMultiplier).toBe(0.5);
    expect(back.level.minigames.boosterama).toBe(true);
  });
});

describe('challenge templates and verified keys', () => {
  it('every template builds a valid object or an RTID string', () => {
    for (const tpl of CHALLENGE_TEMPLATES) {
      const value = tpl.make();
      if (typeof value === 'string') {
        expect(value.startsWith('RTID(')).toBe(true);
      } else {
        expect(typeof value.objclass).toBe('string');
        expect(value.objdata && typeof value.objdata === 'object').toBe(true);
      }
    }
  });

  it('exports a mix of challenge objects and module references', async () => {
    const project = createProject('Mixed Challenges');
    project.objectives.enabled = true;
    project.objectives.challenges = [
      { aliases: ['SunUsed'], objclass: 'StarChallengeSunUsedProps', objdata: { MaximumSun: 1500 } },
      'RTID(SaveMowers@LevelModules)',
    ];
    const json = exportJson(project);
    expect(json).toContain('StarChallengeSunUsedProps');
    expect(json).toContain('RTID(SaveMowers@LevelModules)');

    const { project: back } = await importLevel(json);
    expect(back.objectives.challenges).toHaveLength(2);
    expect(typeof back.objectives.challenges[1]).toBe('string');
  });

  it('keeps SelectionMethod preset and writes Level -1 entries', () => {
    const project = createProject('Preset');
    project.seedBank.selectionMethod = 'preset';
    project.seedBank.presetPlants = ['sunflower', 'wallnut'];
    const level = JSON.parse(exportJson(project)) as { objects: { objclass: string; objdata: Record<string, unknown> }[] };
    const bank = level.objects.find((o) => o.objclass === 'SeedBankProperties')!;
    expect(bank.objdata.SelectionMethod).toBe('preset');
    const preset = bank.objdata.PresetPlantList as { PlantType: string; Level: number }[];
    expect(preset[0]).toEqual({ Level: -1, PlantType: 'sunflower' });
  });

  it('writes the first wave delay and auto wave points', () => {
    const project = createProject('Timing');
    project.waves.zombieCountdownFirstWaveSecs = 12;
    project.waves.waveSpendingPoints = 100;
    project.waves.waveSpendingPointIncrement = 20;
    const level = JSON.parse(exportJson(project)) as { objects: { objclass: string; objdata: Record<string, unknown> }[] };
    const manager = level.objects.find((o) => o.objclass === 'WaveManagerProperties')!;
    expect(manager.objdata.ZombieCountdownFirstWaveSecs).toBe(12);
    expect(manager.objdata.WaveSpendingPoints).toBe(100);
    expect(manager.objdata.WaveSpendingPointIncrement).toBe(20);
  });

  it('writes DynamicPlantfood and DynamicZombies when present', () => {
    const project = createProject('Dynamic');
    project.waveList = [createWave(0)];
    project.waveList[0].zombies = [createSpawn('mummy')];
    project.waveList[0].dynamicPlantfood = [1, 1, 0, 0];
    project.escalation.dynamicZombies = [
      {},
      { PointIncrementPerWave: 20, StartingPoints: 100, StartingWave: 5, ZombiePool: ['RTID(mummy@ZombieTypes)'] },
    ];
    const level = JSON.parse(exportJson(project)) as { objects: { objclass: string; objdata: Record<string, unknown> }[] };
    const wave = level.objects.find((o) => o.objclass === 'SpawnZombiesJitteredWaveActionProps')!;
    expect(wave.objdata.DynamicPlantfood).toEqual([1, 1, 0, 0]);
    const wavesModule = level.objects.find((o) => o.objclass === 'WaveManagerModuleProperties')!;
    expect((wavesModule.objdata.DynamicZombies as unknown[]).length).toBe(2);
  });
});

describe('version', () => {
  it('APP_VERSION matches package.json', async () => {
    const pkg = (await import('../../../package.json')).default as { version: string };
    const { APP_VERSION } = await import('./version');
    expect(APP_VERSION).toBe(pkg.version);
  });
});

describe('wave events', () => {
  it('emits event objects and references them from the wave action list', async () => {
    const project = createProject('Events');
    project.waveList = [createWave(0), createWave(1)];
    project.waveList[0].zombies = [createSpawn('mummy')];
    project.waveList[1].zombies = [createSpawn('pirate')];
    project.waveList[1].events = [
      { id: 'e1', kind: 'Storm', objclass: 'StormZombieSpawnerProps', objdata: { Type: 'sandstorm', GroupSize: 2 } },
      { id: 'e2', kind: 'Tidal', objclass: 'TidalChangeWaveActionProps', objdata: { TidalChange: { ChangeAmount: 5, ChangeType: 'absolute' } } },
    ];

    const level = buildLevel(project);
    const manager = level.objects.find((o) => o.objclass === 'WaveManagerProperties')!;
    const waves = (manager.objdata as { Waves: string[][] }).Waves;
    expect(waves[1]).toEqual([
      'RTID(Wave2@CurrentLevel)',
      'RTID(Wave2StormEvent0@CurrentLevel)',
      'RTID(Wave2TidalEvent1@CurrentLevel)',
    ]);
    const storm = level.objects.find((o) => o.objclass === 'StormZombieSpawnerProps')!;
    expect((storm.aliases as string[])[0]).toBe('Wave2StormEvent0');

    const { project: back } = await importLevel(exportJson(project));
    expect(back.waveList[1].events).toHaveLength(2);
    expect(back.waveList[1].events[0].kind).toBe('Storm');
    expect(back.waveList[1].events[1].objclass).toBe('TidalChangeWaveActionProps');
  });

  it('keeps the gravestone grid item type and per-wave forced condition', async () => {
    const project = createProject('Graves');
    project.waveList = [createWave(0)];
    project.waveList[0].zombies = [createSpawn('mummy')];
    project.waveList[0].gravestones = {
      enabled: true,
      count: 4,
      columnStart: 1,
      columnEnd: 5,
      itemType: 'gravestone_egypt',
    };
    project.waveList[0].forcedCondition = 'shrunken';
    project.waveList[0].notificationEvents = ['Play_Eighties_Genre_Transition_Rap'];

    const level = buildLevel(project);
    const graves = level.objects.find((o) => o.objclass === 'SpawnGravestonesWaveActionProps')!;
    const pool = (graves.objdata as { GravestonePool: { Type: string }[] }).GravestonePool[0];
    expect(pool.Type).toBe('RTID(gravestone_egypt@GridItemTypes)');

    const spawn = level.objects.find(
      (o) => o.objclass === 'SpawnZombiesJitteredWaveActionProps',
    )!;
    expect((spawn.objdata as { ForcedCondition: { Condition: string } }).ForcedCondition.Condition).toBe('shrunken');

    const { project: back } = await importLevel(exportJson(project));
    expect(back.waveList[0].gravestones.itemType).toBe('gravestone_egypt');
    expect(back.waveList[0].forcedCondition).toBe('shrunken');
    expect(back.waveList[0].notificationEvents).toEqual(['Play_Eighties_Genre_Transition_Rap']);
  });
});

describe('board modules', () => {
  it('round-trips power tiles, planks, mine carts, win position and jams', async () => {
    const project = createProject('Board');
    project.initial.powerTiles = [
      { id: 't1', group: 'gamma', x: 2, y: 0, propagationDelay: 0.25 },
      { id: 't2', group: 'alpha', x: 0, y: 1, propagationDelay: 0.5 },
    ];
    project.level.planks = { enabled: true, rows: [0, 1, 3, 4] };
    project.level.railcarts = {
      enabled: true,
      type: 'railcart_tutorial',
      carts: [{ id: 'c1', column: 6, row: 1 }],
      rails: [{ id: 'r1', column: 6, rowStart: 0, rowEnd: 4 }],
    };
    project.level.zombieWinPositionX = -80;
    project.level.musicalJams = true;

    const level = buildLevel(project);
    const modules = (level.objects.find((o) => o.objclass === 'LevelDefinition')!.objdata as {
      Modules: string[];
    }).Modules;
    expect(modules).toContain('RTID(FutureLinkedTileGroups@CurrentLevel)');
    expect(modules).toContain('RTID(PiratePlanks@CurrentLevel)');
    expect(modules).toContain('RTID(Rails@CurrentLevel)');
    expect(modules).toContain('RTID(ZA@CurrentLevel)');
    expect(modules).toContain('RTID(MusicalJams@CurrentLevel)');

    const { project: back } = await importLevel(exportJson(project));
    expect(back.initial.powerTiles).toHaveLength(2);
    expect(back.initial.powerTiles[0].group).toBe('gamma');
    expect(back.level.planks.rows).toEqual([0, 1, 3, 4]);
    expect(back.level.railcarts.carts[0].column).toBe(6);
    expect(back.level.railcarts.rails[0].rowEnd).toBe(4);
    expect(back.level.zombieWinPositionX).toBe(-80);
    expect(back.level.musicalJams).toBe(true);
  });

  it('preserves custom zombie type objects added from the template', async () => {
    const project = createProject('Custom Zombie');
    project.extraObjects = [
      {
        aliases: ['NightZombie'],
        objclass: 'ZombieType',
        objdata: { TypeName: 'tutorial', ZombieClass: 'ZombieBasic', Properties: 'RTID(NightZombieProps@CurrentLevel)' },
      },
      {
        aliases: ['NightZombieProps'],
        objclass: 'ZombiePropertySheet',
        objdata: { Hitpoints: 2100000000, EatDPS: 0 },
      },
    ];
    const { project: back } = await importLevel(exportJson(project));
    expect(back.extraObjects).toHaveLength(2);
    expect(back.extraObjects.map((o) => o.objclass)).toEqual(['ZombieType', 'ZombiePropertySheet']);
  });
});

describe('lenient JSON', () => {
  it('imports a level written with # comments and trailing commas', async () => {
    const project = createProject('Loose');
    project.waveList = [createWave(0)];
    project.waveList[0].zombies = [createSpawn('mummy')];
    const pretty = exportJson(project, true);
    const noisy = [
      '# community export',
      pretty
        .replace(/\n\s*"version": 1/, '\n    "version": 1,')
        .replace('{', '{\n  // leading comment'),
    ].join('\n');
    const { project: back } = await importLevel(noisy);
    expect(back.level.name).toBe('Loose');
    expect(back.waveList[0].zombies[0].type).toBe('mummy');
  });

  it('keeps # characters inside strings', async () => {
    const { parseJsonLoose } = await import('./jsonLoose');
    const value = parseJsonLoose('{"#comment": "level #1", "n": 2,}') as Record<string, unknown>;
    expect(value['#comment']).toBe('level #1');
    expect(value.n).toBe(2);
  });
});

describe('module library', () => {
  it('exposes modes and settings with Chinese names', async () => {
    const { modules } = await import('./moduleLibrary');
    expect(modules.length).toBeGreaterThan(50);
    const modes = modules.filter((m) => m.kind === 'mode');
    const settings = modules.filter((m) => m.kind === 'setting');
    expect(modes.length).toBeGreaterThan(30);
    expect(settings.length).toBeGreaterThan(30);
    for (const entry of modules.slice(0, 20)) {
      expect(entry.nameZh.length).toBeGreaterThan(0);
      expect(entry.group.length).toBeGreaterThan(0);
    }
  });

  it('instantiates a settings module and registers a mode', async () => {
    const { modules, instantiateModule, modeRegistrations } = await import('./moduleLibrary');
    const setting = modules.find((m) => m.kind === 'setting' && m.objclass);
    expect(setting).toBeTruthy();
    const object = instantiateModule(setting!);
    expect(typeof object.objclass).toBe('string');
    expect(Array.isArray(object.aliases)).toBe(true);
    const mode = modules.find((m) => m.kind === 'mode');
    expect(mode).toBeTruthy();
    const regs = modeRegistrations(mode!);
    expect(regs.length).toBeGreaterThan(0);
    for (const rtid of regs) expect(rtid.startsWith('RTID(')).toBe(true);
  });

  it('has Chinese field labels for common keys', async () => {
    const { fieldLabel } = await import('./fieldLabels');
    expect(fieldLabel('ColumnStart')).toBe('起始列');
    expect(fieldLabel('GroupSize')).not.toBe('GroupSize');
    expect(fieldLabel('SomethingUnknown')).toBe('SomethingUnknown');
  });
});

describe('conveyor settings', () => {
  it('exports speed/drop-delay conditions and per-plant limits', () => {
    const project = createProject('Conveyor');
    project.seedBank.conveyor = {
      enabled: true,
      manualPacketSpawning: true,
      speedConditions: [
        { id: 's1', speed: 4, maxPackets: 8 },
        { id: 's2', speed: 2, maxPackets: 3 },
      ],
      dropDelayConditions: [{ id: 'd1', delay: 5, maxPackets: 2 }],
      plants: [
        {
          ...createConveyorPlant('sunflower'),
          level: -1,
          weight: 3,
          minCount: 1,
          maxCount: 2,
          minWeightFactor: 0.25,
          maxWeightFactor: 0.75,
          maxCountCooldownSeconds: 6,
          maxDelivered: 10,
          forceBoosted: true,
        },
      ],
    };

    const level = JSON.parse(exportJson(project)) as {
      objects: { objclass: string; objdata: Record<string, unknown> }[];
    };
    const conveyor = level.objects.find((o) => o.objclass === 'ConveyorSeedBankProperties')!;
    expect(conveyor.objdata.ManualPacketSpawning).toBe(true);
    expect((conveyor.objdata.SpeedConditions as unknown[]).length).toBe(2);
    expect((conveyor.objdata.DropDelayConditions as unknown[]).length).toBe(1);
    const plant = (conveyor.objdata.InitialPlantList as Record<string, unknown>[])[0];
    expect(plant.Weight).toBe(3);
    expect(plant.MinCount).toBe(1);
    expect(plant.MinWeightFactor).toBe(0.25);
    expect(plant.MaxDelivered).toBe(10);
    expect(plant.ForceBoosted).toBe(true);
    expect(plant.Level).toBe(-1);
  });

  it('round-trips the extended conveyor through import', async () => {
    const project = createProject('Conveyor RT');
    project.seedBank.conveyor = {
      enabled: true,
      manualPacketSpawning: false,
      speedConditions: [{ id: 's1', speed: 3, maxPackets: 6 }],
      dropDelayConditions: [{ id: 'd1', delay: 4, maxPackets: 2 }],
      plants: [{ ...createConveyorPlant('wallnut'), weight: 2, minCount: 0, maxCount: 3 }],
    };
    const { project: back } = await importLevel(exportJson(project));
    expect(back.seedBank.conveyor.speedConditions[0]).toMatchObject({ speed: 3, maxPackets: 6 });
    expect(back.seedBank.conveyor.dropDelayConditions[0]).toMatchObject({ delay: 4, maxPackets: 2 });
    expect(back.seedBank.conveyor.plants[0]).toMatchObject({ type: 'wallnut', weight: 2, maxCount: 3 });
  });

  it('flags inconsistent conveyor values', () => {
    const project = createProject('Conveyor Bad');
    project.seedBank.conveyor = {
      enabled: true,
      manualPacketSpawning: false,
      speedConditions: [{ id: 's1', speed: 0, maxPackets: 8 }],
      dropDelayConditions: [],
      plants: [{ ...createConveyorPlant('sunflower'), minCount: 5, maxCount: 2, weight: 0 }],
    };
    const issues = validate(project);
    const titles = issues.map((i) => i.title).join(' | ');
    expect(titles).toMatch(/最小数量大于最大数量/);
    expect(titles).toMatch(/权重为 0/);
    expect(titles).toMatch(/速度 ≤ 0/);
  });
});

describe('vanilla level conventions', () => {
  it('registers the escalation module under the vanilla alias', () => {
    const project = createProject('Vanilla');
    project.escalation.enabled = true;
    const level = buildLevel(project);
    const def = level.objects.find((o) => o.objclass === 'LevelDefinition')!;
    const modules = (def.objdata as { Modules: string[] }).Modules;
    expect(modules).toContain('RTID(LevelEscalationModule@CurrentLevel)');
    const escalation = level.objects.find((o) => o.objclass === 'LevelEscalationModuleProperties')!;
    expect((escalation.aliases as string[])[0]).toBe('LevelEscalationModule');
    expect((escalation.objdata as { WaveManagerProps: string }).WaveManagerProps).toBe(
      'RTID(WaveManagerProps@CurrentLevel)',
    );
    const manager = level.objects.find((o) => o.objclass === 'WaveManagerProperties')!;
    expect((manager.aliases as string[])[0]).toBe('WaveManagerProps');
  });

  it('uses FrozenPlantPlacement / FrozenZombiePlacement aliases', () => {
    const project = createProject('Placement');
    project.initial.plants = [{ id: 'p1', type: 'sunflower', x: 0, y: 0 }];
    project.initial.zombies = [{ id: 'z1', type: 'mummy', x: 5, y: 2 }];
    const level = buildLevel(project);
    const plants = level.objects.find((o) => o.objclass === 'InitialPlantProperties')!;
    const zombies = level.objects.find((o) => o.objclass === 'InitialZombieProperties')!;
    expect((plants.aliases as string[])[0]).toBe('FrozenPlantPlacement');
    expect((zombies.aliases as string[])[0]).toBe('FrozenZombiePlacement');
    const modules = (level.objects.find((o) => o.objclass === 'LevelDefinition')!.objdata as {
      Modules: string[];
    }).Modules;
    expect(modules).toContain('RTID(FrozenPlantPlacement@CurrentLevel)');
    expect(modules).toContain('RTID(FrozenZombiePlacement@CurrentLevel)');
  });

  it('round-trips the extra vanilla level keys', async () => {
    const project = createProject('Vanilla Keys');
    project.level.victoryModule = 'ZombossVictoryOutro';
    project.level.lossModule = 'JoustOutro';
    project.level.levelMutator = 'LevelMutator';
    project.level.perksDisabledInLevel = ['moarscore', 'bossbustercannon'];
    project.level.isLevelOfTheDay = true;
    project.level.suppressAccountUpgrades = true;
    project.level.suppressDynamicTutorial = true;
    project.level.completionAchievement = 'ACHIEVE_BEACH';
    project.level.isVasebreaker = true;
    project.level.isDangerRoom = true;
    project.level.fixedPlantLevel = 3;
    project.level.doMusicChanges = false;
    project.level.showZombieThreatAlerts = false;
    project.level.mainObjective = '[SURVIVE]';
    project.level.draperPromo = 'chomper';
    project.level.flickPowerupRightEdgeOffset = -160;

    const level = buildLevel(project);
    const def = level.objects.find((o) => o.objclass === 'LevelDefinition')!.objdata as Record<string, unknown>;
    expect(def.VictoryModule).toBe('RTID(ZombossVictoryOutro@LevelModules)');
    expect(def.LossModule).toBe('RTID(JoustOutro@LevelModules)');
    expect(def.LevelMutator).toBe('RTID(LevelMutator@CurrentLevel)');
    expect(def.PerksDisabledInLevel).toEqual(['moarscore', 'bossbustercannon']);
    expect(def.IsLevelOfTheDay).toBe(true);
    expect(def.FixedPlantLevel).toBe(3);
    expect(def.DoMusicChanges).toBe(false);

    const { project: back } = await importLevel(exportJson(project));
    expect(back.level.victoryModule).toBe('ZombossVictoryOutro');
    expect(back.level.lossModule).toBe('JoustOutro');
    expect(back.level.perksDisabledInLevel).toEqual(['moarscore', 'bossbustercannon']);
    expect(back.level.fixedPlantLevel).toBe(3);
    expect(back.level.doMusicChanges).toBe(false);
    expect(back.level.mainObjective).toBe('[SURVIVE]');
  });
});

describe('game data codex', () => {
  const zombieTypes = {
    objects: [
      { objclass: 'ZombieType', aliases: ['mummy'], objdata: { TypeName: 'mummy', HomeWorld: 'egypt' } },
      { objclass: 'ZombieType', aliases: ['custom_zombie'], objdata: { TypeName: 'custom_zombie' } },
    ],
  };
  const plantTypes = {
    objects: [{ objclass: 'PlantType', aliases: ['sunflower'], objdata: { TypeName: 'sunflower' } }],
  };
  const gridItemTypes = {
    objects: [{ objclass: 'GridItemType', aliases: ['mystery_item'], objdata: { TypeName: 'mystery_item' } }],
  };

  it('classifies game definition files', async () => {
    const { classifyObjects } = await import('./gameCodex');
    const bundle = {
      source: 'test',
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
    } as Parameters<typeof classifyObjects>[1];
    classifyObjects(zombieTypes.objects as never, bundle);
    classifyObjects(plantTypes.objects as never, bundle);
    classifyObjects(gridItemTypes.objects as never, bundle);
    expect(bundle.zombies.map((z) => z.code)).toContain('custom_zombie');
    expect(bundle.plants.map((p) => p.code)).toContain('sunflower');
    expect(bundle.gridItems.map((g) => g.code)).toContain('mystery_item');
  });

  it('merges imported codenames into the built-in lists', async () => {
    const { mergeCodex, mergeZombies, mergePlants, mergeGridItems, builtinCodex } = await import('./gameCodex');
    const imported = {
      ...builtinCodex,
      source: 'imported',
      zombies: [{ code: 'brand_new_zombie', class: 'ZombieType' }],
      plants: [{ code: 'brand_new_plant', class: 'PlantType' }],
      gridItems: [{ code: 'brand_new_item', class: 'GridItemType' }],
    };
    const merged = mergeCodex(builtinCodex, imported);
    expect(mergeZombies(merged).some((z) => z.code === 'brand_new_zombie')).toBe(true);
    expect(mergePlants(merged)).toContain('brand_new_plant');
    expect(mergeGridItems(merged).some((g) => g.code === 'brand_new_item')).toBe(true);
  });
});

describe('game data zip import', () => {
  it('reads a game-data zip and merges its codenames', async () => {
    const { readFileSync } = await import('node:fs');
    const { readZipJson, importCodexFiles, getCodex, clearImportedCodex, mergeZombies } = await import('./gameCodex');
    const buf = readFileSync(new URL('./__fixtures__/game-sample.zip', import.meta.url));
    const file = { arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) } as unknown as File;
    const entries = await readZipJson(file);
    expect(entries.map((e) => e.name)).toContain('ZOMBIETYPES.json');
    const result = importCodexFiles(entries, 'fixture.zip');
    expect(result.accepted).toBeGreaterThanOrEqual(3);
    const codex = getCodex();
    expect(codex.zombies.some((z) => z.code === 'zip_test_zombie')).toBe(true);
    expect(codex.plants.some((p) => p.code === 'zip_test_plant')).toBe(true);
    expect(codex.gridItems.some((g) => g.code === 'zip_test_item')).toBe(true);
    expect(codex.levelModules.some((m) => m.alias === 'ZipTestStage')).toBe(true);
    expect(mergeZombies(codex).some((z) => z.code === 'zip_test_zombie')).toBe(true);
    clearImportedCodex();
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
