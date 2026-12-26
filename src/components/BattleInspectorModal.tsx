import React, { useState } from 'react';
import { X } from 'lucide-react';
import { getEffectiveCardCost, resolveCardDef } from '../core/data/cards';
import { PASSIVE_SKILLS, STAR_TREE_NODES } from '../core/data/skills';
import { ActiveRunState, DeckCard, SaveData } from '../core/types';

interface BattleInspectorModalProps {
  run: ActiveRunState;
  save: SaveData;
  initialTab?: 'draw' | 'discard' | 'skills';
  onClose: () => void;
}

export const BattleInspectorModal: React.FC<BattleInspectorModalProps> = ({
  run,
  save,
  initialTab = 'draw',
  onClose,
}) => {
  const [tab, setTab] = useState<'draw' | 'discard' | 'skills'>(initialTab);
  const isRush = run.rushTurnsLeft > 0;
  const activeKeystone = STAR_TREE_NODES.find((n) => n.id === save.activeKeystoneId);

  // 山札はカンニング防止のためカードID順でソート表示
  const sortedDrawPile = [...run.drawPile].sort((a, b) =>
    a.cardId.localeCompare(b.cardId)
  );

  const renderCardList = (cards: DeckCard[], emptyMsg: string) => {
    if (cards.length === 0) {
      return <div className="py-6 text-center text-xs text-slate-400">{emptyMsg}</div>;
    }
    return (
      <div className="grid grid-cols-2 gap-2">
        {cards.map((dc) => {
          const def = resolveCardDef(dc.cardId, dc.upgraded);
          const cost = getEffectiveCardCost(def, isRush);
          return (
            <div
              key={dc.uid}
              className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`font-black truncate ${
                    dc.upgraded ? 'text-emerald-300' : 'text-white'
                  }`}
                >
                  {def.name}
                </span>
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                  AP {cost}
                </span>
              </div>
              <div className="mt-1 text-[11px] font-semibold text-amber-200">
                {def.shortText}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="バトル情報確認"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl max-h-[85dvh] flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <span className="text-sm font-black text-white">バトル情報・山札確認</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300"
            aria-label="閉じる"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-1">
          <button
            type="button"
            onClick={() => setTab('draw')}
            className={`min-h-[36px] rounded-lg text-xs font-black ${
              tab === 'draw' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
            }`}
          >
            🃏 山札 ({run.drawPile.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('discard')}
            className={`min-h-[36px] rounded-lg text-xs font-black ${
              tab === 'discard' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
            }`}
          >
            ♻️ 捨て札 ({run.discardPile.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('skills')}
            className={`min-h-[36px] rounded-lg text-xs font-black ${
              tab === 'skills' ? 'bg-purple-500 text-white' : 'text-slate-400'
            }`}
          >
            🧬 発動スキル
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
          {tab === 'draw' && (
            <>
              <div className="text-[11px] text-slate-400">
                ※これから引ける山札の残りカード一覧（順不同表示）
              </div>
              {renderCardList(sortedDrawPile, '山札は0枚です（次のドローで捨て札がシャッフルされます）')}
            </>
          )}

          {tab === 'discard' &&
            renderCardList(run.discardPile, '捨て札はまだありません')}

          {tab === 'skills' && (
            <div className="space-y-2.5 text-xs">
              <div className="rounded-xl border border-amber-400/40 bg-amber-950/20 p-3">
                <div className="text-[11px] font-bold text-amber-300">装備中の★核心キーストーン</div>
                {activeKeystone ? (
                  <div className="mt-1">
                    <div className="font-black text-white">{activeKeystone.name}</div>
                    <div className="mt-0.5 text-slate-300">{activeKeystone.description}</div>
                  </div>
                ) : (
                  <div className="mt-1 text-slate-400">未装備（拠点の🌟星脈タブで解放・装備）</div>
                )}
              </div>

              <div className="rounded-xl border border-purple-500/35 bg-purple-950/20 p-3 space-y-2">
                <div className="text-[11px] font-bold text-purple-300">相棒のパッシブスキル</div>
                {save.partner.passiveIds.length === 0 ? (
                  <div className="text-slate-400">所持パッシブなし</div>
                ) : (
                  save.partner.passiveIds.map((pid) => {
                    const sk = PASSIVE_SKILLS[pid];
                    if (!sk) return null;
                    return (
                      <div key={pid} className="border-t border-slate-800/80 pt-1.5 first:border-0 first:pt-0">
                        <div className="font-black text-amber-200">
                          [{sk.rarity}] {sk.name}
                        </div>
                        <div className="text-slate-200">{sk.shortDesc}</div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
