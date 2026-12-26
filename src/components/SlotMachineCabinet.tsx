import React, { useEffect, useRef, useState } from 'react';
import { ActionReelCell, SlotColorTier } from '../core/types';
import { soundEngine } from '../utils/audio';

interface SlotMachineCabinetProps {
  mode: 'player' | 'enemy';
  spinId: number;
  reels: [ActionReelCell, ActionReelCell, ActionReelCell] | null;
  headline: string;
  isReach?: boolean;
  isDangerOrFever?: boolean;
  hyperSpeed?: boolean;
  reducedMotion?: boolean;
}

const DUMMY_STRIP = ['7️⃣', '👑', '💥', '⚡', '🔥', '🛡️', '⚔️', '🌟'];

function tierCellClass(tier: SlotColorTier): string {
  switch (tier) {
    case 6:
      return 'tier-rainbow-bg border-white text-white shadow-[0_0_18px_rgba(244,114,182,0.9)]';
    case 5:
      return 'border-amber-300 bg-gradient-to-b from-amber-500/45 via-yellow-600/35 to-amber-950 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.65)]';
    case 4:
      return 'border-rose-400 bg-gradient-to-b from-rose-600/45 to-rose-950 text-rose-100 shadow-[0_0_12px_rgba(244,63,94,0.55)]';
    case 3:
      return 'border-emerald-400/80 bg-gradient-to-b from-emerald-700/35 to-slate-950 text-emerald-100';
    case 2:
      return 'border-sky-400/80 bg-gradient-to-b from-sky-700/35 to-slate-950 text-sky-100';
    case 1:
      return 'border-slate-500 bg-slate-900 text-slate-100';
    default:
      return 'border-slate-700 bg-slate-950/90 text-slate-400';
  }
}

/**
 * パチスロ風 3連ドラムスロット筐体（プレイヤーアクション / エネミー脅威アクション共通）
 * タップで即停止可能・リーチ溜め・段階ストップ音に対応
 */
export const SlotMachineCabinet: React.FC<SlotMachineCabinetProps> = ({
  mode,
  spinId,
  reels,
  headline,
  isReach = false,
  isDangerOrFever = false,
  hyperSpeed = false,
  reducedMotion = false,
}) => {
  // 各リールの停止状態 [左, 中, 右]
  const [landed, setLanded] = useState<[boolean, boolean, boolean]>([true, true, true]);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    if (!reels || spinId <= 0) {
      setLanded([true, true, true]);
      return;
    }

    if (reducedMotion) {
      setLanded([true, true, true]);
      return;
    }

    setLanded([false, false, false]);
    soundEngine.play('reelSpin');

    const t1 = hyperSpeed ? 55 : 115;
    const t2 = hyperSpeed ? 110 : 230;
    // リーチ時は3リール目を少しだけ溜めてドキドキ感を演出！
    const t3 = hyperSpeed ? 170 : isReach ? 430 : 345;

    const id1 = window.setTimeout(() => {
      setLanded([true, false, false]);
      soundEngine.play('reelStop1');
    }, t1);

    const id2 = window.setTimeout(() => {
      setLanded([true, true, false]);
      if (isReach && mode === 'player') {
        soundEngine.play('reach');
      } else {
        soundEngine.play('reelStop2');
      }
    }, t2);

    const id3 = window.setTimeout(() => {
      setLanded([true, true, true]);
      const maxTier = Math.max(reels[0].tier, reels[1].tier, reels[2].tier);
      if (mode === 'enemy') {
        soundEngine.play(isDangerOrFever ? 'enemyDanger' : 'reelStop3');
      } else if (maxTier >= 6) {
        // フリーズ音は親側でも制御するが着地ファンファーレとして確実に鳴らす
        soundEngine.play('freeze');
      } else if (maxTier === 5) {
        soundEngine.play('hitGold');
      } else if (maxTier === 4) {
        soundEngine.play('hitRed');
      } else {
        soundEngine.play('reelStop3');
      }
    }, t3);

    timersRef.current = [id1, id2, id3];
    return clearTimers;
  }, [spinId, hyperSpeed, reducedMotion]);

  const forceLandAll = () => {
    if (landed[0] && landed[1] && landed[2]) return;
    clearTimers();
    setLanded([true, true, true]);
    soundEngine.play('reelStop3');
  };

  const allLanded = landed[0] && landed[1] && landed[2];

  // 未回転時の待機表示（プレイヤー初期状態）
  if (!reels) {
    return (
      <div className="rounded-xl border border-slate-700/80 bg-slate-950/90 p-2 text-center">
        <div className="grid grid-cols-3 gap-1.5">
          {['🎰', '⚡', '🎰'].map((sym, i) => (
            <div
              key={i}
              className="flex h-11 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-base opacity-60"
            >
              {sym}
            </div>
          ))}
        </div>
        <div className="mt-1 text-[10px] font-bold text-slate-400">
          カードを切ると3連ブーストスロットが回転！
        </div>
      </div>
    );
  }

  const cabinetBorder =
    mode === 'enemy'
      ? isDangerOrFever && allLanded
        ? 'border-rose-400 bg-gradient-to-b from-rose-950/80 to-slate-950 shadow-[0_0_16px_rgba(244,63,94,0.45)]'
        : 'border-slate-700/90 bg-slate-950/85'
      : isDangerOrFever && allLanded
        ? 'border-amber-300 bg-gradient-to-b from-amber-950/65 via-purple-950/45 to-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.55)]'
        : 'border-slate-700/90 bg-slate-950/90';

  return (
    <div
      onClick={forceLandAll}
      className={`rounded-xl border p-2 transition-all select-none cursor-pointer ${cabinetBorder}`}
      title="タップでリール即停止"
    >
      {/* 3連ドラム窓 */}
      <div className="grid grid-cols-3 gap-1.5">
        {reels.map((cell, idx) => {
          const isStopped = landed[idx];
          return (
            <div
              key={idx}
              className={`relative h-12 overflow-hidden rounded-lg border-2 flex items-center justify-center ${
                isStopped
                  ? `${tierCellClass(cell.tier)} animate-reel-land`
                  : 'border-amber-400/50 bg-slate-900'
              }`}
            >
              {isStopped ? (
                <div className="flex items-center gap-1 px-1">
                  <span className="text-lg leading-none drop-shadow">{cell.symbol}</span>
                  <span className="text-[11px] font-black tracking-tight truncate">
                    {cell.label}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center animate-drum-spin text-base leading-6 opacity-85">
                  {[...DUMMY_STRIP, ...DUMMY_STRIP].map((s, sIdx) => (
                    <span key={sIdx}>{s}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 電光掲示板（マーキー） */}
      <div
        className={`mt-1.5 rounded-md px-2 py-0.5 text-center text-[11px] font-black tracking-wide truncate transition-all ${
          !allLanded
            ? 'bg-slate-900 text-amber-200 animate-pulse'
            : mode === 'enemy' && isDangerOrFever
              ? 'bg-rose-500/25 text-rose-200'
              : isDangerOrFever
                ? 'bg-amber-400/25 text-amber-200'
                : 'bg-slate-900/90 text-slate-200'
        }`}
      >
        {!allLanded
          ? isReach && landed[1]
            ? '⚡ REACH!! リーチ！！'
            : '🎰 SPINNING...'
          : headline}
      </div>
    </div>
  );
};
