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
  GameState,
  StatusEffectId,
} from './types.ts';

export type BattleEnemyInput = {
  bossId: BossDefinition['id'] | null;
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
};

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
  if (diag.timedOut || diag.damageRatio < 0.65) {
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
  let enemyAtk = enemy.atk;
  let invincibleTurns = stats.invincibleTurns;
  let reviveAvailable = stats.reviveFull;
  let barrierTurns = enemy.hasBarrier ? (enemy.barrierTurns ?? 2) : 0;
  let critBuffTurns = 0;

  let playerStatus: { id: StatusEffectId; turns: number } | null = null;
  let enemyStatus: { id: StatusEffectId; turns: number } | null = null;

  let damageDealt = 0;
  let damageTaken = 0;
  let armorPenHits = 0;
  let barrierTurnsHit = 0;
  let revivedUsed = false;
  const statusInflicted: Partial<Record<StatusEffectId, number>> = {};
  const events: BattleEvent[] = [];

  const pushEvent = (evt: Omit<BattleEvent, 'turn' | 'playerHp' | 'playerMaxHp' | 'enemyHp' | 'enemyMaxHp'>): void => {
    if (!recordEvents) return;
    events.push({
      ...evt,
      turn,
      playerHp: Math.max(0, Math.round(playerHp)),
      playerMaxHp,
      enemyHp: Math.max(0, Math.round(enemyHp)),
      enemyMaxHp,
    });
  };

  pushEvent({
    kind: 'start',
    actor: enemy.name,
    text: `${enemy.name} が現れた！${barrierTurns > 0 ? '（異空間バリア展開中）' : ''}`,
    isPlayerSide: false,
  });

  const trueBossMult = enemy.isTrueBoss ? stats.trueBossDmg : 1.0;

  const dealDamageToEnemy = (
    rawMult: number,
    ignoreDefBonus: number,
    kind: BattleEvent['kind'],
    actor: string,
    label: string,
    canCrit = true,
  ): void => {
    if (enemyHp <= 0) return;
    const critChance = Math.min(0.95, stats.critRate + (critBuffTurns > 0 ? 0.12 : 0));
    const isCrit = canCrit && rng.chance(critChance);
    const critMult = isCrit ? stats.critDmg : 1;
    const curseMult = playerStatus?.id === 'curse' ? 0.8 : 1;
    let dmg = calcDamage(
      stats.atk,
      enemy.def,
      stats.armorPen + ignoreDefBonus,
      rawMult * critMult * trueBossMult * curseMult,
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

    enemyHp = Math.max(0, enemyHp - dmg);
    damageDealt += dmg;

    pushEvent({
      kind,
      actor,
      text: `${label}で ${dmg} ダメージ${isCrit ? '！（会心）' : ''}`,
      damage: dmg,
      isCrit,
      isPlayerSide: true,
    });

    if (
      !phase2Triggered &&
      enemy.phase2Threshold &&
      enemyHp > 0 &&
      enemyHp / enemyMaxHp <= enemy.phase2Threshold
    ) {
      phase2Triggered = true;
      enemyAtk = Math.round(enemyAtk * (enemy.phase2AtkMult ?? 1.25));
      pushEvent({
        kind: 'phase2',
        actor: enemy.name,
        text: `${enemy.name}が「${enemy.phase2Name ?? '本気モード'}」に突入！攻撃力UP！`,
        isPlayerSide: false,
      });
    }
  };

  while (playerHp > 0 && enemyHp > 0 && turn < maxTurns) {
    // Advance CTB gauges
    const pSpdEff =
      stats.spd *
      (playerStatus?.id === 'shock' ? 0.72 : 1) *
      (playerStatus?.id === 'freeze' ? 0.65 : 1);
    const eSpdEff =
      enemy.spd *
      (enemyStatus?.id === 'shock' ? 0.74 : 1) *
      (enemyStatus?.id === 'freeze' ? 0.68 : 1);

    playerGauge += Math.max(5, pSpdEff);
    enemyGauge += Math.max(5, eSpdEff);

    if (playerGauge >= enemyGauge) {
      playerGauge -= 100;
      turn += 1;
      playerTurnCount += 1;
      if (critBuffTurns > 0) critBuffTurns -= 1;

      // Per-turn regen (Energy Drink / Cook / Affix / Animal Friends)
      if (stats.regenPct > 0 && playerHp < playerMaxHp) {
        const curseHealMult = playerStatus?.id === 'curse' ? 0.55 : 1;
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

      // Player status ticks
      if (playerStatus) {
        if (playerStatus.id === 'burn') {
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
        if (playerStatus.id === 'stun' || (playerStatus.id === 'freeze' && rng.chance(0.45))) {
          pushEvent({
            kind: 'status',
            actor: '主人公',
            text: `${STATUS_NAME_JA[playerStatus.id]}で動けなかった！`,
            status: playerStatus.id,
            isPlayerSide: false,
          });
          playerStatus.turns -= 1;
          if (playerStatus.turns <= 0) playerStatus = null;
          if (invincibleTurns > 0) invincibleTurns -= 1;
          continue;
        }
        playerStatus.turns -= 1;
        if (playerStatus.turns <= 0) playerStatus = null;
      }

      // Perform player action (Dragoon grants double action chance!)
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
          if (abDef.skillStatus && enemyHp > 0 && rng.chance(abDef.skillStatusChance ?? 0.35)) {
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
          );
        }
      }

      // Companions support skills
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
          if (comp.supportStunChance && enemyHp > 0 && rng.chance(comp.supportStunChance)) {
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

      // Battleship Halberd twin main cannon auto-fire every turn!
      if (stats.halberdActive && enemyHp > 0) {
        dealDamageToEnemy(
          HALBERD_INFO.cannonDamageRatio,
          0.3,
          'halberd_cannon',
          '戦艦ハルバード',
          '二連主砲・援護射撃',
        );
      }

      if (invincibleTurns > 0) invincibleTurns -= 1;
    } else {
      enemyGauge -= 100;
      turn += 1;
      enemyTurnCount += 1;

      if (barrierTurns > 0) {
        barrierTurns -= 1;
      }

      // Enemy status tick
      if (enemyStatus) {
        if (enemyStatus.id === 'burn') {
          const burnDmg = Math.max(1, Math.round(enemyMaxHp * 0.035));
          enemyHp = Math.max(0, enemyHp - burnDmg);
          damageDealt += burnDmg;
          pushEvent({
            kind: 'status',
            actor: '炎上',
            text: `${enemy.name}は炎上で ${burnDmg} ダメージ`,
            damage: burnDmg,
            status: 'burn',
            isPlayerSide: true,
          });
          if (enemyHp <= 0) break;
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

      // Enemy attack or signature move
      const isSkill = Boolean(enemy.bossId) && enemyTurnCount % 3 === 0;
      const moveName = isSkill
        ? enemy.signatureMove ?? '強攻撃'
        : `${enemy.name}の攻撃`;
      const moveMult = isSkill ? 1.38 : 1.0;
      const enemyPen = isSkill ? (enemy.armorPen ?? 0) + 0.06 : enemy.armorPen ?? 0;

      if (invincibleTurns > 0) {
        pushEvent({
          kind: 'resist',
          actor: 'むてきキャンディー',
          text: `${moveName}を無敵バリアで完全に無効化した！（残${invincibleTurns}T）`,
          isPlayerSide: true,
        });
      } else {
        const isCrit = rng.chance(enemy.critRate);
        const rawDmg = calcDamage(
          enemyAtk,
          stats.def,
          enemyPen,
          moveMult * (isCrit ? 1.35 : 1),
          rng,
        );
        if (enemyPen >= 0.18) {
          armorPenHits += 1;
        }
        playerHp = Math.max(0, playerHp - rawDmg);
        damageTaken += rawDmg;
        pushEvent({
          kind: isSkill ? 'enemy_skill' : 'enemy_attack',
          actor: enemy.name,
          text: `${moveName}！ ${rawDmg} ダメージ${isCrit ? '（痛恨）' : ''}`,
          damage: rawDmg,
          isCrit,
          isPlayerSide: false,
        });

        // Status infliction check
        if (
          enemy.statusSkill &&
          playerHp > 0 &&
          rng.chance((enemy.statusChance ?? 0.2) * (isSkill ? 1.2 : 0.75))
        ) {
          if (rng.chance(stats.statusResist)) {
            pushEvent({
              kind: 'resist',
              actor: '耐性',
              text: `${STATUS_NAME_JA[enemy.statusSkill]}を防いだ！`,
              isPlayerSide: true,
            });
          } else {
            playerStatus = { id: enemy.statusSkill, turns: 2 };
            statusInflicted[enemy.statusSkill] =
              (statusInflicted[enemy.statusSkill] ?? 0) + 1;
            pushEvent({
              kind: 'status',
              actor: '主人公',
              text: `${STATUS_NAME_JA[enemy.statusSkill]}を受けてしまった！`,
              status: enemy.statusSkill,
              isPlayerSide: false,
            });
          }
        }

        // Maxim Tomato 1-time full revive!
        if (playerHp <= 0 && reviveAvailable) {
          reviveAvailable = false;
          revivedUsed = true;
          playerHp = playerMaxHp;
          playerStatus = null;
          pushEvent({
            kind: 'revive',
            actor: 'マキシムトマト',
            text: 'マキシムトマトが輝いた！HP全回復で奇跡の復活！',
            heal: playerMaxHp,
            isPlayerSide: true,
          });
        }
      }
    }
  }

  const won = enemyHp <= 0 && playerHp > 0;
  const timedOut = turn >= maxTurns && enemyHp > 0;

  pushEvent({
    kind: won ? 'victory' : 'defeat',
    actor: won ? '主人公' : enemy.name,
    text: won
      ? `${enemy.name} を撃破した！`
      : timedOut
        ? `時間切れ…（残りHP ${Math.round((enemyHp / enemyMaxHp) * 100)}%）`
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
  };

  return {
    won,
    bossId: enemy.bossId,
    enemyName: enemy.name,
    enemySpriteKey: enemy.spriteKey,
    isTrueBoss: Boolean(enemy.isTrueBoss),
    turns: turn,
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
  };
}
