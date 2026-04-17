# アーキテクチャ設計

---

## 全体構成

```
ブラウザ（ローカルのみ）
│
├─ Next.js App (App Router)
│   ├─ /              → アップロード画面
│   └─ /analysis      → 分析結果画面
│
├─ 処理パイプライン（lib/）
│   ├─ parser/        → 条文セグメンテーション・参照抽出
│   ├─ analysis/      → 検出ロジック
│   ├─ simulation/    → 変更影響シミュレーション
│   └─ export/        → Markdownレポート生成
│
├─ コンポーネント（components/）
│   ├─ graph/         → 条文グラフビュー
│   ├─ monster/       → モンスタービュー
│   ├─ panel/         → 詳細パネル
│   └─ ui/            → 汎用UIコンポーネント
│
└─ ストレージ（ブラウザ内）
    └─ React State / Context（セッション中のみ保持）
       ※ IndexedDB は将来オプション
```

サーバーサイドAPIは使用しない。すべての処理はブラウザ内で完結する。

---

## パーシングパイプライン

```
入力ファイル（.txt / .md / .pdf）
         ↓
[Step 1] テキスト抽出
  - .txt / .md  → File API で直接読み込み
  - .pdf        → pdfjs-dist でテキスト抽出（※ライブラリ選定は未確定）
         ↓
[Step 2] 前処理
  - 改行・スペース正規化
  - 全角半角統一
  - ヘッダー・フッターの除去（ページ番号パターン等）
         ↓
[Step 3] 条文セグメンテーション
  - 条文番号パターンのマッチング（後述）
  - 各条文を ClauseNode オブジェクトに変換
         ↓
[Step 4] 参照抽出
  - 「第X条」「第X条第Y項」「前項」「次条」「上記」等のパターン検索
  - 解決可能な参照は clauseId にリンク
  - 解決不能な参照は dangling フラグ付き
         ↓
[Step 5] 定義語抽出
  - 「〇〇（以下「△△」という。）」パターン
  - 「〇〇とは〜をいう。」パターン
  - DefinedTerm オブジェクトとして登録
         ↓
[Step 6] グラフ構築
  - ClauseNode をノード、参照を有向エッジとして DocumentGraph を生成
  - PageRank 的な依存重要度スコアを計算
```

### 条文番号パターン（優先順）

| パターン | 例 |
|----------|----|
| `第X条` | 第1条、第12条 |
| `第X条第Y項` | 第3条第2項 |
| `X.` (数字+ドット) | 1. 2. 10. |
| `（X）` (括弧付き番号) | （1）（2） |
| `X）` (半括弧) | 1） 2） |
| 見出し行 | ## 第3章 など |

パターンは優先順位付きで試行し、最初にマッチした形式でドキュメント全体を処理する。
混在パターンの場合は、最多出現形式を採用する。

---

## データモデル

### ClauseNode

```typescript
interface ClauseNode {
  id: string;              // "clause-1", "clause-3-2" 等
  number: string;          // "第1条", "1.", "（1）" 等（表示用）
  title: string | null;    // 条文見出し（あれば）
  body: string;            // 条文本文
  level: number;           // 階層深さ（条=1, 項=2, 号=3）
  position: number;        // ドキュメント内の出現順
  issues: Issue[];         // この条文に付随する問題
  monsterRole: MonsterRole | null; // モンスターパーツとの対応
}
```

### Reference

```typescript
interface Reference {
  sourceId: string;        // 参照元の条文ID
  targetId: string | null; // 参照先の条文ID（解決できない場合はnull）
  rawText: string;         // 参照テキスト（"第3条第2項" 等）
  type: 'direct' | 'relative' | 'section'; // 参照種別
  isDangling: boolean;     // 参照先が存在しないか
}
```

### DefinedTerm

```typescript
interface DefinedTerm {
  term: string;            // 略称・用語（「△△」）
  definition: string;      // 定義元テキスト
  sourceId: string;        // 定義が登場する条文ID
  usages: string[];        // 使用されている条文IDリスト
}
```

### Issue

```typescript
interface Issue {
  id: string;
  clauseId: string;
  type: IssueType;
  severity: 'high' | 'medium' | 'low';
  description: string;     // 日本語での説明
  evidence: string;        // 問題箇所のテキスト抜粋
}

type IssueType =
  | 'ambiguous'            // 曖昧表現
  | 'undefined-term'       // 未定義用語
  | 'dangling-reference'   // 宙吊り参照
  | 'exception-heavy'      // 例外過多
  | 'near-duplicate'       // 準重複
  | 'contradiction-candidate'; // 矛盾候補
```

### DocumentGraph

```typescript
interface DocumentGraph {
  clauses: ClauseNode[];
  references: Reference[];
  definedTerms: DefinedTerm[];
  issues: Issue[];
  metadata: {
    fileName: string;
    clauseCount: number;
    referenceCount: number;
    issueCount: number;
    importanceScores: Record<string, number>; // clauseId → スコア
  };
}
```

### MonsterRole

```typescript
type MonsterRole =
  | 'heart'      // 高依存度の中核条文
  | 'skeleton'   // 構造・依存グラフ
  | 'scar'       // 例外・ただし書き
  | 'tumor'      // 矛盾候補・宙吊り参照・循環依存
  | 'fog'        // 曖昧文言
  | 'nerve'      // 定義用語ネットワーク
  | 'bloodflow'; // 変更影響の伝播
```

---

## 可視化アプローチ

### 条文グラフビュー

- **ライブラリ候補**：React Flow（インタラクティブ性重視）または Cytoscape.js（大規模グラフ性能重視）
  - **未確定**：どちらかに統一する必要がある（`docs/ux-notes.md` 参照）
- ノード = 条文。色・サイズで問題フラグ・重要度を表現
- エッジ = 参照。矢印で方向を示す。宙吊り参照は赤点線
- クリック → 詳細パネルに条文テキスト・問題一覧を表示
- ズーム・パン対応

### モンスタービュー

- SVGベースのカスタム描画
- 身体部位（heart/skeleton/scar等）をレイアウトとして固定配置
- 各部位の「大きさ・色・歪み」でリスク程度を表現
- 例：腫瘍（tumor）が多いほど腫瘍部位が大きく赤くなる
- ホバーで対応条文リストをポップオーバー表示
- **注意**：アートワークは後続フェーズで精緻化。MVPはシンプルな図形で代替可

### 問題リスト

- テーブルまたはカード形式
- カテゴリ・重要度（high/medium/low）でフィルタリング
- 条文番号クリック → グラフビューの該当ノードにフォーカス

---

## シミュレーションロジック概要

### 変更影響シミュレーション

1. ユーザーが条文ノードを選択
2. `DocumentGraph` の有向エッジを逆引き（「この条文を参照している条文」を取得）
3. BFS（幅優先探索）で直接参照・間接参照を最大Nホップ展開（MVP: N=2）
4. 影響範囲の条文ノードをハイライト表示
5. 影響経路（「A→B→C と伝播する」）をパネルに表示

### 影響スコアの計算

```
importanceScore(clause) = 
  inDegree(clause) * 2        // 参照されている数
  + outDegree(clause) * 1     // 参照している数
  + definedTermUsage(clause)  // 定義用語の使われ方
```

このスコアが高い条文が「心臓」としてモンスタービューにマッピングされる。

---

## テスト戦略

### ユニットテスト（必須）

| テスト対象 | 方針 |
|-----------|------|
| 条文セグメンテーション | `fixtures/input/` の各パターンを入力し、条文数・番号一致を検証 |
| 参照抽出 | 既知の参照パターンで抽出結果の正確性を検証 |
| 定義語抽出 | 定義パターンの各バリエーションで検証 |
| 曖昧表現検出 | 固定辞書のすべてのキーワードが検出されることを確認 |
| 宙吊り参照検出 | 意図的に参照先を欠いたサンプルで検証 |
| 重要度スコア計算 | 既知のグラフ構造に対してスコアが期待通りか検証 |

### インテグレーションテスト（推奨）

- サンプルドキュメント全体を入力として、`DocumentGraph` の構造が期待通りか検証
- `fixtures/expected/` に期待出力（JSON）を置き比較する

### E2Eテスト（MVPでは任意）

- Playwright等を用いたブラウザテストは、UIが安定したフェーズで追加する

### テストデータの準備

`fixtures/input/` に以下のサンプルを用意する：
- `simple-contract.txt` — シンプルな売買契約書（10〜20条）
- `regulation-with-exceptions.md` — 例外・ただし書きが多い社内規程
- `spec-with-dangling-refs.md` — 宙吊り参照を意図的に含む要件定義書
- `contradictions.txt` — 矛盾候補を含む契約書
