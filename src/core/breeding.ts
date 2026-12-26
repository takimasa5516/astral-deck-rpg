import { MONSTER_SPECIES, VARIANT_INFO } from './data/monsters';
import {
  getTreeNodeCost,
  isTreeNodeUnlocked,
  NORMAL_PASSIVE_IDS,
  PASSIVE_SKILLS,
  STAR_TREE_NODES,
} from './data/skills';
import { getMaxPassiveSlots } from './fusion';
import {
  DeckCard,
  Grade,
  MonsterInstance,
  MonsterSpecies,
  SaveData,
} from './types';

const GRADES: Grade[] = ['E', 'D', 'C', 'B', 'A', 'S', 'SS', 'EX'];

export interface EvolutionOutcome {
  save: SaveData;
  mutated: boolean;
  summary: string;
}

/** レベルアップに必要な経験値 */
export function expForNextLevel(level: number): number {
  return Math.floor(30 + level * 21 + Math.pow(level, 1.38) * 6);
}

/** グレードに応じたステータス倍率（E:1.00 〜 EX:1.35） */
export function gradeMultiplier(grade: Grade): number {
  const idx = GRADES.indexOf(grade);
  return 1 + Math.max(0, idx) * 0.05;
}

/** 相棒の実効最大HPと基礎攻撃力を計算（4系統星脈ツリー＆パッシブ＆色違い反映） */
export function computePartnerStats(save: SaveData): {
  species: MonsterSpecies;
  maxHp: number;
  baseAtk: number;
} {
  const species = MONSTER_SPECIES[save.partner.speciesId] ?? MONSTER_SPECIES.fire_1;
  const gMul = gradeMultiplier(save.partner.grade);
  const vMul = VARIANT_INFO[save.partner.variant ?? 'normal']?.statMul ?? 1.0;
  const crownMul = save.partner.passiveIds.includes('omni_crown') ? 1.12 : 1.0;

  const vitLv = save.treeLevels.water_n1 ?? 0;
  const mightLv = save.treeLevels.fire_n1 ?? 0;

  const maxHp = Math.round(
    ((species.baseHp + (save.partner.level - 1) * 3 + save.partner.bonusHp) * gMul + vitLv * 6) *
      vMul *
      crownMul
  );
  const baseAtk = Math.round(
    ((species.baseAtk + Math.floor((save.partner.level - 1) / 3) + save.partner.bonusAtk) * gMul +
      mightLv) *
      vMul *
      crownMul
  );

  return { species, maxHp, baseAtk };
}

/** 相棒の初期バトルデッキを構築 */
export function buildStartingDeck(
  partner: MonsterInstance,
  extraDeckCardIds: string[]
): DeckCard[] {
  const species = MONSTER_SPECIES[partner.speciesId] ?? MONSTER_SPECIES.fire_1;
  const rawIds = [
    'strike',
    'strike',
    'strike',
    'strike',
    'defend',
    'defend',
    'defend',
    'defend',
    'quick_hit',
    species.signatureCardId,
    ...extraDeckCardIds,
  ];
  return rawIds.map((cardId, idx) => ({
    uid: `init_${idx}_${cardId}`,
    cardId,
    upgraded: false,
  }));
}

/** レベルアップ時に3の倍数レベルへ到達したらパッシブ閃き3択を抽選 */
export function rollInspirationChoices(currentPassives: string[]): string[] | null {
  const pool = NORMAL_PASSIVE_IDS.filter((id) => !currentPassives.includes(id));
  if (pool.length === 0) return null;
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(3, shuffled.length));
}

/** 経験値を付与してレベルアップ＆パッシブ閃き判定を行う */
export function grantPartnerExp(
  partner: MonsterInstance,
  amount: number
): {
  updated: MonsterInstance;
  leveledUp: number;
  triggeredInspiration: boolean;
} {
  let level = partner.level;
  const expMul = partner.passiveIds.includes('prodigy_exp') ? 1.35 : 1.0;
  let exp = partner.exp + Math.round(Math.max(0, amount) * expMul);
  let leveledUp = 0;
  let triggeredInspiration = false;

  while (level < 50 && exp >= expForNextLevel(level)) {
    exp -= expForNextLevel(level);
    level += 1;
    leveledUp += 1;
    if (level % 3 === 0) {
      triggeredInspiration = true;
    }
  }

  return {
    updated: { ...partner, level, exp },
    leveledUp,
    triggeredInspiration,
  };
}

/** レベルアップ閃き3択からパッシブスキルを習得（満杯時は指定スロットを上書き、nullなら見送り） */
export function learnInspiredSkill(
  save: SaveData,
  pickedSkillId: string | null,
  replaceIndex?: number
): SaveData {
  if (!pickedSkillId || !PASSIVE_SKILLS[pickedSkillId]) {
    return { ...save, pendingSkillChoices: null };
  }

  const maxSlots = getMaxPassiveSlots(save);
  const current = [...save.partner.passiveIds];
  if (!current.includes(pickedSkillId)) {
    if (current.length < maxSlots) {
      current.push(pickedSkillId);
    } else if (
      typeof replaceIndex === 'number' &&
      replaceIndex >= 0 &&
      replaceIndex < current.length
    ) {
      current[replaceIndex] = pickedSkillId;
    } else {
      current[current.length - 1] = pickedSkillId;
    }
  }

  const discovered = new Set(save.records.discoveredPassiveIds);
  discovered.add(pickedSkillId);

  return {
    ...save,
    pendingSkillChoices: null,
    partner: {
      ...save.partner,
      passiveIds: current,
    },
    records: {
      ...save.records,
      discoveredPassiveIds: Array.from(discovered),
    },
  };
}

/** 図鑑コンプリートや変異実績を同期 */
export function syncCollectionAchievements(save: SaveData): SaveData {
  const ach = new Set(save.records.achievements);
  if (
    save.partner.variant !== 'normal' ||
    save.partner.passiveIds.some((id) => PASSIVE_SKILLS[id]?.accidentOnly) ||
    MONSTER_SPECIES[save.partner.speciesId]?.isMutantSpecies
  ) {
    ach.add('first_mutation');
  }
  if (save.records.discoveredSpeciesIds.length >= Object.keys(MONSTER_SPECIES).length) {
    ach.add('codex_complete');
  }
  return {
    ...save,
    records: {
      ...save.records,
      achievements: Array.from(ach),
    },
  };
}

/** 進化可能かチェック */
export function canEvolvePartner(save: SaveData): {
  ok: boolean;
  reason?: string;
  nextSpecies?: MonsterSpecies;
} {
  const species = MONSTER_SPECIES[save.partner.speciesId];
  if (!species || !species.nextEvolutionId) {
    return { ok: false, reason: '最終進化形態に到達しています' };
  }
  const nextSpecies = MONSTER_SPECIES[species.nextEvolutionId];
  const reqLv = species.evolveReqLevel ?? 99;
  const reqStones = species.evolveCostStones ?? 0;
  const reqGold = species.evolveCostGold ?? 0;

  if (save.partner.level < reqLv) {
    return { ok: false, reason: `Lv.${reqLv}以上で進化可能`, nextSpecies };
  }
  if (save.stones < reqStones) {
    return { ok: false, reason: `進化の聖石が${reqStones}個必要です`, nextSpecies };
  }
  if (save.gold < reqGold) {
    return { ok: false, reason: `${reqGold}G必要です`, nextSpecies };
  }
  return { ok: true, nextSpecies };
}

/** 進化を実行 */
export function evolvePartner(save: SaveData): EvolutionOutcome {
  const check = canEvolvePartner(save);
  if (!check.ok || !check.nextSpecies) {
    return { save, mutated: false, summary: '' };
  }

  const current = MONSTER_SPECIES[save.partner.speciesId];
  let next = check.nextSpecies;
  let jumpedMutant = false;

  if (current.mutantEvolutionId) {
    const jumpChance = 0.08 + Math.min(0.12, (save.partner.generation - 1) * 0.02);
    if (Math.random() < jumpChance) {
      const mutantSp = MONSTER_SPECIES[current.mutantEvolutionId];
      if (mutantSp) {
        next = mutantSp;
        jumpedMutant = true;
      }
    }
  }

  const discovered = new Set(save.records.discoveredSpeciesIds);
  discovered.add(next.id);

  const unlocked = new Set(save.unlockedSpeciesIds);
  unlocked.add(next.id);

  const discoveredCards = new Set(save.records.discoveredCardIds);
  discoveredCards.add(next.signatureCardId);

  const mutated = jumpedMutant || Boolean(next.isMutantSpecies);
  const messages: string[] = [`${next.name} に進化した！`];
  if (jumpedMutant) messages.push('🧬【大突然変異】幻の変異種へ飛び級覚醒！');

  const updatedPartner: MonsterInstance = {
    ...save.partner,
    speciesId: next.id,
    nickname: save.partner.nickname === current.name ? next.name : save.partner.nickname,
  };

  const updated = syncCollectionAchievements({
    ...save,
    gold: save.gold - (current.evolveCostGold ?? 0),
    stones: save.stones - (current.evolveCostStones ?? 0),
    unlockedSpeciesIds: Array.from(unlocked),
    partner: updatedPartner,
    compendium: {
      ...save.compendium,
      [updatedPartner.speciesId]: { ...updatedPartner },
    },
    records: {
      ...save.records,
      discoveredSpeciesIds: Array.from(discovered),
      discoveredCardIds: Array.from(discoveredCards),
    },
  });

  return { save: updated, mutated, summary: messages.join(' ') };
}

/** 4系統星脈ツリーのノードを解放・強化 */
export function upgradeStarTreeNode(save: SaveData, nodeId: string): SaveData {
  const node = STAR_TREE_NODES.find((n) => n.id === nodeId);
  if (!node) return save;
  if (!isTreeNodeUnlocked(node, save.treeLevels)) return save;

  const curLv = save.treeLevels[nodeId] ?? 0;
  const cost = getTreeNodeCost(node, curLv);
  if (cost === null || save.souls < cost) return save;

  const nextLevels = { ...save.treeLevels, [nodeId]: curLv + 1 };
  // 初めて核心キーストーンを解放したとき、未装備なら自動装備してあげる親切設計
  const nextKeystone =
    node.isKeystone && !save.activeKeystoneId ? node.id : save.activeKeystoneId;

  return {
    ...save,
    souls: save.souls - cost,
    treeLevels: nextLevels,
    activeKeystoneId: nextKeystone,
  };
}

/** 相棒のニックネームを変更 */
export function renamePartner(save: SaveData, rawName: string): SaveData {
  const trimmed = rawName.trim().slice(0, 14);
  if (!trimmed) return save;
  const updatedPartner = { ...save.partner, nickname: trimmed };
  return {
    ...save,
    partner: updatedPartner,
    compendium: save.compendium[updatedPartner.speciesId]
      ? { ...save.compendium, [updatedPartner.speciesId]: updatedPartner }
      : save.compendium,
  };
}

/** ★核心キーストーン（1枠のみ有効）の装備切り替え */
export function equipKeystone(save: SaveData, keystoneId: string | null): SaveData {
  if (keystoneId === null) {
    return { ...save, activeKeystoneId: null };
  }
  if ((save.treeLevels[keystoneId] ?? 0) < 1) return save;
  return { ...save, activeKeystoneId: keystoneId };
}
