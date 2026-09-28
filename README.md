# textlint-rule-preset-hidetaka

日本語の技術文章（です・ます調）向けの textlint ルールプリセットです。
hideokamoto の執筆リポジトリで運用してきたカスタムルールのうち、媒体に依存しないものをまとめています。

## インストール

```sh
npm install --save-dev textlint textlint-rule-preset-hidetaka
```

textlint 15 以降が必要です。

## 使い方

`.textlintrc.json` にプリセットを追加します。

```json
{
  "rules": {
    "preset-hidetaka": true
  }
}
```

一部のルールだけを無効にする場合は、ルール名に `false` を指定します。

```json
{
  "rules": {
    "preset-hidetaka": {
      "no-casual-ending": false
    }
  }
}
```

報告される ruleId は `hidetaka/<ルール名>` です（例: `hidetaka/no-casual-ending`）。

## ルール

| ルール | 検出するもの |
| --- | --- |
| `no-casual-ending` | 文末の「ですね」「ですよね」「だったんです」「なんですよ」。引用・リンク・コード内は対象外 |
| `no-consecutive-same-ending` | 同じ見出しの中で、同じ敬体の文末（「です。」「します。」など）が 3 文以上続く箇所。箇条書きは対象外 |
| `no-heading-colon-label` | 「注意: 〜」「見出し：ラベル」のような、コロンでラベルを付けた見出し。`next.config.js:` のような空白を含まない前置きと、インラインコード内のコロンは許可 |

各ルールの判定条件の詳細は `src/rules/` の各ファイル冒頭のコメントにあります。

## サポート範囲

作者の執筆スタイルに合わせたルール集です。issue と pull request は受け付けますが、対応や対応時期は保証しません。

## 開発

```sh
npm install
npm test          # vitest
npm run check     # Biome（lint と format の検査）
npm run typecheck # TypeScript の型検査
npm run build     # lib/ へビルド
```

ルールを追加・変更するときは、先に `tests/` へ失敗するテストを書いてから実装します。
`tests/preset.test.ts` はビルド済みの `lib/` を textlint CLI から preset として読み込む結合テストです。

## ライセンス

MIT
