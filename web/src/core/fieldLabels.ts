/**
 * Chinese labels for common `objdata` keys, so auto-generated parameter forms
 * read like real settings instead of raw JSON keys.
 */
export const FIELD_LABELS: Record<string, string> = {
  // timing / positions
  ColumnStart: '起始列',
  ColumnEnd: '结束列',
  Row: '行',
  GridX: '列 X',
  GridY: '行 Y',
  mX: 'X',
  mY: 'Y',
  GroupSize: '每组数量',
  TimeBetweenGroups: '组间间隔(秒)',
  TimeBeforeFullSpawn: '完全出现前时间',
  ZombieFallTime: '降落时间',
  ZombieSpawnWaitTime: '僵尸出现等待',
  AdditionalPlantfood: '额外能量豆',
  AdditionalSun: '额外阳光',
  SunAmountToDrop: '掉落阳光',
  ZombieCount: '僵尸数量',
  ZombieName: '僵尸代号',
  ZombieInsideBallType: '球内僵尸代号',
  HasPlantfood: '携带能量豆',
  Behavior: '行为(0慢/1快)',
  SpeedBeforeImpact: '撞击前速度',
  SwashbucklerCount: '飞索僵尸数',
  SpiderCount: '小鬼数量',
  SpiderZombieName: '小鬼代号',
  WaveStartMessage: '波次提示语',
  Wave: '波次',
  WaveCount: '波次总数',
  WavesPerFlag: '每旗波数',
  FlagCount: '旗数',
  StartingPoints: '起始点数',
  PointIncrementPerWave: '每波点数递增',
  PlantfoodToSpawnCount: '能量豆生成数',
  StartingWave: '起始波',
  ZombiePool: '僵尸池',
  // gravestones / grid items
  GravestonePool: '障碍物池',
  ExtraGridItems: '额外障碍物',
  SpawnPositionsPool: '生成位置',
  RandomPlacement: '随机放置',
  DisplacePlants: '挤飞植物',
  GridClassesToDestroy: '摧毁的障碍物类',
  SpawnEffectAnimID: '出现动画',
  SpawnSoundID: '出现音效',
  TypeName: '类型代号',
  GridItemType: '障碍物类型',
  GridItemsToDestroy: '摧毁数量',
  GridTypes: '障碍物类型',
  // board
  Group: '组',
  Location: '位置',
  PropagationDelay: '传导延迟',
  PlankRows: '甲板行',
  RailcartType: '矿车类型',
  Railcarts: '矿车',
  Rails: '轨道',
  Column: '列',
  RowStart: '起行',
  RowEnd: '止行',
  ZombieWinPositionX: '僵尸获胜位置X',
  TidalChange: '潮汐变化',
  ChangeAmount: '变化量',
  ChangeType: '变化类型',
  Winds: '风',
  Direction: '方向',
  // waves / events
  Type: '类型',
  Zombies: '僵尸列表',
  Settings: '设置',
  NotificationEvents: '通知事件',
  ForcedCondition: '强制状态',
  Condition: '状态',
  AdditionalPlantfoodOverride: '覆盖能量豆',
  // challenges
  MaximumSun: '阳光上限',
  TargetSun: '目标阳光',
  TargetScore: '目标分数',
  MaximumPlants: '植物上限',
  MaximumPlantsLost: '植物损失上限',
  NumZombiesToKill: '击杀数量',
  ZombiesToKill: '击杀数量',
  Time: '时间(秒)',
  MustProtectCount: '保护数量',
  Plants: '植物列表',
  TargetDistance: '目标距离',
  Description: '描述',
  DescriptionFailure: '失败描述',
  DescriptiveName: '显示名',
  ChallengeDescription: '挑战描述',
  NumZombieConditionsToApply: '施加条件次数',
  ConditionToInflict: '施加的条件',
  IncludeBurnedToAsh: '包含烧成灰',
  IncludeElectrified: '包含电击',
  TypesToKill: '击杀类型',
  ListType: '名单类型',
  List: '名单',
  // levels / scoring
  StartingPlantfood: '初始能量豆',
  StartingSun: '初始阳光',
  PlantBonusMultiplier: '植物加成倍率',
  PlantBonuses: '植物加成',
  ScoringRulesType: '计分规则',
  DifficultyRulesType: '难度规则',
  PortionType: '比例类型',
  // seed bank
  SelectionMethod: '选择方式',
  PresetPlantList: '预设植物',
  PlantIncludeList: '白名单',
  PlantExcludeList: '黑名单',
  OverrideSeedSlotsCount: '卡槽数量覆盖',
  PlantType: '植物代号',
  Level: '等级',
  Weight: '权重',
  MaxCount: '最大数量',
  MinCount: '最小数量',
  MaxWeightFactor: '最大权重系数',
  MinWeightFactor: '最小权重系数',
  MaxCountCooldownSeconds: '满额冷却(秒)',
  MaxDelivered: '最多投放',
  ForceBoosted: '强制强化',
  // zombie / grid item defs
  Hitpoints: '生命值',
  EatDPS: '啃食DPS',
  Speed: '速度',
  Cost: '花费',
  Weight2: '权重',
  WavePointCost: '波次点数',
  ZombieClass: '僵尸类',
  Properties: '属性表',
  ResourceGroups: '资源组',
  AudioGroups: '音频组',
  AnimRigClass: '动画骨架',
  PopAnim: 'PopAnim',
  HomeWorld: '所属世界',
  IsBasicZombie: '基础僵尸',
  Placeable: '可放置',
  CanSpawnPlantFood: '可掉能量豆',
  ChillInsteadOfFreeze: '冰冻改为减速',
  // generic
  Aliases: '别名',
  Aliases2: '别名',
  Name: '名称',
  NameMultiLanguage: '多语言名称',
  WrittenBy: '作者',
  Value: '值',
  Overrides: '覆盖表',
  LootOverride: '掉落覆盖',
  ZombieType: '僵尸类型',
  GridItem: '障碍物',
  Sprite: '贴图',
  Animation: '动画',
};

import annotated from '../data/annotatedSpec.json';

/** Chinese descriptions harvested from the annotated spec (fallback source). */
const FIELD_DOCS = (annotated as unknown as { fieldDocs?: Record<string, string> }).fieldDocs ?? {};

export function fieldLabel(key: string): string {
  return FIELD_LABELS[key] ?? FIELD_DOCS[key] ?? key;
}

/** Chinese name for a module RTID such as `RTID(SeedBank@CurrentLevel)`. */
export function moduleLabel(rtid: string): string {
  const names = (annotated as unknown as { moduleNames?: Record<string, string> }).moduleNames ?? {};
  const usable = (value: string | undefined): string | undefined =>
    value && value.length >= 2 && !value.includes('未知') && !value.includes('必填') ? value : undefined;
  const direct = usable(names[rtid]);
  if (direct) return direct;
  const alias = /^RTID\(\s*([^@()]+?)\s*@/.exec(rtid)?.[1];
  const byAlias = alias ? usable(names[alias]) : undefined;
  return byAlias ?? rtid;
}
