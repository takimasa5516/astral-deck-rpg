import React, { useState } from 'react';
import {
  Compass,
  Sparkles,
  ShoppingBag,
  ArrowUpCircle,
  Lock,
  Crown,
  Lightbulb,
  GitMerge,
  Network,
  AlertTriangle,
  Pencil,
  Check,
  HelpCircle,
} from 'lucide-react';
import { CARDS, SHOP_CARD_ITEMS } from '../core/data/cards';
import { DUNGEONS } from '../core/data/enemies';
import { MONSTER_SPECIES, VARIANT_INFO } from '../core/data/monsters';
import { PASSIVE_SKILLS, STAR_TREE_NODES } from '../core/data/skills';
import { ACHIEVEMENTS, getCurrentObjective } from '../core/data/story';
import {
  canEvolvePartner,
  computePartnerStats,
  expForNextLevel,
} from '../core/breeding';
import { getMaxPassiveSlots, MAX_STOCK_MONSTERS } from '../core/fusion';
import { DungeonTier, SaveData } from '../core/types';
import { FusionAltarTab } from './FusionAltarTab';
import { MonsterSprite } from './MonsterSprite';
import { StarTreeTab } from './StarTreeTab';

type BaseTab = 'adventure' | 'nurture' | 'fusion' | 'tree' | 'shop_codex';

interface BaseViewProps {
  save: SaveData;
  onStartRun: (tier: DungeonTier, abyssLevel: number) => void;
  onChangeAbyssLevel: (lv: number) => void;
  onEvolve: () => void;
  onRenamePartner: (newName: string) => void;
  onLearnInspiredSkill: (skillId: string | null, replaceIdx?: number) => void;
  onExecuteFusion: (stockIndex: number, selectedPassiveIds: string[]) => void;
  onRegisterPartnerToCompendium: () => void;
  onSummonFromCompendium: (speciesId: string) => void;
  onSwapPartnerWithStock: (stockIndex: number) => void;
  onToggleLockStock: (stockIndex: number) => void;
  onReleaseStock: (stockIndex: number) => void;
  onUpgradeTreeNode: (nodeId: string) => void;
  onEquipKeystone: (keystoneId: string | null) => void;
  onBuyWildContract: () => void;
  onBuyFusionAlarm: () => void;
  onBuyStone: () => void;
  onBuyCard: (cardId: string, price: number) => void;
  onOpenTutorial: () => void;
}

export const BaseView: React.FC<BaseViewProps> = ({
  save,
  onStartRun,
  onChangeAbyssLevel,
  onEvolve,
  onRenamePartner,
  onLearnInspiredSkill,
  onExecuteFusion,
  onRegisterPartnerToCompendium,
  onSummonFromCompendium,
  onSwapPartnerWithStock,
  onToggleLockStock,
  onReleaseStock,
  onUpgradeTreeNode,
  onEquipKeystone,
  onBuyWildContract,
  onBuyFusionAlarm,
  onBuyStone,
  onBuyCard,
  onOpenTutorial,
}) => {
  const [tab, setTab] = useState<BaseTab>('adventure');
  const [replaceSlotIdx, setReplaceSlotIdx] = useState<number>(0);
  const [shopSubTab, setShopSubTab] = useState<'shop' | 'codex'>('shop');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(save.partner.nickname);
  const [selectedCodexId, setSelectedCodexId] = useState<string | null>(null);

  const { species, maxHp, baseAtk } = computePartnerStats(save);
  const nextExp = expForNextLevel(save.partner.level);
  const evolveInfo = canEvolvePartner(save);
  const objective = getCurrentObjective(save);
  const variantInfo = VARIANT_INFO[save.partner.variant ?? 'normal'];
  const maxPassiveSlots = getMaxPassiveSlots(save);
  const activeKeystone = STAR_TREE_NODES.find((n) => n.id === save.activeKeystoneId);

  const hasPendingInspiration = Boolean(
    save.pendingSkillChoices && save.pendingSkillChoices.length > 0
  );

  const handleSaveName = () => {
    if (nameDraft.trim()) {
      onRenamePartner(nameDraft.trim());
    }
    setEditingName(false);
  };

  const inspectedSpecies = selectedCodexId ? MONSTER_SPECIES[selectedCodexId] : null;
  const inspectedFound = inspectedSpecies
    ? save.records.discoveredSpeciesIds.includes(inspectedSpecies.id)
    : false;

  return (
    <div className="flex flex-1 flex-col justify-between">
      <div className="flex-1 overflow-y-auto px-3.5 pt-3 pb-4 space-y-3">
        {/* 物語・クリア目標バナー */}
        <div
          className={`rounded-2xl border p-3 ${
            objective.isEndgame
              ? 'border-purple-400/50 bg-gradient-to-r from-purple-950/45 via-slate-900 to-amber-950/35'
              : 'border-amber-400/50 bg-gradient-to-r from-amber-950/40 to-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="rounded bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-200">
              {objective.badge}
            </span>
            <div className="flex items-center gap-1.5 text-sm" title="獲得済み紋章">
              <span className={save.records.clearedTiers.includes(1) ? 'opacity-100' : 'opacity-25'}>
                🥉
              </span>
              <span className={save.records.clearedTiers.includes(2) ? 'opacity-100' : 'opacity-25'}>
                🥈
              </span>
              <span className={save.records.isMasterAchieved ? 'opacity-100' : 'opacity-25'}>
                👑
              </span>
              <span className={save.records.maxAbyssCleared > 0 ? 'opacity-100' : 'opacity-25'}>
                🌌
              </span>
            </div>
          </div>
          <div className="mt-1 text-sm font-black text-white">{objective.title}</div>
          <p className="mt-0.5 text-xs text-slate-300">{objective.detail}</p>
        </div>

        {/* 所持リソースバー */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900/85 px-3 py-2 text-center">
            <div className="text-[10px] text-slate-400">ゴールド</div>
            <div className="text-sm font-black text-amber-300">{save.gold} G</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/85 px-3 py-2 text-center">
            <div className="text-[10px] text-slate-400">進化の聖石</div>
            <div className="text-sm font-black text-cyan-300">{save.stones} 個</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/85 px-3 py-2 text-center">
            <div className="text-[10px] text-slate-400">魔導ソウル</div>
            <div className="text-sm font-black text-purple-300">{save.souls}</div>
          </div>
        </div>

        {/* 拠点準備アラート */}
        {(hasPendingInspiration || save.fusionAlarm) && tab === 'adventure' && (
          <div className="grid gap-2">
            {hasPendingInspiration && (
              <button
                type="button"
                onClick={() => setTab('nurture')}
                className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-950/45 px-3.5 py-2.5 text-left text-xs font-black text-amber-200"
              >
                <span className="flex items-center gap-1.5">
                  <Lightbulb className="h-4 w-4 text-amber-300" />
                  💡 パッシブスキルの閃き（3択）が届いています！
                </span>
                <span className="rounded bg-amber-400 px-2 py-0.5 text-[10px] text-slate-950">
                  習得へ
                </span>
              </button>
            )}
            {save.fusionAlarm && (
              <button
                type="button"
                onClick={() => setTab('fusion')}
                className="flex items-center justify-between rounded-xl border border-rose-400 bg-rose-950/55 px-3.5 py-2.5 text-left text-xs font-black text-rose-200 animate-pulse"
              >
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-amber-300" />
                  🚨 星脈合体警報 発令中！（合体事故率45%＆ステ1.5倍）
                </span>
                <span className="rounded bg-rose-500 px-2 py-0.5 text-[10px] text-white">
                  合体所へ
                </span>
              </button>
            )}
          </div>
        )}

        {/* ===== タブ1: 冒険 ===== */}
        {tab === 'adventure' && (
          <div className="space-y-3">
            {!save.tutorialDone && (
              <button
                type="button"
                onClick={onOpenTutorial}
                className="flex w-full items-center justify-between rounded-2xl border border-emerald-400/50 bg-emerald-950/35 p-3.5 text-left"
              >
                <div className="flex items-center gap-2.5">
                  <HelpCircle className="h-6 w-6 text-emerald-300 shrink-0" />
                  <div>
                    <div className="text-xs font-black text-emerald-200">
                      🎁 初めての方へ：図解遊び方ガイド（完了で +100G ＆ 聖石+1）
                    </div>
                    <div className="text-[11px] text-slate-300">
                      デュアルスロット・二身合体・焚き火のコツを1分でチェック！
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-emerald-400 px-2.5 py-1 text-xs font-black text-slate-950">
                  開く
                </span>
              </button>
            )}

            {/* 出撃相棒ビルドサマリー */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-3.5 space-y-2.5">
              <div className="flex items-center gap-3">
                <MonsterSprite
                  speciesId={species.id}
                  family={species.family}
                  stage={species.stage}
                  variant={save.partner.variant}
                  size={78}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-base font-black text-white truncate">
                      {save.partner.nickname}
                    </span>
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-black text-amber-300">
                      {save.partner.grade}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      Gen.{save.partner.generation}
                    </span>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${variantInfo.badgeColor}`}>
                      {variantInfo.label}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {species.name} / Lv.{save.partner.level}
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs font-bold">
                    <span className="text-emerald-300">HP {maxHp}</span>
                    <span className="text-rose-300">基礎攻撃 +{baseAtk}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 border-t border-slate-800 pt-2">
                {activeKeystone ? (
                  <span
                    className="rounded-md border border-amber-400/60 bg-amber-500/20 px-2 py-0.5 text-[11px] font-black text-amber-200"
                    title={activeKeystone.description}
                  >
                    {activeKeystone.name}
                  </span>
                ) : (
                  <span className="rounded-md bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-400">
                    ★核心スキル未装備
                  </span>
                )}
                {save.partner.passiveIds.map((pid) => {
                  const sk = PASSIVE_SKILLS[pid];
                  if (!sk) return null;
                  return (
                    <span
                      key={pid}
                      title={sk.shortDesc}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                        sk.rarity === 'UR'
                          ? 'border-amber-300/70 bg-purple-600/30 text-amber-200'
                          : 'border-purple-500/40 bg-purple-500/15 text-purple-200'
                      }`}
                    >
                      [{sk.rarity}] {sk.name}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* ダンジョン一覧 */}
            <div className="space-y-2.5">
              <h2 className="text-xs font-bold tracking-wider text-slate-400">試練ダンジョンに出撃</h2>
              {DUNGEONS.map((d) => {
                const locked = Boolean(d.requiresMaster && !save.records.isMasterAchieved);
                const cleared = save.records.clearedTiers.includes(d.tier);

                if (locked) {
                  return (
                    <div
                      key={d.tier}
                      className="flex w-full items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/60 p-4 opacity-70"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-sm font-black text-slate-400">
                          <Lock className="h-4 w-4" />
                          {d.name}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          本編クリア（星詠みマスター到達）後に解放されるエンドコンテンツ
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={d.tier}
                    className={`rounded-2xl border p-4 space-y-2.5 ${
                      d.tier === 4
                        ? 'border-purple-500/50 bg-gradient-to-r from-purple-950/40 to-slate-900'
                        : d.tier === 3
                          ? 'border-amber-400/50 bg-gradient-to-r from-amber-950/30 to-slate-900'
                          : 'border-slate-700/80 bg-gradient-to-r from-slate-900 to-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-black text-white">{d.name}</span>
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                            推奨 Lv.{d.recommendedLevel}+
                          </span>
                          {cleared && (
                            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                              制覇済
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs font-semibold text-amber-200/90">
                          {d.storyRole}（{d.subtitle}）
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onStartRun(d.tier, d.tier === 4 ? save.selectedAbyssLevel : 0)
                        }
                        className="shrink-0 min-h-[42px] rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-amber-300 active:scale-95"
                      >
                        出撃
                      </button>
                    </div>

                    {d.tier === 4 && (
                      <div className="flex items-center justify-between border-t border-purple-500/25 pt-2 text-xs">
                        <span className="font-bold text-purple-200">
                          🌌 深淵ランク（敵強化＆報酬増加）
                        </span>
                        <select
                          value={save.selectedAbyssLevel}
                          onChange={(e) => onChangeAbyssLevel(Number(e.target.value))}
                          className="rounded-lg border border-purple-400/50 bg-slate-950 px-2.5 py-1 text-xs font-bold text-purple-200"
                        >
                          {Array.from({ length: save.records.maxAbyssCleared + 1 }).map((_, lv) => (
                            <option key={lv} value={lv}>
                              深淵 Lv.{lv} {lv > 0 ? `(敵+${lv * 25}% / 報酬+${lv * 25}%)` : '(標準)'}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ===== タブ2: 育成・進化・名前変更・レベルアップ閃き ===== */}
        {tab === 'nurture' && (
          <div className="space-y-3">
            {hasPendingInspiration && save.pendingSkillChoices && (
              <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-950/55 to-slate-900 p-4 space-y-3 shadow-lg">
                <div className="flex items-center gap-2 text-sm font-black text-amber-200">
                  <Lightbulb className="h-5 w-5 text-amber-300" />
                  <span>💡 パッシブスキルの閃き！（1つ選択して習得）</span>
                </div>

                {save.partner.passiveIds.length >= maxPassiveSlots && (
                  <div className="rounded-xl border border-slate-700 bg-slate-950/80 p-2.5 text-xs space-y-1.5">
                    <div className="text-amber-200 font-bold">
                      スキル枠が満杯（{maxPassiveSlots}枠）のため、入れ替える枠を選択してください：
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {save.partner.passiveIds.map((pid, idx) => (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => setReplaceSlotIdx(idx)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                            replaceSlotIdx === idx
                              ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                              : 'border-slate-700 bg-slate-800 text-slate-300'
                          }`}
                        >
                          枠{idx + 1}: {PASSIVE_SKILLS[pid]?.name ?? pid} を上書き
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid gap-2">
                  {save.pendingSkillChoices.map((sid) => {
                    const sk = PASSIVE_SKILLS[sid];
                    if (!sk) return null;
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => onLearnInspiredSkill(sid, replaceSlotIdx)}
                        className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-950/90 p-3 text-left hover:border-amber-300 min-h-[56px]"
                      >
                        <div>
                          <div className="text-xs font-black text-amber-200">
                            [{sk.rarity}] {sk.name}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-200">{sk.shortDesc}</div>
                        </div>
                        <span className="shrink-0 rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-black text-slate-950">
                          習得
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onLearnInspiredSkill(null)}
                  className="w-full min-h-[38px] rounded-xl border border-slate-700 bg-slate-800 text-xs font-bold text-slate-300"
                >
                  習得せず見送る
                </button>
              </div>
            )}

            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
              <div className="flex items-center gap-3">
                <MonsterSprite
                  speciesId={species.id}
                  family={species.family}
                  stage={species.stage}
                  variant={save.partner.variant}
                  size={88}
                />
                <div className="flex-1 min-w-0">
                  {editingName ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={14}
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveName();
                        }}
                        className="w-full rounded-lg border border-amber-400 bg-slate-950 px-2.5 py-1 text-sm font-bold text-white focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={handleSaveName}
                        className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg bg-amber-400 text-slate-950"
                        aria-label="名前を保存"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-lg font-black text-white">{save.partner.nickname}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setNameDraft(save.partner.nickname);
                          setEditingName(true);
                        }}
                        className="inline-flex items-center gap-0.5 rounded-md border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 hover:text-white"
                        title="ニックネームを変更"
                      >
                        <Pencil className="h-3 w-3" />
                        名前
                      </button>
                      <span className="text-xs font-bold text-amber-300">
                        Lv.{save.partner.level}
                      </span>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${variantInfo.badgeColor}`}>
                        {variantInfo.label}
                      </span>
                    </div>
                  )}

                  <p className="mt-1 text-xs text-slate-400">{species.description}</p>
                  <div className="mt-2">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>EXP（3の倍数Lv到達でパッシブ閃き！）</span>
                      <span>
                        {save.partner.exp} / {nextExp}
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-400"
                        style={{
                          width: `${Math.min(100, (save.partner.exp / nextExp) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-purple-500/30 bg-purple-950/20 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-purple-200">
                  <span>所持パッシブスキル</span>
                  <span>
                    {save.partner.passiveIds.length} / {maxPassiveSlots} 枠
                    {maxPassiveSlots < 3 && '（星脈ツリーで3枠へ拡張可）'}
                  </span>
                </div>
                {save.partner.passiveIds.length === 0 ? (
                  <div className="text-xs text-slate-400">
                    まだ習得していません（Lv.3/6/9...到達時または二身合体で習得）
                  </div>
                ) : (
                  <div className="space-y-1">
                    {save.partner.passiveIds.map((pid) => {
                      const sk = PASSIVE_SKILLS[pid];
                      if (!sk) return null;
                      return (
                        <div
                          key={pid}
                          className="rounded-lg bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-200"
                        >
                          <b className={sk.rarity === 'UR' ? 'text-amber-300' : 'text-purple-200'}>
                            [{sk.rarity}] {sk.name}
                          </b>
                          ：{sk.shortDesc}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <div className="text-xs font-bold text-slate-300 mb-1.5">ターン開始支援ダイス</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {species.dicePool.map((d, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-1 text-center text-[11px] font-bold text-slate-200"
                    >
                      {d.icon} {d.label}
                    </div>
                  ))}
                </div>
              </div>

              {species.nextEvolutionId && evolveInfo.nextSpecies ? (
                <div className="rounded-xl border border-cyan-500/40 bg-cyan-950/20 p-3 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <MonsterSprite
                      speciesId={evolveInfo.nextSpecies.id}
                      family={evolveInfo.nextSpecies.family}
                      stage={evolveInfo.nextSpecies.stage}
                      size={48}
                    />
                    <div>
                      <div className="text-xs font-bold text-cyan-200">
                        次の進化先：{evolveInfo.nextSpecies.name}（{evolveInfo.nextSpecies.title}）
                      </div>
                      <div className="text-[11px] text-slate-300">
                        必要条件：Lv.{species.evolveReqLevel} / 聖石 {species.evolveCostStones}個 /{' '}
                        {species.evolveCostGold}G
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!evolveInfo.ok}
                    onClick={onEvolve}
                    className={`w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl text-sm font-black transition ${
                      evolveInfo.ok
                        ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="h-4 w-4" />
                    {evolveInfo.ok ? '進化させる！' : evolveInfo.reason}
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-400/40 bg-amber-950/20 p-3 text-center text-xs font-bold text-amber-200">
                  ✨ 最終進化形態に到達しています！（さらなる強化は「🔮合体」へ！）
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===== タブ3: ペルソナ風 二身合体・全書・控え管理 ===== */}
        {tab === 'fusion' && (
          <FusionAltarTab
            save={save}
            onExecuteFusion={onExecuteFusion}
            onRegisterPartnerToCompendium={onRegisterPartnerToCompendium}
            onSummonFromCompendium={onSummonFromCompendium}
            onSwapPartnerWithStock={onSwapPartnerWithStock}
            onToggleLockStock={onToggleLockStock}
            onReleaseStock={onReleaseStock}
          />
        )}

        {/* ===== タブ4: 4系統の星脈育成ツリー ===== */}
        {tab === 'tree' && (
          <StarTreeTab
            save={save}
            onUpgradeNode={onUpgradeTreeNode}
            onEquipKeystone={onEquipKeystone}
          />
        )}

        {/* ===== タブ5: 商店 ＆ 大図鑑（解放ヒント付き）・殿堂入り ===== */}
        {tab === 'shop_codex' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-1">
              <button
                type="button"
                onClick={() => setShopSubTab('shop')}
                className={`min-h-[38px] rounded-lg text-xs font-black ${
                  shopSubTab === 'shop' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
                }`}
              >
                🛒 モンスター商店
              </button>
              <button
                type="button"
                onClick={() => setShopSubTab('codex')}
                className={`min-h-[38px] rounded-lg text-xs font-black ${
                  shopSubTab === 'codex' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
                }`}
              >
                📖 大図鑑・殿堂
              </button>
            </div>

            {shopSubTab === 'shop' ? (
              <div className="space-y-3">
                <div className="rounded-2xl border border-purple-400/40 bg-slate-900/90 p-4 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-black text-purple-200">
                      🥚 契約の星霊召喚（控え追加）
                    </div>
                    <div className="text-xs text-slate-300">
                      ランダムなパッシブ持ちの星霊と契約し、合体素材として控えに加えます（現在{' '}
                      {save.stockMonsters.length}/{MAX_STOCK_MONSTERS}）
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={
                      save.gold < 150 || save.stockMonsters.length >= MAX_STOCK_MONSTERS
                    }
                    onClick={onBuyWildContract}
                    className={`shrink-0 min-h-[42px] rounded-xl px-3.5 text-xs font-black ${
                      save.gold >= 150 && save.stockMonsters.length < MAX_STOCK_MONSTERS
                        ? 'bg-purple-500 text-white hover:bg-purple-400'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    150Gで契約
                  </button>
                </div>

                <div className="rounded-2xl border border-rose-400/40 bg-slate-900/90 p-4 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-black text-rose-200">
                      🚨 星脈警報の香（合体事故誘発）
                    </div>
                    <div className="text-xs text-slate-300">
                      手動で「星脈合体警報」を発令させ、次の二身合体の事故率を45%に引き上げます
                    </div>
                  </div>
                  {save.fusionAlarm ? (
                    <span className="shrink-0 rounded-lg bg-rose-500/20 px-2.5 py-1 text-xs font-bold text-rose-300">
                      発令中
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={save.gold < 220}
                      onClick={onBuyFusionAlarm}
                      className={`shrink-0 min-h-[42px] rounded-xl px-3.5 text-xs font-black ${
                        save.gold >= 220
                          ? 'bg-rose-500 text-white hover:bg-rose-400'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      220Gで使用
                    </button>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-black text-cyan-200">💎 進化の聖石 ×1</div>
                    <div className="text-xs text-slate-400">モンスターの段階進化に使用</div>
                  </div>
                  <button
                    type="button"
                    disabled={save.gold < 80}
                    onClick={onBuyStone}
                    className={`min-h-[42px] rounded-xl px-4 text-xs font-black ${
                      save.gold >= 80
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    80Gで購入
                  </button>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-2.5">
                  <h2 className="text-sm font-black text-emerald-200">
                    🃏 初期デッキ追加カード（永続）
                  </h2>
                  {SHOP_CARD_ITEMS.map(({ cardId, price }) => {
                    const card = CARDS[cardId];
                    const owned = save.extraDeckCardIds.includes(cardId);
                    return (
                      <div
                        key={cardId}
                        className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-white">
                            {card.name}{' '}
                            <span className="text-xs text-amber-300">(AP {card.cost})</span>
                          </div>
                          <div className="text-xs text-slate-300">{card.shortText}</div>
                        </div>
                        {owned ? (
                          <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300">
                            所持済
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={save.gold < price}
                            onClick={() => onBuyCard(cardId, price)}
                            className={`min-h-[40px] rounded-xl px-3 text-xs font-black ${
                              save.gold >= price
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {price}G
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* 全14種モンスター大図鑑（タップで詳細・未発見ヒント表示！） */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-black text-slate-200">
                      📖 星霊大図鑑 ({save.records.discoveredSpeciesIds.length}/
                      {Object.keys(MONSTER_SPECIES).length})
                    </h2>
                    <span className="text-[11px] text-purple-300 font-bold">
                      スキル {save.records.discoveredPassiveIds.length}/
                      {Object.keys(PASSIVE_SKILLS).length}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    ※アイコンをタップすると詳細や未発見星霊の「💡解放ヒント」を確認できます
                  </div>

                  {inspectedSpecies && (
                    <div className="rounded-xl border border-amber-400/50 bg-slate-950/90 p-3 text-xs space-y-1">
                      <div className="font-black text-amber-200">
                        {inspectedFound
                          ? `${inspectedSpecies.name}（${inspectedSpecies.title}）`
                          : '🔒 未発見の星霊（解放ヒント）'}
                      </div>
                      <p className="text-slate-200">
                        {inspectedFound
                          ? inspectedSpecies.description
                          : `💡 ヒント：${inspectedSpecies.unlockHint ?? '進化や二身合体を試してみよう'}`}
                      </p>
                      {inspectedFound && (
                        <div className="text-[11px] text-slate-400">
                          入手経路：{inspectedSpecies.unlockHint}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    {Object.values(MONSTER_SPECIES).map((sp) => {
                      const found = save.records.discoveredSpeciesIds.includes(sp.id);
                      const selected = selectedCodexId === sp.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => setSelectedCodexId(sp.id)}
                          className={`flex flex-col items-center rounded-xl border p-2 text-center transition ${
                            selected
                              ? 'border-amber-300 bg-amber-950/30'
                              : found
                                ? sp.isAccidentExclusive
                                  ? 'border-rose-400/70 bg-rose-950/30'
                                  : sp.isMutantSpecies || sp.isFusionExclusive
                                    ? 'border-purple-400/60 bg-purple-950/30'
                                    : 'border-slate-700 bg-slate-950/70'
                                : 'border-slate-800/80 bg-slate-950/40'
                          }`}
                        >
                          <div className={found ? '' : 'brightness-0 opacity-45'}>
                            <MonsterSprite
                              speciesId={sp.id}
                              family={sp.family}
                              stage={sp.stage}
                              size={52}
                            />
                          </div>
                          <div className="mt-1 text-[10px] font-bold text-slate-200 truncate w-full">
                            {found
                              ? sp.name
                              : sp.isAccidentExclusive
                                ? '【事故幻種】？'
                                : sp.isFusionExclusive
                                  ? '【合体限定】？'
                                  : '？？？'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 称号・星紋章 */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-2.5">
                  <h2 className="text-sm font-black text-amber-200">
                    🏆 称号・星紋章 ({save.records.achievements.length}/{ACHIEVEMENTS.length})
                  </h2>
                  <div className="grid gap-2">
                    {ACHIEVEMENTS.map((a) => {
                      const unlocked = save.records.achievements.includes(a.id);
                      return (
                        <div
                          key={a.id}
                          className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-xs ${
                            unlocked
                              ? 'border-amber-400/40 bg-amber-950/20 text-slate-100'
                              : 'border-slate-800 bg-slate-950/40 text-slate-500'
                          }`}
                        >
                          <span className="text-lg">{unlocked ? a.icon : '🔒'}</span>
                          <div>
                            <div className="font-bold">{a.name}</div>
                            <div className="text-[11px] opacity-80">{a.conditionText}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 歴代殿堂入り */}
                {save.records.hallOfFame.length > 0 && (
                  <div className="rounded-2xl border border-amber-400/40 bg-slate-900/90 p-4 space-y-2">
                    <h2 className="text-sm font-black text-amber-300 flex items-center gap-1.5">
                      <Crown className="h-4 w-4" />
                      歴代殿堂入りレコード
                    </h2>
                    <div className="space-y-2">
                      {save.records.hallOfFame.slice(0, 5).map((h, idx) => {
                        const sp = MONSTER_SPECIES[h.speciesId] ?? MONSTER_SPECIES.fire_1;
                        return (
                          <div
                            key={idx}
                            className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-xs"
                          >
                            <MonsterSprite
                              speciesId={sp.id}
                              family={sp.family}
                              stage={sp.stage}
                              variant={h.variant}
                              size={42}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-amber-200 truncate">{h.title}</div>
                              <div className="text-[11px] text-slate-300 truncate">
                                {h.nickname}（{sp.name} Lv.{h.level} / Gen.{h.generation} [
                                {h.grade}]）
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 通算レコード */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 text-xs text-slate-300 grid grid-cols-2 gap-2">
                  <div>総出撃回数：{save.records.totalRuns}回</div>
                  <div>試練制覇数：{save.records.totalWins}回</div>
                  <div>二身合体回数：{save.records.totalFusions}回</div>
                  <div>⚠️合体事故回数：{save.records.totalFusionAccidents}回</div>
                  <div>最大単発ダメ：{save.records.maxDamage}</div>
                  <div>裏試練最高深淵：Lv.{save.records.maxAbyssCleared}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 下部5タブ固定ナビゲーション */}
      <nav
        className="grid grid-cols-5 border-t border-slate-800 bg-slate-950/95 safe-bottom"
        aria-label="拠点メニュー"
      >
        {[
          { id: 'adventure' as const, label: '冒険', Icon: Compass, badge: false },
          { id: 'nurture' as const, label: '育成', Icon: Sparkles, badge: hasPendingInspiration },
          { id: 'fusion' as const, label: '合体', Icon: GitMerge, badge: save.fusionAlarm },
          { id: 'tree' as const, label: '星脈', Icon: Network, badge: false },
          { id: 'shop_codex' as const, label: '商店・図鑑', Icon: ShoppingBag, badge: false },
        ].map(({ id, label, Icon, badge }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`relative min-h-[56px] flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition ${
                active ? 'text-amber-300 bg-slate-900/80' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
              {badge && (
                <span className="absolute right-2.5 top-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-slate-950 animate-ping" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
