import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  Sparkles,
  Repeat,
  Trash2,
  Lock,
  Unlock,
} from 'lucide-react';
import { MONSTER_SPECIES, VARIANT_INFO } from '../core/data/monsters';
import { PASSIVE_SKILLS } from '../core/data/skills';
import {
  getCompendiumSummonCost,
  MAX_STOCK_MONSTERS,
  previewTwoBodyFusion,
} from '../core/fusion';
import { SaveData } from '../core/types';
import { MonsterSprite } from './MonsterSprite';

interface FusionAltarTabProps {
  save: SaveData;
  onExecuteFusion: (stockIndex: number, selectedPassiveIds: string[]) => void;
  onRegisterPartnerToCompendium: () => void;
  onSummonFromCompendium: (speciesId: string) => void;
  onSwapPartnerWithStock: (stockIndex: number) => void;
  onToggleLockStock: (stockIndex: number) => void;
  onReleaseStock: (stockIndex: number) => void;
}

export const FusionAltarTab: React.FC<FusionAltarTabProps> = ({
  save,
  onExecuteFusion,
  onRegisterPartnerToCompendium,
  onSummonFromCompendium,
  onSwapPartnerWithStock,
  onToggleLockStock,
  onReleaseStock,
}) => {
  const [subMode, setSubMode] = useState<'fusion' | 'compendium' | 'stock'>('fusion');
  const [selectedStockIdx, setSelectedStockIdx] = useState<number>(0);
  const [pickedSkills, setPickedSkills] = useState<string[]>([]);

  // ロックされていない控えのインデックスを優先選択
  const firstUnlockedIdx = save.stockMonsters.findIndex((m) => !m.locked);
  const effectiveIdx =
    save.stockMonsters[selectedStockIdx] && !save.stockMonsters[selectedStockIdx].locked
      ? selectedStockIdx
      : firstUnlockedIdx >= 0
        ? firstUnlockedIdx
        : 0;
  const matB = save.stockMonsters[effectiveIdx] ?? null;
  const canFuseMatB = Boolean(matB && !matB.locked);

  const preview = canFuseMatB && matB ? previewTwoBodyFusion(save.partner, matB, save) : null;

  useEffect(() => {
    if (!preview) {
      setPickedSkills([]);
      return;
    }
    setPickedSkills(preview.candidatePassives.slice(0, preview.maxSelectablePassives));
  }, [
    save.partner.instanceId,
    matB?.instanceId,
    preview?.maxSelectablePassives,
  ]);

  const toggleSkill = (skillId: string) => {
    if (!preview) return;
    if (pickedSkills.includes(skillId)) {
      setPickedSkills(pickedSkills.filter((id) => id !== skillId));
    } else if (pickedSkills.length < preview.maxSelectablePassives) {
      setPickedSkills([...pickedSkills, skillId]);
    } else {
      setPickedSkills([...pickedSkills.slice(1), skillId]);
    }
  };

  const partnerSp = MONSTER_SPECIES[save.partner.speciesId] ?? MONSTER_SPECIES.fire_1;
  const compendiumEntries = Object.values(save.compendium);

  return (
    <div className="space-y-3">
      {save.fusionAlarm && (
        <div className="rounded-2xl border-2 border-rose-400 bg-gradient-to-r from-rose-950/90 via-red-900/75 to-rose-950/90 p-3 shadow-[0_0_18px_rgba(244,63,94,0.5)] animate-pulse">
          <div className="flex items-center gap-2 text-xs font-black text-rose-200">
            <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0" />
            <span>🚨 星脈合体警報 発令中！！</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-100">
            次の二身合体で<b>継承ステータスボーナス1.5倍</b> ＆ <b>⚠️合体事故率 45%</b>（幻種・事故限定URスキル大チャンス）！
          </p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-1">
        {[
          { id: 'fusion' as const, label: '🔮 二身合体' },
          { id: 'compendium' as const, label: `📖 全書 (${compendiumEntries.length})` },
          { id: 'stock' as const, label: `📦 控え (${save.stockMonsters.length}/${MAX_STOCK_MONSTERS})` },
        ].map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setSubMode(m.id)}
            className={`min-h-[38px] rounded-lg text-xs font-black transition ${
              subMode === m.id
                ? 'bg-purple-500 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* ===== 1. 二身合体ビュー ===== */}
      {subMode === 'fusion' && (
        <div className="space-y-3">
          {save.stockMonsters.length === 0 || firstUnlockedIdx < 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 text-center space-y-2">
              <div className="text-sm font-black text-slate-200">
                {save.stockMonsters.length === 0
                  ? '合体素材となる控え星霊がいません'
                  : 'すべての控え星霊が🔒ロック保護されています'}
              </div>
              <p className="text-xs text-slate-400">
                ダンジョン討伐・「📖全書」再召喚・「商店」での契約で素材を用意するか、「📦控え」でロックを解除してください。
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-3">
                <div className="text-xs font-bold text-slate-300">
                  ① 掛け合わせる控え星霊（素材2）を選択
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-amber-400/50 bg-slate-950/80 p-2.5">
                    <div className="text-[10px] font-black text-amber-300">素材1（現在の相棒）</div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <MonsterSprite
                        speciesId={partnerSp.id}
                        family={partnerSp.family}
                        stage={partnerSp.stage}
                        variant={save.partner.variant}
                        size={46}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">
                          {save.partner.nickname}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Lv.{save.partner.level} [{save.partner.grade}]
                        </div>
                      </div>
                    </div>
                  </div>

                  {matB && (
                    <div className="rounded-xl border border-purple-400/60 bg-purple-950/25 p-2.5">
                      <div className="text-[10px] font-black text-purple-300">素材2（選択中の控え）</div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <MonsterSprite
                          speciesId={matB.speciesId}
                          family={(MONSTER_SPECIES[matB.speciesId] ?? partnerSp).family}
                          stage={(MONSTER_SPECIES[matB.speciesId] ?? partnerSp).stage}
                          variant={matB.variant}
                          size={46}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white truncate">
                            {matB.nickname}
                          </div>
                          <div className="text-[10px] text-slate-300">
                            Lv.{matB.level} [{matB.grade}]
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {save.stockMonsters.map((sm, idx) => {
                    const active = idx === effectiveIdx && !sm.locked;
                    return (
                      <button
                        key={sm.instanceId}
                        type="button"
                        disabled={Boolean(sm.locked)}
                        onClick={() => setSelectedStockIdx(idx)}
                        className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                          sm.locked
                            ? 'border-slate-800 bg-slate-950/50 text-slate-500 cursor-not-allowed'
                            : active
                              ? 'border-purple-400 bg-purple-500/25 text-purple-100'
                              : 'border-slate-700 bg-slate-800 text-slate-300'
                        }`}
                      >
                        {sm.locked ? '🔒 ' : ''}
                        {sm.nickname} Lv.{sm.level} [{sm.grade}]
                      </button>
                    );
                  })}
                </div>
              </div>

              {preview && (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200">
                      ② 継承するパッシブスキルを選択
                    </span>
                    <span className="rounded bg-purple-500/20 px-2 py-0.5 text-[11px] font-black text-purple-200">
                      {pickedSkills.length} / {preview.maxSelectablePassives} 枠選択中
                    </span>
                  </div>

                  {preview.candidatePassives.length === 0 ? (
                    <div className="text-xs text-slate-400">
                      両親がパッシブを持っていません（合体時に新規閃きの可能性あり）
                    </div>
                  ) : (
                    <div className="grid gap-1.5">
                      {preview.candidatePassives.map((pid) => {
                        const sk = PASSIVE_SKILLS[pid];
                        if (!sk) return null;
                        const checked = pickedSkills.includes(pid);
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => toggleSkill(pid)}
                            className={`flex items-center justify-between rounded-xl border p-2.5 text-left text-xs transition min-h-[46px] ${
                              checked
                                ? 'border-amber-400 bg-amber-500/15 text-white'
                                : 'border-slate-800 bg-slate-950/70 text-slate-400'
                            }`}
                          >
                            <div>
                              <span className="font-black text-amber-200">
                                [{sk.rarity}] {sk.name}
                              </span>
                              <div className="text-[11px] text-slate-300">{sk.shortDesc}</div>
                            </div>
                            <span
                              className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-black ${
                                checked
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {checked ? '継承ON' : '未選択'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {preview && (
                <div className="rounded-2xl border border-purple-400/50 bg-gradient-to-b from-purple-950/40 to-slate-900 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-purple-200">
                      🔮 合体予測プレビュー
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                        save.fusionAlarm
                          ? 'bg-rose-500 text-white'
                          : 'bg-slate-800 text-amber-300'
                      }`}
                    >
                      ⚠️ 合体事故率 {preview.accidentChancePct}%
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <MonsterSprite
                      speciesId={preview.resultSpecies.id}
                      family={preview.resultSpecies.family}
                      stage={preview.resultSpecies.stage}
                      size={72}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-black text-white">
                          {preview.resultSpecies.name}
                        </span>
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-xs font-black text-amber-300">
                          [{preview.predictedGrade}]
                        </span>
                        <span className="text-xs font-bold text-slate-300">
                          Gen.{preview.nextGeneration}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {preview.resultSpecies.title} / 継承ボーナス: HP+{preview.inheritBonusHp}・攻撃+
                        {preview.inheritBonusAtk}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        ※合体前の相棒は自動的に「📖全書」へバックアップ登録されます
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onExecuteFusion(effectiveIdx, pickedSkills)}
                    className={`w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-black shadow-lg active:translate-y-0.5 ${
                      save.fusionAlarm
                        ? 'bg-gradient-to-r from-rose-500 via-amber-400 to-rose-500 text-slate-950'
                        : 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white'
                    }`}
                  >
                    <Sparkles className="h-4 w-4" />
                    {save.fusionAlarm
                      ? '🚨 警報二身合体を実行！（大事故チャンス）'
                      : '🔮 二身合体を実行する'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ===== 2. 星霊全書ビュー ===== */}
      {subMode === 'compendium' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-black text-amber-200">現在の相棒を全書に上書き登録</div>
              <div className="text-[11px] text-slate-400">
                現在のニックネーム・レベル・所持パッシブを保存します
              </div>
            </div>
            <button
              type="button"
              onClick={onRegisterPartnerToCompendium}
              className="shrink-0 min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 text-xs font-black text-slate-950"
            >
              <BookMarked className="h-4 w-4" />
              全書登録
            </button>
          </div>

          <div className="space-y-2">
            {compendiumEntries.map((mon) => {
              const sp = MONSTER_SPECIES[mon.speciesId] ?? MONSTER_SPECIES.fire_1;
              const cost = getCompendiumSummonCost(mon);
              const canBuy =
                save.gold >= cost && save.stockMonsters.length < MAX_STOCK_MONSTERS;
              return (
                <div
                  key={mon.speciesId}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/85 p-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MonsterSprite
                      speciesId={sp.id}
                      family={sp.family}
                      stage={sp.stage}
                      variant={mon.variant}
                      size={52}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-black text-white truncate">
                          {mon.nickname}
                        </span>
                        <span className="text-[11px] font-bold text-amber-300">
                          Lv.{mon.level} [{mon.grade}]
                        </span>
                        {mon.variant !== 'normal' && (
                          <span className="text-[10px] text-amber-200">
                            {VARIANT_INFO[mon.variant].label}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {mon.passiveIds.map((pid) => (
                          <span
                            key={pid}
                            className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-bold text-purple-200"
                          >
                            {PASSIVE_SKILLS[pid]?.name ?? pid}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onSummonFromCompendium(mon.speciesId)}
                    className={`shrink-0 min-h-[40px] rounded-xl px-3 text-xs font-black ${
                      canBuy
                        ? 'bg-purple-500 text-white hover:bg-purple-400'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {cost}G召喚
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===== 3. 控えストック管理ビュー（保護ロック機能付き） ===== */}
      {subMode === 'stock' && (
        <div className="space-y-2.5">
          {save.stockMonsters.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 text-center text-xs text-slate-400">
              控えストックは空です
            </div>
          ) : (
            save.stockMonsters.map((mon, idx) => {
              const sp = MONSTER_SPECIES[mon.speciesId] ?? MONSTER_SPECIES.fire_1;
              return (
                <div
                  key={mon.instanceId}
                  className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MonsterSprite
                        speciesId={sp.id}
                        family={sp.family}
                        stage={sp.stage}
                        variant={mon.variant}
                        size={52}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-black text-white truncate">
                          {mon.locked ? '🔒 ' : ''}
                          {mon.nickname}{' '}
                          <span className="text-xs text-amber-300">
                            Lv.{mon.level} [{mon.grade}] Gen.{mon.generation}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          {mon.passiveIds.map((pid) => (
                            <span
                              key={pid}
                              className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-purple-200"
                            >
                              {PASSIVE_SKILLS[pid]?.name ?? pid}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLockStock(idx)}
                      className={`shrink-0 min-h-[36px] inline-flex items-center gap-1 rounded-lg border px-2.5 text-xs font-bold ${
                        mon.locked
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-slate-700 bg-slate-800 text-slate-300'
                      }`}
                      title="合体素材・還魂からの保護ロック切替"
                    >
                      {mon.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                      {mon.locked ? '保護中' : 'ロック'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSwapPartnerWithStock(idx)}
                      className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl border border-amber-400/50 bg-amber-500/15 text-xs font-black text-amber-200"
                    >
                      <Repeat className="h-3.5 w-3.5" />
                      メイン相棒にする
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(mon.locked)}
                      onClick={() => onReleaseStock(idx)}
                      className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-800 text-xs font-bold text-slate-300 disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {mon.locked ? 'ロック中' : '還魂（ソウル獲得）'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
