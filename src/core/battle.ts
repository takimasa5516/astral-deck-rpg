import {
  buildStartingDeck,
  computePartnerStats,
  grantPartnerExp,
  rollInspirationChoices,
  syncCollectionAchievements,
} from './breeding';
import {
  getEffectiveCardCost,
  RARE_REWARD_POOL,
  REWARD_CARD_POOL,
  resolveCardDef,
} from './data/cards';
import { DUNGEONS, ENEMIES } from './data/enemies';
import { ALTAR_EVENTS, rollRandomAltarEventId } from './data/events';
import { createWildMonsterInstance, MAX_STOCK_MONSTERS } from './fusion';
import { spinEnemyActionSlot, spinPlayerActionSlot } from './slot';
import {
  ActiveRunState,
  BattleEnemyState,
  DeckCard,
  DiceFace,
  DungeonTier,
  EnemySlotSpinResult,
  HallOfFameEntry,
  PlayerSlotSpinResult,
  RouteChoice,
  RouteNodeType,
  SaveData,
} from './types';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function abyssStatScale(tier: DungeonTier, abyssLevel: number): number {
  if (tier !== 4 || abyssLevel <= 0) return 1;
  return 1 + abyssLevel * 0.25;
}

function abyssRewardScale(tier: DungeonTier, abyssLevel: number): number {
  if (tier !== 4 || abyssLevel <= 0) return 1;
  return 1 + abyssLevel * 0.25;
}

function createBattleEnemy(
  defId: string,
  tier: DungeonTier,
  abyssLevel: number,
  floor: number,
  maxFloors: number
): { enemy: BattleEnemyState; enemySlot: EnemySlotSpinResult } {
  const def = ENEMIES[defId];
  const floorScale = def.isBoss ? 1 : 1 + Math.max(0, floor - 1) * (0.28 / maxFloors);
  const scale = abyssStatScale(tier, abyssLevel) * floorScale;
  const scaledHp = Math.round(def.maxHp * scale);
  const spun = spinEnemyActionSlot(defId, 1, 0, false, tier, abyssLevel);

  return {
    enemySlot: spun.slot,
    enemy: {
      defId,
      name:
        tier === 4 && abyssLevel > 0 ? `${def.name} [深淵+${abyssLevel}]` : def.name,
      isElite: Boolean(def.isElite),
      isBoss: Boolean(def.isBoss),
      isChampion: Boolean(def.isChampion),
      hp: scaledHp,
      maxHp: scaledHp,
      block: 0,
      strength: 0,
      charged: false,
      enragePerTurn: def.enragePerTurn ?? 0,
      intent: spun.intent,
    },
  };
}

export function rollPartnerDice(pool: DiceFace[]): {
  dice: DiceFace[];
  matchCount: number;
} {
  const dice: DiceFace[] = [0, 1, 2].map(
    () => pool[Math.floor(Math.random() * pool.length)]
  );
  const counts: Record<string, number> = {};
  for (const d of dice) {
    counts[d.type] = (counts[d.type] ?? 0) + 1;
  }
  const matchCount = Math.max(...Object.values(counts));
  return { dice, matchCount };
}

function drawCards(
  drawPile: DeckCard[],
  discardPile: DeckCard[],
  hand: DeckCard[],
  count: number
): { drawPile: DeckCard[]; discardPile: DeckCard[]; hand: DeckCard[] } {
  let dPile = [...drawPile];
  let disc = [...discardPile];
  const nextHand = [...hand];

  for (let i = 0; i < count; i += 1) {
    if (dPile.length === 0) {
      if (disc.length === 0) break;
      dPile = shuffle(disc);
      disc = [];
    }
    const top = dPile.shift();
    if (top) nextHand.push(top);
  }

  return { drawPile: dPile, discardPile: disc, hand: nextHand };
}

function startPlayerTurn(
  run: ActiveRunState,
  save: SaveData,
  carriedBlock = 0
): { run: ActiveRunState; rushTriggered: boolean } {
  const { species } = computePartnerStats(save);
  const { dice, matchCount } = rollPartnerDice(species.dicePool);
  const rushUpgradeLv = save.treeLevels.star_n1 ?? 0;
  const barrierLv = save.treeLevels.water_n2 ?? 0;
  const passives = save.partner.passiveIds;

  // 1ターン目なら星脈ツリー「守護の障壁」で初期シールド、2ターン目以降は残心シールド持ち越し分
  let block =
    carriedBlock +
    (run.turn === 1 ? barrierLv * 4 : 0) +
    (passives.includes('aegis_shell') ? 4 : 0);
  let hp = run.hp;
  let ap = run.maxAp + (passives.includes('swift_wings') && run.turn === 1 ? 1 : 0);

  let rushGauge =
    run.rushGauge +
    (passives.includes('lucky_star') ? 15 : 0) +
    (passives.includes('chaos_drive') && run.turn === 1 ? 60 : 0);
  let rushTurnsLeft = run.rushTurnsLeft;

  for (const d of dice) {
    if (d.type === 'def') block += d.value;
    if (d.type === 'heal') hp = Math.min(run.maxHp, hp + d.value);
    if (d.type === 'ap') ap += d.value;
    if (d.type === 'rush') {
      rushGauge += Math.round(d.value * (1 + rushUpgradeLv * 0.12));
    }
  }

  if (matchCount === 2) {
    rushGauge += 14;
  }

  let rushTriggered = false;
  if (matchCount === 3 || rushGauge >= 100) {
    rushGauge = 0;
    rushTurnsLeft = Math.max(rushTurnsLeft, 2);
    ap += 1;
    rushTriggered = true;
  }

  const drawCount = 4 + (passives.includes('swift_wings') && run.turn === 1 ? 1 : 0);
  const drawn = drawCards(run.drawPile, run.discardPile, [], drawCount);
  const diceText = dice.map((d) => `${d.icon}${d.label}`).join(' ');
  const bonusText = rushTriggered ? ' 🌟覚醒RUSH突入！' : '';

  return {
    rushTriggered,
    run: {
      ...run,
      hp,
      block,
      ap,
      rushGauge: Math.min(99, rushGauge),
      rushTurnsLeft,
      goldenEchoActive: false,
      cardsPlayedThisTurn: 0,
      rolledDice: dice,
      diceMatchCount: matchCount,
      perfectBreakTriggered: false,
      drawPile: drawn.drawPile,
      discardPile: drawn.discardPile,
      hand: drawn.hand,
      lastActionLog: `🎲 ${diceText}${bonusText}`,
    },
  };
}

export function buildRouteOptions(nextFloor: number, maxFloors: number): RouteChoice[] {
  if (nextFloor >= maxFloors) {
    return [
      {
        type: 'boss',
        title: '👑 最上階・守護ボス決戦',
        subtitle: 'この領域の支配者が待ち受ける最終決戦',
      },
    ];
  }

  const midCampFloor = Math.floor(maxFloors / 2);

  if (nextFloor === maxFloors - 1 || nextFloor === midCampFloor) {
    return [
      {
        type: 'campfire',
        title: '🔥 星霊の焚き火（休息・鍛錬）',
        subtitle: 'HP35%回復 / カード1枚を「+」強化 / カード1枚削除',
      },
      {
        type: 'elite',
        title: '💀 強敵エリート戦',
        subtitle: '高リスクだが聖石・野生星霊・合体警報確定！',
      },
    ];
  }

  const choices: RouteChoice[] = [
    {
      type: 'battle',
      title: '⚔️ 通常戦闘ルート',
      subtitle: '敵を討伐してカード報酬とゴールドを得る',
    },
  ];

  if (nextFloor === 3 || nextFloor === maxFloors - 3) {
    choices.push({
      type: 'altar',
      title: '❓ 星の祭壇（イベント）',
      subtitle: 'HPを代償に攻撃バフやレアカードを得る神秘の祭壇',
    });
  }

  if (nextFloor >= 3) {
    choices.push({
      type: 'elite',
      title: '💀 強敵エリート戦',
      subtitle: '高リスク・高リターン（聖石＆合体警報点灯！）',
    });
  }

  return choices;
}

export function startDungeonRun(
  save: SaveData,
  tier: DungeonTier,
  abyssLevel = 0
): { run: ActiveRunState; rushTriggered: boolean } {
  const dungeon = DUNGEONS.find((d) => d.tier === tier) ?? DUNGEONS[0];
  const { maxHp } = computePartnerStats(save);
  const deck = buildStartingDeck(save.partner, save.extraDeckCardIds);
  const firstEnemyId =
    dungeon.earlyEnemies[Math.floor(Math.random() * dungeon.earlyEnemies.length)];
  const effAbyss = tier === 4 ? Math.max(0, abyssLevel) : 0;
  const created = createBattleEnemy(firstEnemyId, tier, effAbyss, 1, dungeon.maxFloors);

  const initial: ActiveRunState = {
    tier,
    abyssLevel: effAbyss,
    floor: 1,
    maxFloors: dungeon.maxFloors,
    hp: maxHp,
    maxHp,
    block: 0,
    ap: 3,
    maxAp: 3,
    rushGauge: 0,
    rushTurnsLeft: 0,
    turn: 1,
    runAtkBonus: 0,
    cardsPlayedThisTurn: 0,
    capturedMonsters: [],
    triggeredAlarmInRun: false,
    deck,
    drawPile: shuffle(deck),
    hand: [],
    discardPile: [],
    rolledDice: [],
    diceMatchCount: 1,
    lastPlayerSlot: null,
    lastEnemySlot: created.enemySlot,
    enemy: created.enemy,
    phase: 'player',
    rewardOptions: [],
    routeOptions: [],
    earnedGold: 0,
    earnedExp: 0,
    earnedStones: 0,
    earnedSouls: 0,
    lastActionLog: `${dungeon.name} 1Fに突入！`,
  };

  return startPlayerTurn(initial, save);
}

/** 敵撃破時の報酬・野生星霊捕獲・フェーズ遷移共通処理 */
function handleEnemyDefeated(
  run: ActiveRunState,
  save: SaveData,
  extraLogPrefix: string
): ActiveRunState {
  const passives = save.partner.passiveIds;
  let nextHp = run.hp;
  if (passives.includes('vampiric_core')) {
    nextHp = Math.min(run.maxHp, nextHp + 7);
  }

  const enemyDef = ENEMIES[run.enemy.defId];
  const geneLv = save.treeLevels.gene_n1 ?? 0;
  const crownGoldMul = passives.includes('omni_crown') ? 1.3 : 1;
  const rScale = abyssRewardScale(run.tier, run.abyssLevel);

  const goldGain = Math.round(
    enemyDef.rewardGold * (1 + geneLv * 0.12) * crownGoldMul * rScale
  );
  const expGain = Math.round(enemyDef.rewardExp * rScale);
  const soulsGain = Math.round(enemyDef.rewardSouls * rScale);
  const isFinal = run.floor >= run.maxFloors;

  // 野生星霊の捕獲抽選（合体用素材ドロップ！）
  const isSpecial = run.enemy.isElite || run.enemy.isBoss;
  const captureChance = run.enemy.isBoss
    ? 0.9
    : run.enemy.isElite
      ? 0.6
      : 0.16 + geneLv * 0.04;
  const nextCaptured = [...run.capturedMonsters];
  let captureMsg = '';
  if (nextCaptured.length < 3 && Math.random() < captureChance) {
    const wild = createWildMonsterInstance(run.tier, isSpecial);
    nextCaptured.push(wild);
    captureMsg = ` 🥚野生「${wild.nickname}」と契約！`;
  }

  const triggeredAlarm = Boolean(run.triggeredAlarmInRun || isSpecial);

  const pool = run.enemy.isElite
    ? [...RARE_REWARD_POOL, ...REWARD_CARD_POOL]
    : REWARD_CARD_POOL;
  const uniqueOptions = Array.from(new Set(shuffle(pool))).slice(0, 3);
  const firstTimeMaster =
    isFinal && run.tier === 3 && !save.records.isMasterAchieved;

  return {
    ...run,
    hp: nextHp,
    capturedMonsters: nextCaptured,
    triggeredAlarmInRun: triggeredAlarm,
    enemy: { ...run.enemy, hp: 0, block: 0 },
    phase: isFinal ? 'victory' : 'reward',
    justBecameMaster: firstTimeMaster,
    rewardOptions: isFinal ? [] : uniqueOptions,
    earnedGold: run.earnedGold + goldGain,
    earnedExp: run.earnedExp + expGain,
    earnedStones: run.earnedStones + enemyDef.rewardStones,
    earnedSouls: run.earnedSouls + soulsGain,
    lastActionLog: `${extraLogPrefix}${run.enemy.name} を撃破！ (+${goldGain}G)${captureMsg}`,
  };
}

export function previewCardSummary(
  run: ActiveRunState,
  save: SaveData,
  deckCard: DeckCard
): string {
  const card = resolveCardDef(deckCard.cardId, deckCard.upgraded);
  const passives = save.partner.passiveIds;
  const miniMul = passives.includes('minimalist') && run.deck.length <= 10 ? 1.22 : 1;

  if (card.shieldBash) {
    const preBlk = Math.round((card.block ?? 3) * miniMul);
    const bashDmg = run.block + preBlk;
    return `🛡️+${preBlk} → ⚔️${bashDmg}〜🎰`;
  }

  if (!card.damage || card.damage <= 0) {
    return `${card.shortText} ×🎰`;
  }
  const { baseAtk } = computePartnerStats(save);
  const diceAtkBonus = run.rolledDice
    .filter((d) => d.type === 'atk')
    .reduce((sum, d) => sum + d.value, 0);
  const hasCrit = run.rolledDice.some((d) => d.type === 'crit');
  const rushMul = run.rushTurnsLeft > 0 ? 1.45 : 1;
  const critMul = hasCrit ? 1.2 : 1;
  const traitAtkMul = passives.includes('berserk_flame') ? 1.18 : 1;
  const hits = card.hits ?? 1;
  const multiTreeMul = hits > 1 ? 1 + (save.treeLevels.fire_n2 ?? 0) * 0.07 : 1;

  const flatAdd = Math.round((baseAtk + run.runAtkBonus + diceAtkBonus) / Math.sqrt(hits));
  const perHit = Math.max(
    1,
    Math.round(
      (card.damage + flatAdd) * rushMul * critMul * traitAtkMul * multiTreeMul * miniMul
    )
  );

  const parts: string[] = [hits > 1 ? `⚔️${perHit}×${hits}🎰` : `⚔️${perHit}〜🎰`];
  if (card.block) parts.push(`🛡️${Math.round(card.block * miniMul)}`);
  if (card.heal) parts.push(`💚${card.heal}`);
  if (card.draw) parts.push(`🃏${card.draw}`);
  if (card.gainAp) parts.push(`💎+${card.gainAp}`);
  return parts.join(' ');
}

export function playCardFromHand(
  run: ActiveRunState,
  save: SaveData,
  handIndex: number
): {
  run: ActiveRunState;
  dealtDamage: number;
  gainedBlock: number;
  rushTriggered: boolean;
  slotResult: PlayerSlotSpinResult | null;
  playedKind?: 'attack' | 'guard' | 'skill';
} {
  if (run.phase !== 'player') {
    return { run, dealtDamage: 0, gainedBlock: 0, rushTriggered: false, slotResult: null };
  }
  const deckCard = run.hand[handIndex];
  if (!deckCard) {
    return { run, dealtDamage: 0, gainedBlock: 0, rushTriggered: false, slotResult: null };
  }
  const card = resolveCardDef(deckCard.cardId, deckCard.upgraded);
  const isRush = run.rushTurnsLeft > 0;
  const effectiveCost = getEffectiveCardCost(card, isRush);
  if (run.ap < effectiveCost) {
    return { run, dealtDamage: 0, gainedBlock: 0, rushTriggered: false, slotResult: null };
  }

  const passives = save.partner.passiveIds;
  const useRevenge = Boolean(
    card.forceRed || (run.revengeReady && passives.includes('revenge_reel'))
  );
  const slotResult = spinPlayerActionSlot(
    card.kind,
    save,
    isRush,
    useRevenge,
    Boolean(card.forceReach)
  );
  const slotMul = slotResult.powerMultiplier;

  const { baseAtk } = computePartnerStats(save);
  const diceAtkBonus = run.rolledDice
    .filter((d) => d.type === 'atk')
    .reduce((sum, d) => sum + d.value, 0);
  const hasCrit = run.rolledDice.some((d) => d.type === 'crit');
  const rushMul = isRush ? 1.45 : 1;
  const critMul = hasCrit ? 1.2 : 1;
  const traitAtkMul = passives.includes('berserk_flame') ? 1.18 : 1;
  const miniMul = passives.includes('minimalist') && run.deck.length <= 10 ? 1.22 : 1;

  const gainedBlock =
    (card.block ? Math.max(1, Math.round(card.block * miniMul * slotMul)) : 0) +
    slotResult.bonusBlock;
  const nextBlock = run.block + gainedBlock;

  let enemyHp = run.enemy.hp;
  let enemyBlock = run.enemy.block;
  let totalDamageDealt = 0;

  const baseCardDamage = card.shieldBash ? nextBlock : (card.damage ?? 0);
  if (baseCardDamage > 0) {
    const hits = card.hits ?? 1;
    const multiTreeMul = hits > 1 ? 1 + (save.treeLevels.fire_n2 ?? 0) * 0.07 : 1;
    const flatAdd = card.shieldBash
      ? 0
      : Math.round((baseAtk + run.runAtkBonus + diceAtkBonus) / Math.sqrt(hits));
    const perHit = Math.max(
      1,
      Math.round(
        (baseCardDamage + flatAdd) *
          rushMul *
          critMul *
          traitAtkMul *
          multiTreeMul *
          (card.shieldBash ? 1 : miniMul) *
          (card.shieldBash ? Math.max(1, slotMul) : slotMul)
      )
    );
    for (let h = 0; h < hits; h += 1) {
      const absorbed = Math.min(enemyBlock, perHit);
      enemyBlock -= absorbed;
      const dmg = perHit - absorbed;
      enemyHp = Math.max(0, enemyHp - dmg);
      totalDamageDealt += dmg;
    }
  }

  // ★核心キーストーン「追撃の劫火（ks_hellfire）」：スロット赤以上でシールド無視8追撃！
  let hellfireTriggered = false;
  if (save.activeKeystoneId === 'ks_hellfire' && slotResult.strongestTier >= 4 && enemyHp > 0) {
    const pierce = 8;
    enemyHp = Math.max(0, enemyHp - pierce);
    totalDamageDealt += pierce;
    hellfireTriggered = true;
  }

  let gainedHeal = card.heal ? Math.max(1, Math.round(card.heal * slotMul)) : 0;

  // パッシブ「ラッキーセブン」：7️⃣（Tier 6）が1つでも出たらHP+5 ＆ 1ドロー
  const hasSeven = slotResult.reels.some((r) => r.tier === 6);
  const luckySevenTriggered = hasSeven && passives.includes('lucky_seven');
  if (luckySevenTriggered) {
    gainedHeal += 5;
  }

  const nextHp = Math.min(run.maxHp, run.hp + gainedHeal);
  let nextAp = run.ap - effectiveCost + (card.gainAp ?? 0) + slotResult.bonusAp;

  const rushUpgradeLv = save.treeLevels.star_n1 ?? 0;
  let nextRush =
    run.rushGauge +
    Math.round(((card.rushGain ?? 7) + slotResult.bonusRush) * (1 + rushUpgradeLv * 0.12));
  let nextRushTurns = run.rushTurnsLeft;
  let rushTriggered = false;

  if (nextRush >= 100) {
    nextRush = 0;
    nextRushTurns = Math.max(nextRushTurns, 2);
    nextAp += 1;
    rushTriggered = true;
  }

  // パッシブ「リベンジリール」次カード準備判定 ＆「金色の余韻」記録
  const sawGray = slotResult.reels.some((r) => r.tier === 0);
  const nextRevengeReady = passives.includes('revenge_reel') ? sawGray : false;
  const nextGoldenEcho =
    Boolean(run.goldenEchoActive) ||
    (passives.includes('golden_echo') && slotResult.strongestTier >= 5);

  const nextHand = run.hand.filter((_, i) => i !== handIndex);
  const nextDiscard = [...run.discardPile, deckCard];

  let drawPile = run.drawPile;
  let discardPile = nextDiscard;
  let finalHand = nextHand;
  const totalDraw = (card.draw ?? 0) + (luckySevenTriggered ? 1 : 0);
  if (totalDraw > 0) {
    const res = drawCards(drawPile, discardPile, finalHand, totalDraw);
    drawPile = res.drawPile;
    discardPile = res.discardPile;
    finalHand = res.hand;
  }

  const logs: string[] = [`🎰${slotResult.headline}`, `「${card.name}」`];
  if (totalDamageDealt > 0) logs.push(`${totalDamageDealt}ダメ！`);
  if (hellfireTriggered) logs.push('🔥劫火追撃+8！');
  if (gainedBlock > 0) logs.push(`盾+${gainedBlock}`);
  if (luckySevenTriggered) logs.push('🌈777恩恵(HP+5&1ドロー)！');
  if (nextRevengeReady) logs.push('⚡次カード赤以上確定！');

  const updatedBase: ActiveRunState = {
    ...run,
    hp: nextHp,
    block: nextBlock,
    ap: nextAp,
    rushGauge: Math.min(99, nextRush),
    rushTurnsLeft: nextRushTurns,
    revengeReady: nextRevengeReady,
    goldenEchoActive: nextGoldenEcho,
    cardsPlayedThisTurn: run.cardsPlayedThisTurn + 1,
    lastPlayerSlot: slotResult,
    drawPile,
    discardPile,
    hand: finalHand,
    enemy: { ...run.enemy, hp: enemyHp, block: enemyBlock },
    lastActionLog: logs.join(' '),
  };

  if (enemyHp <= 0) {
    return {
      dealtDamage: totalDamageDealt,
      gainedBlock,
      rushTriggered,
      slotResult,
      playedKind: card.kind,
      run: handleEnemyDefeated(updatedBase, save, `${slotResult.headline} → `),
    };
  }

  return {
    dealtDamage: totalDamageDealt,
    gainedBlock,
    rushTriggered,
    slotResult,
    playedKind: card.kind,
    run: updatedBase,
  };
}

export function endPlayerTurn(
  run: ActiveRunState,
  save: SaveData
): {
  run: ActiveRunState;
  rushTriggered: boolean;
  playerDamaged: number;
  perfectBreak: boolean;
} {
  if (run.phase !== 'player') {
    return { run, rushTriggered: false, playerDamaged: 0, perfectBreak: false };
  }

  const passives = save.partner.passiveIds;
  let hp = run.hp;
  // 金色の余韻が発動していたら敵攻撃前にシールド+6
  let block = run.block + (run.goldenEchoActive ? 6 : 0);
  let enemyHp = run.enemy.hp;
  let enemyBlock = 0;
  let enemyStrength = run.enemy.strength + run.enemy.enragePerTurn;
  let nextCharged = false;
  let playerDamaged = 0;
  let totalBlockedAttack = 0;
  let wasAttackIntent = false;

  const intent = run.enemy.intent;
  if (
    intent.type === 'attack' ||
    intent.type === 'heavy_attack' ||
    intent.type === 'multi_attack'
  ) {
    wasAttackIntent = true;
    const hits = intent.hits ?? 1;
    for (let h = 0; h < hits; h += 1) {
      const incoming = intent.value;
      const absorbed = Math.min(block, incoming);
      totalBlockedAttack += absorbed;
      block -= absorbed;
      const dmg = incoming - absorbed;
      playerDamaged += dmg;
      hp = Math.max(0, hp - dmg);
    }
  } else if (intent.type === 'guard_buff') {
    enemyBlock = intent.value;
    enemyStrength += intent.buffAmount ?? 0;
  } else if (intent.type === 'charge') {
    enemyBlock = intent.value;
    nextCharged = true;
  }

  const discarded = [...run.discardPile, ...run.hand];

  if (hp <= 0) {
    return {
      playerDamaged,
      rushTriggered: false,
      perfectBreak: false,
      run: {
        ...run,
        hp: 0,
        block: 0,
        hand: [],
        discardPile: discarded,
        phase: 'defeat',
        lastActionLog: `${run.enemy.name} の猛攻（${playerDamaged}ダメージ）で力尽きた…`,
      },
    };
  }

  const perfectBreak = wasAttackIntent && playerDamaged === 0;
  const rushBonus = perfectBreak ? 25 : 0;

  // ★核心キーストーン「反撃の鏡盾（ks_mirror）」：PERFECT BREAK成功時に防いだ攻撃の65%を反射！
  let mirrorDamage = 0;
  if (perfectBreak && save.activeKeystoneId === 'ks_mirror' && totalBlockedAttack > 0) {
    mirrorDamage = Math.max(4, Math.round(totalBlockedAttack * 0.65));
    enemyHp = Math.max(0, enemyHp - mirrorDamage);
  }

  if (enemyHp <= 0) {
    const defeatedByMirror = handleEnemyDefeated(
      {
        ...run,
        hp,
        block,
        hand: [],
        discardPile: discarded,
      },
      save,
      `🛡️鏡盾カウンター(${mirrorDamage}反射) → `
    );
    return {
      run: defeatedByMirror,
      rushTriggered: false,
      playerDamaged: 0,
      perfectBreak: true,
    };
  }

  // パッシブ「残心シールド」：残ったシールドの35%を次ターンへ持ち越す
  const carriedBlock = passives.includes('residual_guard') ? Math.floor(block * 0.35) : 0;

  // ★核心キーストーン「確変RUSHループ（ks_fever_loop）」：RUSH終了時に45%で連チャン継続！
  let nextRushTurns = Math.max(0, run.rushTurnsLeft - 1);
  let feverLooped = false;
  if (
    run.rushTurnsLeft === 1 &&
    nextRushTurns === 0 &&
    save.activeKeystoneId === 'ks_fever_loop' &&
    Math.random() < 0.45
  ) {
    nextRushTurns = 1;
    feverLooped = true;
  }

  const nextTurn = run.turn + 1;
  const spunEnemy = spinEnemyActionSlot(
    run.enemy.defId,
    nextTurn,
    enemyStrength,
    nextCharged,
    run.tier,
    run.abyssLevel
  );

  const nextEnemy: BattleEnemyState = {
    ...run.enemy,
    hp: enemyHp,
    block: enemyBlock,
    strength: enemyStrength,
    charged: nextCharged,
    intent: spunEnemy.intent,
  };

  const nextState: ActiveRunState = {
    ...run,
    hp,
    rushGauge: Math.min(99, run.rushGauge + rushBonus),
    turn: nextTurn,
    rushTurnsLeft: nextRushTurns,
    lastEnemySlot: spunEnemy.slot,
    hand: [],
    discardPile: discarded,
    enemy: nextEnemy,
  };

  const started = startPlayerTurn(nextState, save, carriedBlock);
  const extraNotices: string[] = [];
  if (perfectBreak) {
    extraNotices.push(
      mirrorDamage > 0
        ? `🛡️PERFECT BREAK!(覚醒+25% ＆ 鏡盾${mirrorDamage}反射!)`
        : '🛡️PERFECT BREAK!(覚醒+25%)'
    );
  }
  if (feverLooped) {
    extraNotices.push('🎰確変継続!! RUSH延長！');
  }

  const finalRun =
    extraNotices.length > 0
      ? {
          ...started.run,
          perfectBreakTriggered: perfectBreak,
          lastActionLog: `${extraNotices.join(' ')} / ${started.run.lastActionLog}`,
        }
      : started.run;

  return {
    run: finalRun,
    rushTriggered: started.rushTriggered || feverLooped,
    playerDamaged,
    perfectBreak,
  };
}

export function chooseRewardAndShowRoutes(
  run: ActiveRunState,
  pickedCardId: string | null
): ActiveRunState {
  const nextDeck = pickedCardId
    ? [
        ...run.deck,
        {
          uid: `f${run.floor}_${Date.now()}_${pickedCardId}`,
          cardId: pickedCardId,
          upgraded: false,
        },
      ]
    : [...run.deck];
  const nextHp = pickedCardId ? run.hp : Math.min(run.maxHp, run.hp + 3);
  const nextFloor = run.floor + 1;

  return {
    ...run,
    hp: nextHp,
    deck: nextDeck,
    phase: 'route',
    rewardOptions: [],
    routeOptions: buildRouteOptions(nextFloor, run.maxFloors),
  };
}

export function enterRouteNode(
  run: ActiveRunState,
  save: SaveData,
  nodeType: RouteNodeType
): { run: ActiveRunState; rushTriggered: boolean } {
  const nextFloor = run.floor + 1;
  const dungeon = DUNGEONS.find((d) => d.tier === run.tier) ?? DUNGEONS[0];

  if (nodeType === 'campfire') {
    return {
      rushTriggered: false,
      run: {
        ...run,
        floor: nextFloor,
        phase: 'campfire',
        routeOptions: [],
        lastActionLog: `${nextFloor}F：星霊の焚き火に到着した。`,
      },
    };
  }

  if (nodeType === 'altar') {
    const eventId = rollRandomAltarEventId();
    const ev = ALTAR_EVENTS[eventId] ?? ALTAR_EVENTS.blood_altar;
    return {
      rushTriggered: false,
      run: {
        ...run,
        floor: nextFloor,
        currentAltarEventId: ev.id,
        phase: 'altar',
        routeOptions: [],
        lastActionLog: `${nextFloor}F：「${ev.title}」に遭遇した！`,
      },
    };
  }

  let enemyPool = nextFloor <= 3 ? dungeon.earlyEnemies : dungeon.lateEnemies;
  if (nodeType === 'elite') enemyPool = dungeon.elites;
  const nextEnemyId =
    nodeType === 'boss' || nextFloor >= run.maxFloors
      ? dungeon.bossId
      : enemyPool[Math.floor(Math.random() * enemyPool.length)];

  const created = createBattleEnemy(
    nextEnemyId,
    run.tier,
    run.abyssLevel,
    nextFloor,
    run.maxFloors
  );

  const battleRun: ActiveRunState = {
    ...run,
    floor: nextFloor,
    block: 0,
    turn: 1,
    revengeReady: false,
    goldenEchoActive: false,
    cardsPlayedThisTurn: 0,
    lastPlayerSlot: null,
    lastEnemySlot: created.enemySlot,
    drawPile: shuffle(run.deck),
    hand: [],
    discardPile: [],
    enemy: created.enemy,
    phase: 'player',
    rewardOptions: [],
    routeOptions: [],
  };

  return startPlayerTurn(battleRun, save);
}

export type CampfireAction =
  | { kind: 'rest' }
  | { kind: 'upgrade'; cardUid: string }
  | { kind: 'remove'; cardUid: string };

export function resolveCampfireAction(
  run: ActiveRunState,
  action: CampfireAction
): ActiveRunState {
  let nextHp = run.hp;
  let nextDeck = [...run.deck];
  let log = '';

  if (action.kind === 'rest') {
    const healAmt = Math.max(8, Math.round(run.maxHp * 0.35));
    nextHp = Math.min(run.maxHp, run.hp + healAmt);
    log = `🔥 焚き火で休息し、HPが ${healAmt} 回復した！`;
  } else if (action.kind === 'upgrade') {
    nextDeck = nextDeck.map((c) =>
      c.uid === action.cardUid ? { ...c, upgraded: true } : c
    );
    log = '🔨 カードを鍛錬（+）して威力を高めた！';
  } else if (action.kind === 'remove' && nextDeck.length > 5) {
    nextDeck = nextDeck.filter((c) => c.uid !== action.cardUid);
    log = '🗑️ 不要なカードを削除し、デッキを圧縮した！';
  }

  const nextFloor = run.floor + 1;
  return {
    ...run,
    hp: nextHp,
    deck: nextDeck,
    phase: 'route',
    routeOptions: buildRouteOptions(nextFloor, run.maxFloors),
    lastActionLog: log,
  };
}

export function resolveAltarChoice(
  run: ActiveRunState,
  choiceId: string
): ActiveRunState {
  let nextHp = run.hp;
  let nextAtkBonus = run.runAtkBonus;
  let nextGold = run.earnedGold;
  let nextStones = run.earnedStones;
  let nextSouls = run.earnedSouls;
  let nextRush = run.rushGauge;
  let nextDeck = [...run.deck];
  const nextCaptured = [...run.capturedMonsters];
  let log = '';

  switch (choiceId) {
    case 'blood_power': {
      const cost = Math.max(6, Math.round(run.hp * 0.25));
      nextHp = Math.max(1, run.hp - cost);
      nextAtkBonus += 2;
      log = `🩸 HP${cost}を捧げ、この冒険中の攻撃威力が+2上昇！`;
      break;
    }
    case 'forbidden_tome': {
      nextHp = Math.max(1, run.hp - 8);
      const rareId =
        RARE_REWARD_POOL[Math.floor(Math.random() * RARE_REWARD_POOL.length)];
      nextDeck.push({
        uid: `altar_${run.floor}_${Date.now()}`,
        cardId: rareId,
        upgraded: false,
      });
      log = '📖 HP8を代償にレアカードを獲得した！';
      break;
    }
    case 'adopt_spirit': {
      nextHp = Math.max(1, run.hp - 5);
      const wild = createWildMonsterInstance(run.tier, false);
      if (nextCaptured.length < 4) {
        nextCaptured.push(wild);
      }
      log = `🥚 迷子の星霊「${wild.nickname}」が仲間に加わった！`;
      break;
    }
    case 'play_together': {
      nextRush = Math.min(99, run.rushGauge + 50);
      nextHp = Math.min(run.maxHp, run.hp + 6);
      log = '⚡ 星霊と遊んで覚醒ゲージ+50% ＆ HP+6回復！';
      break;
    }
    case 'rest_quietly': {
      const heal = Math.max(6, Math.round(run.maxHp * 0.25));
      nextHp = Math.min(run.maxHp, run.hp + heal);
      log = `💚 穏やかに休み、HPが${heal}回復した。`;
      break;
    }
    case 'casino_high': {
      if (Math.random() < 0.7) {
        nextGold += 90;
        const rareId =
          RARE_REWARD_POOL[Math.floor(Math.random() * RARE_REWARD_POOL.length)];
        nextDeck.push({
          uid: `casino_${run.floor}_${Date.now()}`,
          cardId: rareId,
          upgraded: false,
        });
        log = '🎰 大当たり！！ +90G ＆ レアカードを獲得！';
      } else {
        nextHp = Math.max(1, run.hp - 7);
        log = '⚡ ハズレ…電撃トラップでHP-7！';
      }
      break;
    }
    case 'casino_safe': {
      nextGold += 40;
      const cid =
        REWARD_CARD_POOL[Math.floor(Math.random() * REWARD_CARD_POOL.length)];
      nextDeck.push({
        uid: `casino_s_${run.floor}_${Date.now()}`,
        cardId: cid,
        upgraded: false,
      });
      log = '🪙 堅実に +40G ＆ カード1枚を獲得！';
      break;
    }
    case 'casino_skip': {
      const heal = Math.max(5, Math.round(run.maxHp * 0.2));
      nextHp = Math.min(run.maxHp, run.hp + heal);
      nextRush = Math.min(99, run.rushGauge + 20);
      log = `✨ 瞑想してHP+${heal} ＆ 覚醒+20%！`;
      break;
    }
    case 'smith_double_upgrade': {
      const candidates = shuffle(nextDeck.filter((c) => !c.upgraded)).slice(0, 2);
      const targetSet = new Set(candidates.map((c) => c.uid));
      nextDeck = nextDeck.map((c) =>
        targetSet.has(c.uid) ? { ...c, upgraded: true } : c
      );
      log = `🔨 鍛冶師がカードを${targetSet.size}枚まとめて「＋」に鍛え上げた！`;
      break;
    }
    case 'smith_trim_basic': {
      const idx = nextDeck.findIndex(
        (c) => !c.upgraded && (c.cardId === 'strike' || c.cardId === 'defend')
      );
      if (idx >= 0 && nextDeck.length > 5) {
        nextDeck = nextDeck.filter((_, i) => i !== idx);
        log = '🗑️ 基本カードを1枚削除し、デッキを圧縮した！';
      } else {
        log = '🗑️ 削除できる未強化の基本カードがなかった。';
      }
      break;
    }
    case 'smith_soup': {
      const heal = Math.max(8, Math.round(run.maxHp * 0.3));
      nextHp = Math.min(run.maxHp, run.hp + heal);
      log = `🍲 特製スープでHPが${heal}回復した！`;
      break;
    }
    case 'spring_stone': {
      nextHp = Math.max(1, run.hp - 10);
      nextStones += 1;
      log = '💎 冷水に耐え、進化の聖石 +1個を獲得！';
      break;
    }
    case 'spring_souls': {
      nextHp = Math.max(1, run.hp - 8);
      nextSouls += 16;
      log = '🟣 星脈から魔導ソウル +16を獲得！';
      break;
    }
    case 'spring_drink': {
      const heal = Math.max(10, Math.round(run.maxHp * 0.38));
      nextHp = Math.min(run.maxHp, run.hp + heal);
      log = `💧 清らかな霊水でHPが${heal}大回復した！`;
      break;
    }
    default: {
      const heal = Math.max(5, Math.round(run.maxHp * 0.2));
      nextHp = Math.min(run.maxHp, run.hp + heal);
      nextGold += 25;
      log = `✨ 星の祝福でHP+${heal} ＆ 25Gを獲得！`;
      break;
    }
  }

  const nextFloor = run.floor + 1;
  return {
    ...run,
    hp: nextHp,
    rushGauge: nextRush,
    runAtkBonus: nextAtkBonus,
    earnedGold: nextGold,
    earnedStones: nextStones,
    earnedSouls: nextSouls,
    capturedMonsters: nextCaptured,
    deck: nextDeck,
    phase: 'route',
    routeOptions: buildRouteOptions(nextFloor, run.maxFloors),
    lastActionLog: log,
  };
}

/** 冒険終了時に獲得報酬・捕獲モンスター・合体警報・パッシブ閃き・殿堂入りを拠点データへ反映 */
export function finalizeRunToSave(save: SaveData, run: ActiveRunState): {
  save: SaveData;
  leveledUp: number;
  hallOfFameAdded: HallOfFameEntry | null;
} {
  const expRes = grantPartnerExp(save.partner, run.earnedExp);
  const isWin = run.phase === 'victory';

  const discoveredCards = new Set(save.records.discoveredCardIds);
  for (const c of run.deck) {
    discoveredCards.add(c.cardId);
  }

  // 持ち帰った野生星霊を控えストックに追加（上限8体まで）
  const roomLeft = Math.max(0, MAX_STOCK_MONSTERS - save.stockMonsters.length);
  const addedWild = run.capturedMonsters.slice(0, roomLeft);
  const nextStock = [...save.stockMonsters, ...addedWild];

  const discoveredSpecies = new Set(save.records.discoveredSpeciesIds);
  const discoveredPassives = new Set(save.records.discoveredPassiveIds);
  for (const w of addedWild) {
    discoveredSpecies.add(w.speciesId);
    for (const pid of w.passiveIds) discoveredPassives.add(pid);
  }

  // レベルアップで3の倍数を踏んでいればパッシブ閃き3択を生成
  const nextPendingChoices = expRes.triggeredInspiration
    ? rollInspirationChoices(expRes.updated.passiveIds) ?? save.pendingSkillChoices
    : save.pendingSkillChoices;

  const clearedTiers = new Set(save.records.clearedTiers);
  const ach = new Set(save.records.achievements);
  let isMaster = save.records.isMasterAchieved;
  let maxAbyss = save.records.maxAbyssCleared;
  let hallOfFameAdded: HallOfFameEntry | null = null;
  const nextHall = [...save.records.hallOfFame];

  if (isWin) {
    clearedTiers.add(run.tier);
    if (run.tier === 1) ach.add('badge_forest');
    if (run.tier === 2) ach.add('badge_ocean');
    if (run.tier === 3) {
      ach.add('master_crown');
      isMaster = true;
      hallOfFameAdded = {
        achievedAt: new Date().toLocaleDateString('ja-JP'),
        title: '👑 星詠みマスター（殿堂入り）',
        speciesId: expRes.updated.speciesId,
        nickname: expRes.updated.nickname,
        level: expRes.updated.level,
        generation: expRes.updated.generation,
        grade: expRes.updated.grade,
        variant: expRes.updated.variant,
        passiveIds: expRes.updated.passiveIds,
        tier: 3,
        abyssLevel: 0,
      };
      nextHall.unshift(hallOfFameAdded);
    }
    if (run.tier === 4) {
      ach.add('abyss_conqueror');
      maxAbyss = Math.max(maxAbyss, run.abyssLevel + 1);
      hallOfFameAdded = {
        achievedAt: new Date().toLocaleDateString('ja-JP'),
        title: `🌌 虚無の星界 制覇（深淵 Lv.${run.abyssLevel}）`,
        speciesId: expRes.updated.speciesId,
        nickname: expRes.updated.nickname,
        level: expRes.updated.level,
        generation: expRes.updated.generation,
        grade: expRes.updated.grade,
        variant: expRes.updated.variant,
        passiveIds: expRes.updated.passiveIds,
        tier: 4,
        abyssLevel: run.abyssLevel,
      };
      nextHall.unshift(hallOfFameAdded);
    }
  }

  const nextSave = syncCollectionAchievements({
    ...save,
    gold: save.gold + run.earnedGold,
    stones: save.stones + run.earnedStones,
    souls: save.souls + run.earnedSouls,
    stockMonsters: nextStock,
    fusionAlarm: Boolean(save.fusionAlarm || run.triggeredAlarmInRun),
    pendingSkillChoices: nextPendingChoices,
    selectedAbyssLevel:
      isWin && run.tier === 4
        ? Math.max(save.selectedAbyssLevel, run.abyssLevel + 1)
        : save.selectedAbyssLevel,
    partner: expRes.updated,
    activeRun: null,
    records: {
      ...save.records,
      totalRuns: save.records.totalRuns + 1,
      totalWins: save.records.totalWins + (isWin ? 1 : 0),
      totalBattlesWon:
        save.records.totalBattlesWon + (isWin ? run.maxFloors : Math.max(0, run.floor - 1)),
      maxFloorReached: Math.max(save.records.maxFloorReached, run.floor),
      clearedTiers: Array.from(clearedTiers),
      isMasterAchieved: isMaster,
      maxAbyssCleared: maxAbyss,
      discoveredSpeciesIds: Array.from(discoveredSpecies),
      discoveredPassiveIds: Array.from(discoveredPassives),
      discoveredCardIds: Array.from(discoveredCards),
      achievements: Array.from(ach),
      hallOfFame: nextHall.slice(0, 15),
    },
  });

  return {
    leveledUp: expRes.leveledUp,
    save: nextSave,
    hallOfFameAdded,
  };
}
