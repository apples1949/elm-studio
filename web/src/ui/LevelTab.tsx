import { useMemo } from 'react';
import { Card, Field, TextInput, NumberInput, Select, Toggle, Chip, IconPlus, IconTrash } from './primitives';
import { useEditor } from '../core/store';
import { reference } from '../core/reference';
import { codexStages, useCodex } from '../core/gameCodex';
import { createRailTrack, createRailcart } from '../core/defaults';
import { zhFeature, zhLoot, zhMower, zhRewardParam, zhStage } from '../core/zh';
import type { Dict } from '../i18n';
import type { MusicType } from '../core/types';

export function LevelTab({ t }: { t: Dict }) {
  const { project, update } = useEditor();
  const level = project.level;

  const codex = useCodex();
  const stageOptions = useMemo(() => {
    const known = new Set(reference.stages.map((s) => s.name));
    const extra = codexStages(codex)
      .filter((s) => !known.has(s.name))
      .map((s) => ({ value: s.name, label: `${s.name}（游戏数据 ×${s.count}）` }));
    return [
      ...reference.stages.map((s) => ({
        value: s.name,
        label: zhStage(s.name) ? `${zhStage(s.name)} · ${s.name}` : s.name,
      })),
      ...extra,
    ];
  }, [codex]);
  const mowerOptions = useMemo(
    () => [
      { value: '', label: t.common.none },
      ...reference.mowers.map((m) => ({ value: m, label: zhMower(m) ? `${zhMower(m)} · ${m}` : m })),
    ],
    [t],
  );
  const presentOptions = useMemo(() => {
    const all = new Set([...reference.presentTables.normal, ...reference.presentTables.shiny]);
    return [{ value: '', label: t.common.none }, ...[...all].map((p) => ({ value: p, label: p }))];
  }, [t]);
  const rewardParams = reference.rewardParams;

  const set = <K extends keyof typeof level>(key: K, value: (typeof level)[K]) =>
    update((p) => {
      p.level[key] = value;
      if (key === 'name') p.meta.name = value as string;
      if (key === 'description') p.meta.description = value as string;
    }, `level.${String(key)}`);

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1>{t.level.title}</h1>
          <p className="page__sub">{t.level.identity} · {t.level.economy} · {t.level.rewards}</p>
        </div>
      </div>

      <Card title={t.level.identity}>
        <div className="grid grid--2">
          <Field label="Name" htmlFor="lv-name">
            <TextInput id="lv-name" value={level.name} onChange={(v) => set('name', v)} />
          </Field>
          <Field label="Description" htmlFor="lv-desc">
            <TextInput id="lv-desc" value={level.description} onChange={(v) => set('description', v)} />
          </Field>
          <Field label={t.level.music}>
            <Select<MusicType>
              value={level.music}
              onChange={(v) => set('music', v)}
              options={[
                { value: 'normal', label: t.level.musicNormal },
                { value: 'ultimate', label: t.level.musicUltimate },
                { value: 'minigame', label: t.level.musicMinigame },
              ]}
            />
          </Field>
          <Field label={t.level.stage}>
            <Select value={level.stageModule} onChange={(v) => set('stageModule', v)} options={stageOptions} />
          </Field>
          <Field label={t.level.mower}>
            <Select value={level.mower} onChange={(v) => set('mower', v)} options={mowerOptions} />
          </Field>
          <Field label={t.level.intro} hint="StandardIntro@LevelModules">
            <TextInput mono value={level.intro} onChange={(v) => set('intro', v)} />
          </Field>
          <Field label={t.level.sunDropper} hint="DefaultSunDropper / CustomSunDropper / 留空">
            <Select
              value={level.sunDropper}
              onChange={(v) => set('sunDropper', v)}
              options={[
                { value: '', label: t.common.none },
                { value: 'DefaultSunDropper', label: 'DefaultSunDropper' },
                { value: 'CustomSunDropper', label: 'CustomSunDropper' },
              ]}
            />
          </Field>
          <Field label={t.level.levelNumber} hint={t.common.optional}>
            <NumberInput value={level.levelNumber} min={1} onChange={(v) => set('levelNumber', v)} />
          </Field>
        </div>
      </Card>

      <Card title={t.level.economy}>
        <div className="grid grid--4">
          <Field label={t.level.startingSun}>
            <NumberInput value={level.startingSun} min={0} onChange={(v) => set('startingSun', v ?? 0)} />
          </Field>
          <Field label={t.level.startingPlantfood}>
            <NumberInput value={level.startingPlantfood} min={0} onChange={(v) => set('startingPlantfood', v ?? 0)} />
          </Field>
          <Field label={t.level.plantLevel}>
            <NumberInput value={level.plantLevel} min={1} onChange={(v) => set('plantLevel', v ?? 1)} />
          </Field>
          <Field label={t.level.zombieLevel}>
            <NumberInput value={level.zombieLevel} min={1} onChange={(v) => set('zombieLevel', v ?? 1)} />
          </Field>
          <Field label={t.level.gridItemLevel}>
            <NumberInput value={level.gridItemLevel} min={1} onChange={(v) => set('gridItemLevel', v ?? 1)} />
          </Field>
          <Field label={t.level.addBonusSun}>
            <Toggle checked={level.addBonusStartingSun} onChange={(v) => set('addBonusStartingSun', v)} label={t.level.addBonusSun} />
          </Field>
        </div>
      </Card>

      <Card title={t.level.rewards}>
        <div className="grid grid--2">
          <Field label={t.level.firstRewardType}>
            <TextInput mono value={level.firstRewardType} onChange={(v) => set('firstRewardType', v)} placeholder="collectable" list="reward-types" />
          </Field>
          <Field label={t.level.firstRewardParam}>
            <TextInput mono value={level.firstRewardParam} onChange={(v) => set('firstRewardParam', v)} placeholder="moneybag" list="reward-params" />
          </Field>
          <Field label={t.level.replayRewardType}>
            <TextInput mono value={level.replayRewardType} onChange={(v) => set('replayRewardType', v)} list="reward-types" />
          </Field>
          <Field label={t.level.replayRewardParam}>
            <TextInput mono value={level.replayRewardParam} onChange={(v) => set('replayRewardParam', v)} list="reward-params" />
          </Field>
          <Field label={t.level.loot}>
            <Select
              value={level.loot}
              onChange={(v) => set('loot', v)}
              options={['DefaultLoot', 'NoLoot', 'DangerRoomLoot', 'WhackLoot'].map((v) => ({
                value: v,
                label: zhLoot(v) ? `${zhLoot(v)} · ${v}` : v,
              }))}
            />
          </Field>
          <div />
          <Field label={t.level.normalPresent}>
            <Select value={level.normalPresentTable} onChange={(v) => set('normalPresentTable', v)} options={presentOptions} />
          </Field>
          <Field label={t.level.shinyPresent}>
            <Select value={level.shinyPresentTable} onChange={(v) => set('shinyPresentTable', v)} options={presentOptions} />
          </Field>
        </div>
        <datalist id="reward-params">
          {rewardParams.map((r) => (
            <option key={r} value={r} label={zhRewardParam(r) ?? r} />
          ))}
        </datalist>
        <datalist id="reward-types">
          <option value="collectable" />
          <option value="unlock_plant" />
          <option value="pinata" />
          <option value="upgrade" />
          <option value="worldtrophy" />
          <option value="note" />
          <option value="giftbox" />
          <option value="powerupgadget" />
        </datalist>
      </Card>

      <Card title={t.level.graves}>
        <div className="grid grid--4">
          <Field label={t.level.enable}>
            <Toggle
              checked={level.gravestones.enabled}
              onChange={(v) =>
                update((p) => {
                  p.level.gravestones.enabled = v;
                })
              }
              label={level.gravestones.enabled ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.level.graveCount}>
            <NumberInput
              value={level.gravestones.count}
              min={0}
              onChange={(v) =>
                update((p) => {
                  p.level.gravestones.count = v ?? 0;
                }, 'graves.count')
              }
            />
          </Field>
          <Field label={`${t.level.graveColumns} (start)`}>
            <NumberInput
              value={level.gravestones.columnStart}
              min={0}
              max={12}
              onChange={(v) =>
                update((p) => {
                  p.level.gravestones.columnStart = v ?? 0;
                }, 'graves.start')
              }
            />
          </Field>
          <Field label={`${t.level.graveColumns} (end)`}>
            <NumberInput
              value={level.gravestones.columnEnd}
              min={0}
              max={12}
              onChange={(v) =>
                update((p) => {
                  p.level.gravestones.columnEnd = v ?? 0;
                }, 'graves.end')
              }
            />
          </Field>
        </div>
      </Card>

      <Card title={t.level.lastStand}>
        <div className="grid grid--3">
          <Field label={t.level.enable}>
            <Toggle
              checked={level.lastStand.enabled}
              onChange={(v) =>
                update((p) => {
                  p.level.lastStand.enabled = v;
                })
              }
              label={level.lastStand.enabled ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.level.lastStandSun}>
            <NumberInput
              value={level.lastStand.startingSun}
              min={0}
              onChange={(v) =>
                update((p) => {
                  p.level.lastStand.startingSun = v ?? 0;
                }, 'ls.sun')
              }
            />
          </Field>
          <Field label={t.level.lastStandPf}>
            <NumberInput
              value={level.lastStand.startingPlantfood}
              min={0}
              onChange={(v) =>
                update((p) => {
                  p.level.lastStand.startingPlantfood = v ?? 0;
                }, 'ls.pf')
              }
            />
          </Field>
        </div>
      </Card>

      <Card title={t.level.toggles}>
        <div className="grid grid--2">
          <Toggle checked={level.forceToWorldMap} onChange={(v) => set('forceToWorldMap', v)} label={t.level.forceToWorldMap} />
          <Toggle
            checked={level.repeatPlayForceToWorldMap}
            onChange={(v) => set('repeatPlayForceToWorldMap', v)}
            label={t.level.repeatForceToWorldMap}
          />
          <Toggle checked={level.forceWarpTunnel} onChange={(v) => set('forceWarpTunnel', v)} label={t.level.forceWarpTunnel} />
          <Toggle checked={level.disableRestart} onChange={(v) => set('disableRestart', v)} label={t.level.disableRestart} />
          <Toggle
            checked={level.gameOverDialogShowBrain}
            onChange={(v) => set('gameOverDialogShowBrain', v)}
            label={t.level.gameOverBrain}
          />
        </div>
        <div className="divider" />
        <Field label={t.level.levelJam} hint="WaveManagerProperties.LevelJam（如 jam_eighties）">
          <TextInput mono value={level.levelJam} onChange={(v) => set('levelJam', v)} />
        </Field>
      </Card>

      <Card title={t.level.features}>
        <div className="chips">
          {level.gameFeatures.length === 0 && <span className="faint small">—</span>}
          {level.gameFeatures.map((f) => (
            <Chip
              key={f}
              accent
              title={f}
              onRemove={() =>
                update((p) => {
                  p.level.gameFeatures = p.level.gameFeatures.filter((x) => x !== f);
                })
              }
            >
              {zhFeature(f) ?? f}
            </Chip>
          ))}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() =>
              update((p) => {
                for (const f of reference.gameFeatures) if (!p.level.gameFeatures.includes(f)) p.level.gameFeatures.push(f);
              })
            }
          >
            <IconPlus size={14} /> {t.common.add} ({reference.gameFeatures.length})
          </button>
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() =>
              update((p) => {
                p.level.gameFeatures = [];
              })
            }
          >
            {t.common.clear}
          </button>
        </div>
      </Card>

      <Card title={t.level.planks}>
        <div className="grid grid--3">
          <Field label={t.level.enable}>
            <Toggle
              checked={level.planks.enabled}
              onChange={(v) =>
                update((p) => {
                  p.level.planks.enabled = v;
                })
              }
              label={level.planks.enabled ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.level.plankRows} hint="PiratePlankProperties.PlankRows">
            <TextInput
              mono
              value={level.planks.rows.join(', ')}
              onChange={(v) =>
                update((p) => {
                  p.level.planks.rows = v
                    .split(',')
                    .map((x) => Number(x.trim()))
                    .filter((n) => Number.isFinite(n));
                }, 'planks.rows')
              }
            />
          </Field>
        </div>
      </Card>

      <Card title={t.level.railcarts}>
        <div className="grid grid--3" style={{ marginBottom: 12 }}>
          <Field label={t.level.enable}>
            <Toggle
              checked={level.railcarts.enabled}
              onChange={(v) =>
                update((p) => {
                  p.level.railcarts.enabled = v;
                })
              }
              label={level.railcarts.enabled ? t.common.yes : t.common.no}
            />
          </Field>
          <Field label={t.level.railcartType} hint="RailcartType">
            <TextInput
              mono
              value={level.railcarts.type}
              onChange={(v) =>
                update((p) => {
                  p.level.railcarts.type = v;
                }, 'rails.type')
              }
            />
          </Field>
        </div>
        <div className="grid grid--2">
          <div>
            <div className="row row--tight" style={{ marginBottom: 6 }}>
              <strong className="small">{t.level.carts}</strong>
              <span style={{ flex: 1 }} />
              <button
                type="button"
                className="btn btn--sm"
                onClick={() =>
                  update((p) => {
                    p.level.railcarts.carts.push(createRailcart());
                  })
                }
              >
                <IconPlus size={13} />
              </button>
            </div>
            {level.railcarts.carts.length === 0 && <span className="faint small">—</span>}
            {level.railcarts.carts.map((cart) => (
              <div key={cart.id} className="row row--tight" style={{ marginBottom: 4 }}>
                <NumberInput
                  value={cart.column}
                  min={0}
                  max={8}
                  onChange={(v) =>
                    update((p) => {
                      const row = p.level.railcarts.carts.find((x) => x.id === cart.id);
                      if (row) row.column = v ?? 0;
                    }, `cart.${cart.id}.c`)
                  }
                />
                <NumberInput
                  value={cart.row}
                  min={0}
                  max={4}
                  onChange={(v) =>
                    update((p) => {
                      const row = p.level.railcarts.carts.find((x) => x.id === cart.id);
                      if (row) row.row = v ?? 0;
                    }, `cart.${cart.id}.r`)
                  }
                />
                <button
                  type="button"
                  className="btn btn--sm btn--ghost btn--icon"
                  onClick={() =>
                    update((p) => {
                      p.level.railcarts.carts = p.level.railcarts.carts.filter((x) => x.id !== cart.id);
                    })
                  }
                >
                  <IconTrash size={13} />
                </button>
              </div>
            ))}
          </div>
          <div>
            <div className="row row--tight" style={{ marginBottom: 6 }}>
              <strong className="small">{t.level.rails}</strong>
              <span style={{ flex: 1 }} />
              <button
                type="button"
                className="btn btn--sm"
                onClick={() =>
                  update((p) => {
                    p.level.railcarts.rails.push(createRailTrack());
                  })
                }
              >
                <IconPlus size={13} />
              </button>
            </div>
            {level.railcarts.rails.length === 0 && <span className="faint small">—</span>}
            {level.railcarts.rails.map((track) => (
              <div key={track.id} className="row row--tight" style={{ marginBottom: 4 }}>
                <NumberInput
                  value={track.column}
                  min={0}
                  max={8}
                  onChange={(v) =>
                    update((p) => {
                      const row = p.level.railcarts.rails.find((x) => x.id === track.id);
                      if (row) row.column = v ?? 0;
                    }, `rail.${track.id}.c`)
                  }
                />
                <NumberInput
                  value={track.rowStart}
                  min={0}
                  max={4}
                  onChange={(v) =>
                    update((p) => {
                      const row = p.level.railcarts.rails.find((x) => x.id === track.id);
                      if (row) row.rowStart = v ?? 0;
                    }, `rail.${track.id}.s`)
                  }
                />
                <NumberInput
                  value={track.rowEnd}
                  min={0}
                  max={4}
                  onChange={(v) =>
                    update((p) => {
                      const row = p.level.railcarts.rails.find((x) => x.id === track.id);
                      if (row) row.rowEnd = v ?? 4;
                    }, `rail.${track.id}.e`)
                  }
                />
                <button
                  type="button"
                  className="btn btn--sm btn--ghost btn--icon"
                  onClick={() =>
                    update((p) => {
                      p.level.railcarts.rails = p.level.railcarts.rails.filter((x) => x.id !== track.id);
                    })
                  }
                >
                  <IconTrash size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card title={t.level.zombieWinX + ' / ' + t.level.musicalJams}>
        <div className="grid grid--3">
          <Field label={t.level.zombieWinX} hint="留空 = 不生成模块">
            <NumberInput
              value={level.zombieWinPositionX}
              step={1}
              onChange={(v) => set('zombieWinPositionX', v)}
            />
          </Field>
          <Field label={t.level.musicalJams}>
            <Toggle
              checked={level.musicalJams}
              onChange={(v) => set('musicalJams', v)}
              label={level.musicalJams ? t.common.yes : t.common.no}
            />
          </Field>
        </div>
      </Card>

      <Card title={t.level.metaKeys}>
        <p className="faint small" style={{ marginTop: 0 }}>
          {t.level.metaKeysHint}
        </p>
        <div className="grid grid--2">
          <Field label={t.level.victoryModule} hint="VictoryModule（@LevelModules）">
            <TextInput mono value={level.victoryModule} onChange={(v) => set('victoryModule', v)} placeholder="ZombossVictoryOutro" />
          </Field>
          <Field label={t.level.lossModule} hint="LossModule（@LevelModules）">
            <TextInput mono value={level.lossModule} onChange={(v) => set('lossModule', v)} placeholder="JoustOutro" />
          </Field>
          <Field label={t.level.levelMutator} hint="LevelMutator（@CurrentLevel）">
            <TextInput mono value={level.levelMutator} onChange={(v) => set('levelMutator', v)} placeholder="LevelMutator" />
          </Field>
          <Field label={t.level.mainObjective} hint="MainObjective">
            <TextInput mono value={level.mainObjective} onChange={(v) => set('mainObjective', v)} placeholder="[SURVIVE_ZOMBIE_ATTACK]" />
          </Field>
          <Field label={t.level.completionAchievement} hint="CompletionAchievement">
            <TextInput mono value={level.completionAchievement} onChange={(v) => set('completionAchievement', v)} />
          </Field>
          <Field label={t.level.draperPromo} hint="DraperPromo">
            <TextInput mono value={level.draperPromo} onChange={(v) => set('draperPromo', v)} />
          </Field>
          <Field label={t.level.perksDisabled} hint="PerksDisabledInLevel（逗号分隔）">
            <TextInput
              mono
              value={level.perksDisabledInLevel.join(', ')}
              onChange={(v) =>
                update((p) => {
                  p.level.perksDisabledInLevel = v
                    .split(',')
                    .map((x) => x.trim())
                    .filter(Boolean);
                }, 'level.perks')
              }
            />
          </Field>
          <Field label={t.level.fixedPlantLevel}>
            <NumberInput value={level.fixedPlantLevel} min={0} onChange={(v) => set('fixedPlantLevel', v)} />
          </Field>
          <Field label={t.level.randomLevelSet} hint="RandomLevelSet">
            <TextInput
              mono
              value={level.randomLevelSet.join(', ')}
              onChange={(v) =>
                update((p) => {
                  p.level.randomLevelSet = v
                    .split(',')
                    .map((x) => x.trim())
                    .filter(Boolean);
                }, 'level.randomSet')
              }
            />
          </Field>
          <Field label={t.level.flickOffset}>
            <NumberInput value={level.flickPowerupRightEdgeOffset} onChange={(v) => set('flickPowerupRightEdgeOffset', v)} />
          </Field>
          <Field label={t.level.doMusicChanges}>
            <Select
              value={level.doMusicChanges === null ? 'unset' : level.doMusicChanges ? 'true' : 'false'}
              onChange={(v) => set('doMusicChanges', v === 'unset' ? null : v === 'true')}
              options={[
                { value: 'unset', label: t.level.triState },
                { value: 'true', label: t.common.yes },
                { value: 'false', label: t.common.no },
              ]}
            />
          </Field>
          <Field label={t.level.showThreatAlerts}>
            <Select
              value={level.showZombieThreatAlerts === null ? 'unset' : level.showZombieThreatAlerts ? 'true' : 'false'}
              onChange={(v) => set('showZombieThreatAlerts', v === 'unset' ? null : v === 'true')}
              options={[
                { value: 'unset', label: t.level.triState },
                { value: 'true', label: t.common.yes },
                { value: 'false', label: t.common.no },
              ]}
            />
          </Field>
        </div>
        <div className="divider" />
        <div className="grid grid--3">
          <Toggle checked={level.isLevelOfTheDay} onChange={(v) => set('isLevelOfTheDay', v)} label={t.level.isLotd} />
          <Toggle checked={level.suppressAccountUpgrades} onChange={(v) => set('suppressAccountUpgrades', v)} label={t.level.suppressAccountUpgrades} />
          <Toggle checked={level.suppressDynamicTutorial} onChange={(v) => set('suppressDynamicTutorial', v)} label={t.level.suppressDynamicTutorial} />
          <Toggle checked={level.isVasebreaker} onChange={(v) => set('isVasebreaker', v)} label={t.level.isVasebreaker} />
          <Toggle checked={level.isDangerRoom} onChange={(v) => set('isDangerRoom', v)} label={t.level.isDangerRoom} />
          <Toggle checked={level.replayForceToWorldMap} onChange={(v) => set('replayForceToWorldMap', v)} label={t.level.replayForceToWorldMap} />
          <Toggle checked={level.useTutorialOutro} onChange={(v) => set('useTutorialOutro', v)} label={t.level.useTutorialOutro} />
        </div>
      </Card>

      <Card title={t.level.narratives}>
        <div className="grid grid--2">
          <Field label={t.level.firstIntro}>
            <TextInput mono value={level.firstIntroNarrative} onChange={(v) => set('firstIntroNarrative', v)} placeholder="egypt_intro" />
          </Field>
          <Field label={t.level.repeatIntro}>
            <TextInput mono value={level.repeatIntroNarrative} onChange={(v) => set('repeatIntroNarrative', v)} />
          </Field>
          <Field label={t.level.firstOutro}>
            <TextInput mono value={level.firstOutroNarrative} onChange={(v) => set('firstOutroNarrative', v)} />
          </Field>
          <Field label={t.level.repeatOutro}>
            <TextInput mono value={level.repeatOutroNarrative} onChange={(v) => set('repeatOutroNarrative', v)} />
          </Field>
          <Field label={t.level.forceNextLevel} hint="ForceNextLevel">
            <TextInput mono value={level.forceNextLevel} onChange={(v) => set('forceNextLevel', v)} />
          </Field>
          <Field label={t.level.powerupSet} hint="LevelPowerupSet">
            <TextInput mono value={level.levelPowerupSet} onChange={(v) => set('levelPowerupSet', v)} />
          </Field>
        </div>
        <div className="divider" />
        <div className="grid grid--3">
          <Toggle checked={level.suppressAwardScreen} onChange={(v) => set('suppressAwardScreen', v)} label={t.level.suppressAwardScreen} />
          <Toggle checked={level.disableSaveGame} onChange={(v) => set('disableSaveGame', v)} label={t.level.disableSaveGame} />
          <Toggle checked={level.suppressPlantfoodPurchase} onChange={(v) => set('suppressPlantfoodPurchase', v)} label={t.level.suppressPlantfoodPurchase} />
          <Toggle checked={level.disablePlantBoosts} onChange={(v) => set('disablePlantBoosts', v)} label={t.level.disablePlantBoosts} />
          <Toggle checked={level.suppressSunSpawn} onChange={(v) => set('suppressSunSpawn', v)} label={t.level.suppressSunSpawn} />
        </div>
      </Card>

      <Card title={t.level.cooldown}>
        <div className="grid grid--2">
          <Field label={t.level.cooldown} hint="留空 = 不生成模块 (植物冷却不变)">
            <NumberInput
              value={level.cooldownMultiplier}
              step={0.05}
              min={0}
              max={2}
              onChange={(v) => set('cooldownMultiplier', v)}
            />
          </Field>
          <Field label={t.level.cooldownHomeworld} hint="HomeworldToExcludeFromOverride">
            <TextInput mono value={level.cooldownHomeworldExclude} onChange={(v) => set('cooldownHomeworldExclude', v)} />
          </Field>
          <Field label={t.level.difficulty} hint="DifficultyRulesType（例如 RiftDifficulty）">
            <TextInput mono value={level.difficultyRulesType} onChange={(v) => set('difficultyRulesType', v)} />
          </Field>
        </div>
      </Card>

      <Card title={t.level.minigames}>
        <div className="grid grid--3">
          <Toggle
            checked={level.minigames.boosterama}
            onChange={(v) =>
              update((p) => {
                p.level.minigames.boosterama = v;
              })
            }
            label={t.level.boosterama}
          />
          <Toggle
            checked={level.minigames.invisighoul}
            onChange={(v) =>
              update((p) => {
                p.level.minigames.invisighoul = v;
              })
            }
            label={t.level.invisighoul}
          />
          <Toggle
            checked={level.minigames.columnMinigame}
            onChange={(v) =>
              update((p) => {
                p.level.minigames.columnMinigame = v;
              })
            }
            label={t.level.columnMinigame}
          />
          <Toggle
            checked={level.minigames.bowlingLine}
            onChange={(v) =>
              update((p) => {
                p.level.minigames.bowlingLine = v;
              })
            }
            label={t.level.bowlingLine}
          />
          <Field label={t.level.bowlingFoulLine}>
            <NumberInput
              value={level.minigames.bowlingFoulLine}
              min={0}
              max={8}
              onChange={(v) =>
                update((p) => {
                  p.level.minigames.bowlingFoulLine = v;
                }, 'mini.bowl')
              }
            />
          </Field>
          <Toggle
            checked={level.minigames.notOKCorral}
            onChange={(v) =>
              update((p) => {
                p.level.minigames.notOKCorral = v;
              })
            }
            label={t.level.notOKCorral}
          />
          <Field label={t.level.notOKCorralBegin}>
            <TextInput
              mono
              value={level.minigames.notOKCorralBeginString}
              onChange={(v) =>
                update((p) => {
                  p.level.minigames.notOKCorralBeginString = v;
                }, 'mini.corral')
              }
            />
          </Field>
        </div>
      </Card>

      <Card title={t.level.resourceGroups}>
        <Field label={t.level.resourceGroups} hint={t.level.resourceHint}>
          <TextInput
            mono
            value={level.resourceGroups.join(', ')}
            placeholder="DelayLoad_Background_Beach, AudioEgypt"
            onChange={(v) =>
              update((p) => {
                p.level.resourceGroups = v
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean);
              }, 'level.resourceGroups')
            }
          />
        </Field>
      </Card>
    </div>
  );
}
