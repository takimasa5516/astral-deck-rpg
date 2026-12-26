import { MONSTER_SPECIES, VARIANT_INFO } from './data/monsters';
import {
  ACCIDENT_UR_PASSIVE_IDS,
  NORMAL_PASSIVE_IDS,
  PASSIVE_SKILLS,
} from './data/skills';
import {
  DungeonTier,
  ElementType,
  FusionResultReport,
  Grade,
  MonsterInstance,
  MonsterSpecies,
  SaveData,
  VariantColor,
} from './types';

const GRADES: Grade[] = ['E', 'D', 'C', 'B', 'A', 'S', 'SS', 'EX'];
export const MAX_STOCK_MONSTERS = 8;

let instanceSeq = 1;
export function makeInstanceId(prefix = 'mon'): string {
  instanceSeq += 1;
  return `${prefix}_${Date.now()}_${instanceSeq}`;
}

/** 相棒が保持できる最大パッシブスキル枠（基本2枠、遺伝子拡張ツリー解放で3枠） */
export function getMaxPassiveSlots(save: SaveData): number {
  return (save.treeLevels.gene_n2 ?? 0) >= 1 ? 3 : 2;
}

/** 二身合体時に手動で選んで引き継げるスキル上限（基本1枠、遺伝子拡張で2枠、★二重螺旋ONで3枠） */
export function getMaxInheritableSkills(save: SaveData): number {
  const base = (save.treeLevels.gene_n2 ?? 0) >= 1 ? 2 : 1;
  const helixBonus = save.activeKeystoneId === 'ks_double_helix' ? 1 : 0;
  return Math.min(3, base + helixBonus);
}

/** ダンジョンでの討伐ドロップや商店契約で入手する野生星霊個体を生成 */
export function createWildMonsterInstance(
  tier: DungeonTier,
  isEliteOrBoss: boolean,
  fixedSpeciesId?: string
): MonsterInstance {
  const poolByTier: Record<DungeonTier, string[]> = {
    1: ['fire_1', 'water_1', 'star_1'],
    2: ['fire_1', 'water_1', 'star_1', 'fire_2', 'water_2'],
    3: ['fire_2', 'water_2', 'star_2'],
    4: ['fire_2', 'water_2', 'star_2', 'fire_3', 'water_3', 'star_3'],
  };
  const candidates = poolByTier[tier];
  const speciesId =
    fixedSpeciesId ?? candidates[Math.floor(Math.random() * candidates.length)];
  const sp = MONSTER_SPECIES[speciesId] ?? MONSTER_SPECIES.fire_1;

  const gradePool: Grade[] = isEliteOrBoss
    ? ['B', 'A', 'S']
    : tier >= 3
      ? ['C', 'B', 'A']
      : ['D', 'C', 'B'];
  const grade = gradePool[Math.floor(Math.random() * gradePool.length)];

  // 野生個体はランダムな通常パッシブを1〜2個持っている（合体素材としての魅力！）
  const shuffledSkills = [...NORMAL_PASSIVE_IDS].sort(() => Math.random() - 0.5);
  const skillCount = isEliteOrBoss && Math.random() < 0.45 ? 2 : 1;
  const passiveIds = shuffledSkills.slice(0, skillCount);

  const variant: VariantColor =
    Math.random() < (isEliteOrBoss ? 0.14 : 0.04) ? 'shiny_gold' : 'normal';

  return {
    instanceId: makeInstanceId('wild'),
    speciesId: sp.id,
    nickname: sp.name,
    level: Math.max(1, tier * 2 - 1 + (isEliteOrBoss ? 1 : 0)),
    exp: 0,
    generation: 1,
    grade,
    bonusHp: isEliteOrBoss ? 4 : 0,
    bonusAtk: isEliteOrBoss ? 1 : 0,
    variant,
    passiveIds,
  };
}

/** ペルソナ風・属性掛け合わせ法則で通常合体先の種族を決定 */
export function determineFusionSpecies(
  spA: MonsterSpecies,
  spB: MonsterSpecies
): MonsterSpecies {
  // 異系統かつ高位同士（合計Stage >= 5）なら合体限定種「魔神エクリプス」が誕生！
  if (spA.family !== spB.family && spA.stage + spB.stage >= 5) {
    return MONSTER_SPECIES.fusion_twilight;
  }

  // 属性三角形：火×水=星、水×星=火、星×火=水、同属性=同属性
  let resultFamily: ElementType = spA.family;
  if (spA.family !== spB.family) {
    const pair = new Set([spA.family, spB.family]);
    if (pair.has('fire') && pair.has('water')) resultFamily = 'star';
    else if (pair.has('water') && pair.has('star')) resultFamily = 'fire';
    else resultFamily = 'water';
  }

  // 両親の進行度に応じてStage 1〜3を決定（高いレベルや進化段階同士なら即戦力の上位Stageに！）
  const avgStage = Math.round((spA.stage + spB.stage) / 2);
  const targetStage = Math.max(1, Math.min(3, avgStage));
  const targetId = `${resultFamily}_${targetStage}`;
  return MONSTER_SPECIES[targetId] ?? MONSTER_SPECIES[`${resultFamily}_1`];
}

export interface FusionPreview {
  resultSpecies: MonsterSpecies;
  predictedGrade: Grade;
  nextGeneration: number;
  inheritBonusHp: number;
  inheritBonusAtk: number;
  candidatePassives: string[];
  maxSelectablePassives: number;
  accidentChancePct: number;
}

/** 二身合体の事前プレビュー情報を算出 */
export function previewTwoBodyFusion(
  monA: MonsterInstance,
  monB: MonsterInstance,
  save: SaveData
): FusionPreview {
  const spA = MONSTER_SPECIES[monA.speciesId] ?? MONSTER_SPECIES.fire_1;
  const spB = MONSTER_SPECIES[monB.speciesId] ?? MONSTER_SPECIES.fire_1;
  const resultSpecies = determineFusionSpecies(spA, spB);

  const alarmMul = save.fusionAlarm ? 1.5 : 1.0;
  const idxA = GRADES.indexOf(monA.grade);
  const idxB = GRADES.indexOf(monB.grade);
  const baseGradeIdx = Math.max(idxA, idxB);
  const promote =
    monA.level + monB.level >= 8 || save.fusionAlarm ? 1 : 0;
  const predictedGrade =
    GRADES[Math.min(GRADES.length - 1, baseGradeIdx + promote)] ?? monA.grade;

  const nextGeneration = Math.max(monA.generation, monB.generation) + 1;
  const rawHp =
    Math.max(monA.bonusHp, monB.bonusHp) +
    Math.max(3, Math.floor((monA.level + monB.level) * 0.55));
  const rawAtk =
    Math.max(monA.bonusAtk, monB.bonusAtk) +
    (monA.level + monB.level >= 10 ? 2 : 1);

  const inheritBonusHp = Math.min(90, Math.round(rawHp * alarmMul));
  const inheritBonusAtk = Math.min(24, Math.round(rawAtk * (save.fusionAlarm ? 1.35 : 1)));

  const candidatePassives = Array.from(
    new Set([...monA.passiveIds, ...monB.passiveIds])
  ).filter((pid) => Boolean(PASSIVE_SKILLS[pid]));

  const accidentChancePct = save.fusionAlarm ? 45 : 12;

  return {
    resultSpecies,
    predictedGrade,
    nextGeneration,
    inheritBonusHp,
    inheritBonusAtk,
    candidatePassives,
    maxSelectablePassives: getMaxInheritableSkills(save),
    accidentChancePct,
  };
}

/** 星霊全書へ個体を登録（上書き保存） */
export function registerToCompendium(
  save: SaveData,
  mon: MonsterInstance
): SaveData {
  return {
    ...save,
    compendium: {
      ...save.compendium,
      [mon.speciesId]: { ...mon },
    },
  };
}

/** 星霊全書からの再召喚コスト（ゴールド） */
export function getCompendiumSummonCost(mon: MonsterInstance): number {
  const gradeIdx = Math.max(0, GRADES.indexOf(mon.grade));
  return 110 + mon.level * 18 + gradeIdx * 25 + mon.passiveIds.length * 35;
}

/** 星霊全書から控えストックへ再召喚 */
export function summonFromCompendium(
  save: SaveData,
  speciesId: string
): { save: SaveData; ok: boolean; message: string } {
  const entry = save.compendium[speciesId];
  if (!entry) return { save, ok: false, message: '全書に登録されていません' };
  if (save.stockMonsters.length >= MAX_STOCK_MONSTERS) {
    return { save, ok: false, message: '控えストックが満杯（最大8体）です' };
  }
  const cost = getCompendiumSummonCost(entry);
  if (save.gold < cost) {
    return { save, ok: false, message: `ゴールドが不足しています（${cost}G必要）` };
  }

  const clone: MonsterInstance = {
    ...entry,
    instanceId: makeInstanceId('summon'),
  };

  return {
    ok: true,
    message: `📖 星霊全書から「${clone.nickname}」を控えに召喚しました！`,
    save: {
      ...save,
      gold: save.gold - cost,
      stockMonsters: [...save.stockMonsters, clone],
    },
  };
}

/** 控えストックのロック状態を切り替え（誤合体・誤還魂防止） */
export function toggleStockMonsterLock(
  save: SaveData,
  stockIndex: number
): SaveData {
  const target = save.stockMonsters[stockIndex];
  if (!target) return save;
  const nextStock = save.stockMonsters.map((m, i) =>
    i === stockIndex ? { ...m, locked: !m.locked } : m
  );
  return { ...save, stockMonsters: nextStock };
}

/** 控えストックの個体とお別れして魔導ソウルに変換（ロック中は保護） */
export function releaseStockMonster(
  save: SaveData,
  stockIndex: number
): { save: SaveData; gainedSouls: number } {
  const target = save.stockMonsters[stockIndex];
  if (!target || target.locked) return { save, gainedSouls: 0 };
  const sp = MONSTER_SPECIES[target.speciesId] ?? MONSTER_SPECIES.fire_1;
  const gainedSouls = 5 + sp.stage * 3 + Math.floor(target.level / 2);

  return {
    gainedSouls,
    save: {
      ...save,
      souls: save.souls + gainedSouls,
      stockMonsters: save.stockMonsters.filter((_, idx) => idx !== stockIndex),
    },
  };
}

/**
 * ペルソナ風「二身合体（相棒 × 控えストック個体）」を実行！
 * 合体警報中や確率当選時にはドパガキ仕様『⚠️合体事故』が発生して大化けする！
 */
export function executeTwoBodyFusion(
  save: SaveData,
  stockIndex: number,
  selectedPassiveIds: string[]
): { save: SaveData; report: FusionResultReport | null } {
  const matB = save.stockMonsters[stockIndex];
  if (!matB || matB.locked) return { save, report: null };

  const monA = save.partner;
  const preview = previewTwoBodyFusion(monA, matB, save);
  const maxSlots = getMaxPassiveSlots(save);
  const maxInherit = preview.maxSelectablePassives;

  // 合体前の相棒を自動的に星霊全書へバックアップ登録（安心仕様）
  const backedUpCompendium = {
    ...save.compendium,
    [monA.speciesId]: { ...monA },
    [matB.speciesId]: { ...matB },
  };

  let finalSpecies = preview.resultSpecies;
  let finalGrade = preview.predictedGrade;
  let finalVariant: VariantColor =
    monA.variant !== 'normal'
      ? monA.variant
      : matB.variant !== 'normal'
        ? matB.variant
        : 'normal';

  const validSelected = selectedPassiveIds
    .filter((id) => preview.candidatePassives.includes(id))
    .slice(0, maxInherit);
  let finalPassives = [...validSelected];

  // 通常合体でも枠に空きがあればランダムに1つ新パッシブを閃くチャンス
  if (finalPassives.length < maxSlots && Math.random() < 0.45) {
    const candidates = NORMAL_PASSIVE_IDS.filter((id) => !finalPassives.includes(id));
    if (candidates.length > 0) {
      finalPassives.push(candidates[Math.floor(Math.random() * candidates.length)]);
    }
  }

  // ===== ⚠️ 合体事故（フュージョン・アクシデント）抽選 =====
  const isAccident = Math.random() * 100 < preview.accidentChancePct;
  let accidentHeadline: string | undefined;
  let accidentDetail: string | undefined;

  if (isAccident) {
    const helixActive = save.activeKeystoneId === 'ks_double_helix';
    const roll = Math.random();

    if (roll < 0.28) {
      // パターン1：【幻種大暴走】合体事故限定「道化神ジョーカー」または第4段階変異幻種が爆誕！
      const accidentSpeciesPool = [
        'accident_jester',
        'accident_jester',
        'fire_4_mutant',
        'water_4_mutant',
        'star_4_mutant',
      ];
      const pickId =
        accidentSpeciesPool[Math.floor(Math.random() * accidentSpeciesPool.length)];
      finalSpecies = MONSTER_SPECIES[pickId] ?? MONSTER_SPECIES.accident_jester;
      accidentHeadline = '⚠️ 合体事故発生！！【次元暴走・幻種顕現】';
      accidentDetail = `予定されていた合体法則が崩壊し、幻の星霊『${finalSpecies.name}』が降臨した！！`;
    } else if (roll < (helixActive ? 0.82 : 0.68)) {
      // パターン2：【URスキル突然変異】事故限定URパッシブが電撃覚醒！
      const urCandidates = ACCIDENT_UR_PASSIVE_IDS.filter(
        (id) => !finalPassives.includes(id)
      );
      const urId =
        urCandidates[Math.floor(Math.random() * urCandidates.length)] ??
        ACCIDENT_UR_PASSIVE_IDS[0];
      if (finalPassives.length >= maxSlots) {
        finalPassives = [urId, ...finalPassives.slice(0, maxSlots - 1)];
      } else {
        finalPassives.push(urId);
      }
      const urDef = PASSIVE_SKILLS[urId];
      accidentHeadline = '⚠️ 合体事故発生！！【禁忌URスキル突然変異】';
      accidentDetail = `遺伝子が暴走し、事故限定URパッシブ『${urDef.name}（${urDef.shortDesc}）』が覚醒した！！`;
    } else {
      // パターン3：【極彩色違い＆グレード跳躍暴走】
      finalVariant = Math.random() < 0.45 ? 'prism_astral' : 'void_dark';
      const gIdx = GRADES.indexOf(finalGrade);
      finalGrade = GRADES[Math.min(GRADES.length - 1, gIdx + 1)] ?? finalGrade;
      accidentHeadline = '⚠️ 合体事故発生！！【星虹オーラ異常変異】';
      accidentDetail = `星脈エネルギーが逆流し、希少色違い『${VARIANT_INFO[finalVariant].label}』＆グレード昇格 [${finalGrade}] 個体が誕生した！！`;
    }
  }

  finalPassives = Array.from(new Set(finalPassives)).slice(0, maxSlots);

  const newPartner: MonsterInstance = {
    instanceId: makeInstanceId('fusion'),
    speciesId: finalSpecies.id,
    nickname: finalSpecies.name,
    level: 1,
    exp: 0,
    generation: preview.nextGeneration,
    grade: finalGrade,
    bonusHp: preview.inheritBonusHp,
    bonusAtk: preview.inheritBonusAtk,
    variant: finalVariant,
    passiveIds: finalPassives,
  };

  const discoveredSp = new Set(save.records.discoveredSpeciesIds);
  discoveredSp.add(finalSpecies.id);

  const unlockedSp = new Set(save.unlockedSpeciesIds);
  unlockedSp.add(finalSpecies.id);

  const discoveredCards = new Set(save.records.discoveredCardIds);
  discoveredCards.add(finalSpecies.signatureCardId);

  const discoveredVar = new Set(save.records.discoveredVariants);
  discoveredVar.add(finalVariant);

  const discoveredPassives = new Set(save.records.discoveredPassiveIds);
  for (const pid of finalPassives) discoveredPassives.add(pid);

  const ach = new Set(save.records.achievements);
  if (isAccident || finalVariant !== 'normal') {
    ach.add('first_mutation');
  }
  if (discoveredSp.size >= Object.keys(MONSTER_SPECIES).length) {
    ach.add('codex_complete');
  }

  const nextSave: SaveData = {
    ...save,
    unlockedSpeciesIds: Array.from(unlockedSp),
    partner: newPartner,
    stockMonsters: save.stockMonsters.filter((_, idx) => idx !== stockIndex),
    compendium: {
      ...backedUpCompendium,
      [newPartner.speciesId]: { ...newPartner },
    },
    fusionAlarm: false, // 合体実行で警報を消費
    records: {
      ...save.records,
      totalFusions: save.records.totalFusions + 1,
      totalFusionAccidents: save.records.totalFusionAccidents + (isAccident ? 1 : 0),
      discoveredSpeciesIds: Array.from(discoveredSp),
      discoveredCardIds: Array.from(discoveredCards),
      discoveredVariants: Array.from(discoveredVar),
      discoveredPassiveIds: Array.from(discoveredPassives),
      achievements: Array.from(ach),
    },
  };

  return {
    save: nextSave,
    report: {
      newPartner,
      isAccident,
      accidentHeadline,
      accidentDetail,
    },
  };
}
