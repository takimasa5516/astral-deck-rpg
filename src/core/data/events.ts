import { AltarEventDef } from '../types';

/**
 * 道中の「❓ 星の祭壇（ランダムイベント）」全5種バリエーション
 */
export const ALTAR_EVENTS: Record<string, AltarEventDef> = {
  blood_altar: {
    id: 'blood_altar',
    title: '古の血の祭壇',
    description: '紅く脈動する古の祭壇がある。代償を捧げて力を得るか、平穏を祈るか…',
    choices: [
      {
        id: 'blood_power',
        label: '🩸 血の契約（リスク＆火力）',
        detail: '現在HPの25%（最低6）を失い、この冒険中の全攻撃威力 +2',
      },
      {
        id: 'forbidden_tome',
        label: '📖 禁断の星魔導書',
        detail: 'HPを 8 失い、レア（SR/UR）カードをランダムに1枚獲得',
      },
      {
        id: 'star_prayer',
        label: '✨ 穏やかな祈り（安全策）',
        detail: 'リスクなしで最大HPの20%を回復 ＆ 25Gを獲得',
      },
    ],
  },
  lost_spirit: {
    id: 'lost_spirit',
    title: '迷子の野生星霊',
    description: '物陰から小さな野生の星霊がこちらを覗いている！仲間にできそうだ。',
    choices: [
      {
        id: 'adopt_spirit',
        label: '🥚 星の実をあげる（合体素材ゲット！）',
        detail: 'HPを 5 分け与え、パッシブ持ちの野生星霊と契約して持ち帰り枠に追加！',
      },
      {
        id: 'play_together',
        label: '⚡ 一緒にじゃれ合う',
        detail: '相棒のテンションが上がり、覚醒ゲージ +50% ＆ HP +6回復！',
      },
      {
        id: 'rest_quietly',
        label: '💚 そっと見守って休む',
        detail: '最大HPの25%を回復する',
      },
    ],
  },
  slot_casino: {
    id: 'slot_casino',
    title: '星運スロット神殿',
    description: '黄金のリールが輝く不思議な賭博祭壇を発見した！運試しをしていく？',
    choices: [
      {
        id: 'casino_high',
        label: '🎰 大勝負スピン！（70%で大当たり）',
        detail: '70%で【+90G ＆ レアカード1枚】、30%で【電撃トラップ HP-7】！',
      },
      {
        id: 'casino_safe',
        label: '🪙 堅実ボーナス引き出し',
        detail: '100%確実に【+40G ＆ ランダムカード1枚】を獲得',
      },
      {
        id: 'casino_skip',
        label: '✨ 誘惑を断ち切って瞑想',
        detail: '最大HPの20%を回復 ＆ 覚醒ゲージ+20%',
      },
    ],
  },
  wandering_smith: {
    id: 'wandering_smith',
    title: 'さすらいの星鍛冶師',
    description: '陽気なドワーフの魔導鍛冶師に出会った。「お前さんの魔導盤、手入れしてやろう！」',
    choices: [
      {
        id: 'smith_double_upgrade',
        label: '🔨 おまかせ二連鍛錬！',
        detail: 'デッキ内の未強化カードをランダムに【2枚まとめて「＋」強化】！',
      },
      {
        id: 'smith_trim_basic',
        label: '🗑️ 基本カードの断捨離',
        detail: 'デッキ内の未強化「アタック」または「ガード」1枚を自動削除して圧縮',
      },
      {
        id: 'smith_soup',
        label: '🍲 特製きのこスープをもらう',
        detail: '最大HPの30%を回復する',
      },
    ],
  },
  astral_spring: {
    id: 'astral_spring',
    title: '神秘の星脈泉',
    description: '星の魔力が湧き出る美しい泉だ。底には希少な結晶が沈んでいるが、冷気が凄まじい…',
    choices: [
      {
        id: 'spring_stone',
        label: '💎 凍てつく底から聖石を拾う',
        detail: 'HPを 10 失い、【進化の聖石 +1個】を獲得！',
      },
      {
        id: 'spring_souls',
        label: '🟣 星脈のソウルを汲み上げる',
        detail: 'HPを 8 失い、【魔導ソウル +16】を獲得！',
      },
      {
        id: 'spring_drink',
        label: '💧 清らかな上澄みを飲む',
        detail: '最大HPの38%を大きく回復する！',
      },
    ],
  },
};

export const ALTAR_EVENT_IDS = Object.keys(ALTAR_EVENTS);

export function rollRandomAltarEventId(): string {
  return ALTAR_EVENT_IDS[Math.floor(Math.random() * ALTAR_EVENT_IDS.length)];
}
