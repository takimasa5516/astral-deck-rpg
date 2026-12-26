import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Shield,
  Sparkles,
  Swords,
  Zap,
  Share2,
  LogOut,
  Crown,
  Flame,
  Hammer,
  Trash2,
  AlertTriangle,
  FastForward,
  Layers,
} from 'lucide-react';
import {
  CampfireAction,
  previewCardSummary,
} from '../core/battle';
import {
  CARDS,
  getEffectiveCardCost,
  resolveCardDef,
} from '../core/data/cards';
import { ALTAR_EVENTS } from '../core/data/events';
import { VARIANT_INFO } from '../core/data/monsters';
import { PASSIVE_SKILLS, STAR_TREE_NODES } from '../core/data/skills';
import { computePartnerStats } from '../core/breeding';
import {
  ActiveRunState,
  PlayerSlotSpinResult,
  RouteNodeType,
  SaveData,
} from '../core/types';
import { BattleInspectorModal } from './BattleInspectorModal';
import { EnemySprite, MonsterSprite } from './MonsterSprite';
import { SlotMachineCabinet } from './SlotMachineCabinet';
import { soundEngine } from '../utils/audio';

interface DopaminePopup {
  id: number;
  text: string;
  subText?: string;
  tone: 'rainbow' | 'gold' | 'red' | 'cyan' | 'emerald';
}

interface BattleViewProps {
  run: ActiveRunState;
  save: SaveData;
  lastActionFeedback: {
    id: number;
    dealtDamage: number;
    gainedBlock: number;
    slotResult: PlayerSlotSpinResult | null;
    perfectBreak?: boolean;
  } | null;
  onToggleHyperSpeed: () => void;
  onPlayCard: (handIndex: number) => void;
  onEndTurn: () => void;
  onPickReward: (cardId: string | null) => void;
  onSelectRoute: (nodeType: RouteNodeType) => void;
  onCampfireAction: (action: CampfireAction) => void;
  onAltarChoice: (choiceId: string) => void;
  onFinishRun: () => void;
  onRetreat: () => void;
}

export const BattleView: React.FC<BattleViewProps> = ({
  run,
  save,
  lastActionFeedback,
  onToggleHyperSpeed,
  onPlayCard,
  onEndTurn,
  onPickReward,
  onSelectRoute,
  onCampfireAction,
  onAltarChoice,
  onFinishRun,
  onRetreat,
}) => {
  const { species } = computePartnerStats(save);
  const [cutinText, setCutinText] = useState<string | null>(null);
  const [cutinKind, setCutinKind] = useState<'rush' | 'jackpot' | 'break'>('rush');
  const [blackoutFreeze, setBlackoutFreeze] = useState(false);
  const [shakeScreen, setShakeScreen] = useState(false);
  const [partnerJumping, setPartnerJumping] = useState(false);
  const [enemyDamagedAnim, setEnemyDamagedAnim] = useState(false);
  const [popup, setPopup] = useState<DopaminePopup | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [campMode, setCampMode] = useState<'menu' | 'upgrade' | 'remove'>('menu');
  const [inspectorTab, setInspectorTab] = useState<'draw' | 'discard' | 'skills' | null>(
    null
  );

  const variantInfo = VARIANT_INFO[save.partner.variant ?? 'normal'];
  const activeKeystone = STAR_TREE_NODES.find((n) => n.id === save.activeKeystoneId);
  const hyperSpeed = Boolean(save.settings.hyperSlotSpeed);

  useEffect(() => {
    setCampMode('menu');
  }, [run.floor, run.phase]);

  // カード発動時のアニメーション＆ドパガキ演出
  useEffect(() => {
    if (!lastActionFeedback) return;
    const { id, dealtDamage, gainedBlock, slotResult, perfectBreak } = lastActionFeedback;

    if (perfectBreak) {
      soundEngine.play('perfectBreak');
      setCutinKind('break');
      setCutinText('🛡️ PERFECT BREAK!! ノーダメ完封！(覚醒+25%)');
      const t = window.setTimeout(() => setCutinText(null), 1300);
      return () => window.clearTimeout(t);
    }

    if (!slotResult) return;

    // 相棒がぴょんっと跳ね、ダメージを与えたら敵イラストが揺れる！
    setPartnerJumping(true);
    window.setTimeout(() => setPartnerJumping(false), 360);
    if (dealtDamage > 0) {
      setEnemyDamagedAnim(true);
      window.setTimeout(() => setEnemyDamagedAnim(false), 360);
    }

    if (slotResult.isFreeze && !save.settings.reducedMotion) {
      setBlackoutFreeze(true);
      window.setTimeout(() => {
        setBlackoutFreeze(false);
        setShakeScreen(true);
        setCutinKind('jackpot');
        setCutinText(slotResult.headline);
        void confetti({
          particleCount: slotResult.isJackpot ? 95 : 55,
          spread: 85,
          origin: { y: 0.58 },
        });
        window.setTimeout(() => setShakeScreen(false), 380);
        window.setTimeout(() => setCutinText(null), 1450);
      }, 170);
    } else if (slotResult.strongestTier >= 4 && !save.settings.reducedMotion) {
      setShakeScreen(true);
      window.setTimeout(() => setShakeScreen(false), 320);
      if (slotResult.strongestTier === 5) {
        void confetti({ particleCount: 30, spread: 55, origin: { y: 0.62 } });
      }
    }

    const tone: DopaminePopup['tone'] =
      slotResult.strongestTier >= 6
        ? 'rainbow'
        : slotResult.strongestTier === 5
          ? 'gold'
          : slotResult.strongestTier === 4
            ? 'red'
            : dealtDamage > 0
              ? 'emerald'
              : 'cyan';

    const mainText =
      dealtDamage > 0
        ? `💥 ${dealtDamage} HIT!!`
        : gainedBlock > 0
          ? `🛡️ +${gainedBlock} SHIELD!`
          : `✨ ${slotResult.headline}`;

    setPopup({
      id,
      text: mainText,
      subText: slotResult.headline,
      tone,
    });
    const popTimer = window.setTimeout(() => {
      setPopup((cur) => (cur?.id === id ? null : cur));
    }, 950);

    return () => window.clearTimeout(popTimer);
  }, [lastActionFeedback, save.settings.reducedMotion]);

  useEffect(() => {
    if (run.rushTurnsLeft > 0 && run.turn > 0 && run.lastActionLog.includes('覚醒RUSH突入')) {
      setCutinKind('rush');
      setCutinText('🌟 覚醒RUSH突入！！高設定リール＆与ダメ1.45倍！');
      const timer = setTimeout(() => setCutinText(null), 1450);
      if (!save.settings.reducedMotion) {
        void confetti({ particleCount: 50, spread: 70, origin: { y: 0.65 } });
      }
      return () => clearTimeout(timer);
    }
  }, [run.rushTurnsLeft, run.turn, run.lastActionLog, save.settings.reducedMotion]);

  useEffect(() => {
    if (run.phase === 'victory' && !save.settings.reducedMotion) {
      void confetti({ particleCount: 95, spread: 90, origin: { y: 0.6 } });
    }
  }, [run.phase, save.settings.reducedMotion]);

  // PCキーボードショートカット
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (run.phase !== 'player' || inspectorTab !== null) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        if (idx < run.hand.length) {
          e.preventDefault();
          onPlayCard(idx);
        }
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        onEndTurn();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [run.phase, run.hand.length, inspectorTab, onPlayCard, onEndTurn]);

  const handleShareResult = async () => {
    const status =
      run.phase === 'victory'
        ? run.tier === 3
          ? 'チャンピオン撃破＆マスター到達！'
          : run.tier === 4
            ? `裏試練(深淵+${run.abyssLevel})踏破！`
            : '試練ダンジョン踏破！'
        : `${run.floor}/${run.maxFloors}Fで敗退`;
    const text = `【星詠みの魔導盤】${save.partner.nickname}（${species.name} / Gen.${save.partner.generation} [${save.partner.grade}]）で${status} 獲得:${run.earnedGold}G / ${run.earnedExp}EXP`;
    try {
      await navigator.clipboard.writeText(text);
      soundEngine.play('tap');
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // 無視
    }
  };

  // 共通ヘッダー（山札タップ確認・爆速切替・帰還）
  const TopProgressHeader = (
    <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900/85 px-3 py-2">
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 text-xs font-bold flex-wrap">
          <span className="text-amber-300">
            {run.floor}/{run.maxFloors}F
          </span>
          <span className="text-emerald-300">
            HP {run.hp}/{run.maxHp}
          </span>
          <button
            type="button"
            onClick={() => setInspectorTab('draw')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-sky-200 hover:border-sky-400"
          >
            <Layers className="h-3 w-3" />
            山札 {run.drawPile.length} / 捨 {run.discardPile.length}
          </button>
          {run.capturedMonsters.length > 0 && (
            <span className="rounded bg-purple-500/25 px-1.5 py-0.5 text-[10px] text-purple-200">
              🥚+{run.capturedMonsters.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleHyperSpeed}
            className={`min-h-[30px] inline-flex items-center gap-1 rounded-lg border px-2 text-[11px] font-black transition ${
              hyperSpeed
                ? 'border-amber-400 bg-amber-400/25 text-amber-200'
                : 'border-slate-700 bg-slate-800 text-slate-300'
            }`}
          >
            <FastForward className="h-3.5 w-3.5" />
            {hyperSpeed ? '爆速ON' : '通常'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('冒険を中断して拠点へ戻りますか？（現在までの獲得報酬は持ち帰れます）')) {
                onRetreat();
              }
            }}
            className="min-h-[30px] inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 text-[11px] font-semibold text-slate-300 hover:text-white"
          >
            <LogOut className="h-3 w-3" />
            帰還
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1">
        {Array.from({ length: run.maxFloors }).map((_, i) => {
          const f = i + 1;
          const active = f === run.floor;
          const done = f < run.floor;
          return (
            <span
              key={f}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                active
                  ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]'
                  : done
                    ? 'bg-emerald-500'
                    : 'bg-slate-700'
              }`}
            />
          );
        })}
      </div>
    </div>
  );

  // ===== 1. カード報酬選択画面 =====
  if (run.phase === 'reward') {
    return (
      <div className="flex flex-1 flex-col justify-between p-3.5 safe-bottom gap-3">
        {TopProgressHeader}

        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-4 text-center">
          <div className="text-xs font-bold tracking-wider text-emerald-300">BATTLE CLEAR</div>
          <h2 className="mt-1 text-xl font-black text-white">{run.floor}F 突破！</h2>
          <p className="mt-1 text-xs text-slate-300">{run.lastActionLog}</p>
        </div>

        <div className="grid gap-2.5">
          {run.rewardOptions.map((cid) => {
            const card = CARDS[cid];
            if (!card) return null;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => onPickReward(cid)}
                className="flex items-center justify-between rounded-2xl border border-slate-700 bg-slate-900/90 p-4 text-left transition hover:border-amber-400 active:scale-[0.98] min-h-[70px]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300">
                      AP {card.cost}
                    </span>
                    <span className="font-bold text-slate-100">{card.name}</span>
                    <span className="text-[11px] font-bold text-slate-400">[{card.rarity}]</span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-amber-200">{card.shortText}</div>
                </div>
                <span className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-emerald-300">
                  追加
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onPickReward(null)}
          className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-800/80 text-sm font-bold text-slate-300 hover:text-white"
        >
          カードを追加せずHP+3回復（現在 {run.hp}/{run.maxHp}）
        </button>

        {inspectorTab && (
          <BattleInspectorModal
            run={run}
            save={save}
            initialTab={inspectorTab}
            onClose={() => setInspectorTab(null)}
          />
        )}
      </div>
    );
  }

  // ===== 2. ルート分岐選択画面 =====
  if (run.phase === 'route') {
    const nextFloor = run.floor + 1;
    return (
      <div className="flex flex-1 flex-col justify-between p-3.5 safe-bottom gap-3">
        {TopProgressHeader}

        <div className="rounded-2xl border border-amber-400/40 bg-slate-900/90 p-4 text-center space-y-1">
          <div className="text-xs font-bold tracking-wider text-amber-300">
            NEXT FLOOR : {nextFloor} / {run.maxFloors}F
          </div>
          <h2 className="text-lg font-black text-white">進行ルートを選択</h2>
          <p className="text-xs text-slate-300">{run.lastActionLog}</p>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-3">
          {run.routeOptions.map((opt) => {
            const style =
              opt.type === 'elite'
                ? 'border-rose-500/50 bg-gradient-to-r from-rose-950/45 to-slate-900'
                : opt.type === 'campfire'
                  ? 'border-emerald-500/50 bg-gradient-to-r from-emerald-950/40 to-slate-900'
                  : opt.type === 'altar'
                    ? 'border-purple-500/50 bg-gradient-to-r from-purple-950/40 to-slate-900'
                    : opt.type === 'boss'
                      ? 'border-amber-400 bg-gradient-to-r from-amber-950/55 to-slate-900'
                      : 'border-slate-700 bg-slate-900/90';

            return (
              <button
                key={opt.type}
                type="button"
                onClick={() => onSelectRoute(opt.type)}
                className={`flex items-center justify-between rounded-2xl border p-4 text-left transition hover:border-amber-300 active:scale-[0.98] min-h-[78px] ${style}`}
              >
                <div>
                  <div className="text-base font-black text-white">{opt.title}</div>
                  <div className="mt-1 text-xs text-slate-300">{opt.subtitle}</div>
                </div>
                <span className="shrink-0 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950">
                  進む
                </span>
              </button>
            );
          })}
        </div>

        {inspectorTab && (
          <BattleInspectorModal
            run={run}
            save={save}
            initialTab={inspectorTab}
            onClose={() => setInspectorTab(null)}
          />
        )}
      </div>
    );
  }

  // ===== 3. 星霊の焚き火 =====
  if (run.phase === 'campfire') {
    const healAmt = Math.max(8, Math.round(run.maxHp * 0.35));
    const upgradableCards = run.deck.filter((c) => !c.upgraded);
    const canRemove = run.deck.length > 5;

    return (
      <div className="flex flex-1 flex-col justify-between p-3.5 safe-bottom gap-3">
        {TopProgressHeader}

        <div className="rounded-2xl border border-orange-400/50 bg-gradient-to-b from-orange-950/40 to-slate-900 p-4 text-center">
          <Flame className="mx-auto h-7 w-7 text-orange-400" />
          <h2 className="mt-1 text-lg font-black text-white">星霊の焚き火（{run.floor}F）</h2>
          <p className="mt-0.5 text-xs text-slate-300">
            以下の行動から <b>1つだけ</b> 選べます
          </p>
        </div>

        {campMode === 'menu' && (
          <div className="flex-1 flex flex-col justify-center gap-3">
            <button
              type="button"
              onClick={() => onCampfireAction({ kind: 'rest' })}
              className="flex items-center justify-between rounded-2xl border border-emerald-500/50 bg-emerald-950/30 p-4 text-left hover:border-emerald-300 min-h-[74px]"
            >
              <div>
                <div className="text-base font-black text-emerald-200">
                  🔥 休息する（HP +{healAmt} 回復）
                </div>
                <div className="mt-0.5 text-xs text-slate-300">
                  現在のHP：{run.hp} / {run.maxHp}
                </div>
              </div>
              <span className="rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-black text-slate-950">
                回復
              </span>
            </button>

            <button
              type="button"
              disabled={upgradableCards.length === 0}
              onClick={() => setCampMode('upgrade')}
              className="flex items-center justify-between rounded-2xl border border-amber-400/50 bg-amber-950/30 p-4 text-left hover:border-amber-300 disabled:opacity-40 min-h-[74px]"
            >
              <div>
                <div className="text-base font-black text-amber-200 flex items-center gap-1.5">
                  <Hammer className="h-4 w-4" /> カードを鍛錬する（＋強化）
                </div>
                <div className="mt-0.5 text-xs text-slate-300">
                  デッキのカード1枚の威力・シールドを強化（対象 {upgradableCards.length}枚）
                </div>
              </div>
              <span className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950">
                選択
              </span>
            </button>

            <button
              type="button"
              disabled={!canRemove}
              onClick={() => setCampMode('remove')}
              className="flex items-center justify-between rounded-2xl border border-sky-400/50 bg-sky-950/30 p-4 text-left hover:border-sky-300 disabled:opacity-40 min-h-[74px]"
            >
              <div>
                <div className="text-base font-black text-sky-200 flex items-center gap-1.5">
                  <Trash2 className="h-4 w-4" /> カードを削除する（デッキ圧縮）
                </div>
                <div className="mt-0.5 text-xs text-slate-300">
                  不要カードを除去し、主力カードの引き率UP（現在 {run.deck.length}枚）
                </div>
              </div>
              <span className="rounded-xl bg-sky-400 px-3 py-1.5 text-xs font-black text-slate-950">
                選択
              </span>
            </button>
          </div>
        )}

        {campMode === 'upgrade' && (
          <div className="flex-1 overflow-y-auto space-y-2">
            <div className="text-xs font-bold text-amber-200">鍛錬（＋）するカードをタップ：</div>
            {upgradableCards.map((dc) => {
              const before = resolveCardDef(dc.cardId, false);
              const after = resolveCardDef(dc.cardId, true);
              return (
                <button
                  key={dc.uid}
                  type="button"
                  onClick={() => onCampfireAction({ kind: 'upgrade', cardUid: dc.uid })}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-900 p-3 text-left hover:border-amber-400"
                >
                  <div>
                    <div className="text-sm font-black text-white">
                      {before.name} → <span className="text-amber-300">{after.name}</span>{' '}
                      <span className="text-xs text-slate-400">(AP {before.cost})</span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-300">
                      {before.shortText} → <b className="text-emerald-300">{after.shortText}</b>
                    </div>
                  </div>
                  <span className="rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-black text-slate-950">
                    鍛錬
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setCampMode('menu')}
              className="w-full min-h-[42px] rounded-xl border border-slate-700 bg-slate-800 text-xs font-bold text-slate-300"
            >
              戻る
            </button>
          </div>
        )}

        {campMode === 'remove' && (
          <div className="flex-1 overflow-y-auto space-y-2">
            <div className="text-xs font-bold text-sky-200">デッキから削除するカードをタップ：</div>
            <div className="grid grid-cols-2 gap-2">
              {run.deck.map((dc) => {
                const def = resolveCardDef(dc.cardId, dc.upgraded);
                return (
                  <button
                    key={dc.uid}
                    type="button"
                    onClick={() => onCampfireAction({ kind: 'remove', cardUid: dc.uid })}
                    className="rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-left hover:border-rose-400"
                  >
                    <div className="text-xs font-black text-white">
                      {def.name} (AP {def.cost})
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-300">{def.shortText}</div>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setCampMode('menu')}
              className="w-full min-h-[42px] rounded-xl border border-slate-700 bg-slate-800 text-xs font-bold text-slate-300"
            >
              戻る
            </button>
          </div>
        )}
      </div>
    );
  }

  // ===== 4. ランダム5種バリエーション対応 イベント画面 =====
  if (run.phase === 'altar') {
    const eventDef =
      ALTAR_EVENTS[run.currentAltarEventId ?? 'blood_altar'] ?? ALTAR_EVENTS.blood_altar;

    return (
      <div className="flex flex-1 flex-col justify-between p-3.5 safe-bottom gap-3">
        {TopProgressHeader}

        <div className="rounded-2xl border border-purple-400/50 bg-gradient-to-b from-purple-950/45 to-slate-900 p-4 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-purple-300" />
          <h2 className="mt-1 text-lg font-black text-white">
            {eventDef.title}（{run.floor}F）
          </h2>
          <p className="mt-1 text-xs text-slate-300">{eventDef.description}</p>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-3">
          {eventDef.choices.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => onAltarChoice(ch.id)}
              className="flex items-center justify-between rounded-2xl border border-slate-700 bg-slate-900/90 p-4 text-left hover:border-purple-400 active:scale-[0.98] min-h-[74px]"
            >
              <div>
                <div className="text-sm font-black text-white">{ch.label}</div>
                <div className="mt-1 text-xs text-slate-300">{ch.detail}</div>
              </div>
              <span className="shrink-0 rounded-xl bg-purple-500 px-3 py-1.5 text-xs font-black text-white">
                選択
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ===== 5. 勝利／敗北リザルト画面 =====
  if (run.phase === 'victory' || run.phase === 'defeat') {
    const isWin = run.phase === 'victory';
    const isChampWin = isWin && run.tier === 3;
    const isAbyssWin = isWin && run.tier === 4;

    return (
      <div className="flex flex-1 flex-col justify-center p-4">
        <div
          className={`rounded-2xl border p-5 text-center shadow-xl ${
            isWin
              ? 'border-amber-400/60 bg-gradient-to-b from-amber-950/50 to-slate-900'
              : 'border-rose-500/40 bg-gradient-to-b from-rose-950/30 to-slate-900'
          }`}
        >
          <div className="text-xs font-bold tracking-widest text-amber-300">
            {isChampWin
              ? '👑 CHAMPION DEFEATED'
              : isAbyssWin
                ? '🌌 ABYSS CONQUERED'
                : isWin
                  ? 'DUNGEON CLEAR'
                  : 'DEFEATED'}
          </div>
          <h2 className="mt-1 text-2xl font-black text-white">
            {isChampWin
              ? 'チャンピオン撃破！マスター到達！'
              : isAbyssWin
                ? `虚無の星界（深淵+${run.abyssLevel}）制覇！`
                : isWin
                  ? '試練ダンジョン踏破！'
                  : `${run.floor}/${run.maxFloors}F で敗北…`}
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            {isWin
              ? isChampWin
                ? '拠点へ帰還すると【星詠みマスター（殿堂入り）】が記録されます！'
                : '見事な戦術と引きで試練を制覇しました！'
              : `${run.lastActionLog}（ここまでの獲得報酬・契約星霊はすべて持ち帰れます）`}
          </p>

          <div className="my-4 flex justify-center">
            <MonsterSprite
              speciesId={species.id}
              family={species.family}
              stage={species.stage}
              variant={save.partner.variant}
              size={100}
              rushActive={isWin}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-left">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="text-[11px] text-slate-400">獲得ゴールド</div>
              <div className="text-lg font-black text-amber-300">+{run.earnedGold} G</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="text-[11px] text-slate-400">獲得経験値</div>
              <div className="text-lg font-black text-emerald-300">+{run.earnedExp} EXP</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="text-[11px] text-slate-400">進化の聖石</div>
              <div className="text-lg font-black text-cyan-300">+{run.earnedStones} 個</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="text-[11px] text-slate-400">魔導ソウル / 契約星霊</div>
              <div className="text-lg font-black text-purple-300">
                +{run.earnedSouls} / 🥚{run.capturedMonsters.length}体
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-[1fr_auto] gap-2">
            <button
              type="button"
              onClick={onFinishRun}
              className="min-h-[50px] rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 font-black text-slate-950 shadow-lg active:translate-y-0.5"
            >
              {isChampWin || isAbyssWin ? '殿堂入りして拠点へ帰還' : '拠点へ帰還して育成する'}
            </button>
            <button
              type="button"
              onClick={handleShareResult}
              className="min-h-[50px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 text-xs font-bold text-slate-200"
            >
              <Share2 className="h-4 w-4" />
              {copiedShare ? 'コピー済' : '共有'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== 6. 通常バトル画面（敵イラスト＋相棒イラスト＋デュアルスロット！） =====
  const enemyHpPct = Math.max(0, Math.min(100, (run.enemy.hp / run.enemy.maxHp) * 100));
  const playerHpPct = Math.max(0, Math.min(100, (run.hp / run.maxHp) * 100));
  const isRush = run.rushTurnsLeft > 0;

  return (
    <div
      className={`relative flex flex-1 flex-col justify-between px-3 pt-2 pb-2.5 safe-bottom gap-1.5 ${
        shakeScreen ? 'animate-impact-shake' : ''
      }`}
    >
      {blackoutFreeze && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/95">
          <div className="text-xl font-black tracking-widest text-white animate-pulse">
            7 7 7 ...
          </div>
        </div>
      )}

      {cutinText && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-3">
          <div
            className={`rounded-2xl border-2 px-5 py-2.5 text-center text-sm font-black shadow-2xl ${
              cutinKind === 'jackpot'
                ? 'tier-rainbow-bg border-white text-white'
                : cutinKind === 'break'
                  ? 'border-cyan-300 bg-gradient-to-r from-cyan-950/95 via-sky-900/95 to-cyan-950/95 text-cyan-100'
                  : 'border-amber-300 bg-gradient-to-r from-amber-900/95 via-rose-900/95 to-amber-900/95 text-amber-100'
            }`}
          >
            {cutinText}
          </div>
        </div>
      )}

      {popup && (
        <div
          key={popup.id}
          className="pointer-events-none fixed left-1/2 top-[42%] z-40 animate-dopamine-pop text-center"
        >
          <div
            className={`rounded-2xl border-2 px-4 py-1.5 text-xl font-black shadow-2xl whitespace-nowrap ${
              popup.tone === 'rainbow'
                ? 'tier-rainbow-bg border-white text-white'
                : popup.tone === 'gold'
                  ? 'border-amber-300 bg-amber-950/95 text-amber-200'
                  : popup.tone === 'red'
                    ? 'border-rose-400 bg-rose-950/95 text-rose-200'
                    : popup.tone === 'cyan'
                      ? 'border-sky-300 bg-sky-950/95 text-sky-200'
                      : 'border-emerald-300 bg-slate-950/95 text-emerald-200'
            }`}
          >
            <div>{popup.text}</div>
            {popup.subText && (
              <div className="text-[11px] font-extrabold opacity-95">{popup.subText}</div>
            )}
          </div>
        </div>
      )}

      {TopProgressHeader}

      {/* ===== 上段：エネミーイラスト ＆ エネミー3連脅威スロット筐体 ===== */}
      <div
        className={`rounded-2xl border p-2.5 space-y-2 transition-all ${
          run.enemy.isChampion
            ? 'border-amber-300 bg-gradient-to-b from-amber-950/55 via-rose-950/40 to-slate-900'
            : run.enemy.isBoss || run.enemy.isElite
              ? 'border-rose-500/50 bg-gradient-to-b from-rose-950/35 to-slate-900/90'
              : 'border-slate-800 bg-slate-900/85'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <EnemySprite
            enemyId={run.enemy.defId}
            isBoss={run.enemy.isBoss}
            isChampion={run.enemy.isChampion}
            size={60}
            damaged={enemyDamagedAnim}
          />

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  {run.enemy.isChampion && (
                    <Crown className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                  )}
                  <span className="text-sm font-black text-white truncate">
                    {run.enemy.name}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 flex-wrap text-xs font-semibold text-slate-300">
                  <span>
                    HP {run.enemy.hp}/{run.enemy.maxHp}
                  </span>
                  {run.enemy.block > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                      <Shield className="h-3 w-3" /> {run.enemy.block}
                    </span>
                  )}
                  {run.enemy.strength > 0 && (
                    <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold text-orange-300">
                      💪+{run.enemy.strength}
                    </span>
                  )}
                </div>
              </div>

              <div
                className={`shrink-0 rounded-xl border px-2.5 py-1 text-right ${
                  run.enemy.intent.isDanger
                    ? 'border-rose-400 bg-rose-950/90 shadow-[0_0_12px_rgba(244,63,94,0.45)]'
                    : 'border-slate-700 bg-slate-950/80'
                }`}
              >
                <div className="flex items-center justify-end gap-1 text-[10px] font-bold text-rose-300">
                  {run.enemy.intent.isDanger && (
                    <AlertTriangle className="h-3 w-3 text-amber-300" />
                  )}
                  <span>敵予告</span>
                </div>
                <div className="text-xs font-black text-white">{run.enemy.intent.label}</div>
              </div>
            </div>

            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-300"
                style={{ width: `${enemyHpPct}%` }}
              />
            </div>
          </div>
        </div>

        {run.lastEnemySlot && (
          <SlotMachineCabinet
            mode="enemy"
            spinId={run.lastEnemySlot.spinId}
            reels={run.lastEnemySlot.reels}
            headline={run.lastEnemySlot.headline}
            isDangerOrFever={run.lastEnemySlot.isDangerFever}
            hyperSpeed={hyperSpeed}
            reducedMotion={save.settings.reducedMotion}
          />
        )}
      </div>

      {/* ===== 中段：相棒モンスターイラスト ＆ プレイヤー3連ドパガキスロット筐体 ===== */}
      <div
        className={`rounded-2xl border p-2.5 space-y-2 transition-all ${
          isRush
            ? 'border-amber-400 bg-gradient-to-br from-amber-950/45 via-slate-900 to-purple-950/45 rush-glow'
            : 'border-slate-800 bg-slate-900/80'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <MonsterSprite
            speciesId={species.id}
            family={species.family}
            stage={species.stage}
            variant={save.partner.variant}
            size={62}
            rushActive={isRush}
            jumping={partnerJumping}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs font-bold text-slate-200 truncate">
                  {save.partner.nickname} Lv.{save.partner.level}
                </span>
                {save.partner.variant !== 'normal' && (
                  <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                    {variantInfo.label}
                  </span>
                )}
              </div>
              {isRush ? (
                <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                  <Sparkles className="h-3 w-3" /> 覚醒RUSH ({run.rushTurnsLeft}T)
                </span>
              ) : (
                <span className="shrink-0 text-[11px] font-bold text-amber-300">
                  <Zap className="inline h-3 w-3" /> 覚醒 {run.rushGauge}%
                </span>
              )}
            </div>

            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-pink-500 transition-all duration-300"
                style={{ width: `${isRush ? 100 : run.rushGauge}%` }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] text-slate-300">
              <div className="flex items-center gap-1 truncate">
                {run.rolledDice.map((d, i) => (
                  <span
                    key={i}
                    className="rounded bg-slate-950/80 border border-slate-800 px-1.5 py-0.5 font-bold"
                  >
                    {d.icon}
                    {d.label}
                  </span>
                ))}
              </div>
              {run.revengeReady && (
                <span className="shrink-0 rounded bg-rose-500/30 border border-rose-400 px-1.5 py-0.5 font-black text-rose-200 animate-pulse">
                  🔥次赤確定!
                </span>
              )}
            </div>

            {/* タップでスキル詳細シートが開くパッシブバッジバー */}
            <button
              type="button"
              onClick={() => setInspectorTab('skills')}
              className="mt-1 flex flex-wrap items-center gap-1 text-left"
              title="タップで発動中スキルの効果詳細を表示"
            >
              {activeKeystone && (
                <span className="rounded bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 text-[9px] font-black text-amber-200">
                  {activeKeystone.name}
                </span>
              )}
              {save.partner.passiveIds.map((pid) => {
                const sk = PASSIVE_SKILLS[pid];
                if (!sk) return null;
                return (
                  <span
                    key={pid}
                    className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-bold text-purple-200"
                  >
                    {sk.name}
                  </span>
                );
              })}
              <span className="text-[9px] text-slate-400 underline">詳細</span>
            </button>
          </div>
        </div>

        <SlotMachineCabinet
          mode="player"
          spinId={run.lastPlayerSlot?.spinId ?? 0}
          reels={run.lastPlayerSlot?.reels ?? null}
          headline={run.lastPlayerSlot?.headline ?? ''}
          isReach={run.lastPlayerSlot?.isReach}
          isDangerOrFever={
            Boolean(run.lastPlayerSlot && run.lastPlayerSlot.strongestTier >= 4)
          }
          hyperSpeed={hyperSpeed}
          reducedMotion={save.settings.reducedMotion}
        />
      </div>

      {/* ===== 下段コンソール（親指操作エリア） ===== */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 flex-1">
            <span className="text-xs font-black text-emerald-300">
              HP {run.hp}/{run.maxHp}
            </span>
            <div className="h-2 flex-1 max-w-[120px] overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${playerHpPct}%` }}
              />
            </div>
            {run.block > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/20 px-2 py-0.5 text-xs font-bold text-sky-300">
                <Shield className="h-3.5 w-3.5" /> {run.block}
              </span>
            )}
          </div>

          <div className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-0.5 text-sm font-black text-amber-300">
            AP {run.ap} / {run.maxAp}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {run.hand.map((dc, idx) => {
            const card = resolveCardDef(dc.cardId, dc.upgraded);
            const effCost = getEffectiveCardCost(card, isRush);
            const isDiscounted = effCost < card.cost;
            const canUse = run.ap >= effCost;
            const liveSummary = previewCardSummary(run, save, dc);
            const kindStyle =
              card.kind === 'attack'
                ? 'border-rose-500/40 bg-gradient-to-b from-rose-950/55 to-slate-900'
                : card.kind === 'guard'
                  ? 'border-sky-500/40 bg-gradient-to-b from-sky-950/55 to-slate-900'
                  : 'border-purple-500/40 bg-gradient-to-b from-purple-950/55 to-slate-900';

            return (
              <button
                key={`${dc.uid}-${idx}`}
                type="button"
                disabled={!canUse}
                onClick={() => onPlayCard(idx)}
                className={`relative flex flex-col justify-between rounded-xl border p-2 text-left transition min-h-[70px] ${kindStyle} ${
                  canUse
                    ? 'hover:border-amber-300 active:scale-95 cursor-pointer'
                    : 'opacity-45 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-xs font-black truncate ${
                      dc.upgraded ? 'text-emerald-300' : 'text-white'
                    }`}
                  >
                    {card.name}
                  </span>
                  <span
                    className={`shrink-0 rounded-md bg-slate-950/90 px-1.5 py-0.5 text-[11px] font-black ${
                      isDiscounted ? 'text-emerald-300 ring-1 ring-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {effCost}
                  </span>
                </div>
                <div className="mt-1 text-xs font-bold text-amber-200">{liveSummary}</div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onEndTurn}
          className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-sm font-black text-slate-950 shadow-lg active:translate-y-0.5"
        >
          <Swords className="h-4 w-4" />
          ターン終了（敵スロット行動へ）
        </button>
      </div>

      {inspectorTab && (
        <BattleInspectorModal
          run={run}
          save={save}
          initialTab={inspectorTab}
          onClose={() => setInspectorTab(null)}
        />
      )}
    </div>
  );
};
