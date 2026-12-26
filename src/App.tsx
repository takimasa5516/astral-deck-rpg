import React, { useEffect, useState } from 'react';
import { Settings, Volume2, VolumeX, Sparkles, ScrollText } from 'lucide-react';
import {
  CampfireAction,
  chooseRewardAndShowRoutes,
  endPlayerTurn,
  enterRouteNode,
  finalizeRunToSave,
  playCardFromHand,
  resolveAltarChoice,
  resolveCampfireAction,
  startDungeonRun,
} from './core/battle';
import {
  equipKeystone,
  evolvePartner,
  learnInspiredSkill,
  upgradeStarTreeNode,
} from './core/breeding';
import {
  createWildMonsterInstance,
  executeTwoBodyFusion,
  MAX_STOCK_MONSTERS,
  registerToCompendium,
  releaseStockMonster,
  summonFromCompendium,
} from './core/fusion';
import {
  importSaveJson,
  loadSave,
  resetSave,
  writeSave,
} from './core/storage';
import {
  DungeonTier,
  FusionResultReport,
  GameSettings,
  HallOfFameEntry,
  PlayerSlotSpinResult,
  RouteNodeType,
  SaveData,
} from './core/types';
import { BaseView } from './components/BaseView';
import { BattleView } from './components/BattleView';
import { SettingsModal } from './components/SettingsModal';
import {
  FusionResultModal,
  HallOfFameModal,
  PrologueModal,
} from './components/StoryModals';
import { soundEngine } from './utils/audio';

export const App: React.FC = () => {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [showSettings, setShowSettings] = useState(false);
  const [showPrologue, setShowPrologue] = useState<boolean>(() => !loadSave().prologueSeen);
  const [ceremonyEntry, setCeremonyEntry] = useState<HallOfFameEntry | null>(null);
  const [fusionReport, setFusionReport] = useState<FusionResultReport | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [lastActionFeedback, setLastActionFeedback] = useState<{
    id: number;
    dealtDamage: number;
    gainedBlock: number;
    slotResult: PlayerSlotSpinResult | null;
    perfectBreak?: boolean;
  } | null>(null);

  useEffect(() => {
    writeSave(save);
    soundEngine.setSettings(save.settings.volume, save.settings.muted);
  }, [save]);

  const showNotice = (msg: string) => {
    if (!msg) return;
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 3600);
  };

  const handleClosePrologue = () => {
    soundEngine.play('tap');
    setShowPrologue(false);
    setSave((prev) => ({ ...prev, prologueSeen: true }));
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSave((prev) => ({ ...prev, settings: next }));
  };

  // ===== 冒険・バトル操作 =====
  const handleStartRun = (tier: DungeonTier, abyssLevel: number) => {
    soundEngine.play('dice');
    setSave((prev) => {
      const { run, rushTriggered } = startDungeonRun(prev, tier, abyssLevel);
      if (rushTriggered) soundEngine.play('rush');
      return { ...prev, activeRun: run };
    });
  };

  const handlePlayCard = (handIndex: number) => {
    setSave((prev) => {
      if (!prev.activeRun) return prev;
      const res = playCardFromHand(prev.activeRun, prev, handIndex);
      if (res.playedKind === 'attack') soundEngine.play('attack');
      else if (res.playedKind === 'guard') soundEngine.play('guard');
      else if (res.playedKind === 'skill') soundEngine.play('card');
      if (res.rushTriggered) soundEngine.play('rush');
      if (res.run.phase === 'victory') soundEngine.play('victory');

      if (res.slotResult) {
        setLastActionFeedback({
          id: res.slotResult.spinId,
          dealtDamage: res.dealtDamage,
          gainedBlock: res.gainedBlock,
          slotResult: res.slotResult,
        });
      }

      return {
        ...prev,
        activeRun: res.run,
        records: {
          ...prev.records,
          maxDamage: Math.max(prev.records.maxDamage, res.dealtDamage),
        },
      };
    });
  };

  const handleEndTurn = () => {
    setSave((prev) => {
      if (!prev.activeRun) return prev;
      const res = endPlayerTurn(prev.activeRun, prev);
      if (res.run.phase === 'defeat') {
        soundEngine.play('defeat');
      } else {
        soundEngine.play('dice');
        if (res.rushTriggered) soundEngine.play('rush');
        if (res.perfectBreak) {
          setLastActionFeedback({
            id: Date.now(),
            dealtDamage: 0,
            gainedBlock: 0,
            slotResult: null,
            perfectBreak: true,
          });
        }
      }
      return { ...prev, activeRun: res.run };
    });
  };

  const handlePickReward = (cardId: string | null) => {
    soundEngine.play(cardId ? 'card' : 'heal');
    setSave((prev) => {
      if (!prev.activeRun) return prev;
      return {
        ...prev,
        activeRun: chooseRewardAndShowRoutes(prev.activeRun, cardId),
      };
    });
  };

  const handleSelectRoute = (nodeType: RouteNodeType) => {
    soundEngine.play(nodeType === 'campfire' || nodeType === 'altar' ? 'tap' : 'dice');
    setSave((prev) => {
      if (!prev.activeRun) return prev;
      const res = enterRouteNode(prev.activeRun, prev, nodeType);
      if (res.rushTriggered) soundEngine.play('rush');
      return { ...prev, activeRun: res.run };
    });
  };

  const handleCampfireAction = (action: CampfireAction) => {
    soundEngine.play(action.kind === 'rest' ? 'heal' : 'evolve');
    setSave((prev) => {
      if (!prev.activeRun) return prev;
      return {
        ...prev,
        activeRun: resolveCampfireAction(prev.activeRun, action),
      };
    });
  };

  const handleAltarChoice = (choiceId: string) => {
    soundEngine.play(choiceId === 'star_prayer' ? 'heal' : 'card');
    setSave((prev) => {
      if (!prev.activeRun) return prev;
      return {
        ...prev,
        activeRun: resolveAltarChoice(prev.activeRun, choiceId),
      };
    });
  };

  const handleFinishRun = () => {
    if (!save.activeRun) return;
    const capturedCount = save.activeRun.capturedMonsters.length;
    const fin = finalizeRunToSave(save, save.activeRun);
    setSave(fin.save);

    if (fin.hallOfFameAdded) {
      soundEngine.play('evolve');
      setCeremonyEntry(fin.hallOfFameAdded);
    } else {
      soundEngine.play('tap');
      if (capturedCount > 0) {
        showNotice(`🥚 冒険で契約した星霊 ${capturedCount}体が控えに加わりました！`);
      }
    }
  };

  const handleRetreat = () => {
    soundEngine.play('tap');
    setSave((prev) => {
      if (!prev.activeRun) return prev;
      return finalizeRunToSave(prev, prev.activeRun).save;
    });
  };

  // ===== 育成・閃き・合体・全書・ツリー・商店 =====
  const handleEvolve = () => {
    const res = evolvePartner(save);
    soundEngine.play(res.mutated ? 'rush' : 'evolve');
    setSave(res.save);
    showNotice(res.summary);
  };

  const handleLearnInspiredSkill = (skillId: string | null, replaceIdx?: number) => {
    soundEngine.play(skillId ? 'evolve' : 'tap');
    setSave((prev) => learnInspiredSkill(prev, skillId, replaceIdx));
    if (skillId) showNotice('💡 新たなパッシブスキルを習得しました！');
  };

  const handleExecuteFusion = (stockIndex: number, selectedPassiveIds: string[]) => {
    const res = executeTwoBodyFusion(save, stockIndex, selectedPassiveIds);
    if (!res.report) return;
    setSave(res.save);
    setFusionReport(res.report);

    if (res.report.isAccident) {
      soundEngine.play('enemyDanger');
      window.setTimeout(() => soundEngine.play('freeze'), 180);
    } else {
      soundEngine.play('evolve');
    }
  };

  const handleRegisterPartnerToCompendium = () => {
    soundEngine.play('buy');
    setSave((prev) => registerToCompendium(prev, prev.partner));
    showNotice(`📖 「${save.partner.nickname}」の最新状態を星霊全書に登録しました！`);
  };

  const handleSummonFromCompendium = (speciesId: string) => {
    const res = summonFromCompendium(save, speciesId);
    soundEngine.play(res.ok ? 'buy' : 'tap');
    setSave(res.save);
    showNotice(res.message);
  };

  const handleSwapPartnerWithStock = (stockIndex: number) => {
    const target = save.stockMonsters[stockIndex];
    if (!target) return;
    soundEngine.play('tap');
    setSave((prev) => {
      const nextStock = [...prev.stockMonsters];
      nextStock[stockIndex] = prev.partner;
      return {
        ...prev,
        partner: target,
        stockMonsters: nextStock,
      };
    });
    showNotice(`🔄 「${target.nickname}」をメイン相棒に設定しました`);
  };

  const handleReleaseStock = (stockIndex: number) => {
    const res = releaseStockMonster(save, stockIndex);
    if (res.gainedSouls <= 0) return;
    soundEngine.play('heal');
    setSave(res.save);
    showNotice(`✨ 星霊を還魂し、魔導ソウル +${res.gainedSouls} を獲得しました`);
  };

  const handleUpgradeTreeNode = (nodeId: string) => {
    soundEngine.play('buy');
    setSave((prev) => upgradeStarTreeNode(prev, nodeId));
  };

  const handleEquipKeystone = (keystoneId: string | null) => {
    soundEngine.play('tap');
    setSave((prev) => equipKeystone(prev, keystoneId));
  };

  const handleBuyWildContract = () => {
    if (save.gold < 150 || save.stockMonsters.length >= MAX_STOCK_MONSTERS) return;
    soundEngine.play('buy');
    const maxCleared = save.records.clearedTiers.length;
    const tier: DungeonTier = maxCleared >= 2 ? 3 : maxCleared >= 1 ? 2 : 1;
    const wild = createWildMonsterInstance(tier, false);
    setSave((prev) => ({
      ...prev,
      gold: prev.gold - 150,
      stockMonsters: [...prev.stockMonsters, wild],
      records: {
        ...prev.records,
        discoveredSpeciesIds: prev.records.discoveredSpeciesIds.includes(wild.speciesId)
          ? prev.records.discoveredSpeciesIds
          : [...prev.records.discoveredSpeciesIds, wild.speciesId],
      },
    }));
    showNotice(`🥚 「${wild.nickname} [${wild.grade}]」が控えに加わりました！`);
  };

  const handleBuyFusionAlarm = () => {
    if (save.gold < 220 || save.fusionAlarm) return;
    soundEngine.play('enemyDanger');
    setSave((prev) => ({
      ...prev,
      gold: prev.gold - 220,
      fusionAlarm: true,
    }));
    showNotice('🚨 星脈合体警報が発令されました！（合体事故率45%！）');
  };

  const handleBuyStone = () => {
    if (save.gold < 80) return;
    soundEngine.play('buy');
    setSave((prev) => ({
      ...prev,
      gold: prev.gold - 80,
      stones: prev.stones + 1,
    }));
  };

  const handleBuyCard = (cardId: string, price: number) => {
    if (save.gold < price || save.extraDeckCardIds.includes(cardId)) return;
    soundEngine.play('buy');
    setSave((prev) => ({
      ...prev,
      gold: prev.gold - price,
      extraDeckCardIds: [...prev.extraDeckCardIds, cardId],
      records: {
        ...prev.records,
        discoveredCardIds: prev.records.discoveredCardIds.includes(cardId)
          ? prev.records.discoveredCardIds
          : [...prev.records.discoveredCardIds, cardId],
      },
    }));
  };

  const handleCompleteTutorial = () => {
    soundEngine.play('heal');
    setSave((prev) => ({
      ...prev,
      gold: prev.gold + 50,
      tutorialDone: true,
    }));
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[660px] flex-col border-x border-slate-800/70 bg-[#0d1620]/95 shadow-2xl">
      {/* トップバー */}
      <header className="flex items-center justify-between border-b border-slate-800 bg-slate-950/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-400" />
          <h1 className="text-sm font-black tracking-wide text-slate-100">
            星詠みの魔導盤
          </h1>
          {save.records.isMasterAchieved && (
            <span className="rounded-full bg-amber-400/20 border border-amber-300/50 px-2 py-0.5 text-[10px] font-black text-amber-200">
              👑 MASTER
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPrologue(true)}
            className="min-h-[40px] inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-2.5 text-xs font-bold text-slate-300 hover:text-white"
            aria-label="物語を見る"
          >
            <ScrollText className="h-4 w-4 text-amber-300" />
            <span className="hidden sm:inline">物語</span>
          </button>
          <button
            type="button"
            onClick={() =>
              handleUpdateSettings({ ...save.settings, muted: !save.settings.muted })
            }
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:text-white"
            aria-label="ミュート切替"
          >
            {save.settings.muted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:text-white"
            aria-label="設定"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {toastMsg && (
        <div className="sticky top-2 z-30 mx-3 mt-2 rounded-xl border border-purple-400/60 bg-gradient-to-r from-purple-950/95 via-slate-900/95 to-amber-950/95 px-3.5 py-2.5 text-xs font-bold text-amber-100 shadow-xl">
          {toastMsg}
        </div>
      )}

      <main className="flex flex-1 flex-col">
        {save.activeRun ? (
          <BattleView
            run={save.activeRun}
            save={save}
            lastActionFeedback={lastActionFeedback}
            onToggleHyperSpeed={() => {
              soundEngine.play('tap');
              handleUpdateSettings({
                ...save.settings,
                hyperSlotSpeed: !save.settings.hyperSlotSpeed,
              });
            }}
            onPlayCard={handlePlayCard}
            onEndTurn={handleEndTurn}
            onPickReward={handlePickReward}
            onSelectRoute={handleSelectRoute}
            onCampfireAction={handleCampfireAction}
            onAltarChoice={handleAltarChoice}
            onFinishRun={handleFinishRun}
            onRetreat={handleRetreat}
          />
        ) : (
          <BaseView
            save={save}
            onStartRun={handleStartRun}
            onChangeAbyssLevel={(lv) =>
              setSave((prev) => ({ ...prev, selectedAbyssLevel: lv }))
            }
            onEvolve={handleEvolve}
            onLearnInspiredSkill={handleLearnInspiredSkill}
            onExecuteFusion={handleExecuteFusion}
            onRegisterPartnerToCompendium={handleRegisterPartnerToCompendium}
            onSummonFromCompendium={handleSummonFromCompendium}
            onSwapPartnerWithStock={handleSwapPartnerWithStock}
            onReleaseStock={handleReleaseStock}
            onUpgradeTreeNode={handleUpgradeTreeNode}
            onEquipKeystone={handleEquipKeystone}
            onBuyWildContract={handleBuyWildContract}
            onBuyFusionAlarm={handleBuyFusionAlarm}
            onBuyStone={handleBuyStone}
            onBuyCard={handleBuyCard}
            onCompleteTutorial={handleCompleteTutorial}
          />
        )}
      </main>

      {showPrologue && <PrologueModal onClose={handleClosePrologue} />}

      {fusionReport && (
        <FusionResultModal
          report={fusionReport}
          reducedMotion={save.settings.reducedMotion}
          onClose={() => setFusionReport(null)}
        />
      )}

      {ceremonyEntry && (
        <HallOfFameModal
          entry={ceremonyEntry}
          reducedMotion={save.settings.reducedMotion}
          onClose={() => setCeremonyEntry(null)}
        />
      )}

      {showSettings && (
        <SettingsModal
          save={save}
          onUpdateSettings={handleUpdateSettings}
          onImportJson={(raw) => {
            const imported = importSaveJson(raw);
            if (imported) {
              setSave(imported);
              return true;
            }
            return false;
          }}
          onResetSave={() => {
            const fresh = resetSave();
            setSave(fresh);
            setShowPrologue(true);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
};

export default App;
