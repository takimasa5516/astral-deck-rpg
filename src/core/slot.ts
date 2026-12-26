import { ENEMIES } from './data/enemies';
import { MONSTER_SPECIES } from './data/monsters';
import {
  ActionReelCell,
  CardKind,
  DungeonTier,
  EnemyIntent,
  EnemySlotSpinResult,
  Grade,
  PlayerSlotSpinResult,
  SaveData,
  SlotColorTier,
} from './types';

let globalSpinCounter = 1;
function nextSpinId(): number {
  globalSpinCounter += 1;
  return globalSpinCounter;
}

const GRADE_INDEX: Record<Grade, number> = {
  E: 0,
  D: 1,
  C: 2,
  B: 3,
  A: 4,
  S: 5,
  SS: 6,
  EX: 7,
};

const PLAYER_CELL_BY_TIER: Record<
  CardKind,
  Record<SlotColorTier, { symbol: string; label: string }>
> = {
  attack: {
    0: { symbol: '💨', label: 'かすり' },
    1: { symbol: '⚔️', label: '斬撃' },
    2: { symbol: '⚡', label: '連閃' },
    3: { symbol: '🔥', label: '強打' },
    4: { symbol: '💥', label: '激熱' },
    5: { symbol: '👑', label: '金覇' },
    6: { symbol: '7️⃣', label: '神撃7' },
  },
  guard: {
    0: { symbol: '💨', label: '薄盾' },
    1: { symbol: '🛡️', label: '堅守' },
    2: { symbol: '💧', label: '水壁' },
    3: { symbol: '🔰', label: '鉄壁' },
    4: { symbol: '💠', label: '金剛' },
    5: { symbol: '👑', label: '絶対盾' },
    6: { symbol: '7️⃣', label: '神盾7' },
  },
  skill: {
    0: { symbol: '💨', label: '微光' },
    1: { symbol: '✨', label: '詠唱' },
    2: { symbol: '🔮', label: '魔脈' },
    3: { symbol: '🌟', label: '星輝き' },
    4: { symbol: '🔥', label: '覚醒波' },
    5: { symbol: '👑', label: '王魔' },
    6: { symbol: '7️⃣', label: '創星7' },
  },
};

function pickWeightedTier(weights: Array<[SlotColorTier, number]>): SlotColorTier {
  const total = weights.reduce((acc, [, w]) => acc + w, 0);
  let r = Math.random() * total;
  for (const [tier, w] of weights) {
    r -= w;
    if (r <= 0) return tier;
  }
  return weights[0][0];
}

/**
 * プレイヤーのカード発動3連ドパガキスロット抽選
 * 相棒パッシブ（リベンジリール・神々の悪戯）および星脈ツリー（星運操作）に完全連動！
 */
export function spinPlayerActionSlot(
  cardKind: CardKind,
  save: SaveData,
  rushActive: boolean,
  forceRedOrHigher = false,
  forceReachPair = false
): PlayerSlotSpinResult {
  const species = MONSTER_SPECIES[save.partner.speciesId] ?? MONSTER_SPECIES.fire_1;
  const passives = save.partner.passiveIds;
  const starLuckLv = save.treeLevels.star_n2 ?? 0;

  const stageBoost = (species.stage - 1) * 1.6;
  const gradeBoost = GRADE_INDEX[save.partner.grade] * 0.45;
  const variantBoost = save.partner.variant !== 'normal' ? 1.5 : 0;
  const traitBoost = passives.includes('lucky_star') ? 1.6 : 0;
  const treeBoost = starLuckLv * 1.4;
  const luck =
    stageBoost + gradeBoost + variantBoost + traitBoost + treeBoost + (rushActive ? 5.5 : 0);

  // 合体事故限定UR「神々の悪戯（god_gambler）」所持時は金・虹出現重みが2.2倍！
  const godGamblerMul = passives.includes('god_gambler') ? 2.2 : 1.0;

  const weights: Array<[SlotColorTier, number]> = [
    [0, rushActive || species.stage >= 3 || starLuckLv >= 2 ? 0 : Math.max(2, 14 - luck * 1.5)],
    [1, rushActive ? 12 : Math.max(18, 44 - luck * 2.2)],
    [2, 24 + luck * 0.6],
    [3, 14 + luck * 1.1],
    [4, 6 + luck * 1.25],
    [5, (2.2 + luck * 0.75) * godGamblerMul],
    [6, (0.6 + luck * 0.32) * godGamblerMul],
  ];

  let t1 = pickWeightedTier(weights);
  // パッシブ「リベンジリール」発動時は赤(4)以上が確定！
  if (forceRedOrHigher && t1 < 4) {
    t1 = pickWeightedTier([
      [4, 60],
      [5, 28 * godGamblerMul],
      [6, 12 * godGamblerMul],
    ]);
  }

  let t2 = pickWeightedTier(weights);
  const reachAssist = 0.24 + starLuckLv * 0.04;
  if (forceReachPair) {
    if (t1 < 2) t1 = 2;
    t2 = t1;
  } else if (t1 >= 3 && Math.random() < reachAssist) {
    t2 = t1;
  }
  const isReach = t1 === t2 && t1 >= 2;
  let t3 = pickWeightedTier(weights);
  const tripleAssist = (rushActive ? 0.38 : 0.25) + starLuckLv * 0.05;
  if (isReach && Math.random() < tripleAssist) {
    t3 = t1;
  }

  const tiers: [SlotColorTier, SlotColorTier, SlotColorTier] = [t1, t2, t3];
  const reels = tiers.map((t) => ({
    tier: t,
    ...PLAYER_CELL_BY_TIER[cardKind][t],
  })) as [ActionReelCell, ActionReelCell, ActionReelCell];

  const strongestTier = Math.max(t1, t2, t3) as SlotColorTier;
  const matchCount: 1 | 2 | 3 =
    t1 === t2 && t2 === t3 ? 3 : t1 === t2 || t2 === t3 || t1 === t3 ? 2 : 1;

  const tierPower: Record<SlotColorTier, number> = {
    0: 0.85,
    1: 1.0,
    2: 1.08,
    3: 1.16,
    4: 1.28,
    5: 1.44,
    6: 1.72,
  };
  let powerMultiplier = (tierPower[t1] + tierPower[t2] + tierPower[t3]) / 3;
  let bonusAp = 0;
  let bonusRush = 0;
  let bonusBlock = 0;

  if (matchCount === 2) {
    powerMultiplier += 0.08;
    bonusRush += 8;
  } else if (matchCount === 3) {
    powerMultiplier += t1 >= 4 ? 0.32 : 0.18;
    bonusRush += t1 >= 4 ? 30 : 16;
    if (t1 >= 5) bonusAp += 1;
  }

  const rainbowCount = tiers.filter((t) => t === 6).length;
  if (rainbowCount >= 1) {
    bonusRush += 22 * rainbowCount;
    if (rainbowCount >= 2) bonusAp += 1;
  }
  if (strongestTier === 5 && cardKind === 'guard') {
    bonusBlock += 3;
  }

  const isJackpot = matchCount === 3 && t1 >= 5;
  const isFreeze = strongestTier === 6 || isJackpot;
  if (isJackpot && t1 === 6) {
    powerMultiplier = 2.45;
    bonusAp = Math.max(bonusAp, 1);
    bonusRush = 100;
  }

  powerMultiplier = Math.round(powerMultiplier * 100) / 100;

  let headline = `×${powerMultiplier.toFixed(2)}`;
  if (matchCount === 3 && t1 === 6) {
    headline = `🌈 777 GOD JACKPOT!! ×${powerMultiplier.toFixed(2)}`;
  } else if (isJackpot) {
    headline = `👑 GOLDEN FEVER 777!! ×${powerMultiplier.toFixed(2)}`;
  } else if (strongestTier === 6) {
    headline = `🌈 RAINBOW HIT!! ×${powerMultiplier.toFixed(2)}`;
  } else if (matchCount === 3) {
    headline = `🎰 TRIPLE MATCH!! ×${powerMultiplier.toFixed(2)}`;
  } else if (strongestTier === 5) {
    headline = `✨ GOLD CRITICAL! ×${powerMultiplier.toFixed(2)}`;
  } else if (strongestTier === 4) {
    headline = forceRedOrHigher
      ? `🔥 REVENGE SMASH!! ×${powerMultiplier.toFixed(2)}`
      : `🔥 RED SMASH! ×${powerMultiplier.toFixed(2)}`;
  } else if (matchCount === 2) {
    headline = `⚡ PAIR BONUS ×${powerMultiplier.toFixed(2)}`;
  }

  return {
    spinId: nextSpinId(),
    reels,
    strongestTier,
    matchCount,
    isReach,
    isFreeze,
    isJackpot,
    powerMultiplier,
    bonusAp,
    bonusRush,
    bonusBlock,
    headline,
  };
}

function abyssStatScale(tier: DungeonTier, abyssLevel: number): number {
  if (tier !== 4 || abyssLevel <= 0) return 1;
  return 1 + abyssLevel * 0.25;
}

export function spinEnemyActionSlot(
  defId: string,
  turn: number,
  strength: number,
  charged: boolean,
  tier: DungeonTier = 1,
  abyssLevel = 0
): { intent: EnemyIntent; slot: EnemySlotSpinResult } {
  const def = ENEMIES[defId];
  const scale = abyssStatScale(tier, abyssLevel);
  const baseAtk = Math.round(def.atkBase * scale) + strength;
  const baseBlk = Math.round(def.blockBase * scale);

  if (charged) {
    const lethalVal = Math.round(baseAtk * 1.95);
    const cell: ActionReelCell = { symbol: '💀', label: '必殺', tier: 5 };
    return {
      intent: {
        type: 'heavy_attack',
        value: lethalVal,
        hits: 1,
        label: `💥 ${lethalVal}必殺撃！`,
        isDanger: true,
      },
      slot: {
        spinId: nextSpinId(),
        reels: [cell, cell, cell],
        strongestTier: 5,
        matchCount: 3,
        isDangerFever: true,
        headline: `💀 DANGER JACKPOT!! ${lethalVal}必殺撃予告！`,
      },
    };
  }

  const pool: ActionReelCell[] =
    def.archetype === 'charger'
      ? [
          { symbol: '⚔️', label: '斬撃', tier: 2 },
          { symbol: '🔥', label: '強襲', tier: 4 },
          { symbol: '⚡', label: '充填', tier: 5 },
          { symbol: '🛡️', label: '装甲', tier: 1 },
        ]
      : def.archetype === 'flurry'
        ? [
            { symbol: '⚔️', label: '連爪', tier: 3 },
            { symbol: '🌪️', label: '乱舞', tier: 4 },
            { symbol: '🛡️', label: '硬化', tier: 2 },
            { symbol: '💪', label: '咆哮', tier: 3 },
          ]
        : def.archetype === 'berserker'
          ? [
              { symbol: '⚔️', label: '猛攻', tier: 3 },
              { symbol: '🔥', label: '狂撃', tier: 4 },
              { symbol: '💀', label: '暴走', tier: 5 },
              { symbol: '💪', label: '激昂', tier: 3 },
            ]
          : [
              { symbol: '⚔️', label: '攻撃', tier: 2 },
              { symbol: '🛡️', label: '重盾', tier: 2 },
              { symbol: '🔥', label: '強打', tier: 4 },
              { symbol: '💪', label: '強化', tier: 3 },
            ];

  const mod = turn % 3;
  if (def.archetype === 'charger' && mod === 2) {
    const c: ActionReelCell = { symbol: '⚡', label: '充填', tier: 5 };
    const sub: ActionReelCell = { symbol: '🛡️', label: '装甲', tier: 2 };
    return {
      intent: {
        type: 'charge',
        value: Math.round(baseBlk * 0.8),
        label: '⚡ 溜め(次T必殺!)',
        isDanger: true,
      },
      slot: {
        spinId: nextSpinId(),
        reels: [c, c, sub],
        strongestTier: 5,
        matchCount: 2,
        isDangerFever: true,
        headline: '⚡ DANGER REACH! 次ターン必殺チャージ！',
      },
    };
  }

  const r1 = pool[Math.floor(Math.random() * pool.length)];
  const r2 = Math.random() < 0.35 ? r1 : pool[Math.floor(Math.random() * pool.length)];
  const r3 =
    r1.symbol === r2.symbol && Math.random() < 0.32
      ? r1
      : pool[Math.floor(Math.random() * pool.length)];
  const reels: [ActionReelCell, ActionReelCell, ActionReelCell] = [r1, r2, r3];

  const matchCount: 1 | 2 | 3 =
    r1.symbol === r2.symbol && r2.symbol === r3.symbol
      ? 3
      : r1.symbol === r2.symbol || r2.symbol === r3.symbol || r1.symbol === r3.symbol
        ? 2
        : 1;
  const strongestTier = Math.max(r1.tier, r2.tier, r3.tier) as SlotColorTier;
  const slotMul = matchCount === 3 ? 1.26 : matchCount === 2 ? 1.06 : 0.96;

  const guardVotes = reels.filter((r) => r.symbol === '🛡️' || r.symbol === '💪').length;
  if (guardVotes >= 2 && mod !== 1) {
    const blk = Math.round(baseBlk * slotMul);
    const buff = matchCount === 3 ? 3 : 2;
    return {
      intent: {
        type: 'guard_buff',
        value: blk,
        buffAmount: buff,
        label: `🛡️${blk} + 💪+${buff}`,
      },
      slot: {
        spinId: nextSpinId(),
        reels,
        strongestTier,
        matchCount,
        isDangerFever: false,
        headline: `🛡️ 装甲＆強化スロット (${matchCount === 3 ? 'TRIPLE!' : 'PAIR'})`,
      },
    };
  }

  if (
    def.archetype === 'flurry' &&
    (mod === 2 || reels.filter((r) => r.symbol === '🌪️').length >= 2)
  ) {
    const hits = def.isElite || def.isBoss ? 3 : 2;
    const perHit = Math.max(3, Math.round(baseAtk * 0.58 * slotMul));
    const danger = perHit * hits >= Math.round(baseAtk * 1.2);
    return {
      intent: {
        type: 'multi_attack',
        value: perHit,
        hits,
        label: `⚔️ ${perHit}×${hits}連撃`,
        isDanger: danger,
      },
      slot: {
        spinId: nextSpinId(),
        reels,
        strongestTier,
        matchCount,
        isDangerFever: danger,
        headline: `🌪️ 連撃スロット発動！ (${perHit}×${hits}回)`,
      },
    };
  }

  if (matchCount === 3 || strongestTier >= 5) {
    const heavy = Math.round(baseAtk * 1.28);
    return {
      intent: {
        type: 'heavy_attack',
        value: heavy,
        hits: 1,
        label: `🔥 ${heavy}強撃！`,
        isDanger: true,
      },
      slot: {
        spinId: nextSpinId(),
        reels,
        strongestTier: Math.max(4, strongestTier) as SlotColorTier,
        matchCount,
        isDangerFever: true,
        headline: `🔥 DANGER SLOT!! ${heavy}強撃予告！`,
      },
    };
  }

  const atkVal = Math.max(4, Math.round(baseAtk * slotMul));
  return {
    intent: {
      type: 'attack',
      value: atkVal,
      hits: 1,
      label: `⚔️ ${atkVal}攻撃`,
    },
    slot: {
      spinId: nextSpinId(),
      reels,
      strongestTier,
      matchCount,
      isDangerFever: false,
      headline:
        matchCount === 1
          ? `💨 バラ目（隙あり！${atkVal}攻撃）`
          : `⚔️ アタックスロット（${atkVal}攻撃）`,
    },
  };
}
