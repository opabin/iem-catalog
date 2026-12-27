# 保守の引き継ぎメモ（メタル脳 — オパビのイヤホン帳）

新しいチャットで保守を始めるときは、最初にこのファイルと `data/README.md` を読んでください。

## 概要

- 公開サイト：https://opabin.github.io/iem-catalog/（GitHub Pages、`main` ブランチのルートを配信）
- リポジトリ：opabin/iem-catalog
- 2026-12-09 公開。noindex は外し済み。X の告知ポストは固定済み（@opabin666）
- 素の HTML / CSS / JavaScript だけの静的サイト。ビルドなし

## よく使うリンク（所有者がチャットで聞いたら、ここから答える）

| 用途 | URL |
|---|---|
| アクセス解析（GoatCounter の管理画面） | https://metal-nou.goatcounter.com |
| フォームの回答を見る（Google フォームの「回答」タブ） | https://docs.google.com/forms/d/1gf41mpp2l0Dz15B-pqKRrlsyTUVpxgI_Us3ZOHvgNtY/edit#responses |
| フォーム（訪問者が使う公開リンク） | https://forms.gle/ynwt7bfH5A2tWJQp6 |
| 公開サイト | https://opabin.github.io/iem-catalog/ |

- どちらの管理画面も、所有者のアカウントでログインしているときだけ開ける。
- フォームに回答が来るとメールで通知される。回答の一覧は、上の URL の「回答」タブで「概要」「個別」を切り替えて見る。

### アクセス解析の見方（GoatCounter）

- 数える場所（`index.html` と `app.js` の `track()`）
  - トップ：`/iem-catalog/`（ページを開くたびに、自動で数える）
  - 機種の詳細：`/iem-catalog/#lucifer` のように、機種の id ごとに数える。タイトルは機種名
  - ほしいもの：`/iem-catalog/#wish`
  - 数えるのは公開 URL で見られたときだけ。手元やプレビューでの表示は数えない
- 管理画面で見るところ
  - 上の期間：12/8 以前はテスト訪問が混ざるので、**12/9 以降**にして見る
  - Pages：どの詳細がよく開かれているか（`#id` ごと）
  - Referrers：どこから来たか（`t.co` は X から）
  - Sizes：スマホ（〜 Phones）とパソコンの割合
  - Browsers / Systems / Locations：ブラウザ・OS・国
- Claude は管理画面にログインできないので、数字を一緒に見たいときは、画面のスクリーンショットか数字を貼ってもらう
- 自分の訪問を数えないようにする：使うブラウザで一度 `https://opabin.github.io/iem-catalog/#toggle-goatcounter` を開く（もう一度開くと元に戻る）。ブラウザごとの設定なので、スマホ・パソコンそれぞれで行う。X のアプリ内ブラウザでは設定が残らないことがある
- 投稿ごとに来た数を分ける（Campaigns 欄）：X の投稿に貼るリンクに `?utm_campaign=名前` を付ける。例 `https://opabin.github.io/iem-catalog/?utm_campaign=potafes`。サイト側の修正は不要（2026-12-09 にソースと手元の試験で確認済み）
  - 詳細を開いた回数も同じ名前で数えるので、Campaigns の数は人数ではなくページの表示数。人数の目安は Pages のトップの数で見る
  - 付けるのは `utm_campaign` だけ。`utm_source` を付けると、Referrers 欄が `t.co` ではなくその値になる
  - 引用リポストなら、引用する側の本文にリンクを入れる（引用元のリンクから来た人は目印なしで数えられる）

## ファイル

| ファイル | 中身 |
|---|---|
| `index.html` | ページ本体。はじめに（ランク・役割・用語メモ・聴き方・楽しみ方）もここ |
| `app.js` | 一覧・詳細・絞り込み・検索などの動き |
| `style.css` | 見た目 |
| `data/models.js` | 所持機種（`MODELS`）と写真情報（`PHOTOS`） |
| `data/wishlist.js` | ほしいもの |
| `data/artists.js` | バンド紹介（バンド名 → 一言） |
| `data/README.md` | データの書き方・表記ルール・点検・バックアップなどの手順書 |
| `tools/check_data.js` | データの点検 |
| `tools/build_artifact.py` | 確認用 `artifact.html` を作る（公開には使わない） |
| `tools/export_review.js` | 表示される文章を `review-export.md` に書き出す（他の AI に校正を頼むとき用） |

## 変更するときの流れ

1. 編集する
2. `node tools/check_data.js`（「問題なし」になること）
3. `python3 tools/build_artifact.py`
4. CSS・JS・データを変えたら、`index.html` の `?v=20261227b` の版番号を新しくする（README の 11 章）
5. コミットして、作業ブランチと `main` の両方に push する（`main` への push ＝公開。所有者の了承済み）
6. GitHub Actions の Pages のデプロイが success になるのを確認する

## 文章のルール（所有者の希望）

- 回答・やりとりは日本語で
- 文章は書き手（所有者）の口調を残す。直すのは事実の誤りと矛盾だけ。案を出して、所有者が選んでから反映する
- ひとこと（verdict）は太字（`**…**`）を1か所だけ
- コラボ機は `名前（× 相手）`。相手の表記は公式名（Estrella は Jays Audio、Seraphim は Jay Audio）
- 故人には「R.I.P. 名前.」を添える
- 特定機種名を挙げた比較の提案はしない
- キャッチは比喩で通す（「金物」などの直接的な音の言葉は使わない）
- 修正したファイルのプレビューは基本不要

## 公開後に入れた仕組み

- アクセス解析：GoatCounter（metal-nou）。URL と見方は「よく使うリンク」
- 感想・バグ報告フォーム：Google フォーム（匿名、メール通知オン）。はじめにとフッターにリンク。URL は「よく使うリンク」
- スマホでは、画面下に出すもの（絞り込み・お知らせ・コピー欄）をすべて上寄せにしている。X のアプリ内ブラウザが画面下にパネルを重ねるため
- 絞り込みの件数は、もう一方の項目の選択に連動。0件の選択肢は薄くして押せなくする

## バックアップ

Google Drive「メタル脳 カタログ/バックアップ」に、zip（サイト一式）と bundle（履歴ごと）を置く。直近は 2026-12-09。手順は `data/README.md` の 10 章。

## 今後の予定・アイデア

- 済：12/27 FlipEars Aegis（S・圧）を公開した。ほしいものから外して `MODELS` に追加。12/27 X で告知した（リンクは `?utm_campaign=aegis#aegis` で詳細を直接開く形。神殿の写真を添付）。反応は GoatCounter の Campaigns 欄で `aegis` を見る
- 済：12/11（金）ポタフェスに合わせて告知ポストを引用リポストした（`?utm_campaign=potafes`）。反応は控えめで、フォロワーへの2回目の告知は伸びにくい。次からは、更新のお知らせや本人の話にリンクを添える形がよさそう
- iPhone 実機での確認がまだ（コード上は iOS 16 以降で問題が出る機能は使っていない）。12/9 の訪問の約 1/4 が iOS で、その多くは X のアプリ内ブラウザと思われるので優先度は高め。確認は Safari だけでなく、**X アプリ内でリンクを開いた状態**でも行う
- **日々オデ100回記念の画像**：`tools/ode100/`。100回目の投稿後に `data.js` の数字を直し、`node tools/ode100/render.js` で `dist/ode100/` に2枚書き出す。カタログのリンクは最後の返信に `?utm_campaign=ode100` で付ける
  - 画像2枚のデザインは確定済み（ランキング／メーカー・ケーブル・カタログのランク）。100回目（Lucifer）まで `data.js` に反映済みで、画像は完成。曲の最終集計は82件77組（2回登場は明日の叙景・Periphery・凛として時雨・Spiritbox・Sunami の5組）。100回目は 12/23 に投稿済みで、まとめの投稿も済み。反応は GoatCounter の Campaigns 欄の `ode100` で見る。1枚目の「2026」の札は今年入手した機種（`data.js` の `isNew`、8機種41回。届いた日で判断。景品の OpenDots 2、クラウドファンディングで今年届いた FreeClip 2 も含む）
  - ツリーの構成：本投稿（画像2枚、リンクなし。文面は所有者が確定済み）→ 返信（カタログのリンク）。曲の集計はデータが弱いので載せない（所有者の判断）
  - ケーブルの組み合わせ一覧（ケーブル図鑑）は今回入れず、後日の単独投稿にする
- 絞り込みに役割「未」を足す案（優先度低）
- ケーブルカタログの増設案：音質ではなく見た目のルックブック（組み合わせ写真・色系統で絞り込み）
