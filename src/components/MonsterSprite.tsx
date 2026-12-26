import React from 'react';
import { ElementType, EvolutionStage, VariantColor } from '../core/types';

interface MonsterSpriteProps {
  speciesId?: string;
  family: ElementType;
  stage: EvolutionStage;
  variant?: VariantColor;
  size?: number;
  rushActive?: boolean;
  jumping?: boolean;
}

function resolveFallbackSpeciesId(family: ElementType, stage: EvolutionStage): string {
  if (stage === 4) return `${family}_4_mutant`;
  return `${family}_${stage}`;
}

const VARIANT_FILTER: Record<VariantColor, string> = {
  normal: 'none',
  shiny_gold: 'sepia(0.32) saturate(1.65) hue-rotate(-14deg) brightness(1.08)',
  void_dark: 'hue-rotate(115deg) saturate(1.45) contrast(1.08)',
  prism_astral: 'hue-rotate(48deg) saturate(1.55) brightness(1.1)',
};

/**
 * 描き下ろしポップ＆キュートWebPイラスト表示コンポーネント（色違いオーラ・呼吸＆ジャンプアニメ対応）
 */
export const MonsterSprite: React.FC<MonsterSpriteProps> = ({
  speciesId,
  family,
  stage,
  variant = 'normal',
  size = 84,
  rushActive = false,
  jumping = false,
}) => {
  const id = speciesId ?? resolveFallbackSpeciesId(family, stage);
  const src = `${import.meta.env.BASE_URL}assets/monsters/${id}.webp`;

  const ringStyle =
    variant === 'prism_astral' || rushActive
      ? 'tier-rainbow-bg p-[2.5px] shadow-[0_0_18px_rgba(251,191,36,0.75)]'
      : variant === 'shiny_gold'
        ? 'bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 p-[2px] shadow-[0_0_14px_rgba(251,191,36,0.55)]'
        : variant === 'void_dark'
          ? 'bg-gradient-to-br from-fuchsia-400 via-purple-600 to-indigo-900 p-[2px] shadow-[0_0_14px_rgba(217,70,239,0.5)]'
          : stage >= 3
            ? 'bg-gradient-to-br from-amber-400/60 via-slate-700 to-purple-500/60 p-[1.5px]'
            : 'bg-slate-700/80 p-[1.5px]';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-2xl select-none ${ringStyle} ${
        jumping ? 'animate-cute-jump' : 'animate-cute-breathe'
      }`}
      style={{ width: size, height: size }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[14px] bg-[#0d1622]">
        <img
          src={src}
          alt={id}
          loading="lazy"
          className="h-full w-full object-cover"
          style={{ filter: VARIANT_FILTER[variant] }}
        />
        {variant !== 'normal' && (
          <span
            className="pointer-events-none absolute right-1 top-0.5 text-[11px] drop-shadow"
            aria-hidden="true"
          >
            ✨
          </span>
        )}
      </div>
    </div>
  );
};

interface EnemySpriteProps {
  enemyId: string;
  isBoss?: boolean;
  isChampion?: boolean;
  size?: number;
  damaged?: boolean;
}

/**
 * エネミー（敵モンスター・エリート・守護ボス・チャンピオン・裏ボス）専用イラスト表示
 */
export const EnemySprite: React.FC<EnemySpriteProps> = ({
  enemyId,
  isBoss = false,
  isChampion = false,
  size = 64,
  damaged = false,
}) => {
  const src = `${import.meta.env.BASE_URL}assets/enemies/${enemyId}.webp`;
  const frameClass = isChampion
    ? 'bg-gradient-to-br from-amber-300 via-rose-400 to-amber-500 p-[2px] shadow-[0_0_16px_rgba(251,191,36,0.65)]'
    : isBoss
      ? 'bg-gradient-to-br from-rose-400 via-amber-500 to-rose-700 p-[2px] shadow-[0_0_12px_rgba(244,63,94,0.45)]'
      : 'bg-slate-700/90 p-[1.5px]';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-2xl select-none ${frameClass} ${
        damaged ? 'animate-impact-shake' : 'animate-cute-breathe'
      }`}
      style={{ width: size, height: size }}
    >
      <div className="h-full w-full overflow-hidden rounded-[14px] bg-[#0d1622]">
        <img
          src={src}
          alt={enemyId}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  );
};
