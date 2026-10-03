# AGENTS.md

## プロジェクト概要

日本語の技術文章（です・ます調）向けの textlint ルールプリセット。
npm に `textlint-rule-preset-hidetaka` として公開している。

- `src/rules/` … ルール本体（各ファイル冒頭のコメントに判定条件）
- `src/util/` … 行単位解析などの共通ユーティリティ
- `dict/` … prh 辞書（`style-rules.yml` / `meta-patterns.yml`）
- `tests/` … vitest。`dict-structure.test.ts` と `no-duplicate-reports.test.ts` が
  辞書の重複・`fixable` 指定漏れを検査する。`preset.test.ts` はビルド済み `lib/` を
  textlint CLI から preset として読む結合テスト

## コマンド

パッケージマネージャは **pnpm**（`packageManager: pnpm@11.27.1`）。npm ではなく pnpm を使う。

```sh
pnpm install
pnpm test          # vitest
pnpm run check     # Biome（lint と format の検査）。check:fix で自動修正
pnpm run lint      # check と同じ（CircleCI テンプレートが参照するエイリアス）
pnpm run typecheck # TypeScript の型検査
pnpm run build     # lib/ へ出力（publish 対象。gitignore 済み）
```

## 開発ルール

- ルールの追加・変更は先に `tests/` へ失敗するテストを書いてから実装する
- 1 つの問題を複数ルールが報告しない設計。評価・列挙・対比の担い手は
  `no-enumeration-with-evaluation` / `no-inline-enumeration` / `no-empty-evaluation`
  に限定し、prh 辞書には載せない

## リリース（自動化済み。手動操作はしない）

main への push をトリガーに CircleCI パイプライン **"npm publish"** が走る。

- **Config Source**: `hideokamoto/circleci-configurations` の
  `workflows/publish/npm-polyrepo-semantic-release.yaml`（このリポジトリには YAML を置かない）
- **流れ**: `test` ジョブ → `release` ジョブで semantic-release（`.releaserc.json`）が
  前回の `v*` タグ以降の Conventional Commits から次の版を判定 → `v*` タグを push →
  npm Trusted Publishing（OIDC）で `npm publish` → GitHub Release を作成
- **Release PR は無い**。main へのマージがそのままリリースになる。CI は main に push しない
  （push するのはタグだけ）
- **トリガー**: `default-branch-pushes`（main への push のみ）

### コミット規約（重要）

semantic-release は Conventional Commits しか見ない。**PR タイトルを
`feat:` / `fix:` / `feat!:` 等にして squash マージする**（マージコミットの subject が
判定対象になる）。

- `feat:` → minor
- `fix:` / `perf:` → patch
- `feat!:` または本文に `BREAKING CHANGE:` → major
- `chore:` / `docs:` / `ci:` / `test:` だけのマージはリリースされない

**コミット本文に `BREAKING CHANGE:` を意図せず書かない。** 書くと major 版が自動で公開される。
過去のコミットは日本語の自由記述だが、これは移行前の履歴であり倣わないこと。

**コミットメッセージは必ず Conventional Commits 形式で書くこと。**
`git commit` 時に husky の `commit-msg` フックが commitlint（
`@commitlint/config-conventional`、設定は `commitlint.config.mjs`）を実行し、
形式外のメッセージは拒否される。フックに失敗したら type/scope/subject を
修正して再コミットする。`--no-verify` で回避しない。
なお squash マージの subject = PR タイトルはこのフックの適用外なので、
PR 作成時のタイトル記入が最終防衛線になる。

### やってはいけないこと

- `package.json` の `version` は自動更新されない。版は Git タグ（`v*`）と GitHub Releases が正。
  手で上げない（npm に出る `package.json` の版はジョブ内で書き換えられたもの）
- `git tag` / `npm version` / `npm publish` / `np` を手動で実行しない
- `CHANGELOG.md` は自動更新されない（0.1.0 までの履歴のみ）。以降のリリースノートは GitHub Releases に載る

## CI 構成

- **PR・push 検証**: GitHub Actions（`.github/workflows/ci.yml`）—
  check / typecheck / test / build（Node 22, 24）
- **公開**: CircleCI（上記の release パイプライン。publish には provenance が付かない
  CircleCI の既知の制約あり）

## トラブルシューティング

| 症状 | 確認先 |
| --- | --- |
| publish が走らない | マージしたコミットが `feat:`/`fix:`/`perf:` 系か。前回の `v*` タグが main の履歴上にあるか |
| タグ push 後に npm 公開が失敗した | 同じコミットの再実行では「リリース済み」と判定され公開されない。`npm view textlint-rule-preset-hidetaka@<版>` で存在を確認し、存在しなければ `git push origin :refs/tags/v<版>` でタグを削除してから release ジョブを再実行する |
| semantic-release が GitHub API 403 / タグ push 失敗 | `github` Context の `GITHUB_TOKEN`（fine-grained PAT）に `contents:write` があり、対象リポジトリがスコープに含まれるか |
| npm publish が ENEEDAUTH | npmjs.com の Trusted Publisher（CircleCI）登録（Org/Project/Pipeline definition ID、Context IDs = npm-publish-guard）。CircleCI では npm >= 11.11.0 が必要（cimg/node:24.21 で充足） |

## セットアップ参照情報（再設定用）

- CircleCI プロジェクト: `gh/hideokamoto/textlint-rule-preset-hidetaka`
- Contexts: `github`（GITHUB_TOKEN）、`npm-publish-guard`（restricted context、シークレット不要）
- npm Trusted Publisher は `npm trust list textlint-rule-preset-hidetaka` で確認できる
