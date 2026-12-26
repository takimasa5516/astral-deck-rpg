import { PassiveSkillDef, StarTreeNodeDef } from '../types';

/**
 * 相棒パッシブスキル定義（全14種：通常習得・継承10種 ＋ 合体事故/変異限定UR 4種）
 * カード効果を複雑にせず、スロット出目やシンプル行動に連動して発動する
 */
export const PASSIVE_SKILLS: Record<string, PassiveSkillDef> = {
  // ===== 通常習得・閃き・野生所持スキル =====
  berserk_flame: {
    id: 'berserk_flame',
    name: '紅蓮遺伝子',
    shortDesc: '⚔️攻撃カードの与ダメージ +18%',
    rarity: 'R',
  },
  aegis_shell: {
    id: 'aegis_shell',
    name: '金剛殻',
    shortDesc: '🛡️毎ターン開始時にシールド +4',
    rarity: 'R',
  },
  golden_echo: {
    id: 'golden_echo',
    name: '金色の余韻',
    shortDesc: '👑スロットで「金」以上が出たターン終了時、シールド +6',
    rarity: 'R',
  },
  prodigy_exp: {
    id: 'prodigy_exp',
    name: '早熟の才',
    shortDesc: '🥚冒険で獲得する経験値 +35%（合体素材育成に最適）',
    rarity: 'R',
  },
  lucky_star: {
    id: 'lucky_star',
    name: '星運の特異点',
    shortDesc: '⚡毎ターン開始時に覚醒ゲージ +15%',
    rarity: 'SR',
  },
  vampiric_core: {
    id: 'vampiric_core',
    name: '吸魂コア',
    shortDesc: '💚敵を撃破するたびHP +7回復',
    rarity: 'SR',
  },
  revenge_reel: {
    id: 'revenge_reel',
    name: 'リベンジリール',
    shortDesc: '🎰スロットで「灰」が出た次のカードは必ず「赤」以上確定！',
    rarity: 'SR',
  },
  lucky_seven: {
    id: 'lucky_seven',
    name: 'ラッキーセブン',
    shortDesc: '🌈スロットに「7️⃣」が止まるたびHP+5回復 ＆ 1枚ドロー',
    rarity: 'SR',
  },
  residual_guard: {
    id: 'residual_guard',
    name: '残心シールド',
    shortDesc: '🛡️ターン終了時、余ったシールドの35%を次ターンへ持ち越す',
    rarity: 'SR',
  },
  minimalist: {
    id: 'minimalist',
    name: 'ミニマリスト',
    shortDesc: '🃏デッキ総数が10枚以下のとき、全ダメージ＆シールド +22%',
    rarity: 'SR',
  },

  // ===== 合体事故・突然変異限定 URパッシブ =====
  swift_wings: {
    id: 'swift_wings',
    name: '神速の翼',
    shortDesc: '💎各バトルの1ターン目にAP+1 ＆ 1枚追加ドロー',
    rarity: 'UR',
    accidentOnly: true,
  },
  omni_crown: {
    id: 'omni_crown',
    name: '覇王の威光',
    shortDesc: '👑最大HP・基礎攻撃+12% ＆ 獲得ゴールド+30%',
    rarity: 'UR',
    accidentOnly: true,
  },
  god_gambler: {
    id: 'god_gambler',
    name: '神々の悪戯',
    shortDesc: '🎰【事故限定】スロットの「金・虹7️⃣」出現率が2.2倍に激増！',
    rarity: 'UR',
    accidentOnly: true,
  },
  chaos_drive: {
    id: 'chaos_drive',
    name: '魔導暴走',
    shortDesc: '🌟【事故限定】全バトルを開幕から覚醒ゲージ60%で開始する！',
    rarity: 'UR',
    accidentOnly: true,
  },
};

export const NORMAL_PASSIVE_IDS = Object.values(PASSIVE_SKILLS)
  .filter((p) => !p.accidentOnly)
  .map((p) => p.id);

export const ACCIDENT_UR_PASSIVE_IDS = Object.values(PASSIVE_SKILLS)
  .filter((p) => p.accidentOnly)
  .map((p) => p.id);

/**
 * 4系統の星脈育成ツリー（🔥紅蓮 / 🛡️蒼海 / 🎰星運 / 🧬遺伝子）
 * Tier 3 の ★核心スキル（isKeystone）は出撃時に1つだけ選んで有効化する
 */
export const STAR_TREE_NODES: StarTreeNodeDef[] = [
  // ===== 🔥 紅蓮の星脈（攻撃系） =====
  {
    id: 'fire_n1',
    branch: 'fire',
    tier: 1,
    name: '闘志の刻印',
    description: '攻撃カードの基準威力を永続で +1/Lv 上昇',
    maxLevel: 6,
    baseCostSouls: 16,
    costStep: 14,
  },
  {
    id: 'fire_n2',
    branch: 'fire',
    tier: 2,
    name: '連撃の極意',
    description: '多段攻撃カードの与ダメージを +7%/Lv 上昇',
    maxLevel: 3,
    baseCostSouls: 26,
    costStep: 20,
    reqNodeId: 'fire_n1',
    reqNodeLevel: 2,
  },
  {
    id: 'ks_hellfire',
    branch: 'fire',
    tier: 3,
    isKeystone: true,
    name: '★核心：追撃の劫火',
    description: '【装備枠】スロットで「赤」以上を引くたび、敵にシールド無視の固定追撃8ダメージ！',
    maxLevel: 1,
    baseCostSouls: 55,
    costStep: 0,
    reqNodeId: 'fire_n2',
    reqNodeLevel: 2,
  },

  // ===== 🛡️ 蒼海の星脈（防御・反撃系） =====
  {
    id: 'water_n1',
    branch: 'water',
    tier: 1,
    name: '星霊の加護',
    description: '相棒の最大HPを永続で +6/Lv 上昇',
    maxLevel: 8,
    baseCostSouls: 14,
    costStep: 11,
  },
  {
    id: 'water_n2',
    branch: 'water',
    tier: 2,
    name: '守護の障壁',
    description: '各バトル開始時に初期シールド +4/Lv を獲得',
    maxLevel: 3,
    baseCostSouls: 24,
    costStep: 18,
    reqNodeId: 'water_n1',
    reqNodeLevel: 2,
  },
  {
    id: 'ks_mirror',
    branch: 'water',
    tier: 3,
    isKeystone: true,
    name: '★核心：反撃の鏡盾',
    description: '【装備枠】PERFECT BREAK（0ダメ完封）成功時、防いだ攻撃値の65%を敵へ反射！',
    maxLevel: 1,
    baseCostSouls: 55,
    costStep: 0,
    reqNodeId: 'water_n2',
    reqNodeLevel: 2,
  },

  // ===== 🎰 星運の星脈（ドパガキスロット系） =====
  {
    id: 'star_n1',
    branch: 'star',
    tier: 1,
    name: '覚醒共鳴',
    description: 'RUSHゲージの蓄積効率を +12%/Lv 強化',
    maxLevel: 5,
    baseCostSouls: 16,
    costStep: 13,
  },
  {
    id: 'star_n2',
    branch: 'star',
    tier: 2,
    name: '星運操作',
    description: 'スロットのリーチ揃い率 ＆ 高ティア出現率を強化',
    maxLevel: 3,
    baseCostSouls: 28,
    costStep: 22,
    reqNodeId: 'star_n1',
    reqNodeLevel: 2,
  },
  {
    id: 'ks_fever_loop',
    branch: 'star',
    tier: 3,
    isKeystone: true,
    name: '★核心：確変RUSHループ',
    description: '【装備枠】覚醒RUSH終了時、45%の継続抽選に当選するとRUSHがもう1ターン連チャン継続！',
    maxLevel: 1,
    baseCostSouls: 60,
    costStep: 0,
    reqNodeId: 'star_n2',
    reqNodeLevel: 2,
  },

  // ===== 🧬 遺伝子の星脈（合体・スキル枠・捕獲系） =====
  {
    id: 'gene_n1',
    branch: 'gene',
    tier: 1,
    name: '契約と商才',
    description: '獲得ゴールド +12%/Lv ＆ ダンジョンでの野生星霊ドロップ率UP',
    maxLevel: 5,
    baseCostSouls: 14,
    costStep: 12,
  },
  {
    id: 'gene_n2',
    branch: 'gene',
    tier: 2,
    name: '遺伝子拡張',
    description: '相棒が持てるパッシブスキル最大枠を「2枠 → 3枠」に永続拡張！',
    maxLevel: 1,
    baseCostSouls: 40,
    costStep: 0,
    reqNodeId: 'gene_n1',
    reqNodeLevel: 2,
  },
  {
    id: 'ks_double_helix',
    branch: 'gene',
    tier: 3,
    isKeystone: true,
    name: '★核心：二重螺旋の秘儀',
    description: '【装備枠】二身合体時の手動スキル継承上限+1枠 ＆ 合体事故URスキル発現率2倍！',
    maxLevel: 1,
    baseCostSouls: 55,
    costStep: 0,
    reqNodeId: 'gene_n2',
    reqNodeLevel: 1,
  },
];

export function getTreeNodeCost(node: StarTreeNodeDef, currentLv: number): number | null {
  if (currentLv >= node.maxLevel) return null;
  return node.baseCostSouls + currentLv * node.costStep;
}

export function isTreeNodeUnlocked(
  node: StarTreeNodeDef,
  treeLevels: Record<string, number>
): boolean {
  if (!node.reqNodeId) return true;
  return (treeLevels[node.reqNodeId] ?? 0) >= (node.reqNodeLevel ?? 1);
}
