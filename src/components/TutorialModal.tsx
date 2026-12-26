import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Gift, HelpCircle, X } from 'lucide-react';
import { MonsterSprite } from './MonsterSprite';

interface TutorialModalProps {
  isFirstTimeRewardAvailable: boolean;
  onCompleteOrClose: () => void;
}

const SLIDES = [
  {
    badge: 'STEP 1 / 5',
    title: 'めざせ頂点「星詠みマスター」！',
    speciesIds: ['fire_1', 'water_1', 'star_1'] as const,
    points: [
      'かわいい相棒「星霊」を育てながら、3つの試練ダンジョンを攻略しよう！',
      '最終試練（12F）に君臨するチャンピオン『覇王レクス』を撃破すれば【👑星詠みマスター（殿堂入り）】達成！',
      '途中で負けても「経験値・ゴールド・聖石・ソウル・仲間にした野生星霊」はすべて拠点に持ち帰れます。',
    ],
  },
  {
    badge: 'STEP 2 / 5',
    title: 'ドパガキ仕様！デュアル3連スロットバトル',
    speciesIds: ['fire_2'] as const,
    points: [
      '毎ターン開始時、まず【敵の3連スロット】が回って次の行動（攻撃・多段・💀必殺予告）が決まります。',
      '手札のカードをタップすると【相棒の3連スロット】が回転！色（白→青→緑→赤→金→🌈虹7️⃣）と揃い役でダメージやシールドが最大2.45倍に大爆発！',
      'リール回転中にタップで即止め可能。右上の「⚡爆速ON」で超高速周回もできます！',
    ],
  },
  {
    badge: 'STEP 3 / 5',
    title: 'PERFECT BREAK と 覚醒RUSH！',
    speciesIds: ['water_2'] as const,
    points: [
      '敵の攻撃予告（特に赤枠の⚡溜め後必殺撃！）に対してガード札を切り、【0ダメージに完封】すると『🛡️PERFECT BREAK!!』が発生して覚醒ゲージが一気に+25%！',
      '覚醒ゲージ100%または777揃いで『🌟覚醒RUSH』突入！灰スカが消滅して金・虹確率と火力が跳ね上がります！',
    ],
  },
  {
    badge: 'STEP 4 / 5',
    title: 'ルート選択と「焚き火」でのデッキ構築',
    speciesIds: ['star_2'] as const,
    points: [
      '連戦中はHPが自動全回復しないため、ルート選択が重要になります。',
      '『🔥星霊の焚き火』では「HP回復」「カードの＋強化」「初期カードの削除（デッキ圧縮）」から1つを選択！不要な初期札を消すほど強いカードが毎ターン引けます。',
      '『💀強敵エリート』を倒すと進化の聖石や野生星霊が手に入り、帰還後に【🚨合体警報】が点灯します！',
    ],
  },
  {
    badge: 'STEP 5 / 5',
    title: '出撃前準備：二身合体・合体事故・星脈ツリー',
    speciesIds: ['fire_3', 'accident_jester'] as const,
    points: [
      '拠点の『🔮合体』では、相棒×控え星霊の【二身合体】で好きなパッシブスキルを選んで継承できます（古い相棒は📖全書からいつでも再召喚OK！）。',
      '🚨合体警報中はステータス継承1.5倍＆45%で『⚠️合体事故』が発生！幻種『道化神ジョーカー』や事故限定URスキルに大化けします！',
      '集めたソウルは『🌟星脈』の4系統ツリーに投資し、強力な★核心スキルを装備して挑みましょう！',
    ],
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({
  isFirstTimeRewardAvailable,
  onCompleteOrClose,
}) => {
  const [step, setStep] = useState(0);
  const current = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="遊び方チュートリアル"
    >
      <div className="w-full max-w-md rounded-2xl border border-emerald-400/50 bg-gradient-to-b from-slate-900 via-[#101e2b] to-slate-950 p-5 shadow-2xl max-h-[90dvh] overflow-y-auto space-y-4">
        {/* ヘッダー */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-emerald-400" />
            <span className="text-sm font-black text-emerald-200">
              遊び方ガイド（{current.badge}）
            </span>
          </div>
          <button
            type="button"
            onClick={onCompleteOrClose}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300"
            aria-label="閉じる"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* イラスト展示バー */}
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/75 py-3.5">
          {current.speciesIds.map((sid) => (
            <MonsterSprite
              key={sid}
              speciesId={sid}
              family="fire"
              stage={1}
              size={current.speciesIds.length > 1 ? 74 : 92}
              rushActive={sid === 'accident_jester'}
            />
          ))}
        </div>

        {/* スライド本文 */}
        <div className="space-y-2.5">
          <h3 className="text-base font-black text-white text-center">{current.title}</h3>
          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/65 p-3.5">
            {current.points.map((pt, idx) => (
              <p key={idx} className="text-xs leading-relaxed text-slate-200">
                <span className="mr-1.5 font-black text-amber-300">●</span>
                {pt}
              </p>
            ))}
          </div>
        </div>

        {/* ページドット */}
        <div className="flex items-center justify-center gap-1.5">
          {SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStep(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === step ? 'w-6 bg-emerald-400' : 'w-2 bg-slate-700'
              }`}
              aria-label={`ステップ ${idx + 1}`}
            />
          ))}
        </div>

        {/* ナビゲーションボタン */}
        <div className="grid grid-cols-[auto_1fr] gap-2">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="min-h-[46px] px-3.5 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-800 text-xs font-bold text-slate-200 disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
            前へ
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(SLIDES.length - 1, s + 1))}
              className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-sm font-black text-slate-950 shadow-lg"
            >
              次へ進む
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onCompleteOrClose}
              className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-sm font-black text-slate-950 shadow-lg"
            >
              {isFirstTimeRewardAvailable ? (
                <>
                  <Gift className="h-4 w-4" />
                  理解した！（+100G ＆ 聖石+1受取）
                </>
              ) : (
                'ガイドを閉じる'
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
