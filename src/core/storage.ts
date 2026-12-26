import { MONSTER_SPECIES } from './data/monsters';
import { makeInstanceId } from './fusion';
import { MonsterInstance, SaveData } from './types';

const STORAGE_KEY = 'astral_deck_rpg_save_v1';

export function createInitialSave(): SaveData {
  const starterPartner: MonsterInstance = {
    instanceId: makeInstanceId('starter'),
    speciesId: 'fire_1',
    nickname: MONSTER_SPECIES.fire_1.name,
    level: 1,
    exp: 0,
    generation: 1,
    grade: 'C',
    bonusHp: 0,
    bonusAtk: 0,
    variant: 'normal',
    passiveIds: ['revenge_reel'],
  };

  // 拠点で最初から二身合体も試せるよう、控えストックに1体初期契約星霊を用意
  const starterStock: MonsterInstance = {
    instanceId: makeInstanceId('gift'),
    speciesId: 'water_1',
    nickname: MONSTER_SPECIES.water_1.name,
    level: 1,
    exp: 0,
    generation: 1,
    grade: 'C',
    bonusHp: 0,
    bonusAtk: 0,
    variant: 'normal',
    passiveIds: ['residual_guard'],
  };

  return {
    version: 4,
    gold: 120,
    stones: 1,
    souls: 15,
    unlockedSpeciesIds: ['fire_1', 'water_1'],
    partner: starterPartner,
    stockMonsters: [starterStock],
    compendium: {
      fire_1: { ...starterPartner },
      water_1: { ...starterStock },
    },
    extraDeckCardIds: [],
    treeLevels: {},
    activeKeystoneId: null,
    fusionAlarm: false,
    pendingSkillChoices: null,
    prologueSeen: false,
    tutorialDone: false,
    selectedAbyssLevel: 0,
    settings: {
      volume: 0.6,
      muted: false,
      bgmVolume: 0.28,
      bgmMuted: false,
      reducedMotion: false,
      speedMultiplier: 1,
      hyperSlotSpeed: false,
    },
    records: {
      totalRuns: 0,
      totalWins: 0,
      totalBattlesWon: 0,
      maxDamage: 0,
      maxFloorReached: 0,
      clearedTiers: [],
      isMasterAchieved: false,
      maxAbyssCleared: 0,
      totalFusions: 0,
      totalFusionAccidents: 0,
      discoveredSpeciesIds: ['fire_1', 'water_1'],
      discoveredCardIds: ['strike', 'defend', 'quick_hit', 'sig_fire_1'],
      discoveredVariants: ['normal'],
      discoveredPassiveIds: ['revenge_reel', 'residual_guard'],
      achievements: [],
      hallOfFame: [],
    },
    activeRun: null,
  };
}

interface LegacySaveLike extends Omit<Partial<SaveData>, 'partner'> {
  upgrades?: Record<string, number>;
  partner?: Partial<MonsterInstance> & {
    mutationTraitId?: string | null;
    extraDeckCardIds?: string[];
  };
}

function mergeWithDefaults(parsed: LegacySaveLike): SaveData {
  const base = createInitialSave();
  const validActiveRun = (parsed.version ?? 0) >= 4 ? (parsed.activeRun ?? null) : null;

  // v3以前の mutationTraitId / upgrades から v4 の passiveIds / treeLevels へ安全に移行
  const legacyTrait = parsed.partner?.mutationTraitId;
  const migratedPassives = Array.isArray(parsed.partner?.passiveIds)
    ? parsed.partner!.passiveIds!
    : legacyTrait
      ? [legacyTrait]
      : base.partner.passiveIds;

  const migratedExtraCards = Array.isArray(parsed.extraDeckCardIds)
    ? parsed.extraDeckCardIds
    : Array.isArray(parsed.partner?.extraDeckCardIds)
      ? parsed.partner!.extraDeckCardIds!
      : [];

  const migratedTree = parsed.treeLevels ?? {
    water_n1: parsed.upgrades?.vitality ?? 0,
    fire_n1: parsed.upgrades?.might ?? 0,
    star_n1: parsed.upgrades?.astral_rush ?? 0,
    gene_n1: parsed.upgrades?.merchant_charm ?? 0,
  };

  const mergedPartner: MonsterInstance = {
    ...base.partner,
    ...parsed.partner,
    instanceId: parsed.partner?.instanceId ?? makeInstanceId('migrated'),
    variant: parsed.partner?.variant ?? 'normal',
    passiveIds: migratedPassives,
  };

  return {
    ...base,
    ...parsed,
    version: 4,
    activeRun: validActiveRun,
    partner: mergedPartner,
    stockMonsters: Array.isArray(parsed.stockMonsters)
      ? parsed.stockMonsters
      : base.stockMonsters,
    compendium: parsed.compendium ?? {
      ...base.compendium,
      [mergedPartner.speciesId]: { ...mergedPartner },
    },
    extraDeckCardIds: migratedExtraCards,
    treeLevels: migratedTree,
    activeKeystoneId: parsed.activeKeystoneId ?? null,
    fusionAlarm: Boolean(parsed.fusionAlarm),
    pendingSkillChoices: parsed.pendingSkillChoices ?? null,
    settings: { ...base.settings, ...parsed.settings },
    records: {
      ...base.records,
      ...parsed.records,
      clearedTiers: parsed.records?.clearedTiers ?? [],
      discoveredVariants: parsed.records?.discoveredVariants ?? ['normal'],
      discoveredPassiveIds:
        parsed.records?.discoveredPassiveIds ?? migratedPassives,
      hallOfFame: (parsed.records?.hallOfFame ?? []).map((h) => ({
        ...h,
        passiveIds: Array.isArray(h.passiveIds) ? h.passiveIds : [],
      })),
    },
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as LegacySaveLike;
    return mergeWithDefaults(parsed);
  } catch {
    return createInitialSave();
  }
}

export function writeSave(save: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // ストレージ容量超過時は無視
  }
}

export function resetSave(): SaveData {
  const initial = createInitialSave();
  writeSave(initial);
  return initial;
}

export function exportSaveJson(save: SaveData): string {
  return JSON.stringify(save, null, 2);
}

export function importSaveJson(raw: string): SaveData | null {
  try {
    const parsed = JSON.parse(raw) as LegacySaveLike;
    if (typeof parsed.gold !== 'number' || !parsed.partner?.speciesId) {
      return null;
    }
    const merged = mergeWithDefaults(parsed);
    writeSave(merged);
    return merged;
  } catch {
    return null;
  }
}
