# textlint-rule-preset-hidetaka

[![npm version](https://img.shields.io/npm/v/textlint-rule-preset-hidetaka)](https://www.npmjs.com/package/textlint-rule-preset-hidetaka)

日本語の技術文章（です・ます調）向けの textlint ルールプリセットです。
文末表現・見出しの書き方と、LLM が書きがちな言い回しを検出します。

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

既定で無効のルール（重大度の列が「既定で無効」のもの）は、ルール名にオプションを指定すると有効になります。

```json
{
  "rules": {
    "preset-hidetaka": {
      "no-inline-enumeration": { "severity": "warning" }
    }
  }
}
```

報告される ruleId は `hidetaka/<ルール名>` です（例: `hidetaka/no-casual-ending`）。

## ルール

重大度の列が warning のルールは、指摘があっても textlint の終了コードを 1 にしません。

| ルール | 重大度 | 検出するもの |
| --- | --- | --- |
| `no-casual-ending` | error | 文末の「ですね」「ますよね」「ましたね」「なんです」「ですよ」「みましょうか」などの話し言葉。引用・リンク・コード内は対象外 |
| `no-consecutive-same-ending` | error | 同じ見出しの中で、同じ敬体の文末（「です。」「します。」など）が 3 文以上続く箇所。箇条書きは対象外 |
| `no-heading-colon-label` | error | 「注意: 〜」「見出し：ラベル」のような、コロンでラベルを付けた見出し。`next.config.js:` のような空白を含まない前置きと、インラインコード内のコロンは許可 |
| `no-heading-bracket-label` | error | 「[付録] 〜」のような、角括弧のラベルで始まる見出し。「[保存]を押す」のように助詞が続く画面上の名称と、リンク・インラインコードは対象外 |
| `no-trailing-colon` | error | 「結果は以下の通り：」のような、段落と箇条書きの行末のコロン。コロンのみの行（`:::` など）は対象外 |
| `no-emoji` | error | 本文・見出し・箇条書きの絵文字。⌘ などのキーボード記号は対象外。引用・コード内は対象外 |
| `no-em-dash` | error | 「——」（em ダッシュ・ホリゾンタルバー）の使用。句読点や助詞への置き換えを促す |
| `no-plain-style-ending` | error | です・ます調に紛れ込んだ「だ」「だった」「こと」「すること」と、動詞の終止形（「出る」「する」など）。「である」は対象外 |
| `no-enumeration-with-evaluation` | error | 中黒「・」の列挙や「ではなく」「と言っても」の対比と、「が重要です」「の方が単純です」のような評価の締めが同じ行にある文。「特に効く」は単独でも検出 |
| `no-inline-enumeration` | 既定で無効 | 中黒「・」で 3 つ以上を並べた行と「ではなく」「と言っても」の対比。評価の締めがある行は `no-enumeration-with-evaluation` が報告する。「`text()` ではなく `json()` で」のような技術的な言い分けも区別せずに検出するため、既定では無効 |
| `no-empty-evaluation` | warning | 「が重要です」「が鍵です」「の方が単純です」「ということです」「効果的です」「が効きます」「のは当然です」のような評価の締め。列挙・対比がある行と「特に効く」は `no-enumeration-with-evaluation` が報告する |
| `no-count-preview` | warning | 「重要なポイントは3つです」「理由は三つあります」のような、続く項目の数だけを先に告げる予告。数は 3 に限る（「対処方法は2つあります」のような案内は検出しない）。「以下の3つの観点」は `prh-meta-patterns` が「以下の」として報告する |
| `no-fragment-run` | warning | 「速い。軽い。安い。」のような、1〜4 字の短い文が 3 つ以上続く箇所。書き手が意図した間や言葉遊び（「たぶん。きっと。おそらく。」）も検出するため warning にしている。かぎかっこの中は伏せて数える。「便利です。簡単です。安全です。」のような「です」「ます」の文は `no-consecutive-same-ending` が報告する |
| `no-koto-ending-list` | error | 「〜すること。」で終わる短い項目が 3 つ以上続く箇条書き |
| `no-label-colon-list` | warning | 「ラベル: 説明」形式の項目が続く箇条書き（オプション `minRun`、既定 3） |
| `no-code-block-after-intro` | error | 「本記事では〜紹介します。」の直後に説明なしで始まるコードブロック |
| `no-bare-url-reference` | error | 「次を参照。」「〜を参照してください。」の直後に URL だけを置く書き方 |
| `no-bold-line-start` | error | 行頭が太字（`**`）で始まる本文の行。箇条書きの項目は対象外 |
| `no-scaffold-heading` | warning | 「## まとめ」のような、語だけを置いた見出し（オプション `words`、既定は `まとめ`） |
| `no-short-heading` | warning | 「感想」「対応」のような 2 文字以下の見出し（オプション `maxLength`、既定 2）。リンクの URL と絵文字は数えない |
| `no-sub-numbering` | error | 見出しや本文の行頭の「1-1.」のような枝番 |
| `no-english-boilerplate` | error | "It's important to note" のような英語の定型句 |
| `no-repeated-sentence-opening` | warning | 同じ段落で、連続する文が同じ「〜は、」の書き出しで始まる箇所 |
| `max-sentence-initial-conjunction` | warning | 文頭の「さらに」「また」「加えて」が記事全体で 4 件以上（オプション `threshold`・`patterns`） |
| `max-ni-oite` | warning | 「において」が記事全体で 3 件以上（オプション `threshold`） |
| `max-list-ratio` | warning | 箇条書きの行が地の文の 25% 超（オプション `threshold`）。`- [タイトル](url)` の参照リンクの列は数えない |
| `max-bold-density` | warning | 太字が地の文 1,000 字あたり 3 個超（オプション `threshold`） |
| `prh-style-rules` | error | `dict/style-rules.yml` の語（LLM 口調、章立ての予告文、エンジニアスラング、表記ゆれなど）。[prh](https://github.com/prh/prh) の辞書として検査する |
| `prh-meta-patterns` | error | `dict/meta-patterns.yml` の語（構造的メタ叙述、まとめ再掲、「以下の」などの候補）。候補を広く拾うため、`prh-style-rules` より誤検出が多い |

各ルールの判定条件の詳細は `src/rules/` の各ファイル冒頭のコメントにあります。
prh ルールの語と除外条件は `dict/` の YAML にあります。リンク・引用・強調・コードの中は検査しません。
辞書の語の一部は、Qiita 記事の分析（[生成AI以前と以後でエンジニアの文章はどう変わったのか](https://nyosegawa.com/posts/qiita-writing-before-after-ai/)）を参照しています。
見出しの先頭は、Markdown の行と同じく `## ` を付けた文字列で照合するため、見出しの深さを条件にしたパターンを書けます。

### prh ルールと `--fix`

prh ルールの多くは、置換先（`expected`）が「（具体的な内容を書く）」のような書き直しの指示です。
これらは報告だけして、`textlint --fix` でも本文を書き換えません。
`--fix` で書き換えるのは、辞書で `fixable: true` を指定したルール（「本稿」→「本記事」など、置換先が実際の語のもの）だけです。

1 つの問題を 2 つのルールが報告しないように、評価の締め・列挙・対比は `no-enumeration-with-evaluation`・`no-inline-enumeration`・`no-empty-evaluation` だけが受け持ち、prh 辞書には載せません。
2 つの辞書も同じ語を重ねて検出しないように分けています。辞書に語を足すときは、`tests/dict-structure.test.ts` が
`fixable` の指定漏れ・辞書間の重複・リポジトリ外への参照を、`tests/no-duplicate-reports.test.ts` がルール間の重複を検査します。

## 開発

```sh
pnpm install
pnpm test          # vitest
pnpm run check     # Biome（lint と format の検査）
pnpm run typecheck # TypeScript の型検査
pnpm run build     # lib/ へビルド
```

ルールを追加・変更するときは、先に `tests/` へ失敗するテストを書いてから実装します。
`tests/preset.test.ts` はビルド済みの `lib/` を textlint CLI から preset として読み込む結合テストです。

## リリース

リリースは CircleCI が自動で行います。Conventional Commits 形式の PR を main にマージすると、
[semantic-release](https://github.com/semantic-release/semantic-release) が前回のリリースタグ以降の
コミットから次の版を判定し、Git タグの push、npm Trusted Publishing（OIDC）での `npm publish`、
GitHub Release の作成までを続けて実行します。Release PR はありません。

| コミット例 | バージョン bump |
| --- | --- |
| `fix: ...` / `perf: ...` | patch |
| `feat: ...` | minor |
| `feat!: ...` / `fix!: ...` / 本文に `BREAKING CHANGE:` | major |
| `chore:` / `ci:` / `docs:` / `test:` | リリースしない |

- `package.json` の `version` と `CHANGELOG.md` は自動更新されません。公開された版は
  Git タグと [GitHub Releases](https://github.com/hideokamoto/textlint-rule-preset-hidetaka/releases) が正です。
- タグを手で打ったり、`npm publish` を手で実行したりしないでください。
- コミット本文に `BREAKING CHANGE:` を意図せず書かないでください。書くと major 版が自動で公開されます。

タグの push 後に npm 公開だけが失敗した場合は、同じコミットを再実行しても「リリース済み」と判定されて
公開されません。`npm view textlint-rule-preset-hidetaka@<版>` でその版が npm に存在するかを確認し、
存在しなければ `git push origin :refs/tags/v<版>` でタグを削除してから release ジョブを再実行してください。

パイプラインの定義は
[circleci-configurations の `workflows/publish/npm-polyrepo-semantic-release.yaml`](https://github.com/hideokamoto/circleci-configurations/blob/main/workflows/publish/npm-polyrepo-semantic-release.yaml)
を Config Source として共有利用しています（復旧手順の詳細は同リポジトリの
[workflows/publish/README.md の「公開が途中で失敗したら（semantic-release 版）」](https://github.com/hideokamoto/circleci-configurations/blob/main/workflows/publish/README.md#公開が途中で失敗したらsemantic-release-版)）。

## 謝辞

辞書の語彙リストと検出パターンの一部、`max-bold-density`・`max-list-ratio` の判定基準、`no-count-preview`・`no-fragment-run` の判定式は、
[yomiyasu](https://github.com/nanaism/yomiyasu)（nanaism / ALGO ARTIS、MIT License）を参考にしています。
ライセンスの表記は [NOTICE](NOTICE) を参照してください。

## ライセンス

MIT
