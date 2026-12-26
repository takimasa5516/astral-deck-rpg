/**
 * ゲーム全体の基本型定義
 * （イラスト対応・新ビルドカード・ランダムイベント5種・控えロック・BGM設定統合版）
 */

export type ElementType = 'fire' | 'water' | 'star';
export type Rarity = 'N' | 'R' | 'SR' | 'UR';
export type Grade = 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'EX';
export type EvolutionStage = 1 | 2 | 3 | 4;

export type DiceFaceType = 'atk' | 'def' | 'crit' | 'ap' | 'rush' | 'heal';

export interface DiceFace {
  type: DiceFaceType;
  label: string;
  value: number;
  icon: string;
}

export type VariantColor = 'normal' | 'shiny_gold' | 'void_dark' | 'prism_astral';

export interface PassiveSkillDef {
  id: string;
  name: string;
  shortDesc: string;
  rarity: 'R' | 'SR' | 'UR';
  accidentOnly?: boolean;
}

export type StarTreeBranch = 'fire' | 'water' | 'star' | 'gene';

export interface StarTreeNodeDef {
  id: string;
  branch: StarTreeBranch;
  tier: 1 | 2 | 3;
  isKeystone?: boolean;
  name: string;
  description: string;
  maxLevel: number;
  baseCostSouls: number;
  costStep: number;
  reqNodeId?: string;
  reqNodeLevel?: number;
}

export interface MonsterSpecies {
  id: string;
  family: ElementType;
  stage: EvolutionStage;
  isMutantSpecies?: boolean;
  isFusionExclusive?: boolean;
  isAccidentExclusive?: boolean;
  name: string;
  title: string;
  description: string;
  unlockHint?: string;
  baseHp: number;
  baseAtk: number;
  nextEvolutionId?: string;
  mutantEvolutionId?: string;
  evolveReqLevel?: number;
  evolveCostStones?: number;
  evolveCostGold?: number;
  dicePool: DiceFace[];
  signatureCardId: string;
  unlockCostGold?: number;
}

export interface MonsterInstance {
  instanceId: string;
  speciesId: string;
  nickname: string;
  level: number;
  exp: number;
  generation: number;
  grade: Grade;
  bonusHp: number;
  bonusAtk: number;
  variant: VariantColor;
  passiveIds: string[];
  locked?: boolean;
}

export type CardKind = 'attack' | 'guard' | 'skill';

export interface CardDef {
  id: string;
  name: string;
  cost: number;
  kind: CardKind;
  rarity: Rarity;
  damage?: number;
  hits?: number;
  block?: number;
  heal?: number;
  draw?: number;
  gainAp?: number;
  rushGain?: number;
  /** 現在のシールド値（このカードで得る分を含む）と同値のダメージを与える */
  shieldBash?: boolean;
  /** このカードのスロット抽選で必ずリーチ（ペア）以上になる */
  forceReach?: boolean;
  /** このカードのスロット抽選で必ず赤ティア以上になる */
  forceRed?: boolean;
  /** 覚醒RUSH中は消費APが0になる */
  freeDuringRush?: boolean;
  shortText: string;
}

export interface DeckCard {
  uid: string;
  cardId: string;
  upgraded: boolean;
}

export type EnemyIntentType =
  | 'attack'
  | 'multi_attack'
  | 'heavy_attack'
  | 'guard_buff'
  | 'charge';

export interface EnemyIntent {
  type: EnemyIntentType;
  value: number;
  hits?: number;
  buffAmount?: number;
  label: string;
  isDanger?: boolean;
}

export type EnemyArchetype = 'balanced' | 'charger' | 'flurry' | 'berserker' | 'tank';

export interface EnemyDef {
  id: string;
  name: string;
  archetype: EnemyArchetype;
  isElite?: boolean;
  isBoss?: boolean;
  isChampion?: boolean;
  isSecretBoss?: boolean;
  maxHp: number;
  atkBase: number;
  blockBase: number;
  enragePerTurn?: number;
  rewardGold: number;
  rewardExp: number;
  rewardStones: number;
  rewardSouls: number;
}

export type SlotColorTier = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface ActionReelCell {
  symbol: string;
  label: string;
  tier: SlotColorTier;
}

export interface PlayerSlotSpinResult {
  spinId: number;
  reels: [ActionReelCell, ActionReelCell, ActionReelCell];
  strongestTier: SlotColorTier;
  matchCount: 1 | 2 | 3;
  isReach: boolean;
  isFreeze: boolean;
  isJackpot: boolean;
  powerMultiplier: number;
  bonusAp: number;
  bonusRush: number;
  bonusBlock: number;
  headline: string;
}

export interface EnemySlotSpinResult {
  spinId: number;
  reels: [ActionReelCell, ActionReelCell, ActionReelCell];
  strongestTier: SlotColorTier;
  matchCount: 1 | 2 | 3;
  isDangerFever: boolean;
  headline: string;
}

export interface GameSettings {
  volume: number;
  muted: boolean;
  bgmVolume?: number;
  bgmMuted?: boolean;
  reducedMotion: boolean;
  speedMultiplier: 1 | 1.5 | 2;
  hyperSlotSpeed?: boolean;
}

export interface HallOfFameEntry {
  achievedAt: string;
  title: string;
  speciesId: string;
  nickname: string;
  level: number;
  generation: number;
  grade: Grade;
  variant: VariantColor;
  passiveIds: string[];
  tier: DungeonTier;
  abyssLevel: number;
}

export interface GameRecords {
  totalRuns: number;
  totalWins: number;
  totalBattlesWon: number;
  maxDamage: number;
  maxFloorReached: number;
  clearedTiers: DungeonTier[];
  isMasterAchieved: boolean;
  maxAbyssCleared: number;
  totalFusions: number;
  totalFusionAccidents: number;
  discoveredSpeciesIds: string[];
  discoveredCardIds: string[];
  discoveredVariants: VariantColor[];
  discoveredPassiveIds: string[];
  achievements: string[];
  hallOfFame: HallOfFameEntry[];
}

export type DungeonTier = 1 | 2 | 3 | 4;

export interface BattleEnemyState {
  defId: string;
  name: string;
  isElite: boolean;
  isBoss: boolean;
  isChampion: boolean;
  hp: number;
  maxHp: number;
  block: number;
  strength: number;
  charged: boolean;
  enragePerTurn: number;
  intent: EnemyIntent;
}

export type RouteNodeType = 'battle' | 'elite' | 'campfire' | 'altar' | 'boss';

export interface RouteChoice {
  type: RouteNodeType;
  title: string;
  subtitle: string;
}

export interface AltarEventChoice {
  id: string;
  label: string;
  detail: string;
}

export interface AltarEventDef {
  id: string;
  title: string;
  description: string;
  choices: AltarEventChoice[];
}

export interface ActiveRunState {
  tier: DungeonTier;
  abyssLevel: number;
  floor: number;
  maxFloors: number;
  hp: number;
  maxHp: number;
  block: number;
  ap: number;
  maxAp: number;
  rushGauge: number;
  rushTurnsLeft: number;
  turn: number;
  runAtkBonus: number;
  revengeReady?: boolean;
  goldenEchoActive?: boolean;
  cardsPlayedThisTurn: number;
  capturedMonsters: MonsterInstance[];
  triggeredAlarmInRun?: boolean;
  currentAltarEventId?: string;
  deck: DeckCard[];
  drawPile: DeckCard[];
  hand: DeckCard[];
  discardPile: DeckCard[];
  rolledDice: DiceFace[];
  diceMatchCount: number;
  lastPlayerSlot: PlayerSlotSpinResult | null;
  lastEnemySlot: EnemySlotSpinResult | null;
  perfectBreakTriggered?: boolean;
  enemy: BattleEnemyState;
  phase: 'player' | 'reward' | 'route' | 'campfire' | 'altar' | 'victory' | 'defeat';
  justBecameMaster?: boolean;
  rewardOptions: string[];
  routeOptions: RouteChoice[];
  earnedGold: number;
  earnedExp: number;
  earnedStones: number;
  earnedSouls: number;
  lastActionLog: string;
}

export interface FusionResultReport {
  newPartner: MonsterInstance;
  isAccident: boolean;
  accidentHeadline?: string;
  accidentDetail?: string;
}

export interface SaveData {
  version: number;
  gold: number;
  stones: number;
  souls: number;
  unlockedSpeciesIds: string[];
  partner: MonsterInstance;
  stockMonsters: MonsterInstance[];
  compendium: Record<string, MonsterInstance>;
  extraDeckCardIds: string[];
  treeLevels: Record<string, number>;
  activeKeystoneId: string | null;
  fusionAlarm: boolean;
  pendingSkillChoices: string[] | null;
  prologueSeen: boolean;
  tutorialDone: boolean;
  selectedAbyssLevel: number;
  settings: GameSettings;
  records: GameRecords;
  activeRun: ActiveRunState | null;
}
