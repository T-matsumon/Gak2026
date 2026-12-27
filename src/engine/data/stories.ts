import type { AreaId, BossId, GameState, NormalAreaId, StoryEpisode, StoryId } from '../types.ts';

export const STORY_EPISODES: readonly StoryEpisode[] = [
  // Area 1: Green Greens
  {
    id: 'area1_arrive',
    title: '星が消えた夜',
    subtitle: 'エリア1・グリーングリーンズ',
    triggerLabel: 'エリア1初到達',
    areaId: 1,
    lines: [
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: '大変だよ！昨夜からプププランドの星と夢の泉の輝きが消えちゃったんだ！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: 'おや、空の星がひとつも見えない…。まずは草原から調べてみよう。' },
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: 'うーん、食べものや星を独り占めするといえば…やっぱりデデデ大王かな？' },
      { speaker: 'hero', name: '主人公', side: 'left', text: 'よし、相棒！星を取り戻しにグリーングリーンズを出発だ！' },
    ],
  },
  {
    id: 'area1_pre_boss',
    title: '怒れる森の守護者',
    subtitle: 'ウィスピーウッズ戦直前',
    triggerLabel: 'エリア1ボス前',
    areaId: 1,
    lines: [
      { speaker: 'whispy_woods', name: 'ウィスピーウッズ', side: 'right', text: 'ズドーン…！星が消えてから森の空気が乱れておる。通すわけにはいかぬ！' },
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: 'わぁっ、ウィスピーウッズが怒ってる！りんご落としに気をつけて！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '落ち着いてもらうためにも、全力で勝負だ！（ファイアがよく効きそう…！）' },
    ],
  },
  {
    id: 'area1_post_boss',
    title: 'ピンクの英雄と合流',
    subtitle: 'ウィスピーウッズ撃破後',
    triggerLabel: 'エリア1クリア',
    areaId: 1,
    lines: [
      { speaker: 'whispy_woods', name: 'ウィスピーウッズ', side: 'right', text: 'ふぅ…目が覚めたわい。空の上の雲から怪しい雷光を見たぞ。' },
      { speaker: 'kirby', name: 'カービィ', side: 'left', text: 'ぽよっ！（ボクも星を探しに行くよ！一緒に冒険しよう！）' },
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: 'カービィが仲間になってくれた！コピー能力の力がグンと上がるよ！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '心強い！次は雲の上の空中庭園を目指そう！' },
    ],
  },

  // Area 2: Cloud Garden
  {
    id: 'area2_arrive',
    title: '稲光が駆ける空',
    subtitle: 'エリア2・雲の上の空中庭園',
    triggerLabel: 'エリア2初到達',
    areaId: 2,
    lines: [
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: 'ふわふわの雲の上だね…でも、奥の方だけ真っ黒な雷雲が渦巻いてるよ！' },
      { speaker: 'kirby', name: 'カービィ', side: 'left', text: 'ぽよ！（ビリビリするよ〜！）' },
      { speaker: 'hero', name: '主人公', side: 'left', text: 'スカーフィもいるみたいだ。怒らせると自爆するから一気に決めよう！' },
    ],
  },
  {
    id: 'area2_pre_boss',
    title: '天空の目玉雲',
    subtitle: 'クラッコ戦直前',
    triggerLabel: 'エリア2ボス前',
    areaId: 2,
    lines: [
      { speaker: 'kracko', name: 'クラッコ', side: 'right', text: 'ゴロゴロ…！またお前たちか！ワドルドゥを連れて空の王者として迎え撃つぞ！' },
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: '仲間を呼んで援護ビームまで撃ってくるみたい！素早く倒そう！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '雷撃の感電に注意しながら、雲の向こうへ切り開こう！' },
    ],
  },
  {
    id: 'area2_post_boss',
    title: 'キャンディ山脈への道標',
    subtitle: 'クラッコ撃破後',
    triggerLabel: 'エリア2クリア',
    areaId: 2,
    lines: [
      { speaker: 'kracko', name: 'クラッコ', side: 'right', text: 'グワァッ…おのれ、今日は覚えておれ…！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '雲が晴れた！遠くの雪山から不思議な光が立ちのぼってる。' },
      { speaker: 'kirby', name: 'カービィ', side: 'left', text: 'ぽよっ！（キャンディ山脈だ！あそこにおいしそうな星があるかも！）' },
    ],
  },

  // Area 3: Candy Mountains
  {
    id: 'area3_arrive',
    title: '甘い雪と鋼の影',
    subtitle: 'エリア3・キャンディ山脈',
    triggerLabel: 'エリア3初到達',
    areaId: 3,
    lines: [
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: 'わぁ、雪がひんやり甘いね！でもチリーの凍結には気をつけないと。' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '空を横切る巨大な銀色の影…あれは噂のダイナブレイドかな？' },
      { speaker: 'kirby', name: 'カービィ', side: 'left', text: 'ぽよ！（山頂で何か守ってるみたいだよ！）' },
    ],
  },
  {
    id: 'area3_pre_boss',
    title: '誤解されし鋼翼の巨鳥',
    subtitle: 'ダイナブレイド戦直前',
    triggerLabel: 'エリア3ボス前',
    areaId: 3,
    lines: [
      { speaker: 'dyna_blade', name: 'ダイナブレイド', side: 'right', text: 'クェェェーッ！！（巣に近づく者は容赦しない！）' },
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: 'すごい迫力！炎の急降下で燃やされないようにね！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '敵じゃないと分かってもらうためにも、まずは本気で受け止めよう！' },
    ],
  },
  {
    id: 'area3_post_boss',
    title: 'デデデ城への翼',
    subtitle: 'ダイナブレイド撃破後',
    triggerLabel: 'エリア3クリア',
    areaId: 3,
    lines: [
      { speaker: 'dyna_blade', name: 'ダイナブレイド', side: 'right', text: 'クゥ…（君たちは悪者じゃなかったんだね。ありがとう！）' },
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: '見て！ダイナブレイドがデデデ城の方を指さしてるよ！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: 'よし、いよいよデデデ城に乗り込むぞ！' },
    ],
  },

  // Area 4: Castle Dedede
  {
    id: 'area4_arrive',
    title: '疑惑の黄金城',
    subtitle: 'エリア4・デデデ城',
    triggerLabel: 'エリア4初到達',
    areaId: 4,
    lines: [
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: '着いたぞ、デデデ城！やっぱり大王が星を隠してるのかな…？' },
      { speaker: 'kirby', name: 'カービィ', side: 'left', text: 'ぽよっ…（でもなんか様子が変だよ？中から怒鳴り声が聞こえる！）' },
      { speaker: 'hero', name: '主人公', side: 'left', text: 'ブレイドナイトやMr.フロスティたちが城を守っている。突破して直接聞こう！' },
    ],
  },
  {
    id: 'area4_pre_boss',
    title: 'いつもの冤罪、いつもの大勝負',
    subtitle: 'デデデ大王戦直前',
    triggerLabel: 'エリア4ボス前',
    areaId: 4,
    lines: [
      { speaker: 'king_dedede', name: 'デデデ大王', side: 'right', text: 'なっ、またオレさまが犯人扱いだと！？今回はマジで知らんゾイ！！' },
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: 'えーっ、いつもそう言って結局食べもの持ってるじゃないですかー！' },
      { speaker: 'king_dedede', name: 'デデデ大王', side: 'right', text: 'ぐぬぬ、そこまで疑うならハンマーで白黒つけてやるゾイ！すいこみに気をつけろ！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '（またこのお約束パターンだ…）とにかく勝負だ！' },
    ],
  },
  {
    id: 'area4_post_boss',
    title: '大王、まさかの無実！',
    subtitle: 'デデデ大王撃破後',
    triggerLabel: 'エリア4クリア',
    areaId: 4,
    lines: [
      { speaker: 'king_dedede', name: 'デデデ大王', side: 'right', text: 'はぁはぁ…だから言ったじゃろ！今回は本当にオレさまじゃねえゾイ！' },
      { speaker: 'animal_friends', name: 'リック＆カイン＆クー', side: 'left', text: '本当だよ！さっき戦艦ハルバードが星のかけらを追って飛び立つのを見たんだ！' },
      { speaker: 'king_dedede', name: 'デデデ大王', side: 'right', text: 'よし、真犯人を探すためオレさまも手を貸してやる！感謝するゾイ！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: 'デデデ大王と仲間たちが加わった！次は戦艦ハルバードだ！' },
    ],
  },

  // Area 5: Halberd Deck
  {
    id: 'area5_arrive',
    title: '鋼の翼・戦艦ハルバード',
    subtitle: 'エリア5・戦艦ハルバード甲板',
    triggerLabel: 'エリア5初到達',
    areaId: 5,
    lines: [
      { speaker: 'king_dedede', name: 'デデデ大王', side: 'left', text: 'ふんっ、メタナイトのヤツ、勝手に戦艦で飛ぶとは何様のつもりゾイ！' },
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'right', text: '甲板ではメタナイツが巡回してるよ。気を抜かずに進もう！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: 'メタナイトなら、この異変の本当の黒幕を知っているかもしれない！' },
    ],
  },
  {
    id: 'area5_pre_boss',
    title: '孤高の剣士と騎士の礼儀',
    subtitle: 'メタナイト戦直前',
    triggerLabel: 'エリア5ボス前',
    areaId: 5,
    lines: [
      { speaker: 'meta_knight', name: 'メタナイト', side: 'right', text: '…よくここまで来たな。だが、銀河の果ての災厄に挑む覚悟があるか確かめねばならぬ。' },
      { speaker: 'meta_knight', name: 'メタナイト', side: 'right', text: '剣を取れ。これが私の「騎士の礼儀」だ！全力で打ち倒してみせよ。' },
      { speaker: 'kirby', name: 'カービィ', side: 'left', text: 'ぽよっ！（力を貸してくれるんだね！かっこいい！）' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '受けて立つ！高い回避とマッハトルネイドを見切るぞ！' },
    ],
  },
  {
    id: 'area5_post_boss',
    title: '銀河の果てへ出航',
    subtitle: 'メタナイト撃破後',
    triggerLabel: 'エリア5クリア',
    areaId: 5,
    lines: [
      { speaker: 'meta_knight', name: 'メタナイト', side: 'right', text: '見事な剣筋だ…君たちになら銀河を託せる。' },
      { speaker: 'meta_knight', name: 'メタナイト', side: 'right', text: 'ハルバードで「銀河の果て」へ送ろう。そこで星を操る道化師の気配を検知した。' },
      { speaker: 'hero', name: '主人公', side: 'left', text: 'ありがとうメタナイト！いよいよ決戦の時だ！' },
    ],
  },

  // Area 6: Edge of Galaxy
  {
    id: 'area6_arrive',
    title: '道化師と旅人の助言',
    subtitle: 'エリア6・銀河の果て',
    triggerLabel: 'エリア6初到達',
    areaId: 6,
    lines: [
      { speaker: 'magolor', name: 'マホロア', side: 'right', text: 'ヤア、初めまして！ボクは旅人のマホロアだよ。君たちを助けてアゲルヨォ！' },
      { speaker: 'magolor', name: 'マホロア', side: 'right', text: '星を奪ったのは銀河の果てにいる「マルク」さ！ボクもローアから応援してるヨ！' },
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'left', text: 'わぁ、すごく親切な旅人さんだね！…え、本当に大丈夫かな？' },
      { speaker: 'hero', name: '主人公', side: 'left', text: 'まずは黒幕のマルクを止めに行こう！' },
    ],
  },
  {
    id: 'area6_pre_boss',
    title: '銀河を騙す道化師',
    subtitle: 'マルク戦直前',
    triggerLabel: 'エリア6ボス前',
    areaId: 6,
    lines: [
      { speaker: 'marx', name: 'マルク', side: 'right', text: 'クックック…ようこそ銀河の果てへ！プププランドはボクのものさぁーッ！' },
      { speaker: 'kirby', name: 'カービィ', side: 'left', text: 'ぽよっ！（翼がバサッて出たよ！ブラックホールが来る！）' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '割合ダメージのブラックホールと極太レーザーに警戒して撃ち抜くぞ！' },
    ],
  },
  {
    id: 'area6_post_boss',
    title: '裏切りのマスタークラウン',
    subtitle: 'マルク撃破後',
    triggerLabel: 'エリア6クリア',
    areaId: 6,
    lines: [
      { speaker: 'marx', name: 'マルク', side: 'right', text: 'ギャアァァァ…お、お前らにだけは…！' },
      { speaker: 'magolor', name: 'マホロア', side: 'right', text: 'クックック…オツカレサマ！お礼にマスタークラウンをいただいチャウヨォ！' },
      { speaker: 'meta_knight', name: 'メタナイト', side: 'left', text: '何っ！？最初から我々を利用してマルクを倒させるつもりだったか…！' },
      { speaker: 'magolor', name: 'マホロア', side: 'right', text: 'そのトオリ！まずはプププランド、続いて全宇宙をボクのモノニシテアゲル！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '異空間の扉へ逃げた！みんな、追いかけよう！' },
    ],
  },

  // Area 7: Another Dimension (Lor)
  {
    id: 'area7_arrive',
    title: '光と闇の異空間',
    subtitle: 'エリア7・異空間ローア',
    triggerLabel: 'エリア7初到達',
    areaId: 7,
    lines: [
      { speaker: 'king_dedede', name: 'デデデ大王', side: 'left', text: 'なんて気味の悪い空間ゾイ！空も星もねじ曲がっておる！' },
      { speaker: 'meta_knight', name: 'メタナイト', side: 'left', text: 'マスタークラウンの魔力が暴走している…これが最後の決戦だ。' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '消えた星々を取り戻すため、マホロアを止めよう！' },
    ],
  },
  {
    id: 'area7_pre_boss',
    title: '無限の王冠を戴く者',
    subtitle: 'マホロア戦直前',
    triggerLabel: 'エリア7ボス前',
    areaId: 7,
    lines: [
      { speaker: 'magolor', name: 'マホロア', side: 'right', text: 'ヨォーコソ、ボクの異空間へ！マスタークラウンの力、タップリ味わイナァ！' },
      { speaker: 'kirby', name: 'カービィ', side: 'left', text: 'ぽよっ！（第2形態ではバリアまで張り直すみたい！気をつけて！）' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '全員の力を合わせて、マホロアの目を覚まさせるぞ！' },
    ],
  },
  {
    id: 'area7_post_boss',
    title: '星降るプププランド',
    subtitle: 'マホロア撃破後',
    triggerLabel: '本編クリア',
    areaId: 7,
    lines: [
      { speaker: 'magolor', name: 'マホロア', side: 'right', text: '…クラウンに操られていたみたいダヨ。本当にゴメンナサイ、キミタチ…。' },
      { speaker: 'magolor', name: 'マホロア', side: 'right', text: 'お詫びに「ウルトラソード」の力と、ボクの魔法をお裾分けするヨォ！' },
      { speaker: 'bandana_waddle_dee', name: 'バンダナワドルディ', side: 'left', text: '見て！空いっぱいに星が帰ってきたよ！プププランドに平和が戻ったんだ！' },
      { speaker: 'kirby', name: 'カービィ', side: 'left', text: 'ぽよ〜っ！（さあ、みんなでお祝いパーティーだ！）' },
      { speaker: 'hero', name: '主人公', side: 'left', text: 'ありがとう、みんな！…でも、まだ旅は終わらない気がする。' },
    ],
  },

  // Arena & True Arena unlocks
  {
    id: 'arena_unlock',
    title: '時空の歪みと闘技場',
    subtitle: '格闘王への道 解放',
    triggerLabel: '格闘王解放',
    lines: [
      { speaker: 'meta_knight', name: 'メタナイト', side: 'right', text: '…異空間の亀裂が完全には閉じていない。強者たちの残響が「格闘王への道」を開いたようだ。' },
      { speaker: 'king_dedede', name: 'デデデ大王', side: 'left', text: '全7ボス連戦だと！？マキシムトマトを握りしめて挑むしかないゾイ！' },
      { speaker: 'hero', name: '主人公', side: 'left', text: 'さらに「無限ダンジョン」も解放された。究極報酬・戦艦ハルバードを目指して挑戦だ！' },
    ],
  },
  {
    id: 'true_arena_unlock',
    title: '真なる混沌の扉',
    subtitle: '真・格闘王への道 解放',
    triggerLabel: '真・格闘王解放',
    lines: [
      { speaker: 'magolor', name: 'マホロア', side: 'right', text: 'ワォ…キミ、格闘王への道を制覇シチャッタノ！？それじゃ、アノ扉が開くヨォ…。' },
      { speaker: 'meta_knight', name: 'メタナイト', side: 'right', text: 'マスクド・デデデ、銀河最強の戦士、マルクソウル、そして紅の蝶の審判者…！' },
      { speaker: 'kirby', name: 'カービィ', side: 'left', text: 'ぽよっ！（スターロッドや装備を鍛えて、真のチャンピオンになろう！）' },
      { speaker: 'hero', name: '主人公', side: 'left', text: '望むところだ！「真・格闘王への道」へ挑もう！' },
    ],
  },
];

export const STORY_MAP: Record<StoryId, StoryEpisode> = Object.fromEntries(
  STORY_EPISODES.map((ep) => [ep.id, ep]),
) as Record<StoryId, StoryEpisode>;

export function getAreaArrivalStoryId(areaId: AreaId): StoryId | null {
  if (typeof areaId !== 'number') return null;
  const id = `area${areaId}_arrive` as StoryId;
  return STORY_MAP[id] ? id : null;
}

export function getPreBossStoryId(bossId: BossId): StoryId | null {
  switch (bossId) {
    case 'whispy_woods': return 'area1_pre_boss';
    case 'kracko': return 'area2_pre_boss';
    case 'dyna_blade': return 'area3_pre_boss';
    case 'king_dedede': return 'area4_pre_boss';
    case 'meta_knight': return 'area5_pre_boss';
    case 'marx': return 'area6_pre_boss';
    case 'magolor': return 'area7_pre_boss';
    default: return null;
  }
}

export function getPostBossStoryId(bossId: BossId): StoryId | null {
  switch (bossId) {
    case 'whispy_woods': return 'area1_post_boss';
    case 'kracko': return 'area2_post_boss';
    case 'dyna_blade': return 'area3_post_boss';
    case 'king_dedede': return 'area4_post_boss';
    case 'meta_knight': return 'area5_post_boss';
    case 'marx': return 'area6_post_boss';
    case 'magolor': return 'area7_post_boss';
    default: return null;
  }
}

export function getInferredSeenStories(state: Partial<GameState>): StoryId[] {
  const seen = new Set<StoryId>();
  const cleared = typeof state.highestAreaCleared === 'number' ? state.highestAreaCleared : 0;
  for (let a = 1; a <= Math.min(7, cleared); a++) {
    seen.add(`area${a as NormalAreaId}_arrive`);
    seen.add(`area${a as NormalAreaId}_pre_boss`);
    seen.add(`area${a as NormalAreaId}_post_boss`);
  }
  if (cleared >= 7) {
    seen.add('arena_unlock');
  }
  if ((state.arenaClearCount ?? 0) >= 1) {
    seen.add('true_arena_unlock');
  }
  return Array.from(seen);
}
