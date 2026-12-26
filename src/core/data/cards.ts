import { CardDef } from '../types';

/**
 * 超シンプル・直感理解できるカード定義
 * 焚き火での鍛錬（+）に対応しつつ、1行のアイコン＋数値表記を維持
 */
export const CARDS: Record<string, CardDef> = {
  // ===== 基本カード =====
  strike: {
    id: 'strike',
    name: 'アタック',
    cost: 1,
    kind: 'attack',
    rarity: 'N',
    damage: 6,
    hits: 1,
    shortText: '⚔️6ダメージ',
  },
  defend: {
    id: 'defend',
    name: 'ガード',
    cost: 1,
    kind: 'guard',
    rarity: 'N',
    block: 5,
    shortText: '🛡️5シールド',
  },
  quick_hit: {
    id: 'quick_hit',
    name: '連撃',
    cost: 1,
    kind: 'attack',
    rarity: 'N',
    damage: 3,
    hits: 2,
    shortText: '⚔️3 × 2回',
  },

  // ===== 報酬・商店用カード =====
  heavy_smash: {
    id: 'heavy_smash',
    name: '強撃',
    cost: 2,
    kind: 'attack',
    rarity: 'R',
    damage: 14,
    hits: 1,
    shortText: '⚔️14ダメージ',
  },
  iron_wall: {
    id: 'iron_wall',
    name: '鉄壁',
    cost: 2,
    kind: 'guard',
    rarity: 'R',
    block: 14,
    shortText: '🛡️14シールド',
  },
  bash_guard: {
    id: 'bash_guard',
    name: '攻防一体',
    cost: 1,
    kind: 'attack',
    rarity: 'R',
    damage: 5,
    hits: 1,
    block: 5,
    shortText: '⚔️5 + 🛡️5',
  },
  flurry: {
    id: 'flurry',
    name: '疾風三連',
    cost: 2,
    kind: 'attack',
    rarity: 'SR',
    damage: 5,
    hits: 3,
    shortText: '⚔️5 × 3回',
  },
  healing_light: {
    id: 'healing_light',
    name: '癒やしの光',
    cost: 1,
    kind: 'skill',
    rarity: 'R',
    heal: 6,
    block: 3,
    shortText: '💚HP6 + 🛡️3',
  },
  astral_draw: {
    id: 'astral_draw',
    name: '星詠み',
    cost: 1,
    kind: 'skill',
    rarity: 'R',
    block: 4,
    draw: 2,
    shortText: '🛡️4 + 🃏2枚引く',
  },
  mana_surge: {
    id: 'mana_surge',
    name: '魔力充填',
    cost: 0,
    kind: 'skill',
    rarity: 'SR',
    gainAp: 1,
    rushGain: 18,
    shortText: '💎AP+1 ⚡+18',
  },
  aegis_barrier: {
    id: 'aegis_barrier',
    name: '聖域の盾',
    cost: 2,
    kind: 'guard',
    rarity: 'SR',
    block: 18,
    rushGain: 15,
    shortText: '🛡️18 ⚡+15',
  },
  meteor_nova: {
    id: 'meteor_nova',
    name: 'メテオノヴァ',
    cost: 2,
    kind: 'attack',
    rarity: 'UR',
    damage: 21,
    hits: 1,
    rushGain: 22,
    shortText: '⚔️21 ⚡+22',
  },

  // ===== 相棒固有シグネチャーカード =====
  sig_fire_1: {
    id: 'sig_fire_1',
    name: '火の粉',
    cost: 1,
    kind: 'attack',
    rarity: 'R',
    damage: 8,
    hits: 1,
    rushGain: 15,
    shortText: '⚔️8 ⚡+15',
  },
  sig_fire_2: {
    id: 'sig_fire_2',
    name: '紅蓮牙',
    cost: 1,
    kind: 'attack',
    rarity: 'SR',
    damage: 6,
    hits: 2,
    rushGain: 15,
    shortText: '⚔️6×2 ⚡+15',
  },
  sig_fire_3: {
    id: 'sig_fire_3',
    name: '煉獄ブレス',
    cost: 2,
    kind: 'attack',
    rarity: 'UR',
    damage: 9,
    hits: 3,
    rushGain: 22,
    shortText: '⚔️9×3 ⚡+22',
  },
  sig_fire_4: {
    id: 'sig_fire_4',
    name: '神炎プロミネンス',
    cost: 2,
    kind: 'attack',
    rarity: 'UR',
    damage: 11,
    hits: 4,
    rushGain: 30,
    shortText: '⚔️11×4 ⚡+30',
  },

  sig_water_1: {
    id: 'sig_water_1',
    name: '水幕の盾',
    cost: 1,
    kind: 'guard',
    rarity: 'R',
    block: 7,
    heal: 3,
    shortText: '🛡️7 💚3回復',
  },
  sig_water_2: {
    id: 'sig_water_2',
    name: '蒼氷斬',
    cost: 1,
    kind: 'attack',
    rarity: 'SR',
    damage: 8,
    hits: 1,
    block: 8,
    shortText: '⚔️8 + 🛡️8',
  },
  sig_water_3: {
    id: 'sig_water_3',
    name: '大海嘯',
    cost: 2,
    kind: 'guard',
    rarity: 'UR',
    damage: 14,
    hits: 1,
    block: 16,
    heal: 5,
    shortText: '⚔️14 🛡️16 💚5',
  },
  sig_water_4: {
    id: 'sig_water_4',
    name: '絶対零度ノア',
    cost: 2,
    kind: 'guard',
    rarity: 'UR',
    damage: 20,
    hits: 1,
    block: 24,
    heal: 8,
    shortText: '⚔️20 🛡️24 💚8',
  },

  sig_star_1: {
    id: 'sig_star_1',
    name: '星光弾',
    cost: 1,
    kind: 'attack',
    rarity: 'R',
    damage: 6,
    hits: 1,
    draw: 1,
    rushGain: 18,
    shortText: '⚔️6 🃏1 ⚡+18',
  },
  sig_star_2: {
    id: 'sig_star_2',
    name: '流星連弾',
    cost: 1,
    kind: 'attack',
    rarity: 'SR',
    damage: 5,
    hits: 2,
    gainAp: 1,
    shortText: '⚔️5×2 💎AP+1',
  },
  sig_star_3: {
    id: 'sig_star_3',
    name: 'スターライト',
    cost: 1,
    kind: 'skill',
    rarity: 'UR',
    damage: 12,
    hits: 1,
    draw: 2,
    gainAp: 1,
    rushGain: 30,
    shortText: '⚔️12 🃏2 💎+1 ⚡+30',
  },
  sig_star_4: {
    id: 'sig_star_4',
    name: 'ビッグバン創星',
    cost: 1,
    kind: 'skill',
    rarity: 'UR',
    damage: 10,
    hits: 3,
    draw: 2,
    gainAp: 1,
    rushGain: 45,
    shortText: '⚔️10×3 🃏2 💎+1 ⚡+45',
  },
  sig_eclipse: {
    id: 'sig_eclipse',
    name: '黄昏エクリプス',
    cost: 2,
    kind: 'attack',
    rarity: 'UR',
    damage: 13,
    hits: 2,
    block: 6,
    rushGain: 25,
    shortText: '⚔️13×2 🛡️6 ⚡+25',
  },
  sig_jester: {
    id: 'sig_jester',
    name: 'ジョーカー777',
    cost: 1,
    kind: 'attack',
    rarity: 'UR',
    damage: 9,
    hits: 3,
    draw: 1,
    gainAp: 1,
    rushGain: 40,
    shortText: '⚔️9×3 🃏1 💎+1 ⚡+40',
  },
};

/**
 * 鍛錬（+）状態を反映したカード性能と1行テキストを返す
 */
export function resolveCardDef(cardId: string, upgraded: boolean): CardDef {
  const base = CARDS[cardId] ?? CARDS.strike;
  if (!upgraded) return base;

  const hits = base.hits ?? 1;
  const dmg = base.damage
    ? base.damage + (hits > 1 ? 2 : Math.max(3, Math.round(base.damage * 0.38)))
    : undefined;
  const blk = base.block
    ? base.block + Math.max(3, Math.round(base.block * 0.38))
    : undefined;
  const hl = base.heal ? base.heal + 3 : undefined;
  const drw = base.draw ? base.draw + (base.cost === 0 ? 0 : 1) : undefined;
  const ap = base.gainAp;
  const rsh = base.rushGain ? base.rushGain + 10 : undefined;

  const parts: string[] = [];
  if (dmg) parts.push(hits > 1 ? `⚔️${dmg}×${hits}` : `⚔️${dmg}`);
  if (blk) parts.push(`🛡️${blk}`);
  if (hl) parts.push(`💚${hl}`);
  if (drw) parts.push(`🃏${drw}`);
  if (ap) parts.push(`💎AP+${ap}`);
  if (rsh) parts.push(`⚡+${rsh}`);

  return {
    ...base,
    name: `${base.name}+`,
    damage: dmg,
    block: blk,
    heal: hl,
    draw: drw,
    rushGain: rsh,
    shortText: parts.join(' '),
  };
}

export const REWARD_CARD_POOL = [
  'heavy_smash',
  'iron_wall',
  'bash_guard',
  'flurry',
  'healing_light',
  'astral_draw',
  'mana_surge',
  'aegis_barrier',
  'meteor_nova',
  'quick_hit',
];

export const RARE_REWARD_POOL = [
  'flurry',
  'mana_surge',
  'aegis_barrier',
  'meteor_nova',
];

export const SHOP_CARD_ITEMS: Array<{ cardId: string; price: number }> = [
  { cardId: 'bash_guard', price: 140 },
  { cardId: 'healing_light', price: 160 },
  { cardId: 'astral_draw', price: 190 },
  { cardId: 'flurry', price: 280 },
  { cardId: 'aegis_barrier', price: 300 },
  { cardId: 'mana_surge', price: 350 },
  { cardId: 'meteor_nova', price: 480 },
];
