/**
 * 統合検証シミュレーション：
 * 1. 二身合体・スキル選択継承・合体警報＆合体事故・星霊全書再召喚の単体テスト
 * 2. 4系統星脈ツリー＆核心キーストーン（追撃の劫火 / 反撃の鏡盾 / 確変RUSHループ / 二重螺旋）検証
 * 3. 脳死AI vs 戦術AI の難易度＆緊張感バランス検証
 */
import {
  chooseRewardAndShowRoutes,
  endPlayerTurn,
  enterRouteNode,
  finalizeRunToSave,
  playCardFromHand,
  resolveAltarChoice,
  resolveCampfireAction,
  startDungeonRun,
} from './battle';
import {
  equipKeystone,
  learnInspiredSkill,
  renamePartner,
  upgradeStarTreeNode,
} from './breeding';
import { getEffectiveCardCost, resolveCardDef } from './data/cards';
import {
  createWildMonsterInstance,
  executeTwoBodyFusion,
  releaseStockMonster,
  summonFromCompendium,
  toggleStockMonsterLock,
} from './fusion';
import { createInitialSave } from './storage';
import { ActiveRunState, DungeonTier, SaveData } from './types';

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

type PlayStyle = 'reckless' | 'tactical';

function expectedIncomingDamage(run: ActiveRunState): number {
  const intent = run.enemy.intent;
  if (
    intent.type === 'attack' ||
    intent.type === 'heavy_attack' ||
    intent.type === 'multi_attack'
  ) {
    return intent.value * (intent.hits ?? 1);
  }
  return 0;
}

function playSingleRun(save: SaveData, tier: DungeonTier, style: PlayStyle): ActiveRunState {
  let { run } = startDungeonRun(save, tier, 0);
  let safety = 0;

  while (run.phase !== 'victory' && run.phase !== 'defeat' && safety < 420) {
    safety += 1;

    if (run.phase === 'player') {
      let acted = true;
      while (acted && run.phase === 'player') {
        acted = false;
        const incoming = expectedIncomingDamage(run);
        const unblocked = Math.max(0, incoming - run.block);

        let bestIdx = -1;
        let bestScore = -999;

        for (let i = 0; i < run.hand.length; i += 1) {
          const dc = run.hand[i];
          const def = resolveCardDef(dc.cardId, dc.upgraded);
          const effCost = getEffectiveCardCost(def, run.rushTurnsLeft > 0);
          if (effCost > run.ap) continue;

          let score = 0;
          if (style === 'reckless') {
            score = (def.damage ?? 0) * (def.hits ?? 1) * 3 + (def.gainAp ?? 0) * 10 - (def.block ?? 0);
          } else {
            const estDmg = (def.damage ?? 0) * (def.hits ?? 1);
            if (estDmg >= run.enemy.hp + run.enemy.block) {
              score = 500;
            } else if (unblocked > 0 && (def.block ?? 0) > 0) {
              score = 100 + Math.min(unblocked, def.block ?? 0) * 4 + (def.damage ?? 0) * 2;
            } else {
              score =
                estDmg * 3 +
                (def.draw ?? 0) * 12 +
                (def.gainAp ?? 0) * 25 +
                (run.hp < run.maxHp * 0.7 ? (def.heal ?? 0) * 5 : 0);
            }
          }

          if (score > bestScore) {
            bestScore = score;
            bestIdx = i;
          }
        }

        if (bestIdx >= 0) {
          run = playCardFromHand(run, save, bestIdx).run;
          acted = true;
        }
      }

      if (run.phase === 'player') {
        run = endPlayerTurn(run, save).run;
      }
    } else if (run.phase === 'reward') {
      const pick = run.deck.length < 13 ? (run.rewardOptions[0] ?? null) : null;
      run = chooseRewardAndShowRoutes(run, pick);
    } else if (run.phase === 'route') {
      const opts = run.routeOptions;
      let chosen = opts[0];
      if (style === 'tactical') {
        const camp = opts.find((o) => o.type === 'campfire');
        const battle = opts.find((o) => o.type === 'battle' || o.type === 'boss');
        const altar = opts.find((o) => o.type === 'altar');
        const elite = opts.find((o) => o.type === 'elite');
        if (camp) chosen = camp;
        else if (run.hp > run.maxHp * 0.8 && elite) chosen = elite;
        else if (battle) chosen = battle;
        else if (altar) chosen = altar;
      } else {
        chosen = opts.find((o) => o.type === 'elite') ?? opts[0];
      }
      run = enterRouteNode(run, save, chosen.type).run;
    } else if (run.phase === 'campfire') {
      if (run.hp < run.maxHp * 0.65 || style === 'reckless') {
        run = resolveCampfireAction(run, { kind: 'rest' });
      } else {
        const targetUpgrade =
          run.deck.find((c) => !c.upgraded && c.cardId !== 'strike' && c.cardId !== 'defend') ??
          run.deck.find((c) => !c.upgraded);
        const basicStrike = run.deck.find((c) => c.cardId === 'strike' && !c.upgraded);
        if (basicStrike && run.deck.length > 9) {
          run = resolveCampfireAction(run, { kind: 'remove', cardUid: basicStrike.uid });
        } else if (targetUpgrade) {
          run = resolveCampfireAction(run, { kind: 'upgrade', cardUid: targetUpgrade.uid });
        } else {
          run = resolveCampfireAction(run, { kind: 'rest' });
        }
      }
    } else if (run.phase === 'altar') {
      const choice =
        style === 'tactical' && run.hp < run.maxHp * 0.6 ? 'star_prayer' : 'blood_power';
      run = resolveAltarChoice(run, choice);
    }
  }

  return run;
}

function testFusionAndTreeMechanics(): void {
  let save = createInitialSave();
  save = { ...save, gold: 3000, souls: 600 };

  // 1. 遺伝子ツリー解放でパッシブ3枠＆★二重螺旋装備テスト
  save = upgradeStarTreeNode(save, 'gene_n1');
  save = upgradeStarTreeNode(save, 'gene_n1');
  save = upgradeStarTreeNode(save, 'gene_n2');
  save = upgradeStarTreeNode(save, 'ks_double_helix');
  save = equipKeystone(save, 'ks_double_helix');
  assert(save.activeKeystoneId === 'ks_double_helix', '核心キーストーンが装備されるべき');

  // 2. 合体警報中の二身合体＆合体事故発生テスト（20回試行して事故が起きることを確認）
  let accidentCount = 0;
  for (let i = 0; i < 20; i += 1) {
    const wild = createWildMonsterInstance(2, true);
    save = {
      ...save,
      fusionAlarm: true,
      stockMonsters: [wild],
    };
    const res = executeTwoBodyFusion(save, 0, ['revenge_reel', 'residual_guard']);
    assert(res.report !== null, '合体レポートが返るべき');
    if (res.report?.isAccident) accidentCount += 1;
    save = res.save;
  }
  assert(accidentCount >= 2, `警報合体20回中に合体事故が複数回発生するべき (実績:${accidentCount})`);

  // 3. 星霊全書からの再召喚テスト
  const sumRes = summonFromCompendium(save, 'fire_1');
  assert(sumRes.ok, '全書から初期種族を再召喚できるべき');

  // 4. パッシブ閃き習得＆帰還時の合体警報点灯テスト
  const finishedRun = playSingleRun(save, 1, 'tactical');
  save = finalizeRunToSave(save, { ...finishedRun, triggeredAlarmInRun: true }).save;
  assert(save.fusionAlarm === true, 'エリート・ボス討伐帰還で合体警報が点灯するべき');

  save = { ...save, pendingSkillChoices: ['lucky_seven', 'minimalist', 'aegis_shell'] };
  save = learnInspiredSkill(save, 'minimalist', 0);
  assert(save.pendingSkillChoices === null, '閃き選択後にpendingがクリアされるべき');

  // 5. ニックネーム変更 ＆ 控え保護ロックテスト
  save = renamePartner(save, 'ポチタマ');
  assert(save.partner.nickname === 'ポチタマ', 'ニックネームが変更されるべき');
  save = toggleStockMonsterLock(save, 0);
  assert(save.stockMonsters[0].locked === true, '控えがロックされるべき');
  const blockedRel = releaseStockMonster(save, 0);
  assert(blockedRel.gainedSouls === 0, 'ロック中の控えは還魂されないべき');
  const blockedFus = executeTwoBodyFusion(save, 0, []);
  assert(blockedFus.report === null, 'ロック中の控えは合体素材にならないべき');

  console.log(
    `[単体検証OK] 二身合体20回中の警報合体事故発生: ${accidentCount}回 / 全書登録数: ${Object.keys(save.compendium).length}種 / ロック保護・名前変更OK`
  );
}

function measureWinRate(
  save: SaveData,
  tier: DungeonTier,
  style: PlayStyle,
  trials = 60
): { winRate: number; avgFloor: number } {
  let wins = 0;
  let floorSum = 0;
  for (let i = 0; i < trials; i += 1) {
    const r = playSingleRun(save, tier, style);
    if (r.phase === 'victory') wins += 1;
    floorSum += r.floor;
  }
  return {
    winRate: (wins / trials) * 100,
    avgFloor: floorSum / trials,
  };
}

function main(): void {
  testFusionAndTreeMechanics();

  const freshSave = createInitialSave();
  const t1Reckless = measureWinRate(freshSave, 1, 'reckless');
  const t1Tactical = measureWinRate(freshSave, 1, 'tactical');
  const t2Fresh = measureWinRate(freshSave, 2, 'tactical');

  // 終盤合体ビルド（究極体・Gen.4・3パッシブ・星脈ツリー＆核心キーストーン装備）
  const lateSave: SaveData = {
    ...freshSave,
    extraDeckCardIds: ['bash_guard', 'flurry'],
    treeLevels: {
      water_n1: 5,
      water_n2: 2,
      ks_mirror: 1,
      fire_n1: 3,
      star_n1: 2,
      gene_n1: 2,
      gene_n2: 1,
    },
    activeKeystoneId: 'ks_mirror',
    partner: {
      ...freshSave.partner,
      speciesId: 'fusion_twilight',
      nickname: '魔神エクリプス',
      level: 10,
      generation: 4,
      grade: 'A',
      bonusHp: 16,
      bonusAtk: 3,
      variant: 'shiny_gold',
      passiveIds: ['revenge_reel', 'residual_guard', 'aegis_shell'],
    },
  };
  const t3LateReckless = measureWinRate(lateSave, 3, 'reckless');
  const t3LateTactical = measureWinRate(lateSave, 3, 'tactical');

  console.log('=== 合体＆星脈ツリー統合バランス検証 (各60試行) ===');
  console.log(`[初期Lv1] Tier1(森8F) 脳死プレイ勝率: ${t1Reckless.winRate.toFixed(1)}% (平均${t1Reckless.avgFloor.toFixed(1)}F)`);
  console.log(`[初期Lv1] Tier1(森8F) 戦術プレイ勝率: ${t1Tactical.winRate.toFixed(1)}% (平均${t1Tactical.avgFloor.toFixed(1)}F)`);
  console.log(`[初期Lv1] Tier2(神殿10F) 未育成突撃勝率: ${t2Fresh.winRate.toFixed(1)}%`);
  console.log(`[終盤合体魔神] Tier3(チャンピオン12F) 脳死プレイ勝率: ${t3LateReckless.winRate.toFixed(1)}%`);
  console.log(`[終盤合体魔神] Tier3(チャンピオン12F) 戦術プレイ勝率: ${t3LateTactical.winRate.toFixed(1)}%`);

  assert(t2Fresh.winRate < 10, '未育成でのTier2突破はほぼ不可能な段階性が必要');
  assert(t3LateReckless.winRate < 25, '合体強化後もチャンピオン戦は脳死では負ける緊張感が必要');
}

main();
