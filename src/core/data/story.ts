import { SaveData } from '../types';
import { MONSTER_SPECIES } from './monsters';

export interface StoryObjective {
  badge: string;
  title: string;
  detail: string;
  isEndgame: boolean;
}

export const PROLOGUE_CHAPTERS = [
  {
    heading: '星降る大地と「星霊」の絆',
    body: 'はるか昔、夜空から降り注いだ星の欠片は「星霊（アストラル）」と呼ばれる不思議なモンスターとなった。人々は魔導盤（カード）と星運ダイスを通じて星霊と心を通わせ、共に戦う者を「星詠み（テイマー）」と呼んだ。',
  },
  {
    heading: '目指すは頂点「星詠みマスター」',
    body: 'テイマーたちの夢はただ一つ。過酷な3つの試練領域「星屑の森（8F）」「蒼海の神殿（10F）」、そして天を貫く「天界の魔導塔（12F）」を制覇し、無敗のチャンピオン『星冠の覇王 レクス』を打ち破って最高称号【星詠みマスター】の座に就くこと！',
  },
  {
    heading: '選択の緊張感と「突然変異」の神秘',
    body: '試練の道中では敵の必殺予告を見極め、焚き火での「カード鍛錬（+）」「デッキ削除（圧縮）」やエリート挑戦の判断が生死を分ける。たとえ倒れても経験と資源は継がれ、進化・転生・突然変異によって相棒は限界を超えていく！',
  },
];

export interface AchievementDef {
  id: string;
  name: string;
  conditionText: string;
  icon: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'badge_forest',
    name: '森の星紋章',
    conditionText: '第1の試練「星屑の森（8F）」を踏破する',
    icon: '🥉',
  },
  {
    id: 'badge_ocean',
    name: '蒼海の星紋章',
    conditionText: '第2の試練「蒼海の神殿（10F）」を踏破する',
    icon: '🥈',
  },
  {
    id: 'master_crown',
    name: '星詠みマスター（殿堂入り）',
    conditionText: '最終試練（12F）でチャンピオン「覇王レクス」を撃破する',
    icon: '👑',
  },
  {
    id: 'first_mutation',
    name: '禁忌の合体事故',
    conditionText: '二身合体で「合体事故」を起こすか、色違い・URパッシブを発現させる',
    icon: '⚠️',
  },
  {
    id: 'abyss_conqueror',
    name: '原初を超えし者',
    conditionText: '裏試練「虚無の星界（15F）」で裏ボス「原初の星神」を撃破する',
    icon: '🌌',
  },
  {
    id: 'codex_complete',
    name: '星霊大図鑑コンプリート',
    conditionText: '合体限定種・事故幻種を含む全14種のモンスターを発見する',
    icon: '📖',
  },
];

/** 現在のプレイヤー進行度に応じたメイン目標を取得 */
export function getCurrentObjective(save: SaveData): StoryObjective {
  const cleared = save.records.clearedTiers;
  if (!cleared.includes(1)) {
    return {
      badge: 'MAIN GOAL 1/3',
      title: '第1の試練「星屑の森（全8F）」を制覇せよ',
      detail: '敵の「⚡溜め」や強撃にガードを合わせ、焚き火でカードを鍛えながら8Fの「樹海の古龍」を撃破しよう。',
      isEndgame: false,
    };
  }
  if (!cleared.includes(2)) {
    return {
      badge: 'MAIN GOAL 2/3',
      title: '第2の試練「蒼海の神殿（全10F）」を制覇せよ',
      detail: '未進化では返り討ちに遭う難所。Lv.4以上で相棒を進化させ、拠点強化やカード購入を整えて10Fの「蒼海の覇王」に挑もう。',
      isEndgame: false,
    };
  }
  if (!save.records.isMasterAchieved) {
    return {
      badge: 'FINAL GOAL（本編クリア条件）',
      title: '天界の魔導塔（全12F）でチャンピオン「覇王レクス」を撃破せよ！',
      detail: '究極進化や転生継承（Lv.6+）で素質を高め、デッキ圧縮・鍛錬を駆使してチャンピオンを倒せば【星詠みマスター】到達！',
      isEndgame: false,
    };
  }

  const totalSpecies = Object.keys(MONSTER_SPECIES).length;
  const foundSpecies = save.records.discoveredSpeciesIds.length;
  return {
    badge: 'ENDGAME（マスター到達後やり込み）',
    title: '裏試練「虚無の星界（全15F）」制覇 ＆ 突然変異・図鑑コンプリート',
    detail: `裏ボス撃破（最高深淵ランク Lv.${save.records.maxAbyssCleared}）や幻の変異種・色違い厳選に挑もう！（図鑑 ${foundSpecies}/${totalSpecies}）`,
    isEndgame: true,
  };
}
