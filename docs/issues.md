# 実装イシュー一覧

実装順序通りに並べている。各フェーズを完了してから次フェーズに進むこと。

---

## フェーズ0：プロジェクトセットアップ

### ISSUE-001：Next.js プロジェクトの初期化
- `create-next-app` で TypeScript + Tailwind + App Router 構成を作成
- `tsconfig.json` の strictモードを有効化
- `eslint` 設定を追加
- `src/types/` ディレクトリを作成し、空の `index.ts` を置く
- 完了基準：`npm run dev` でデフォルト画面が表示される

### ISSUE-002：型定義ファイルの作成
- `src/types/clause.ts` に `ClauseNode`、`Reference`、`DefinedTerm` を定義
- `src/types/issue.ts` に `Issue`、`IssueType`、`MonsterRole` を定義
- `src/types/document.ts` に `DocumentGraph` を定義
- 完了基準：型エラーなしでコンパイルが通る

### ISSUE-003：テストフレームワーク設定
- `vitest` または `jest` を設定する（どちらか決定してから実装）
- `fixtures/input/` にサンプルドキュメントを配置する
- 完了基準：空のテストスイートが正常に実行される

---

## フェーズ1：ドキュメント入力

### ISSUE-004：ファイルアップロードUI
- ドラッグ＆ドロップ対応のファイル入力コンポーネントを作成
- 対応形式：`.txt`、`.md`、`.pdf`
- 対応外ファイルの場合はエラーメッセージを表示
- 完了基準：ファイルを選択するとファイル名とサイズが表示される

### ISSUE-005：テキスト抽出モジュール
- `.txt` / `.md`：`FileReader` API でテキストを直接取得
- `.pdf`：`pdfjs-dist` でテキストレイヤーを抽出（ライブラリ選定後に実装）
- `lib/parser/extractText.ts` に実装
- 完了基準：各形式のサンプルファイルでテキストが正しく抽出される

### ISSUE-006：前処理モジュール
- 全角半角変換、改行正規化、余分なスペース除去
- `lib/parser/preprocess.ts` に実装
- ページ番号・ヘッダー・フッターのパターン除去
- 完了基準：ユニットテストで正規化結果を確認できる

---

## フェーズ2：条文セグメンテーション

### ISSUE-007：条文番号パターン検出
- 「第X条」「X.」「（X）」「X）」の正規表現定義
- ドキュメントの主要パターンを自動判定するロジック
- `lib/parser/detectPattern.ts` に実装
- 完了基準：各パターンのサンプルで正しいパターンが選択される

### ISSUE-008：条文セグメンテーション本体
- 検出パターンに基づき本文を `ClauseNode[]` に分割
- 階層（条→項→号）を `level` プロパティに反映
- `lib/parser/segmentClauses.ts` に実装
- 完了基準：`simple-contract.txt` で全条文が正しく分割される

### ISSUE-009：セグメンテーション結果のデバッグビュー（開発用）
- `/debug` ページで条文リストをテキスト表示
- 本番では非表示でよい
- 完了基準：条文IDと本文が一覧表示される

---

## フェーズ3：参照抽出

### ISSUE-010：参照パターン抽出
- 「第X条」「第X条第Y項」「前項」「次条」「前条」「本条」等のパターン
- 各参照を `Reference` オブジェクトに変換
- `lib/parser/extractReferences.ts` に実装
- 完了基準：既知参照パターンのユニットテストがパスする

### ISSUE-011：参照解決（clauseId へのリンク）
- 参照テキストを `ClauseNode` の `id` に対応付ける
- 解決できない参照は `isDangling: true` にセット
- 「前項」「次条」等の相対参照を position ベースで解決
- 完了基準：`spec-with-dangling-refs.md` で宙吊り参照が正しく検出される

### ISSUE-012：定義語抽出
- 「〇〇（以下「△△」という。）」パターン
- 「〇〇とは〜をいう。」パターン
- `lib/parser/extractDefinedTerms.ts` に実装
- 定義語の使用箇所を全条文からスキャンして `usages` に記録
- 完了基準：定義セクションのあるサンプルで定義語が正しく抽出される

---

## フェーズ4：グラフ描画

### ISSUE-013：DocumentGraph 構築
- `ClauseNode[]` + `Reference[]` + `DefinedTerm[]` を受け取り `DocumentGraph` を生成
- 重要度スコア（inDegree * 2 + outDegree）を計算して `importanceScores` に格納
- `lib/parser/buildGraph.ts` に実装
- 完了基準：グラフオブジェクトが正しく構築される（ユニットテスト）

### ISSUE-014：グラフビューコンポーネント（基本）
- React Flow（または Cytoscape.js）でノードとエッジを描画
- ノードカラー：問題なし=グレー、問題あり=カテゴリ別カラー
- ノードサイズ：重要度スコアに比例
- `components/graph/ClauseGraph.tsx` に実装
- 完了基準：サンプルドキュメントのグラフが表示される

### ISSUE-015：グラフビューのインタラクション
- ノードをクリック → 詳細パネルに条文テキストを表示
- ズーム・パン操作
- 宙吊り参照エッジを赤点線で表示
- 完了基準：クリックで詳細パネルが更新される

---

## フェーズ5：詳細パネル

### ISSUE-016：詳細パネルコンポーネント
- 選択中の条文テキストを表示
- 付随するIssueリストを表示
- 参照先・参照元リストを表示
- `components/panel/ClauseDetailPanel.tsx` に実装
- 完了基準：条文を選択したとき上記3情報が表示される

---

## フェーズ6：曖昧表現検出

### ISSUE-017：曖昧表現辞書の作成
- 「適切に」「合理的な範囲で」「必要に応じて」「速やかに」「相当の」等
- `lib/analysis/ambiguousTerms.ts` に辞書として定義
- 法律・契約書文脈での曖昧語彙を網羅（最低30語）
- 完了基準：辞書ファイルが作成されレビュー済みであること

### ISSUE-018：曖昧表現検出ロジック
- 辞書のキーワードを正規表現で各条文本文にマッチ
- 検出結果を `Issue` オブジェクト（type: 'ambiguous'）として生成
- `lib/analysis/detectAmbiguous.ts` に実装
- 完了基準：辞書の全語彙が含まれるサンプルでIssueが生成される

---

## フェーズ7：例外検出

### ISSUE-019：例外・ただし書き検出
- 「ただし」「この限りではない」「〜の場合を除く」「〜にかかわらず」等のパターン
- 1条文内の例外表現カウントが閾値（例：3回以上）を超えたら `exception-heavy` フラグ
- `lib/analysis/detectExceptions.ts` に実装
- 完了基準：`regulation-with-exceptions.md` で例外過多条文が検出される

---

## フェーズ8：矛盾候補検出

### ISSUE-020：宙吊り参照のIssue生成
- フェーズ3（ISSUE-011）で `isDangling: true` になった参照を `Issue`（type: 'dangling-reference'）に変換
- `lib/analysis/detectDanglingRefs.ts` に実装
- 完了基準：サンプルの宙吊り参照がIssueリストに現れる

### ISSUE-021：未定義用語検出
- フェーズ3の定義語リストに存在しないが、カギ括弧・太字で現れる用語を検出
- `lib/analysis/detectUndefinedTerms.ts` に実装
- 完了基準：定義されていない用語を含むサンプルでIssueが生成される

### ISSUE-022：矛盾候補検出（基本）
- 同一キーワードペアで「する」「しない」「禁止」「義務」が対立している条文ペアを検出
- シンプルなルールベース（完全な意味解析ではない）
- `lib/analysis/detectContradictions.ts` に実装
- 完了基準：`contradictions.txt` で矛盾候補ペアが検出される

### ISSUE-023：準重複条文検出
- Jaccard類似度またはトリグラム一致率で類似度計算
- 閾値（例：0.7以上）を超えた条文ペアを `near-duplicate` Issueとして生成
- `lib/analysis/detectDuplicates.ts` に実装
- 完了基準：意図的に重複させたサンプルで検出される

---

## フェーズ9：モンスタービューマッピング

### ISSUE-024：MonsterRole マッピングロジック
- `DocumentGraph` の各条文に `MonsterRole` を割り当てる
- 優先ルール（1条文に複数ロールが当たる場合の処理）を定義
- `lib/analysis/mapMonsterRoles.ts` に実装
- マッピングルール：
  - heart：importanceScore が上位10%の条文
  - scar：exception-heavy Issueを持つ条文
  - tumor：dangling-reference または contradiction-candidate Issueを持つ条文
  - fog：ambiguous Issueを持つ条文
  - nerve：定義語を持つ条文
  - skeleton：残りの構造条文
  - bloodflow：変更影響シミュレーション時にのみ動的に付与

### ISSUE-025：モンスタービューコンポーネント（MVP版）
- SVGで身体図を描画（MVPはシンプルな図形で可）
- 各パーツに対応条文数・Issueカウントを反映してサイズ・色を変える
- パーツホバーで対応条文リストをポップオーバー表示
- `components/monster/MonsterView.tsx` に実装
- 完了基準：7パーツが表示されホバーで条文リストが見える

---

## フェーズ10：変更影響シミュレーション

### ISSUE-026：変更影響シミュレーションロジック
- 選択条文を起点にBFS（最大2ホップ）で影響範囲を取得
- 影響範囲の条文IDリストと影響経路を返す
- `lib/simulation/simulateImpact.ts` に実装
- 完了基準：ユニットテストで影響範囲が正しく返される

### ISSUE-027：シミュレーションUIの統合
- 条文詳細パネルに「変更影響を見る」ボタンを追加
- ボタン押下 → グラフビューで影響範囲をハイライト
- 影響経路（A → B → C）を詳細パネルに表示
- 完了基準：UIで選択→ハイライトの一連の操作が動作する

---

## フェーズ11：Markdownレポートエクスポート

### ISSUE-028：Markdownレポート生成ロジック
- `DocumentGraph` を受け取り Markdown 文字列を生成
- 含めるセクション：
  - 分析サマリー（条文数・Issue数）
  - モンスターマッピング一覧
  - Issue一覧（カテゴリ別）
  - 依存グラフ要約（高重要度条文トップ10）
- `lib/export/generateReport.ts` に実装
- 完了基準：ユニットテストで Markdown の構造が確認できる

### ISSUE-029：ダウンロードUI
- 「レポートをダウンロード」ボタンを追加
- クリックで `.md` ファイルが `<filename>-report.md` としてダウンロードされる
- 完了基準：ダウンロードしたファイルが正しいMarkdownである

---

## バックログ（MVP後の候補）

- PDF OCR対応（スキャン文書）
- 複数ドキュメント比較モード
- LLMアシスト機能（オプション）
- 変更提案（再起草補助）
- クラウド保存・共有機能
- テストフレームワーク：Playwritght E2E
- モンスタービューのアートワーク精緻化
- 英語文書対応
