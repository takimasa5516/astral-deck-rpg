import React from 'react';
import { Crown, Lock } from 'lucide-react';
import {
  getTreeNodeCost,
  isTreeNodeUnlocked,
  STAR_TREE_NODES,
} from '../core/data/skills';
import { SaveData, StarTreeBranch } from '../core/types';

interface StarTreeTabProps {
  save: SaveData;
  onUpgradeNode: (nodeId: string) => void;
  onEquipKeystone: (keystoneId: string | null) => void;
}

const BRANCH_META: Array<{
  branch: StarTreeBranch;
  title: string;
  accent: string;
  border: string;
}> = [
  {
    branch: 'fire',
    title: '🔥 紅蓮の星脈（攻撃・追撃）',
    accent: 'text-rose-300',
    border: 'border-rose-500/35',
  },
  {
    branch: 'water',
    title: '🛡️ 蒼海の星脈（耐久・反射カウンター）',
    accent: 'text-sky-300',
    border: 'border-sky-500/35',
  },
  {
    branch: 'star',
    title: '🎰 星運の星脈（ドパガキスロット・確変）',
    accent: 'text-amber-300',
    border: 'border-amber-400/35',
  },
  {
    branch: 'gene',
    title: '🧬 遺伝子の星脈（パッシブ枠拡張・合体）',
    accent: 'text-purple-300',
    border: 'border-purple-500/35',
  },
];

export const StarTreeTab: React.FC<StarTreeTabProps> = ({
  save,
  onUpgradeNode,
  onEquipKeystone,
}) => {
  const unlockedKeystones = STAR_TREE_NODES.filter(
    (n) => n.isKeystone && (save.treeLevels[n.id] ?? 0) >= 1
  );

  return (
    <div className="space-y-3">
      {/* ★核心キーストーン（1枠選択装備）セレクター */}
      <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-b from-amber-950/35 to-slate-900 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-amber-200 flex items-center gap-1.5">
            <Crown className="h-4 w-4 text-amber-300" />
            出撃用の★核心スキル（1つ選択装備）
          </span>
          <span className="text-[11px] text-purple-300 font-bold">
            所持ソウル：{save.souls}
          </span>
        </div>

        {unlockedKeystones.length === 0 ? (
          <p className="text-xs text-slate-400">
            各星脈ツリーの最奥（Tier 3）を解放すると、強力な★核心スキルを1つ装備できるようになります。
          </p>
        ) : (
          <div className="grid gap-1.5">
            {unlockedKeystones.map((ks) => {
              const active = save.activeKeystoneId === ks.id;
              return (
                <button
                  key={ks.id}
                  type="button"
                  onClick={() => onEquipKeystone(active ? null : ks.id)}
                  className={`flex items-center justify-between rounded-xl border p-2.5 text-left text-xs transition min-h-[46px] ${
                    active
                      ? 'border-amber-300 bg-amber-400/20 text-white shadow'
                      : 'border-slate-700 bg-slate-950/70 text-slate-300'
                  }`}
                >
                  <div>
                    <div className="font-black text-amber-200">{ks.name}</div>
                    <div className="text-[11px] text-slate-300">{ks.description}</div>
                  </div>
                  <span
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-black ${
                      active
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {active ? '装備中' : '装備する'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 4系統の段階アンロックツリー */}
      {BRANCH_META.map((bm) => {
        const nodes = STAR_TREE_NODES.filter((n) => n.branch === bm.branch);
        return (
          <div
            key={bm.branch}
            className={`rounded-2xl border ${bm.border} bg-slate-900/90 p-3.5 space-y-2.5`}
          >
            <h3 className={`text-xs font-black ${bm.accent}`}>{bm.title}</h3>
            <div className="space-y-2">
              {nodes.map((node) => {
                const lv = save.treeLevels[node.id] ?? 0;
                const unlocked = isTreeNodeUnlocked(node, save.treeLevels);
                const cost = getTreeNodeCost(node, lv);

                return (
                  <div
                    key={node.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${
                      !unlocked
                        ? 'border-slate-800/70 bg-slate-950/40 opacity-55'
                        : node.isKeystone
                          ? 'border-amber-400/40 bg-amber-950/20'
                          : 'border-slate-800 bg-slate-950/75'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {!unlocked && <Lock className="h-3.5 w-3.5 text-slate-500" />}
                        <span className="text-xs font-black text-white">{node.name}</span>
                        <span className="text-[11px] font-bold text-purple-300">
                          Lv.{lv}/{node.maxLevel}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-300">
                        {node.description}
                      </div>
                      {!unlocked && node.reqNodeId && (
                        <div className="mt-0.5 text-[10px] text-amber-300/80">
                          ※前段ノード Lv.{node.reqNodeLevel} で解放
                        </div>
                      )}
                    </div>

                    {cost === null ? (
                      <span className="shrink-0 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-black text-emerald-300">
                        MAX
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!unlocked || save.souls < cost}
                        onClick={() => onUpgradeNode(node.id)}
                        className={`shrink-0 min-h-[38px] rounded-xl px-3 text-xs font-black ${
                          unlocked && save.souls >= cost
                            ? 'bg-purple-500 text-white hover:bg-purple-400'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {cost}魂
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
