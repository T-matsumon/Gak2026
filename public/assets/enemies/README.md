# 敵・ボス個別画像差し替え (`public/assets/enemies/`)

ゲーム内のザコ敵・中ボス・ボスは、未配置でも高密度ドット絵風SVG（`PixelEnemySprites.ts` / `PixelBossSprites.ts`）で自動描画されます。
画像を差し替えたい場合は、以下のファイル名で `public/assets/enemies/` に透過PNG（正方形 `128x128`〜`512x512` 推奨）を配置してください。

読み込み優先順位：
1. `public/assets/enemies/{enemyId}_enraged.png`（凶暴化フォーム時のみ）
2. `public/assets/enemies/{enemyId}.png`
3. `public/assets/{assetKey}.png`（後方互換）
4. ドット絵風SVGフォールバック

## ザコ・中ボス・レア敵（22体＋凶暴化差分1体）
- `waddle_dee.png` — ワドルディ
- `bronto_burt.png` — ブロントバート
- `poppy_bros_jr.png` — ポピーブロスJr.
- `waddle_doo.png` — ワドルドゥ
- `flamer.png` — フレイマー
- `scarfy.png` — スカーフィ（通常）
- `scarfy_enraged.png` — スカーフィ（HP30%以下・凶暴化）
- `chilly.png` — チリー
- `sir_kibble.png` — サーキブル
- `bonkers.png` — ボンカース（中ボス）
- `gordo.png` — ゴルドー（レア出現）
- `blade_knight.png` — ブレイドナイト（中ボス）
- `burning_leo.png` — バーニンレオ
- `mr_frosty.png` — Mr.フロスティ（中ボス）
- `heavy_knight.png` — ヘビーナイト
- `axe_knight.png` — アックスナイト
- `mace_knight.png` — メイスナイト
- `plasma_wisp.png` — プラズマウィスプ
- `tac.png` — タック
- `galacta_doodle.png` — 星界の兵士
- `doomer_jr.png` — スフィアローパー
- `halcandra_dee.png` — ハルカンドルディ
- `sphere_doomer.png` — スフィアードゥーマー

## ボス・裏ボス（11体）
- `whispy_woods.png` — ウィスピーウッズ
- `kracko.png` — クラッコ
- `dyna_blade.png` — ダイナブレイド
- `king_dedede.png` — デデデ大王
- `meta_knight.png` — メタナイト
- `marx.png` — マルク
- `magolor.png` — マホロア
- `masked_dedede.png` — マスクド・デデデ
- `galacta_knight.png` — ギャラクティックナイト
- `marx_soul.png` — マルクソウル
- `morpho_knight.png` — バルフレイナイト
