import type { AchievementDefinition, AchievementId } from '../types.ts';

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  { id: 'first_boss', name: '森の守護者撃破', description: 'ウィスピーウッズを倒す', category: 'progress', buffText: '攻撃 +3%', buff: { atk: 0.03 } },
  { id: 'clear_area_3', name: '霊峰の覇者', description: 'エリア3「キャンディ山脈」をクリア', category: 'progress', buffText: 'HP +4%', buff: { hp: 0.04 } },
  { id: 'clear_area_5', name: '戦艦の決闘者', description: 'エリア5「戦艦ハルバード甲板」をクリア', category: 'progress', buffText: '速度 +4%', buff: { spd: 0.04 } },
  { id: 'clear_main', name: '異空間からの帰還', description: 'エリア7「マホロア」を撃破し本編クリア', category: 'progress', buffText: '全攻撃/HP +6%', buff: { atk: 0.06, hp: 0.06 } },
  { id: 'first_prestige', name: '星めぐりの旅立ち', description: '初めて転生する', category: 'growth', buffText: '経験値 +8%', buff: { expMult: 0.08 } },
  { id: 'prestige_3', name: '輝ける再出発', description: '転生を3回行う', category: 'growth', buffText: 'スター +10%', buff: { starMult: 0.1 } },
  { id: 'prestige_6', name: '永遠の旅人', description: '転生を6回行う', category: 'growth', buffText: '攻撃 +8%', buff: { atk: 0.08 } },
  { id: 'arena_clear', name: '格闘王', description: '「格闘王への道」を制覇', category: 'battle', buffText: '攻撃 +8% / 防御 +6%', buff: { atk: 0.08, def: 0.06 } },
  { id: 'true_arena_clear', name: '真・格闘王', description: '「真・格闘王への道」を制覇', category: 'battle', buffText: '攻撃 +12% / 裏ボス +10%', buff: { atk: 0.12, trueBossDmg: 0.1 } },
  { id: 'halberd_unlock', name: '戦艦発進！', description: '戦艦ハルバードを解放', category: 'collect', buffText: 'ドロップ +10%', buff: { dropRate: 0.1 } },
  { id: 'sleep_awakened', name: '夢幻の目覚め', description: 'スリープをLv20に覚醒させる', category: 'growth', buffText: 'HP +8% / 耐性 +6%', buff: { hp: 0.08, statusResist: 0.06 } },
  { id: 'ultra_sword_unlocked', name: 'ウルトラヒーロー', description: 'ウルトラソードを解放', category: 'collect', buffText: 'スキル威力 +10%', buff: { skillPower: 0.1 } },
  { id: 'craft_dragoon', name: '伝説の翼機', description: 'ドラグーンを合成して完成', category: 'collect', buffText: '速度 +8%', buff: { spd: 0.08 } },
  { id: 'craft_hydra', name: '伝説の重機', description: 'ハイドラを合成して完成', category: 'collect', buffText: '会心倍率 +15%', buff: { critDmg: 0.15 } },
  { id: 'first_epic', name: '紫電の輝き', description: 'Epic以上の装備を入手', category: 'collect', buffText: 'ドロップ +4%', buff: { dropRate: 0.04 } },
  { id: 'first_legendary', name: '黄金の逸品', description: 'Legendary以上の装備を入手', category: 'collect', buffText: 'スター +6%', buff: { starMult: 0.06 } },
  { id: 'first_mythic', name: '神話の結晶', description: 'Mythic装備を入手', category: 'collect', buffText: '会心率 +3%', buff: { critRate: 0.03 } },
  { id: 'enhance_10', name: '熟練の鍛冶師', description: '装備を+10以上まで強化', category: 'growth', buffText: '防御 +5%', buff: { def: 0.05 } },
  { id: 'all_companions', name: '最高の仲間たち', description: '全6組のお供を解放', category: 'collect', buffText: '経験値 +10%', buff: { expMult: 0.1 } },
  { id: 'relic_collector', name: '遺物マスター', description: '遺物を6種類以上所持', category: 'collect', buffText: 'HP +6% / ドロップ +6%', buff: { hp: 0.06, dropRate: 0.06 } },
  { id: 'infinite_10', name: '無限への挑戦者', description: '無限ダンジョン B10F を踏破', category: 'battle', buffText: '攻撃 +4%', buff: { atk: 0.04 } },
  { id: 'infinite_30', name: '星界の探求者', description: '無限ダンジョン B30F を踏破', category: 'battle', buffText: '攻撃 +6%', buff: { atk: 0.06 } },
  { id: 'infinite_50', name: '深淵の征服者', description: '無限ダンジョン B50F を踏破', category: 'battle', buffText: '裏ボス特攻 +10%', buff: { trueBossDmg: 0.1 } },
  { id: 'compendium_100', name: '完全図鑑マスター', description: '図鑑コンプリート達成（100%）', category: 'collect', buffText: '全ステ +10%', buff: { atk: 0.1, hp: 0.1, def: 0.1, spd: 0.1 } },
];

export const ACHIEVEMENT_MAP: Record<AchievementId, AchievementDefinition> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
) as Record<AchievementId, AchievementDefinition>;
