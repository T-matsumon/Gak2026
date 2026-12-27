# 画像差し替えスロット (`public/assets/`)

「星のハクスラ」は、PNG画像を未配置のままでもカスタムSVGで美しく動作します。  
後から好きなイラストに差し替えたい場合は、以下のファイル名で `public/assets/` フォルダに透過PNGを置いてビルド（またはデプロイ）してください。  
存在しないファイル名は自動的にカスタムSVG（敵・ボスは高密度ドット絵風SVG）へフォールバック表示されます。

> 敵・ボスは `public/assets/enemies/{enemyId}.png`（スカーフィ凶暴化時は `scarfy_enraged.png`）を最優先で探索します。詳細は [`public/assets/enemies/README.md`](./enemies/README.md) を参照してください。

## プレイヤー・お供
- `hero.png` — 主人公
- `companion_bandana_waddle_dee.png` — バンダナワドルディ
- `companion_kirby.png` — カービィ
- `companion_king_dedede.png` — デデデ大王
- `companion_meta_knight.png` — メタナイト
- `companion_animal_friends.png` — リック＆カイン＆クー
- `companion_magolor.png` — マホロア

## 通常エリアボス（7体）
- `boss_whispy_woods.png` — ウィスピーウッズ
- `boss_kracko.png` — クラッコ
- `boss_dyna_blade.png` — ダイナブレイド
- `boss_king_dedede.png` — デデデ大王
- `boss_meta_knight.png` — メタナイト
- `boss_marx.png` — マルク
- `boss_magolor.png` — マホロア

## 真・格闘王への道 裏ボス（4体）
- `boss_masked_dedede.png` — マスクド・デデデ
- `boss_galacta_knight.png` — ギャラクティックナイト
- `boss_marx_soul.png` — マルクソウル
- `boss_morpho_knight.png` — バルフレイナイト

## レジェンダリー遺物・特殊装備・報酬枠
- `relic_maxim_tomato.png` — マキシムトマト
- `relic_warp_star.png` — ワープスター
- `relic_invincible_candy.png` — むてきキャンディー
- `relic_energy_drink.png` — 元気ドリンク
- `relic_star_rod.png` — スターロッド
- `relic_galaxia.png` — 宝剣ギャラクシア
- `relic_dedede_hammer.png` — デデデハンマー
- `relic_master_crown.png` — マスタークラウン
- `relic_dragoon.png` — ドラグーン
- `relic_hydra.png` — ハイドラ
- `reward_halberd.png` — 戦艦ハルバード
- `reward_frame.png` — 報酬枠アイコン（任意）

## 推奨サイズ
- キャラクター・ボス: `256x256`〜`512x512` 透過PNG（正方形）
- 遺物・報酬枠: `128x128`〜`256x256` 透過PNG（正方形）
