export const RARITY_ORDER = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
] as const;
export type Rarity = (typeof RARITY_ORDER)[number];

export const EQUIP_SLOTS = ['weapon', 'armor', 'accessory'] as const;
export type EquipSlot = (typeof EQUIP_SLOTS)[number];

export type AreaId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 'infinite';
export type NormalAreaId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type NormalBossId =
  | 'whispy_woods'
  | 'kracko'
  | 'dyna_blade'
  | 'king_dedede'
  | 'meta_knight'
  | 'marx'
  | 'magolor';

export type TrueBossId =
  | 'masked_dedede'
  | 'galacta_knight'
  | 'marx_soul'
  | 'morpho_knight';

export type BossId = NormalBossId | TrueBossId | 'infinite_guardian';

export type CopyAbilityId =
  | 'sword'
  | 'hammer'
  | 'fire'
  | 'ice'
  | 'beam'
  | 'cutter'
  | 'bomb'
  | 'plasma'
  | 'tornado'
  | 'mirror'
  | 'stone'
  | 'crash'
  | 'mike'
  | 'cook'
  | 'ufo'
  | 'sleep'
  | 'ultra_sword';

export type CompanionId =
  | 'bandana_waddle_dee'
  | 'kirby'
  | 'king_dedede'
  | 'meta_knight'
  | 'animal_friends'
  | 'magolor';

export type RelicId =
  | 'maxim_tomato'
  | 'warp_star'
  | 'invincible_candy'
  | 'energy_drink'
  | 'star_rod'
  | 'galaxia'
  | 'dedede_hammer'
  | 'master_crown'
  | 'dragoon'
  | 'hydra';

export type RelicPartId =
  | 'dragoon_a'
  | 'dragoon_b'
  | 'dragoon_c'
  | 'hydra_a'
  | 'hydra_b'
  | 'hydra_c';

export type StatusEffectId = 'burn' | 'freeze' | 'shock' | 'stun' | 'curse';

export type StatKey =
  | 'hp'
  | 'atk'
  | 'def'
  | 'spd'
  | 'critRate'
  | 'critDmg'
  | 'armorPen'
  | 'statusResist'
  | 'dropRate'
  | 'expMult'
  | 'starMult'
  | 'regenPct'
  | 'trueBossDmg'
  | 'skillPower';

export type Affix = {
  id: string;
  label: string;
  stat: StatKey;
  value: number;
  kind: 'prefix' | 'suffix';
  isPercent: boolean;
  locked?: boolean;
};

export type EquipmentItem = {
  id: string;
  name: string;
  baseId: string;
  slot: EquipSlot;
  rarity: Rarity;
  level: number;
  enhance: number;
  baseStats: Partial<Record<StatKey, number>>;
  affixes: Affix[];
  locked: boolean;
  score: number;
  createdAt: number;
  originArea?: AreaId;
};

export type CopyAbilityState = {
  unlocked: boolean;
  level: number;
};

export type PrestigeUpgradeId =
  | 'star_power'
  | 'star_vitality'
  | 'star_speed'
  | 'star_fortune'
  | 'star_scholar'
  | 'warp_clock'
  | 'star_smith'
  | 'star_resonance';

export type AchievementId =
  | 'first_boss'
  | 'clear_area_3'
  | 'clear_area_5'
  | 'clear_main'
  | 'first_prestige'
  | 'prestige_3'
  | 'prestige_6'
  | 'arena_clear'
  | 'true_arena_clear'
  | 'halberd_unlock'
  | 'sleep_awakened'
  | 'ultra_sword_unlocked'
  | 'craft_dragoon'
  | 'craft_hydra'
  | 'first_epic'
  | 'first_legendary'
  | 'first_mythic'
  | 'enhance_10'
  | 'all_companions'
  | 'relic_collector'
  | 'infinite_10'
  | 'infinite_30'
  | 'infinite_50'
  | 'compendium_100';

export type TomatoSlot = 'maxim' | 'normal' | 'empty';

export type ArenaMode = 'arena' | 'true_arena';

export type ArenaState = {
  mode: ArenaMode;
  active: boolean;
  bossOrder: BossId[];
  currentIndex: number;
  currentHp: number;
  maxHp: number;
  tomatoes: TomatoSlot[];
  inRest: boolean;
  wins: number;
  startedAt: number;
};

export type EnemyAiKind = 'normal' | 'scarfy' | 'gordo' | 'mini_boss';
export type EnemyIdleAnim = 'float' | 'breathe' | 'hop';

export type EnemyTemplate = {
  id: string;
  name: string;
  areaId: NormalAreaId | 'infinite';
  spriteKey: string;
  color: string;
  accentColor: string;
  hpMult: number;
  atkMult: number;
  defMult: number;
  spd: number;
  statusSkill?: StatusEffectId;
  statusChance?: number;
  isMiniBoss?: boolean;
  isRare?: boolean;
  idleAnim?: EnemyIdleAnim;
  aiKind?: EnemyAiKind;
  fixedDamageTaken?: number;
  enrageThreshold?: number;
  chargeMoveName?: string;
  description?: string;
};

export type BossPattern =
  | 'whispy'
  | 'kracko'
  | 'dyna'
  | 'dedede'
  | 'meta_knight'
  | 'marx'
  | 'magolor'
  | 'masked_dedede'
  | 'galacta_knight'
  | 'marx_soul'
  | 'morpho_knight';

export type EnemyIntentKind =
  | 'attack'
  | 'charge'
  | 'ultimate'
  | 'summon'
  | 'buff_strip'
  | 'black_hole'
  | 'self_destruct'
  | 'courtesy'
  | 'evade_stance';

export type EnemyIntent = {
  kind: EnemyIntentKind;
  icon: string;
  label: string;
  detail: string;
  danger?: 'normal' | 'warn' | 'critical';
};

export type BossGimmick = {
  primaryStatus?: StatusEffectId;
  statusChance?: number;
  armorPen?: number;
  hasBarrier?: boolean;
  barrierTurns?: number;
  phase2Threshold?: number;
  phase2AtkMult?: number;
  phase2Name?: string;
  isTrueBoss?: boolean;
  signatureMove: string;
  hintTag: 'freeze' | 'burn' | 'shock' | 'stun' | 'curse' | 'armor_pen' | 'dps' | 'survivability' | 'barrier';
  bossPattern?: BossPattern;
  weaknessAbility?: CopyAbilityId;
  evasion?: number;
  chargeText?: string;
  ultimateMove?: string;
};

export type BossDefinition = {
  id: BossId;
  name: string;
  title: string;
  areaId: NormalAreaId | 'arena' | 'true_arena' | 'infinite';
  order: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  expReward: number;
  starReward: number;
  shardReward: number;
  recommendedPower: number;
  gimmick: BossGimmick;
  uniqueRelicDrops: RelicId[];
  partDrops: RelicPartId[];
  spriteKey: string;
  accentColor: string;
  description: string;
};

export type AreaDefinition = {
  id: NormalAreaId;
  name: string;
  subtitle: string;
  bossId: NormalBossId;
  enemyIds: string[];
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  baseExp: number;
  baseStars: number;
  baseShards: number;
  itemLevel: number;
  themePrimary: string;
  themeSecondary: string;
  groundColor: string;
  skyTop: string;
  skyBottom: string;
  dropPool: {
    relics: RelicId[];
    parts: RelicPartId[];
    abilities: CopyAbilityId[];
  };
  unlockHint: string;
};

export type CopyAbilityDefinition = {
  id: CopyAbilityId;
  name: string;
  skillName: string;
  description: string;
  iconColor: string;
  accentColor: string;
  hatStyle: string;
  isSupreme?: boolean;
  isSleeper?: boolean;
  unlockArea?: NormalAreaId;
  unlockCondition: string;
  skillMult: number;
  skillCooldown: number;
  skillStatus?: StatusEffectId;
  skillStatusChance?: number;
  skillHealPct?: number;
  skillDefenseIgnore?: number;
  passive: Partial<Record<StatKey, number>>;
  perLevel: Partial<Record<StatKey, number>>;
  awakenedBonus?: Partial<Record<StatKey, number>>;
  awakenedSkillMult?: number;
  awakenedSkillName?: string;
};

export type CompanionDefinition = {
  id: CompanionId;
  name: string;
  shortName: string;
  role: string;
  description: string;
  unlockCondition: string;
  spriteKey: string;
  color: string;
  accentColor: string;
  passive: Partial<Record<StatKey, number>>;
  copyPowerMult?: number;
  rerollCostMult?: number;
  supportSkillName: string;
  supportInterval: number;
  supportDamageMult?: number;
  supportStunChance?: number;
  supportHealPct?: number;
  supportCritBuff?: boolean;
};

export type RelicDefinition = {
  id: RelicId;
  name: string;
  shortDesc: string;
  description: string;
  rarity: Rarity;
  source: string;
  craftable?: boolean;
  parts?: RelicPartId[];
  spriteKey: string;
  color: string;
  stats: Partial<Record<StatKey, number>>;
  offlineSpeedMult?: number;
  reviveFull?: boolean;
  invincibleTurns?: number;
  trueBossMult?: number;
  doubleActionChance?: number;
  barrierBreaker?: boolean;
  armorPenBonus?: number;
};

export type PrestigeUpgradeDefinition = {
  id: PrestigeUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  effectPerLevelText: string;
};

export type AchievementDefinition = {
  id: AchievementId;
  name: string;
  description: string;
  category: 'progress' | 'collect' | 'battle' | 'growth';
  buffText: string;
  buff: Partial<Record<StatKey, number>>;
};

export type ComputedStats = {
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDmg: number;
  armorPen: number;
  statusResist: number;
  dropRate: number;
  expMult: number;
  starMult: number;
  regenPct: number;
  trueBossDmg: number;
  skillPower: number;
  powerScore: number;
  offlineSpeedMult: number;
  offlineCapMs: number;
  copyPowerMult: number;
  rerollCostMult: number;
  reviveFull: boolean;
  invincibleTurns: number;
  doubleActionChance: number;
  barrierBreaker: boolean;
  halberdActive: boolean;
  extraDropSlots: number;
};

export type BattleEventKind =
  | 'start'
  | 'warning'
  | 'telegraph'
  | 'transform'
  | 'summon'
  | 'buff'
  | 'buff_strip'
  | 'dodge'
  | 'black_hole'
  | 'self_destruct'
  | 'weakness'
  | 'player_attack'
  | 'player_skill'
  | 'companion_support'
  | 'halberd_cannon'
  | 'enemy_attack'
  | 'enemy_skill'
  | 'heal'
  | 'revive'
  | 'status'
  | 'resist'
  | 'phase2'
  | 'barrier_break'
  | 'time_up'
  | 'victory'
  | 'defeat';

export type BattleEvent = {
  turn: number;
  kind: BattleEventKind;
  actor: string;
  text: string;
  damage?: number;
  heal?: number;
  isCrit?: boolean;
  isPlayerSide: boolean;
  playerHp: number;
  playerMaxHp: number;
  enemyHp: number;
  enemyMaxHp: number;
  status?: StatusEffectId;
  nextEnemyIntent?: EnemyIntent;
  enemyPhase2?: boolean;
  enemyVariant?: 'normal' | 'enraged';
  isWeakness?: boolean;
  isDodged?: boolean;
  isFixedOne?: boolean;
  summonName?: string;
  summonHp?: number;
  summonMaxHp?: number;
  playerAtkBuffPct?: number;
  elapsedSec?: number;
  timeLimitSec?: number;
};

export type BattleDiagnostics = {
  turnsSurvived: number;
  maxTurns: number;
  damageDealt: number;
  enemyMaxHp: number;
  damageRatio: number;
  damageTaken: number;
  statusInflicted: Partial<Record<StatusEffectId, number>>;
  armorPenHits: number;
  barrierTurnsHit: number;
  timedOut: boolean;
  revivedUsed: boolean;
  hints: string[];
  blackHoleHits?: number;
  dodgedHits?: number;
  buffStrippedCount?: number;
  summonDamageTaken?: number;
  scarfyExploded?: boolean;
  weaknessUsed?: boolean;
  weaknessAbility?: CopyAbilityId;
};

export type BattleResult = {
  won: boolean;
  bossId: BossId | null;
  enemyId: string;
  enemyTitle?: string;
  enemyName: string;
  enemySpriteKey: string;
  isTrueBoss: boolean;
  isRareEnemy?: boolean;
  isMiniBoss?: boolean;
  idleAnim?: EnemyIdleAnim;
  turns: number;
  elapsedSec: number;
  timeLimitSec?: number;
  remainingPlayerHp: number;
  playerMaxHp: number;
  enemyMaxHp: number;
  events: BattleEvent[];
  diagnostics: BattleDiagnostics;
  rewards?: {
    exp: number;
    stars: number;
    shards: number;
    rerollOrbs: number;
    items: EquipmentItem[];
    relics: RelicId[];
    parts: RelicPartId[];
    abilities: CopyAbilityId[];
    companions: CompanionId[];
    halberdUnlocked: boolean;
    leveledUp: number;
  };
};

export type StoryId =
  | 'area1_arrive'
  | 'area1_pre_boss'
  | 'area1_post_boss'
  | 'area2_arrive'
  | 'area2_pre_boss'
  | 'area2_post_boss'
  | 'area3_arrive'
  | 'area3_pre_boss'
  | 'area3_post_boss'
  | 'area4_arrive'
  | 'area4_pre_boss'
  | 'area4_post_boss'
  | 'area5_arrive'
  | 'area5_pre_boss'
  | 'area5_post_boss'
  | 'area6_arrive'
  | 'area6_pre_boss'
  | 'area6_post_boss'
  | 'area7_arrive'
  | 'area7_pre_boss'
  | 'area7_post_boss'
  | 'arena_unlock'
  | 'true_arena_unlock';

export type StorySpeakerId =
  | 'hero'
  | 'bandana_waddle_dee'
  | 'kirby'
  | 'king_dedede'
  | 'meta_knight'
  | 'animal_friends'
  | 'magolor'
  | 'whispy_woods'
  | 'kracko'
  | 'dyna_blade'
  | 'marx';

export type StoryLine = {
  speaker: StorySpeakerId;
  name: string;
  side: 'left' | 'right';
  text: string;
};

export type StoryEpisode = {
  id: StoryId;
  title: string;
  subtitle: string;
  triggerLabel: string;
  areaId?: NormalAreaId;
  lines: readonly StoryLine[];
};

export type SmartDismantleFilter = {
  lowerScoreThanEquipped: boolean;
  maxRarity: Rarity | 'none';
  olderThanArea: AreaId | 'none';
};

export type OfflineReport = {
  rawElapsedMs: number;
  effectiveElapsedMs: number;
  wasCapped: boolean;
  wasClockReversed: boolean;
  areaId: AreaId;
  infiniteFloor: number;
  battles: number;
  wins: number;
  expGained: number;
  starsGained: number;
  shardsGained: number;
  orbsGained: number;
  levelsGained: number;
  keptItems: EquipmentItem[];
  autoSoldCount: number;
  autoSoldStars: number;
  autoSoldShards: number;
  relicsFound: RelicId[];
  partsFound: RelicPartId[];
  abilitiesFound: CopyAbilityId[];
  halberdUnlocked: boolean;
};

export type CompendiumState = {
  enemies: string[];
  bosses: BossId[];
  abilities: CopyAbilityId[];
  companions: CompanionId[];
  relics: RelicId[];
  parts: RelicPartId[];
};

export type GameSettings = {
  autoSellBelow: Rarity | 'none';
  soundEnabled: boolean;
  bgmEnabled: boolean;
  bgmVolume: number;
  seVolume: number;
  battleSpeed: 1 | 2 | 4;
  autoSkipSeenStories: boolean;
};

export type GameState = {
  version: number;
  seed: number;
  createdAt: number;
  lastSavedAt: number;
  totalPlayMs: number;
  level: number;
  exp: number;
  stars: number;
  upgradeShards: number;
  rerollOrbs: number;
  starFragments: number;
  prestigeCount: number;
  prestigeUpgrades: Record<PrestigeUpgradeId, number>;
  currentArea: AreaId;
  highestAreaCleared: number; // 0..7
  infiniteFloor: number;
  highestInfiniteFloor: number;
  bossDefeats: Record<string, number>;
  arenaClearCount: number;
  trueArenaClearCount: number;
  equipped: {
    weapon: EquipmentItem | null;
    armor: EquipmentItem | null;
    accessory: EquipmentItem | null;
    relics: [RelicId | null, RelicId | null];
  };
  inventory: EquipmentItem[];
  abilities: Record<CopyAbilityId, CopyAbilityState>;
  equippedAbility: CopyAbilityId;
  companions: Record<CompanionId, boolean>;
  equippedCompanions: CompanionId[];
  relicsOwned: RelicId[];
  relicParts: Record<RelicPartId, number>;
  halberdUnlocked: boolean;
  arena: ArenaState | null;
  compendium: CompendiumState;
  achievements: AchievementId[];
  settings: GameSettings;
  stats: {
    totalBattles: number;
    totalKills: number;
    totalDrops: number;
    totalSold: number;
    totalEnhances: number;
    totalRerolls: number;
    maxEnhanceReached: number;
  };
  itemSeq: number;
  lastExploreLog: string[];
  seenStories: StoryId[];
};

export type CompendiumProgress = {
  owned: number;
  total: number;
  ratio: number;
  percent: number;
  categories: {
    enemies: { owned: number; total: number };
    bosses: { owned: number; total: number };
    abilities: { owned: number; total: number };
    companions: { owned: number; total: number };
    relics: { owned: number; total: number };
  };
};
