import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { AlertTriangle, Crown, Sparkles, Share2, X } from 'lucide-react';
import { PROLOGUE_CHAPTERS } from '../core/data/story';
import { MONSTER_SPECIES, VARIANT_INFO } from '../core/data/monsters';
import { PASSIVE_SKILLS } from '../core/data/skills';
import { FusionResultReport, HallOfFameEntry } from '../core/types';
import { MonsterSprite } from './MonsterSprite';

interface PrologueModalProps {
  onClose: () => void;
}

export const PrologueModal: React.FC<PrologueModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="物語のプロローグ"
    >
      <div className="w-full max-w-md rounded-2xl border border-amber-400/50 bg-gradient-to-b from-slate-900 via-[#101c2b] to-slate-950 p-5 shadow-2xl max-h-[88dvh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" />
            <h2 className="text-base font-black text-amber-200">
              物語と旅の目的 〜星詠みの魔導盤〜
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300"
            aria-label="閉じる"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          {PROLOGUE_CHAPTERS.map((ch, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-800/90 bg-slate-950/65 p-3.5 space-y-1"
            >
              <div className="text-xs font-black text-amber-300">{ch.heading}</div>
              <p className="text-xs leading-relaxed text-slate-200">{ch.body}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-3 text-xs space-y-1">
          <div className="font-black text-emerald-300">🏆 本編クリア条件とやり込み</div>
          <p className="text-slate-200">
            ・<b>本編クリア</b>：「天界の魔導塔（12F）」で<b>チャンピオン『覇王レクス』</b>を撃破し、<b>【星詠みマスター（殿堂入り）】</b>に到達すること！
          </p>
          <p className="text-slate-300">
            ・<b>拠点準備＆やり込み</b>：4系統の<b>星脈ツリー</b>、ペルソナ風の<b>二身合体＋スキル継承＋⚠️合体事故（幻種・URスキル）</b>、裏試練「虚無の星界（15F）」制覇＆全14種大図鑑コンプリート！
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-sm font-black text-slate-950 shadow-lg"
        >
          相棒と共に旅を始める！
        </button>
      </div>
    </div>
  );
};

interface HallOfFameModalProps {
  entry: HallOfFameEntry;
  reducedMotion: boolean;
  onClose: () => void;
}

export const HallOfFameModal: React.FC<HallOfFameModalProps> = ({
  entry,
  reducedMotion,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const species = MONSTER_SPECIES[entry.speciesId] ?? MONSTER_SPECIES.fire_1;
  const variantInfo = VARIANT_INFO[entry.variant];

  useEffect(() => {
    if (!reducedMotion) {
      void confetti({ particleCount: 110, spread: 95, origin: { y: 0.55 } });
    }
  }, [reducedMotion]);

  const handleShare = async () => {
    const skillNames = entry.passiveIds
      .map((id) => PASSIVE_SKILLS[id]?.name)
      .filter(Boolean)
      .join('・');
    const text = `👑【殿堂入り達成】『星詠みの魔導盤』で「${entry.title}」に到達！ 相棒:${entry.nickname}（${species.name} Lv.${entry.level} / Gen.${entry.generation} [${entry.grade}]${skillNames ? ` / スキル:${skillNames}` : ''}）`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 無視
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="殿堂入り祝福"
    >
      <div className="w-full max-w-md rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-950/70 via-slate-900 to-slate-950 p-5 text-center shadow-2xl space-y-4">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/60 px-3.5 py-1 text-xs font-black text-amber-200">
          <Crown className="h-4 w-4 text-amber-300" />
          HALL OF FAME
        </div>

        <div>
          <h2 className="text-2xl font-black text-white">{entry.title}</h2>
          <p className="mt-1 text-xs text-amber-200/90">
            {entry.tier === 3
              ? 'チャンピオンを打ち破り、ついに本編クリア！裏試練「虚無の星界」が解放されました！'
              : '原初の星神をも凌駕し、さらなる深淵ランクが解放されました！'}
          </p>
        </div>

        <div className="flex justify-center py-2">
          <MonsterSprite
            speciesId={species.id}
            family={species.family}
            stage={species.stage}
            variant={entry.variant}
            size={112}
            rushActive
          />
        </div>

        <div className="rounded-xl border border-amber-400/30 bg-slate-950/80 p-3.5 text-left space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-black text-base text-white">{entry.nickname}</span>
            <span className="rounded bg-amber-500/20 px-2 py-0.5 font-black text-amber-300">
              Gen.{entry.generation} [{entry.grade}]
            </span>
          </div>
          <div className="text-slate-300">
            種族：{species.name}（Lv.{entry.level}）
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${variantInfo.badgeColor}`}>
              {variantInfo.label}
            </span>
            {entry.passiveIds.map((pid) => (
              <span
                key={pid}
                className="rounded-md border border-purple-400/50 bg-purple-500/20 px-2 py-0.5 text-[11px] font-bold text-purple-200"
              >
                {PASSIVE_SKILLS[pid]?.name ?? pid}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 font-black text-slate-950 shadow-lg"
          >
            新たな伝説（やり込み）へ進む
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="min-h-[48px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 text-xs font-bold text-slate-200"
          >
            <Share2 className="h-4 w-4" />
            {copied ? 'コピー済' : '記念共有'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface FusionResultModalProps {
  report: FusionResultReport;
  reducedMotion: boolean;
  onClose: () => void;
}

/**
 * ペルソナ風 二身合体成功 ＆ ⚠️合体事故暴走お披露目モーダル
 */
export const FusionResultModal: React.FC<FusionResultModalProps> = ({
  report,
  reducedMotion,
  onClose,
}) => {
  const { newPartner, isAccident, accidentHeadline, accidentDetail } = report;
  const sp = MONSTER_SPECIES[newPartner.speciesId] ?? MONSTER_SPECIES.fire_1;
  const variantInfo = VARIANT_INFO[newPartner.variant];

  useEffect(() => {
    if (!reducedMotion) {
      void confetti({
        particleCount: isAccident ? 100 : 45,
        spread: isAccident ? 95 : 60,
        origin: { y: 0.58 },
      });
    }
  }, [isAccident, reducedMotion]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="二身合体結果"
    >
      <div
        className={`w-full max-w-md rounded-2xl border-2 p-5 text-center shadow-2xl space-y-4 ${
          isAccident
            ? 'border-rose-400 bg-gradient-to-b from-rose-950/90 via-purple-950/85 to-slate-950 animate-impact-shake'
            : 'border-purple-400/70 bg-gradient-to-b from-purple-950/70 via-slate-900 to-slate-950'
        }`}
      >
        {isAccident ? (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/30 border border-rose-300 px-3.5 py-1 text-xs font-black text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-300" />
            FUSION ACCIDENT!!
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/25 border border-purple-300/60 px-3.5 py-1 text-xs font-black text-purple-200">
            <Sparkles className="h-4 w-4" />
            FUSION COMPLETE
          </div>
        )}

        <div>
          <h2 className="text-xl font-black text-white">
            {isAccident ? accidentHeadline : `『${sp.name}』が誕生！`}
          </h2>
          {isAccident && accidentDetail && (
            <p className="mt-1 text-xs font-bold text-amber-200">{accidentDetail}</p>
          )}
        </div>

        <div className="flex justify-center py-2">
          <MonsterSprite
            speciesId={sp.id}
            family={sp.family}
            stage={sp.stage}
            variant={newPartner.variant}
            size={108}
            rushActive={isAccident}
          />
        </div>

        <div className="rounded-xl border border-slate-700/80 bg-slate-950/85 p-3.5 text-left space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-base font-black text-white">{sp.name}</span>
            <span className="rounded bg-amber-500/20 px-2 py-0.5 font-black text-amber-300">
              Gen.{newPartner.generation} [{newPartner.grade}]
            </span>
          </div>
          <div className="text-slate-300">
            継承ボーナス：HP +{newPartner.bonusHp} / 基礎攻撃 +{newPartner.bonusAtk} /{' '}
            <span className="text-amber-200 font-bold">{variantInfo.label}</span>
          </div>

          <div className="space-y-1 pt-1 border-t border-slate-800">
            <div className="text-[11px] font-bold text-purple-300">所持パッシブスキル：</div>
            {newPartner.passiveIds.length === 0 ? (
              <div className="text-slate-400">なし</div>
            ) : (
              newPartner.passiveIds.map((pid) => {
                const sk = PASSIVE_SKILLS[pid];
                if (!sk) return null;
                return (
                  <div key={pid} className="text-slate-200">
                    <b className={sk.rarity === 'UR' ? 'text-amber-300' : 'text-purple-200'}>
                      [{sk.rarity}] {sk.name}
                    </b>
                    ：{sk.shortDesc}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-sm font-black text-slate-950 shadow-lg"
        >
          新たな相棒を迎える！
        </button>
      </div>
    </div>
  );
};
