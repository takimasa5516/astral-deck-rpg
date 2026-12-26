import React from 'react';
import { ElementType, EvolutionStage, VariantColor } from '../core/types';

interface MonsterSpriteProps {
  family: ElementType;
  stage: EvolutionStage;
  variant?: VariantColor;
  size?: number;
  rushActive?: boolean;
}

const BASE_PALETTES: Record<
  ElementType,
  { body: string; accent: string; glow: string; eye: string }
> = {
  fire: {
    body: '#f97316',
    accent: '#fde047',
    glow: 'rgba(249, 115, 22, 0.38)',
    eye: '#fffbeb',
  },
  water: {
    body: '#0ea5e9',
    accent: '#a5f3fc',
    glow: 'rgba(14, 165, 233, 0.38)',
    eye: '#f0f9ff',
  },
  star: {
    body: '#a855f7',
    accent: '#f9a8d4',
    glow: 'rgba(168, 85, 247, 0.4)',
    eye: '#fef08a',
  },
};

const VARIANT_OVERRIDES: Record<
  Exclude<VariantColor, 'normal'>,
  { body: string; accent: string; glow: string; eye: string }
> = {
  shiny_gold: {
    body: '#eab308',
    accent: '#fef08a',
    glow: 'rgba(250, 204, 21, 0.6)',
    eye: '#ffffff',
  },
  void_dark: {
    body: '#312e81',
    accent: '#f472b6',
    glow: 'rgba(217, 70, 239, 0.55)',
    eye: '#fde047',
  },
  prism_astral: {
    body: '#ec4899',
    accent: '#67e8f9',
    glow: 'rgba(103, 232, 249, 0.65)',
    eye: '#fef9c3',
  },
};

/**
 * 系統 × 進化段階（1〜4:幻の突然変異種）× 色違い変異（VariantColor）を描画するSVG
 */
export const MonsterSprite: React.FC<MonsterSpriteProps> = ({
  family,
  stage,
  variant = 'normal',
  size = 84,
  rushActive = false,
}) => {
  const pal = variant === 'normal' ? BASE_PALETTES[family] : VARIANT_OVERRIDES[variant];

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {/* 背面オーラ */}
      <div
        className="absolute inset-1 rounded-full blur-md transition-all duration-300"
        style={{
          background: rushActive
            ? 'radial-gradient(circle, rgba(251,191,36,0.8) 0%, transparent 72%)'
            : `radial-gradient(circle, ${pal.glow} 0%, transparent 72%)`,
          transform: `scale(${stage === 4 ? 1.28 : stage === 3 ? 1.15 : stage === 2 ? 1.0 : 0.85})`,
        }}
      />

      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className="relative z-10 drop-shadow-md"
        aria-hidden="true"
      >
        {/* 幻の突然変異種（Stage 4）専用の二重魔法陣・4枚神翼 */}
        {stage === 4 && (
          <g opacity="0.92">
            <circle
              cx="50"
              cy="52"
              r="42"
              fill="none"
              stroke={pal.accent}
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <path d="M8 34 C0 12, 22 8, 36 32 Z" fill={pal.accent} />
            <path d="M92 34 C100 12, 78 8, 64 32 Z" fill={pal.accent} />
            <path d="M12 66 C2 54, 16 42, 34 54 Z" fill={pal.body} opacity="0.85" />
            <path d="M88 66 C98 54, 84 42, 66 54 Z" fill={pal.body} opacity="0.85" />
            <polygon points="50,4 44,18 56,18" fill={pal.accent} />
          </g>
        )}

        {/* 究極体（Stage 3）の翼・光輪 */}
        {stage === 3 && (
          <g opacity="0.9">
            <path d="M15 48 C5 28, 22 18, 36 38 Z" fill={pal.accent} opacity="0.85" />
            <path d="M85 48 C95 28, 78 18, 64 38 Z" fill={pal.accent} opacity="0.85" />
            <circle
              cx="50"
              cy="16"
              r="7"
              fill="none"
              stroke={pal.accent}
              strokeWidth="2.5"
            />
          </g>
        )}

        {/* 成長期以上（Stage 2+）の角・飾り */}
        {stage >= 2 && (
          <g>
            <polygon points="34,30 26,11 42,24" fill={pal.accent} />
            <polygon points="66,30 74,11 58,24" fill={pal.accent} />
          </g>
        )}

        {/* 胴体 */}
        {stage === 1 && <ellipse cx="50" cy="58" rx="24" ry="22" fill={pal.body} />}
        {stage === 2 && (
          <path
            d="M26 76 C22 46, 36 28, 50 28 C64 28, 78 46, 74 76 Z"
            fill={pal.body}
          />
        )}
        {stage >= 3 && (
          <path
            d="M22 82 C18 44, 34 24, 50 24 C66 24, 82 44, 78 82 L62 74 L50 84 L38 74 Z"
            fill={pal.body}
          />
        )}

        {/* 腹部・コア模様 */}
        <ellipse
          cx="50"
          cy="64"
          rx={stage === 1 ? 13 : 15}
          ry={stage === 1 ? 11 : 14}
          fill={pal.accent}
          opacity="0.38"
        />
        {stage === 4 && <polygon points="50,55 45,64 50,73 55,64" fill={pal.eye} opacity="0.85" />}

        {/* 目 */}
        <circle cx="40" cy="51" r={stage === 1 ? 4 : 3.8} fill={pal.eye} />
        <circle cx="60" cy="51" r={stage === 1 ? 4 : 3.8} fill={pal.eye} />
        <circle cx="41" cy="51" r="1.8" fill="#0f172a" />
        <circle cx="61" cy="51" r="1.8" fill="#0f172a" />

        {/* 口 */}
        {stage === 1 ? (
          <path
            d="M46 60 Q50 64 54 60"
            fill="none"
            stroke="#0f172a"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M43 60 L50 64 L57 60"
            fill="none"
            stroke="#0f172a"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        )}

        {/* 色違い個体専用のキラキラ星エフェクト */}
        {variant !== 'normal' && (
          <g fill="#fef08a">
            <polygon points="18,22 20,27 25,29 20,31 18,36 16,31 11,29 16,27" />
            <polygon points="82,18 83.5,22 87.5,23.5 83.5,25 82,29 80.5,25 76.5,23.5 80.5,22" />
            <circle cx="84" cy="76" r="2.5" />
          </g>
        )}
      </svg>
    </div>
  );
};
