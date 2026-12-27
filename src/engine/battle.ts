import { COMPANION_MAP } from './data/companions.ts';
import { COPY_ABILITY_MAP, isAbilityAwakened } from './data/copyAbilities.ts';
import { HALBERD_INFO } from './data/relics.ts';
import type { Rng } from './rng.ts';
import { computePlayerStats } from './stats.ts';
import type {
  BattleDiagnostics,
  BattleEvent,
  BattleResult,
  BossDefinition,
  BossPattern,
  CopyAbilityId,
  EnemyAiKind,
  EnemyIdleAnim,
  EnemyIntent,
  GameState,
  StatusEffectId,
} from './types.ts';

export type BattleEnemyInput = {
  bossId: BossDefinition['id'] | null;
  enemyId?: string;
  enemyTitle?: string;
  name: string;
  spriteKey: string;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  statusSkill?: StatusEffectId;
  statusChance?: number;
  armorPen?: number;
  hasBarrier?: boolean;
  barrierTurns?: number;
  phase2Threshold?: number;
  phase2AtkMult?: number;
  phase2Name?: string;
  isTrueBoss?: boolean;
  signatureMove?: string;
  hintTag?: BossDefinition['gimmick']['hintTag'];
  bossPattern?: BossPattern;
  weaknessAbility?: CopyAbilityId;
  evasion?: number;
  chargeText?: string;
  ultimateMove?: string;
  isMiniBoss?: boolean;
  isRareEnemy?: boolean;
  idleAnim?: EnemyIdleAnim;
  aiKind?: EnemyAiKind;
  fixedDamageTaken?: number;
  enrageThreshold?: number;
  chargeMoveName?: string;
};

type ChargedAction =
  | { kind: 'ultimate'; name: string; mult: number; penBonus: number; status?: StatusEffectId; statusChance?: number; hits?: number }
  | { kind: 'black_hole'; name: string; hpPct: number; status?: StatusEffectId; statusChance?: number };

const STATUS_NAME_JA: Record<StatusEffectId, string> = {
  burn: '炎上',
  freeze: '凍結',
  shock: '感電',
  stun: 'スタン',
  curse: '呪い',
};

function calcDamage(
  rawAtk: number,
  targetDef: number,
  armorPen: number,
  mult: number,
  rng: Rng,
): number {
  const effectiveDef = Math.max(0, targetDef * (1 - Math.min(0.85, Math.max(0, armorPen))));
  const reduction = effectiveDef / (effectiveDef + 140 + rawAtk * 0.22);
  const variance = rng.rangeFloat(0.92, 1.08);
  return Math.max(1, Math.round(rawAtk * mult * (1 - reduction) * variance));
}

function buildDefeatHints(
  enemy: BattleEnemyInput,
  diag: Omit<BattleDiagnostics, 'hints'>,
  state: GameState,
): string[] {
  const hints: string[] = [];
  const stats = computePlayerStats(state);

  if (enemy.weaknessAbility && state.equippedAbility !== enemy.weaknessAbility) {
    const abName = COPY_ABILITY_MAP[enemy.weaknessAbility]?.name ?? enemy.weaknessAbility;
    hints.push(`弱点属性を活用：「${abName}」を装備すると1.45倍の大ダメージを与えられます！`);
  }
  if ((diag.blackHoleHits ?? 0) > 0) {
    hints.push('ブラックホールの割合ダメージを受けました：最大HP強化・毎T回復・開幕無敵「むてきキャンディー」で耐えましょう。');
  }
  if ((diag.dodgedHits ?? 0) >= 2) {
    hints.push('攻撃が回避されました：高威力スキル・戦艦ハルバード援護・連続行動「ドラグーン」は回避されにくく有効です。');
  }
  if ((diag.buffStrippedCount ?? 0) > 0) {
    hints.push('すいこみで強化バフを解除されました：素のステータス（武器強化・転生強化・お供パッシブ）を伸ばしましょう。');
  }
  if ((diag.summonDamageTaken ?? 0) > 0) {
    hints.push('召喚されたワドルドゥの援護を受けました：感電耐性を上げて素早く取り巻きを撃破しましょう。');
  }
  if (diag.scarfyExploded) {
    hints.push('スカーフィが凶暴化して自爆しました：HP30%を切ったらスキルで一気に倒し切るか、HP・防御を上げましょう。');
  }
  if ((diag.statusInflicted.freeze ?? 0) > 0 || enemy.hintTag === 'freeze') {
    hints.push('凍結対策が必要：コピー能力「アイス」「ミラー」「ストーン」や、お供「リック＆カイン＆クー」、異常耐性OP装備を試しましょう。');
  }
  if ((diag.statusInflicted.burn ?? 0) > 0 || enemy.hintTag === 'burn') {
    hints.push('炎上・継続ダメージが痛い：遺物「元気ドリンク」や能力「コック」、毎T回復OPで耐久力を補いましょう。');
  }
  if ((diag.statusInflicted.shock ?? 0) > 0 || enemy.hintTag === 'shock') {
    hints.push('感電による行動遅延を受けました：速度UP装備・お供「メタナイト」や「ドラグーン」、異常耐性を高めましょう。');
  }
  if ((diag.statusInflicted.curse ?? 0) > 0 || enemy.hintTag === 'curse') {
    hints.push('呪いで回復と火力が低下しました：状態異常耐性を上げるか、開幕3T無敵の「むてきキャンディー」で短期決戦を狙いましょう。');
  }
  if ((diag.statusInflicted.stun ?? 0) > 0 || enemy.hintTag === 'stun') {
    hints.push('スタンで手数が削られました：お供「リック＆カイン＆クー」や「むてきキャンディー」の無効化が効果的です。');
  }
  if (diag.armorPenHits > 0 || enemy.hintTag === 'armor_pen') {
    hints.push('防御貫通の重い一撃を受けました：防御だけでなく最大HP・お供「デデデ大王」・復活遺物「マキシムトマト」を用意しましょう。');
  }
  if (diag.barrierTurnsHit > 0 || enemy.hintTag === 'barrier') {
    hints.push('異空間バリアでダメージが軽減されました：遺物「ハイドラ」「マスタークラウン」や高貫通能力（ウルトラソード等）で突破しましょう。');
  }
  if (diag.timedOut) {
    hints.unshift('時間切れ（火力不足）：制限時間60秒以内に削り切れませんでした！武器の強化（+値）・攻撃/会心/速度OP・高火力能力（ハンマー／クラッシュ／ウルトラソード）・火力系お供（カービィ／メタナイト／マホロア）を見直しましょう。');
  } else if (diag.damageRatio < 0.65) {
    hints.push('火力不足で削り切れませんでした：武器の強化（+値）・攻撃/会心OPリロール・コピー能力のLv強化や転生を進めましょう。');
  }
  if (enemy.isTrueBoss && !state.equipped.relics.includes('star_rod')) {
    hints.push('裏ボス特攻が未装備：遺物「スターロッド」を装備すると裏ボスへのダメージが大幅に上昇します！');
  }
  if (!diag.revivedUsed && !stats.reviveFull && state.relicsOwned.includes('maxim_tomato')) {
    hints.push('所持中の「マキシムトマト」を遺物枠に装備すれば、倒れても1度だけ全回復で復活できます。');
  }
  if (hints.length === 0) {
    hints.push('あと少しで勝利！装備を+1〜+2強化するか、お供・コピー能力の相性を調整して再挑戦しましょう。');
  }
  if (diag.turnsSurvived <= 6 && hints.length < 3) {
    hints.push('序盤で大きく削られています：防具の更新・最大HP強化・転生による「星の生命力」強化がおすすめです。');
  }
  return hints.slice(0, 3);
}

export function simulateBattle(
  state: GameState,
  enemy: BattleEnemyInput,
  rng: Rng,
  options?: {
    startingPlayerHp?: number;
    maxTurns?: number;
    recordEvents?: boolean;
  },
): BattleResult {
  const stats = computePlayerStats(state);
  const recordEvents = options?.recordEvents ?? true;
  const maxTurns = options?.maxTurns ?? (enemy.bossId ? 65 : 28);
  const resolvedEnemyId = enemy.enemyId ?? enemy.bossId ?? enemy.spriteKey;
  const aiKind: EnemyAiKind =
    enemy.aiKind ??
    (enemy.fixedDamageTaken === 1
      ? 'gordo'
      : resolvedEnemyId === 'scarfy'
        ? 'scarfy'
        : enemy.isMiniBoss
          ? 'mini_boss'
          : 'normal');
  const pattern: BossPattern | null = enemy.bossPattern ?? null;
  const isGordo = enemy.fixedDamageTaken === 1 || aiKind === 'gordo';

  const playerMaxHp = stats.maxHp;
  let playerHp = Math.min(
    playerMaxHp,
    Math.max(1, options?.startingPlayerHp ?? playerMaxHp),
  );
  let enemyHp = Math.max(1, Math.round(enemy.hp));
  const enemyMaxHp = enemyHp;

  const abDef = COPY_ABILITY_MAP[state.equippedAbility];
  const abState = state.abilities[state.equippedAbility];
  const abLv = Math.max(1, abState?.level ?? 1);
  const awakened = isAbilityAwakened(abDef.id, abLv);
  const skillName = awakened && abDef.awakenedSkillName ? abDef.awakenedSkillName : abDef.skillName;
  const skillBaseMult =
    (awakened && abDef.awakenedSkillMult ? abDef.awakenedSkillMult : abDef.skillMult) *
    (1 + (abLv - 1) * 0.045) *
    stats.skillPower *
    (stats.copyPowerMult > 1 ? 1.18 : 1);

  const companions = state.equippedCompanions
    .slice(0, 2)
    .map((id) => COMPANION_MAP[id])
    .filter((c) => Boolean(c));

  let playerGauge = 0;
  let enemyGauge = 0;
  let turn = 0;
  let playerTurnCount = 0;
  let enemyTurnCount = 0;
  let phase2Triggered = false;
  const dynamicState: {
    enemyVariant: 'normal' | 'enraged';
    playerStatus: { id: StatusEffectId; turns: number } | null;
  } = {
    enemyVariant: 'normal',
    playerStatus: null,
  };
  let enemyAtk = enemy.atk;
  let invincibleTurns = stats.invincibleTurns;
  let reviveAvailable = stats.reviveFull;
  let barrierTurns = enemy.hasBarrier ? (enemy.barrierTurns ?? 2) : 0;
  let critBuffTurns = 0;
  let playerAtkBuffPct = 0;
  let courtesyUsed = false;
  let chargedAction: ChargedAction | null = null;
  let miniBossCharged = false;
  let summonHp = 0;
  let summonMaxHp = 0;
  const summonName = 'ワドルドゥ';
  let weaknessAnnounced = false;
  let weaknessUsed = false;

  let enemyStatus: { id: StatusEffectId; turns: number } | null = null;

  let damageDealt = 0;
  let damageTaken = 0;
  let armorPenHits = 0;
  let barrierTurnsHit = 0;
  let revivedUsed = false;
  let blackHoleHits = 0;
  let dodgedHits = 0;
  let buffStrippedCount = 0;
  let summonDamageTaken = 0;
  let scarfyExploded = false;
  const timeLimitSec = enemy.bossId ? 60 : undefined;
  let elapsedSec = 0;
  let timedOutByClock = false;
  const statusInflicted: Partial<Record<StatusEffectId, number>> = {};
  const events: BattleEvent[] = [];

  const getNextIntent = (): EnemyIntent => {
    if (enemyHp <= 0) {
      return { kind: 'attack', icon: '✨', label: '戦闘終了', detail: '', danger: 'normal' };
    }
    if (isGordo) {
      return { kind: 'attack', icon: '🛡️', label: '鉄壁トゲ', detail: '被ダメ常に1固定', danger: 'normal' };
    }
    if (aiKind === 'scarfy') {
      if (dynamicState.enemyVariant === 'enraged') {
        return { kind: 'self_destruct', icon: '💥', label: '凶暴自爆', detail: '次ターン大ダメージ自爆！', danger: 'critical' };
      }
      return { kind: 'attack', icon: '⚔️', label: '体当たり', detail: 'HP30%以下で凶暴化', danger: 'normal' };
    }
    if (aiKind === 'mini_boss' && !enemy.bossId) {
      if (miniBossCharged) {
        return { kind: 'ultimate', icon: '🔥', label: enemy.chargeMoveName ?? '強打撃', detail: '溜め強攻撃！', danger: 'critical' };
      }
      if ((enemyTurnCount + 1) % 3 === 2) {
        return { kind: 'charge', icon: '⚠️', label: '溜め予兆', detail: `次ターン「${enemy.chargeMoveName ?? '強攻撃'}」`, danger: 'warn' };
      }
      return { kind: 'attack', icon: '⚔️', label: '通常攻撃', detail: '中ボス警戒', danger: 'normal' };
    }
    if (enemy.bossId) {
      const nextTurn = enemyTurnCount + 1;
      const ultLabel = enemy.ultimateMove ?? enemy.signatureMove ?? '強攻撃';
      if (chargedAction) {
        if (chargedAction.kind === 'black_hole') {
          return {
            kind: 'black_hole',
            icon: '🌀',
            label: chargedAction.name,
            detail: `最大HP${Math.round(chargedAction.hpPct * 100)}%割合ダメ！`,
            danger: 'critical',
          };
        }
        return {
          kind: 'ultimate',
          icon: '💥',
          label: chargedAction.name,
          detail: chargedAction.hits && chargedAction.hits > 1 ? `${chargedAction.hits}連大技！` : '大技・要注意！',
          danger: 'critical',
        };
      }
      if (pattern === 'meta_knight' && !courtesyUsed && nextTurn === 1) {
        return { kind: 'courtesy', icon: '⚔️', label: '騎士の礼儀', detail: '開幕ATK+25%バフ付与', danger: 'normal' };
      }
      if (pattern === 'kracko' && (nextTurn === 2 || (phase2Triggered && summonHp <= 0 && nextTurn % 4 === 0))) {
        return { kind: 'summon', icon: '👁️', label: 'ワドルドゥ召喚', detail: '仲間を呼んで援護ビーム', danger: 'warn' };
      }
      if ((pattern === 'dedede' || pattern === 'masked_dedede') && nextTurn % 4 === 2) {
        return { kind: 'buff_strip', icon: '🌪️', label: 'すいこみ', detail: '強化バフを解除！', danger: 'warn' };
      }
      if (pattern === 'marx' || pattern === 'magolor' || pattern === 'marx_soul') {
        if (nextTurn % 4 === 2) {
          return { kind: 'charge', icon: '🌀', label: 'BH予兆', detail: '次ターン・ブラックホール', danger: 'warn' };
        }
        if (nextTurn % 4 === 0) {
          return { kind: 'charge', icon: '⚡', label: 'レーザー予兆', detail: `次ターン「${ultLabel}」`, danger: 'warn' };
        }
        return { kind: 'attack', icon: '❄️', label: '魔力弾', detail: '凍結・状態異常に注意', danger: 'normal' };
      }
      if (nextTurn % 3 === 2) {
        return { kind: 'charge', icon: '⚠️', label: '大技予兆', detail: `次ターン「${ultLabel}」`, danger: 'warn' };
      }
      if (pattern === 'meta_knight' || pattern === 'galacta_knight') {
        const effEvade = Math.round(((enemy.evasion ?? 0.2) + (phase2Triggered ? 0.05 : 0)) * 100);
        return { kind: 'evade_stance', icon: '💨', label: '見切り斬撃', detail: `回避率${effEvade}%`, danger: 'normal' };
      }
      if (pattern === 'whispy') {
        const hits = phase2Triggered ? 4 : 3;
        return { kind: 'attack', icon: '🍎', label: `りんご${hits}連`, detail: '多段落下ダメージ', danger: 'normal' };
      }
      return {
        kind: 'attack',
        icon: '⚔️',
        label: phase2Triggered ? '強化攻撃' : '通常攻撃',
        detail: phase2Triggered ? '第2形態・攻撃UP' : '行動に警戒',
        danger: 'normal',
      };
    }
    return { kind: 'attack', icon: '⚔️', label: '通常攻撃', detail: '', danger: 'normal' };
  };

  const pushEvent = (
    evt: Omit<BattleEvent, 'turn' | 'playerHp' | 'playerMaxHp' | 'enemyHp' | 'enemyMaxHp'>,
  ): void => {
    if (!recordEvents) return;
    events.push({
      ...evt,
      turn,
      playerHp: Math.max(0, Math.round(playerHp)),
      playerMaxHp,
      enemyHp: Math.max(0, Math.round(enemyHp)),
      enemyMaxHp,
      nextEnemyIntent: evt.nextEnemyIntent ?? getNextIntent(),
      enemyPhase2: phase2Triggered,
      enemyVariant: dynamicState.enemyVariant,
      summonName: summonHp > 0 ? summonName : undefined,
      summonHp: summonHp > 0 ? Math.max(0, Math.round(summonHp)) : undefined,
      summonMaxHp: summonMaxHp > 0 && summonHp > 0 ? summonMaxHp : undefined,
      playerAtkBuffPct: playerAtkBuffPct > 0 ? playerAtkBuffPct : undefined,
      elapsedSec: Math.round(elapsedSec * 10) / 10,
      timeLimitSec,
    });
  };

  pushEvent({
    kind: 'start',
    actor: enemy.name,
    text: `${enemy.name} が現れた！${barrierTurns > 0 ? '（異空間バリア展開中）' : ''}`,
    isPlayerSide: false,
  });

  if (enemy.bossId) {
    pushEvent({
      kind: 'warning',
      actor: enemy.name,
      text: `WARNING!! ${enemy.enemyTitle ? `${enemy.enemyTitle} ` : ''}${enemy.name}`,
      isPlayerSide: false,
    });
  }

  const trueBossMult = enemy.isTrueBoss ? stats.trueBossDmg : 1.0;

  const checkPhase2AndScarfy = (): void => {
    if (enemyHp <= 0) return;
    if (
      aiKind === 'scarfy' &&
      dynamicState.enemyVariant === 'normal' &&
      enemyHp / enemyMaxHp <= (enemy.enrageThreshold ?? 0.3)
    ) {
      dynamicState.enemyVariant = 'enraged';
      pushEvent({
        kind: 'transform',
        actor: enemy.name,
        text: `${enemy.name}の顔が凶暴化した！次ターンに大爆発する！`,
        isPlayerSide: false,
      });
    }
    if (
      !phase2Triggered &&
      enemy.phase2Threshold &&
      enemyHp / enemyMaxHp <= enemy.phase2Threshold
    ) {
      phase2Triggered = true;
      enemyAtk = Math.round(enemyAtk * (enemy.phase2AtkMult ?? 1.25));
      if (pattern === 'magolor') {
        barrierTurns = Math.max(barrierTurns, 2);
      }
      pushEvent({
        kind: 'phase2',
        actor: enemy.name,
        text: `${enemy.name}が「${enemy.phase2Name ?? '本気モード'}」に突入！${pattern === 'magolor' ? '異空間バリア再展開＆' : ''}攻撃力UP！`,
        isPlayerSide: false,
      });
    }
  };

  const dealDamageToEnemy = (
    rawMult: number,
    ignoreDefBonus: number,
    kind: BattleEvent['kind'],
    actor: string,
    label: string,
    canCrit = true,
    evadeScale = 1,
  ): void => {
    if (enemyHp <= 0) return;

    // Evasion check (Meta Knight / Galacta Knight)
    const baseEvasion = (enemy.evasion ?? 0) + (phase2Triggered && (enemy.evasion ?? 0) > 0 ? 0.05 : 0);
    if (!isGordo && baseEvasion > 0 && evadeScale > 0 && rng.chance(baseEvasion * evadeScale)) {
      dodgedHits += 1;
      pushEvent({
        kind: 'dodge',
        actor: enemy.name,
        text: `${enemy.name}は素早く身をかわした！（MISS）`,
        isDodged: true,
        isPlayerSide: false,
      });
      return;
    }

    if (isGordo) {
      if (summonHp > 0) {
        summonHp = 0;
      }
      enemyHp = Math.max(0, enemyHp - 1);
      damageDealt += 1;
      pushEvent({
        kind,
        actor,
        text: `${label}！ 1 ダメージ（硬い！）`,
        damage: 1,
        isCrit: false,
        isFixedOne: true,
        isPlayerSide: true,
      });
      return;
    }

    const critChance = Math.min(0.95, stats.critRate + (critBuffTurns > 0 ? 0.12 : 0));
    const isCrit = canCrit && rng.chance(critChance);
    const critMult = isCrit ? stats.critDmg : 1;
    const curseMult = dynamicState.playerStatus?.id === 'curse' ? 0.8 : 1;
    const atkBuffMult = 1 + playerAtkBuffPct / 100;
    const isWeakness = Boolean(enemy.weaknessAbility && state.equippedAbility === enemy.weaknessAbility);
    const weaknessMult = isWeakness ? 1.45 : 1;

    if (isWeakness && !weaknessAnnounced) {
      weaknessAnnounced = true;
      weaknessUsed = true;
      pushEvent({
        kind: 'weakness',
        actor: abDef.name,
        text: `弱点ヒット！${enemy.name}は「${abDef.name}」に弱い！（1.45倍）`,
        isWeakness: true,
        isPlayerSide: true,
      });
    }

    let dmg = calcDamage(
      stats.atk,
      enemy.def,
      stats.armorPen + ignoreDefBonus,
      rawMult * critMult * trueBossMult * curseMult * atkBuffMult * weaknessMult,
      rng,
    );

    if (barrierTurns > 0) {
      if (stats.barrierBreaker) {
        barrierTurns = 0;
        pushEvent({
          kind: 'barrier_break',
          actor,
          text: `${actor}の力で異空間バリアを粉砕した！`,
          isPlayerSide: true,
        });
      } else {
        dmg = Math.max(1, Math.round(dmg * 0.52));
        barrierTurnsHit += 1;
      }
    }

    // If Kracko's Waddle Doo minion is alive, redirect partial hit / damage to minion first!
    if (summonHp > 0) {
      const hitSummon = Math.max(1, Math.round(dmg * (kind === 'player_skill' || kind === 'halberd_cannon' ? 0.65 : 1)));
      summonHp = Math.max(0, summonHp - hitSummon);
      if (kind === 'player_skill' || kind === 'halberd_cannon') {
        enemyHp = Math.max(0, enemyHp - dmg);
        damageDealt += dmg;
        pushEvent({
          kind,
          actor,
          text: `${label}で ${dmg} ダメージ${isWeakness ? '【弱点】' : ''}${isCrit ? '！（会心）' : ''}${summonHp <= 0 ? `（${summonName}撃破！）` : ''}`,
          damage: dmg,
          isCrit,
          isWeakness,
          isPlayerSide: true,
        });
      } else {
        const splash = Math.max(1, Math.round(dmg * 0.4));
        enemyHp = Math.max(0, enemyHp - splash);
        damageDealt += splash;
        pushEvent({
          kind,
          actor,
          text: summonHp <= 0
            ? `${label}で${summonName}を撃破！（本体に${splash}ダメージ）`
            : `${label}が${summonName}に ${hitSummon} ダメージ！（本体に${splash}）`,
          damage: hitSummon,
          isCrit,
          isWeakness,
          isPlayerSide: true,
        });
      }
      checkPhase2AndScarfy();
      return;
    }

    enemyHp = Math.max(0, enemyHp - dmg);
    damageDealt += dmg;

    pushEvent({
      kind,
      actor,
      text: `${label}で ${dmg} ダメージ${isWeakness ? '【弱点】' : ''}${isCrit ? '！（会心）' : ''}`,
      damage: dmg,
      isCrit,
      isWeakness,
      isPlayerSide: true,
    });

    checkPhase2AndScarfy();
  };

  const applyDamageToPlayer = (
    rawDmg: number,
    kind: BattleEvent['kind'],
    text: string,
    isCrit: boolean,
    opts?: { status?: StatusEffectId; statusChance?: number; isBlackHole?: boolean; isArmorPen?: boolean },
  ): void => {
    if (invincibleTurns > 0) {
      pushEvent({
        kind: 'resist',
        actor: 'むてきキャンディー',
        text: `攻撃を無敵バリアで完全に無効化した！（残${invincibleTurns}T）`,
        isPlayerSide: true,
      });
      return;
    }
    const finalDmg = Math.max(1, Math.round(rawDmg));
    if (opts?.isBlackHole) blackHoleHits += 1;
    if (opts?.isArmorPen) armorPenHits += 1;
    playerHp = Math.max(0, playerHp - finalDmg);
    damageTaken += finalDmg;
    pushEvent({
      kind,
      actor: enemy.name,
      text,
      damage: finalDmg,
      isCrit,
      status: opts?.status,
      isPlayerSide: false,
    });

    if (opts?.status && playerHp > 0 && rng.chance(opts.statusChance ?? 0.25)) {
      if (rng.chance(stats.statusResist)) {
        pushEvent({
          kind: 'resist',
          actor: '耐性',
          text: `${STATUS_NAME_JA[opts.status]}を防いだ！`,
          isPlayerSide: true,
        });
      } else {
        dynamicState.playerStatus = { id: opts.status, turns: 2 };
        statusInflicted[opts.status] = (statusInflicted[opts.status] ?? 0) + 1;
        pushEvent({
          kind: 'status',
          actor: '主人公',
          text: `${STATUS_NAME_JA[opts.status]}を受けてしまった！`,
          status: opts.status,
          isPlayerSide: false,
        });
      }
    }

    if (playerHp <= 0 && reviveAvailable) {
      reviveAvailable = false;
      revivedUsed = true;
      playerHp = playerMaxHp;
      dynamicState.playerStatus = null;
      pushEvent({
        kind: 'revive',
        actor: 'マキシムトマト',
        text: 'マキシムトマトが輝いた！HP全回復で奇跡の復活！',
        heal: playerMaxHp,
        isPlayerSide: true,
      });
    }
  };

  while (playerHp > 0 && enemyHp > 0 && turn < maxTurns) {
    const pSpdEff =
      stats.spd *
      (dynamicState.playerStatus?.id === 'shock' ? 0.72 : 1) *
      (dynamicState.playerStatus?.id === 'freeze' ? 0.65 : 1);
    const eSpdEff =
      enemy.spd *
      (enemyStatus?.id === 'shock' ? 0.74 : 1) *
      (enemyStatus?.id === 'freeze' ? 0.68 : 1);

    const pRate = Math.max(5, pSpdEff);
    const eRate = Math.max(5, eSpdEff);
    const dtP = Math.max(0, (100 - playerGauge) / pRate);
    const dtE = Math.max(0, (100 - enemyGauge) / eRate);
    const stepTicks = Math.min(dtP, dtE);
    playerGauge += pRate * stepTicks;
    enemyGauge += eRate * stepTicks;
    const bossRefSpd = Math.max(8, enemy.spd);
    elapsedSec += ((stepTicks * bossRefSpd) / 100) * 3.0;

    if (timeLimitSec !== undefined && elapsedSec >= timeLimitSec && enemyHp > 0) {
      elapsedSec = timeLimitSec;
      timedOutByClock = true;
      pushEvent({
        kind: 'time_up',
        actor: '制限時間',
        text: `TIME UP!! 制限時間${timeLimitSec}秒を超過した…！（残りHP ${Math.round((enemyHp / enemyMaxHp) * 100)}%）`,
        isPlayerSide: false,
      });
      break;
    }

    if (playerGauge >= enemyGauge) {
      playerGauge = Math.max(0, playerGauge - 100);
      turn += 1;
      playerTurnCount += 1;
      if (critBuffTurns > 0) critBuffTurns -= 1;

      if (stats.regenPct > 0 && playerHp < playerMaxHp) {
        const curseHealMult = dynamicState.playerStatus?.id === 'curse' ? 0.55 : 1;
        const heal = Math.max(1, Math.round(playerMaxHp * stats.regenPct * curseHealMult));
        playerHp = Math.min(playerMaxHp, playerHp + heal);
        pushEvent({
          kind: 'heal',
          actor: '再生',
          text: `体力が ${heal} 回復した`,
          heal,
          isPlayerSide: true,
        });
      }

      if (dynamicState.playerStatus) {
        if (dynamicState.playerStatus.id === 'burn') {
          const burnDmg = Math.max(1, Math.round(playerMaxHp * 0.055));
          if (invincibleTurns <= 0) {
            playerHp = Math.max(1, playerHp - burnDmg);
            damageTaken += burnDmg;
            pushEvent({
              kind: 'status',
              actor: '炎上',
              text: `炎上で ${burnDmg} のダメージ`,
              damage: burnDmg,
              status: 'burn',
              isPlayerSide: false,
            });
          }
        }
        if (dynamicState.playerStatus.id === 'stun' || (dynamicState.playerStatus.id === 'freeze' && rng.chance(0.45))) {
          pushEvent({
            kind: 'status',
            actor: '主人公',
            text: `${STATUS_NAME_JA[dynamicState.playerStatus.id]}で動けなかった！`,
            status: dynamicState.playerStatus.id,
            isPlayerSide: false,
          });
          dynamicState.playerStatus.turns -= 1;
          if (dynamicState.playerStatus.turns <= 0) dynamicState.playerStatus = null;
          if (invincibleTurns > 0) invincibleTurns -= 1;
          continue;
        }
        dynamicState.playerStatus.turns -= 1;
        if (dynamicState.playerStatus.turns <= 0) dynamicState.playerStatus = null;
      }

      const actions = rng.chance(stats.doubleActionChance) ? 2 : 1;
      for (let a = 0; a < actions; a++) {
        if (enemyHp <= 0) break;
        const useSkill = a === 0 && playerTurnCount % abDef.skillCooldown === 0;
        if (useSkill) {
          dealDamageToEnemy(
            skillBaseMult,
            abDef.skillDefenseIgnore ?? 0,
            'player_skill',
            abDef.name,
            `${skillName}`,
            true,
            0.45,
          );
          if (abDef.skillHealPct && playerHp < playerMaxHp) {
            const heal = Math.round(playerMaxHp * abDef.skillHealPct);
            playerHp = Math.min(playerMaxHp, playerHp + heal);
            pushEvent({
              kind: 'heal',
              actor: abDef.name,
              text: `${abDef.name}でHPが ${heal} 回復！`,
              heal,
              isPlayerSide: true,
            });
          }
          if (abDef.skillStatus && enemyHp > 0 && !isGordo && rng.chance(abDef.skillStatusChance ?? 0.35)) {
            enemyStatus = { id: abDef.skillStatus, turns: 2 };
            pushEvent({
              kind: 'status',
              actor: enemy.name,
              text: `${enemy.name}に${STATUS_NAME_JA[abDef.skillStatus]}を付与！`,
              status: abDef.skillStatus,
              isPlayerSide: true,
            });
          }
        } else {
          dealDamageToEnemy(
            1.0,
            0,
            'player_attack',
            '主人公',
            a === 1 ? 'ドラグーン追撃' : `${abDef.name}攻撃`,
            true,
            1.0,
          );
        }
      }

      for (const comp of companions) {
        if (enemyHp <= 0) break;
        if (playerTurnCount % comp.supportInterval === 0) {
          if (comp.supportCritBuff) {
            critBuffTurns = 2;
          }
          if (comp.supportDamageMult) {
            dealDamageToEnemy(
              comp.supportDamageMult,
              0.08,
              'companion_support',
              comp.shortName,
              `${comp.shortName}の${comp.supportSkillName}`,
              true,
              0.5,
            );
          }
          if (comp.supportHealPct && playerHp < playerMaxHp) {
            const heal = Math.round(playerMaxHp * comp.supportHealPct);
            playerHp = Math.min(playerMaxHp, playerHp + heal);
            pushEvent({
              kind: 'heal',
              actor: comp.shortName,
              text: `${comp.shortName}がHPを ${heal} 回復！`,
              heal,
              isPlayerSide: true,
            });
          }
          if (comp.supportStunChance && enemyHp > 0 && !isGordo && rng.chance(comp.supportStunChance)) {
            enemyStatus = { id: 'stun', turns: 1 };
            pushEvent({
              kind: 'status',
              actor: enemy.name,
              text: `${comp.shortName}の一撃で${enemy.name}がスタン！`,
              status: 'stun',
              isPlayerSide: true,
            });
          }
        }
      }

      if (stats.halberdActive && enemyHp > 0) {
        dealDamageToEnemy(
          HALBERD_INFO.cannonDamageRatio,
          0.3,
          'halberd_cannon',
          '戦艦ハルバード',
          '二連主砲・援護射撃',
          true,
          0.25,
        );
      }

      if (invincibleTurns > 0) invincibleTurns -= 1;
    } else {
      enemyGauge = Math.max(0, enemyGauge - 100);
      turn += 1;
      enemyTurnCount += 1;

      if (barrierTurns > 0) {
        barrierTurns -= 1;
      }

      if (enemyStatus) {
        if (enemyStatus.id === 'burn') {
          const burnDmg = isGordo ? 1 : Math.max(1, Math.round(enemyMaxHp * 0.035));
          enemyHp = Math.max(0, enemyHp - burnDmg);
          damageDealt += burnDmg;
          pushEvent({
            kind: 'status',
            actor: '炎上',
            text: `${enemy.name}は炎上で ${burnDmg} ダメージ${isGordo ? '（硬い！）' : ''}`,
            damage: burnDmg,
            status: 'burn',
            isFixedOne: isGordo,
            isPlayerSide: true,
          });
          if (enemyHp <= 0) break;
          checkPhase2AndScarfy();
        }
        if (enemyStatus.id === 'stun' || (enemyStatus.id === 'freeze' && rng.chance(0.4))) {
          pushEvent({
            kind: 'status',
            actor: enemy.name,
            text: `${enemy.name}は${STATUS_NAME_JA[enemyStatus.id]}で動けない！`,
            status: enemyStatus.id,
            isPlayerSide: true,
          });
          enemyStatus.turns -= 1;
          if (enemyStatus.turns <= 0) enemyStatus = null;
          continue;
        }
        enemyStatus.turns -= 1;
        if (enemyStatus.turns <= 0) enemyStatus = null;
      }

      // 1) Scarfy enraged self-destruct
      if (aiKind === 'scarfy' && dynamicState.enemyVariant === 'enraged') {
        scarfyExploded = true;
        const boomDmg = calcDamage(enemyAtk, stats.def, 0.3, 2.5, rng);
        enemyHp = 0;
        applyDamageToPlayer(
          boomDmg,
          'self_destruct',
          `凶暴${enemy.name}が自爆！！ ${boomDmg} の大ダメージ！`,
          true,
          { isArmorPen: true },
        );
        break;
      }

      // 2) Mini-boss charge/ultimate cycle
      if (aiKind === 'mini_boss' && !enemy.bossId) {
        if (miniBossCharged) {
          miniBossCharged = false;
          const ultName = enemy.chargeMoveName ?? '強打撃';
          const isCrit = rng.chance(enemy.critRate + 0.08);
          const dmg = calcDamage(enemyAtk, stats.def, 0.12, 1.55 * (isCrit ? 1.3 : 1), rng);
          applyDamageToPlayer(
            dmg,
            'enemy_skill',
            `${enemy.name}の「${ultName}」！ ${dmg} ダメージ${isCrit ? '（痛恨）' : ''}`,
            isCrit,
            { status: enemy.statusSkill, statusChance: (enemy.statusChance ?? 0.2) * 1.25 },
          );
          continue;
        }
        if (enemyTurnCount % 3 === 2) {
          miniBossCharged = true;
          pushEvent({
            kind: 'telegraph',
            actor: enemy.name,
            text: `${enemy.name}は力を溜めている…！（次ターン：${enemy.chargeMoveName ?? '強打撃'}）`,
            isPlayerSide: false,
          });
          continue;
        }
      }

      // 3) Boss pattern gimmicks
      if (enemy.bossId) {
        // Execute pending charged move
        if (chargedAction) {
          const action = chargedAction;
          chargedAction = null;
          if (action.kind === 'black_hole') {
            const pctDmg = Math.max(1, Math.round(playerMaxHp * action.hpPct));
            applyDamageToPlayer(
              pctDmg,
              'black_hole',
              `${enemy.name}の「${action.name}」！最大HPの${Math.round(action.hpPct * 100)}%（${pctDmg}）ダメージ！`,
              true,
              { status: action.status, statusChance: action.statusChance, isBlackHole: true },
            );
          } else {
            const hits = action.hits ?? 1;
            const totalPen = (enemy.armorPen ?? 0) + action.penBonus;
            if (hits > 1) {
              for (let h = 0; h < hits && playerHp > 0; h++) {
                const isCrit = rng.chance(enemy.critRate);
                const dmg = calcDamage(enemyAtk, stats.def, totalPen, (action.mult / hits) * (isCrit ? 1.25 : 1), rng);
                applyDamageToPlayer(
                  dmg,
                  'enemy_skill',
                  `${action.name}（${h + 1}/${hits}）！ ${dmg} ダメージ${isCrit ? '（痛恨）' : ''}`,
                  isCrit,
                  {
                    status: h === hits - 1 ? action.status : undefined,
                    statusChance: action.statusChance,
                    isArmorPen: totalPen >= 0.18,
                  },
                );
              }
            } else {
              const isCrit = rng.chance(enemy.critRate + 0.08);
              const dmg = calcDamage(enemyAtk, stats.def, totalPen, action.mult * (isCrit ? 1.28 : 1), rng);
              applyDamageToPlayer(
                dmg,
                'enemy_skill',
                `${enemy.name}の「${action.name}」！ ${dmg} ダメージ${isCrit ? '（痛恨）' : ''}`,
                isCrit,
                {
                  status: action.status,
                  statusChance: action.statusChance,
                  isArmorPen: totalPen >= 0.18,
                },
              );
            }
          }
          // Summon fires extra support beam if alive
          if (summonHp > 0 && playerHp > 0) {
            const sDmg = calcDamage(enemyAtk * 0.25, stats.def, 0, 1, rng);
            summonDamageTaken += sDmg;
            applyDamageToPlayer(sDmg, 'enemy_attack', `${summonName}のビーム援護！ ${sDmg} ダメージ`, false, {
              status: 'shock',
              statusChance: 0.15,
            });
          }
          continue;
        }

        // Meta Knight opening courtesy buff!
        if (pattern === 'meta_knight' && !courtesyUsed && enemyTurnCount === 1) {
          courtesyUsed = true;
          playerAtkBuffPct = 25;
          pushEvent({
            kind: 'buff',
            actor: enemy.name,
            text: 'メタナイトの「騎士の礼儀」！主人公に攻撃力+25%の加護を授けた！',
            isPlayerSide: true,
          });
          continue;
        }

        // Kracko summons Waddle Doo
        if (pattern === 'kracko' && (enemyTurnCount === 2 || (phase2Triggered && summonHp <= 0 && enemyTurnCount % 4 === 0))) {
          summonMaxHp = Math.max(40, Math.round(enemyMaxHp * 0.14));
          summonHp = summonMaxHp;
          pushEvent({
            kind: 'summon',
            actor: enemy.name,
            text: `${enemy.name}が${summonName}を召喚した！（HP ${summonMaxHp}）`,
            isPlayerSide: false,
          });
          continue;
        }

        // Dedede / Masked Dedede inhale buff-strip
        if ((pattern === 'dedede' || pattern === 'masked_dedede') && enemyTurnCount % 4 === 2) {
          const hadBuff = playerAtkBuffPct > 0 || critBuffTurns > 0;
          if (hadBuff) {
            playerAtkBuffPct = 0;
            critBuffTurns = 0;
            buffStrippedCount += 1;
          }
          const inhaleDmg = calcDamage(enemyAtk, stats.def, enemy.armorPen ?? 0, 0.65, rng);
          applyDamageToPlayer(
            inhaleDmg,
            'buff_strip',
            hadBuff
              ? `${enemy.name}のすいこみ！強化バフをすべて剥がされた！（${inhaleDmg}ダメージ）`
              : `${enemy.name}のすいこみ！ ${inhaleDmg} ダメージ`,
            false,
            { isArmorPen: (enemy.armorPen ?? 0) >= 0.18 },
          );
          continue;
        }

        // Marx / Magolor / Marx Soul black hole & laser telegraphs
        if (pattern === 'marx' || pattern === 'magolor' || pattern === 'marx_soul') {
          if (enemyTurnCount % 4 === 2) {
            const hpPct = pattern === 'marx_soul' ? 0.3 : pattern === 'magolor' ? 0.27 : 0.24;
            chargedAction = {
              kind: 'black_hole',
              name: pattern === 'marx_soul' ? '極大ブラックホール' : 'ブラックホール',
              hpPct: phase2Triggered ? hpPct + 0.04 : hpPct,
              status: pattern === 'marx_soul' ? 'curse' : 'freeze',
              statusChance: 0.32,
            };
            pushEvent({
              kind: 'telegraph',
              actor: enemy.name,
              text: `${enemy.name}が重力渦を生成…！（次ターン・最大HP${Math.round(chargedAction.hpPct * 100)}%のブラックホール！）`,
              isPlayerSide: false,
            });
            continue;
          }
          if (enemyTurnCount % 4 === 0) {
            const ultName = enemy.ultimateMove ?? '極太レーザー';
            chargedAction = {
              kind: 'ultimate',
              name: ultName,
              mult: phase2Triggered ? 1.95 : 1.72,
              penBonus: 0.12,
              status: pattern === 'marx_soul' ? 'curse' : 'freeze',
              statusChance: 0.38,
            };
            pushEvent({
              kind: 'telegraph',
              actor: enemy.name,
              text: enemy.chargeText ?? `${enemy.name}が「${ultName}」を充填中！`,
              isPlayerSide: false,
            });
            continue;
          }
        } else if (enemyTurnCount % 3 === 2) {
          // Standard boss telegraph -> ultimate rotation
          const ultName = enemy.ultimateMove ?? enemy.signatureMove ?? '強攻撃';
          const isMulti =
            pattern === 'meta_knight' ||
            pattern === 'galacta_knight' ||
            pattern === 'morpho_knight';
          chargedAction = {
            kind: 'ultimate',
            name: ultName,
            mult: phase2Triggered ? 1.9 : 1.68,
            penBonus: pattern === 'dedede' || pattern === 'masked_dedede' ? 0.14 : 0.08,
            hits: isMulti ? (pattern === 'meta_knight' ? 3 : 2) : 1,
            status: enemy.statusSkill,
            statusChance: Math.min(0.65, (enemy.statusChance ?? 0.25) * 1.35),
          };
          pushEvent({
            kind: 'telegraph',
            actor: enemy.name,
            text: enemy.chargeText ?? `${enemy.name}が力を溜めている…（次ターン「${ultName}」）`,
            isPlayerSide: false,
          });
          if (summonHp > 0 && playerHp > 0) {
            const sDmg = calcDamage(enemyAtk * 0.25, stats.def, 0, 1, rng);
            summonDamageTaken += sDmg;
            applyDamageToPlayer(sDmg, 'enemy_attack', `${summonName}のビーム援護！ ${sDmg} ダメージ`, false, {
              status: 'shock',
              statusChance: 0.15,
            });
          }
          continue;
        }

        // Whispy Woods multi-hit apple barrage on normal turn
        if (pattern === 'whispy') {
          const hits = phase2Triggered ? 4 : 3;
          const perHitMult = phase2Triggered ? 0.3 : 0.34;
          for (let h = 0; h < hits && playerHp > 0; h++) {
            const dmg = calcDamage(enemyAtk, stats.def, enemy.armorPen ?? 0, perHitMult, rng);
            applyDamageToPlayer(
              dmg,
              'enemy_attack',
              `りんご落とし（${h + 1}/${hits}）！ ${dmg} ダメージ`,
              false,
            );
          }
          continue;
        }
      }

      // Standard enemy attack
      const isCrit = rng.chance(enemy.critRate);
      const enemyPen = enemy.armorPen ?? 0;
      const rawDmg = calcDamage(enemyAtk, stats.def, enemyPen, isCrit ? 1.35 : 1, rng);
      applyDamageToPlayer(
        rawDmg,
        'enemy_attack',
        `${enemy.name}の攻撃！ ${rawDmg} ダメージ${isCrit ? '（痛恨）' : ''}`,
        isCrit,
        {
          status: enemy.statusSkill,
          statusChance: (enemy.statusChance ?? 0.2) * 0.75,
          isArmorPen: enemyPen >= 0.18,
        },
      );

      // Summoned Waddle Doo extra shot
      if (summonHp > 0 && playerHp > 0) {
        const sDmg = calcDamage(enemyAtk * 0.25, stats.def, 0, 1, rng);
        summonDamageTaken += sDmg;
        applyDamageToPlayer(sDmg, 'enemy_attack', `${summonName}のビーム援護！ ${sDmg} ダメージ`, false, {
          status: 'shock',
          statusChance: 0.15,
        });
      }
    }
  }

  const timedOut = (timedOutByClock || turn >= maxTurns) && enemyHp > 0;
  const won = enemyHp <= 0 && playerHp > 0 && !timedOutByClock;

  pushEvent({
    kind: won ? 'victory' : 'defeat',
    actor: won ? '主人公' : enemy.name,
    text: won
      ? `${enemy.name} を撃破した！`
      : timedOut
        ? `TIME UP!! 時間切れ敗北…（残りHP ${Math.round((enemyHp / enemyMaxHp) * 100)}%）`
        : `${enemy.name} に敗北してしまった…`,
    isPlayerSide: won,
  });

  const baseDiag = {
    turnsSurvived: turn,
    maxTurns,
    damageDealt: Math.round(damageDealt),
    enemyMaxHp,
    damageRatio: Math.min(1, damageDealt / Math.max(1, enemyMaxHp)),
    damageTaken: Math.round(damageTaken),
    statusInflicted,
    armorPenHits,
    barrierTurnsHit,
    timedOut,
    revivedUsed,
    blackHoleHits,
    dodgedHits,
    buffStrippedCount,
    summonDamageTaken,
    scarfyExploded,
    weaknessUsed,
    weaknessAbility: enemy.weaknessAbility,
  };

  return {
    won,
    bossId: enemy.bossId,
    enemyId: resolvedEnemyId,
    enemyTitle: enemy.enemyTitle,
    enemyName: enemy.name,
    enemySpriteKey: enemy.spriteKey,
    isTrueBoss: Boolean(enemy.isTrueBoss),
    isRareEnemy: Boolean(enemy.isRareEnemy || isGordo),
    isMiniBoss: Boolean(enemy.isMiniBoss),
    idleAnim: enemy.idleAnim,
    turns: turn,
    elapsedSec: Math.round(elapsedSec * 10) / 10,
    timeLimitSec,
    remainingPlayerHp: Math.max(0, Math.round(playerHp)),
    playerMaxHp,
    enemyMaxHp,
    events,
    diagnostics: {
      ...baseDiag,
      hints: won ? [] : buildDefeatHints(enemy, baseDiag, state),
    },
  };
}

export function bossDefToEnemyInput(boss: BossDefinition): BattleEnemyInput {
  return {
    bossId: boss.id,
    enemyId: boss.id,
    enemyTitle: boss.title,
    name: boss.name,
    spriteKey: boss.spriteKey,
    hp: boss.hp,
    atk: boss.atk,
    def: boss.def,
    spd: boss.spd,
    critRate: boss.critRate,
    statusSkill: boss.gimmick.primaryStatus,
    statusChance: boss.gimmick.statusChance,
    armorPen: boss.gimmick.armorPen,
    hasBarrier: boss.gimmick.hasBarrier,
    barrierTurns: boss.gimmick.barrierTurns,
    phase2Threshold: boss.gimmick.phase2Threshold,
    phase2AtkMult: boss.gimmick.phase2AtkMult,
    phase2Name: boss.gimmick.phase2Name,
    isTrueBoss: boss.gimmick.isTrueBoss,
    signatureMove: boss.gimmick.signatureMove,
    hintTag: boss.gimmick.hintTag,
    bossPattern: boss.gimmick.bossPattern,
    weaknessAbility: boss.gimmick.weaknessAbility,
    evasion: boss.gimmick.evasion,
    chargeText: boss.gimmick.chargeText,
    ultimateMove: boss.gimmick.ultimateMove,
    idleAnim: 'float',
  };
}
