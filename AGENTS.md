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
  `workflows/publish/npm-polyrepo-release-please.yaml`（このリポジトリには YAML を置かない）
- **流れ**: `test` ジョブ → `release` ジョブで release-please（Conventional Commits から
  版上げコミット・`v*` タグ・GitHub Release を作成）→ 同じジョブ内で npm Trusted
  Publishing（OIDC）により `npm publish`
- **トリガー**: `default-branch-pushes`（main への push のみ）

### コミット規約（重要）

release-please は Conventional Commits しか見ない。**PR タイトルを
`feat:` / `fix:` / `feat!:` 等にして squash マージする**（マージコミットの subject が
判定対象になる）。`chore:` / `docs:` / `ci:` / `test:` だけのマージはリリースされない。
過去のコミットは日本語の自由記述だが、これは移行前の履歴であり倣わないこと。

**コミットメッセージは必ず Conventional Commits 形式で書くこと。**
`git commit` 時に husky の `commit-msg` フックが commitlint（
`@commitlint/config-conventional`、設定は `commitlint.config.mjs`）を実行し、
形式外のメッセージは拒否される。フックに失敗したら type/scope/subject を
修正して再コミットする。`--no-verify` で回避しない。
なお squash マージの subject = PR タイトルはこのフックの適用外なので、
PR 作成時のタイトル記入が最終防衛線になる。

### やってはいけないこと

- `package.json` の `version` を手で上げない（release-please が管理）
- `git tag` / `npm version` / `npm publish` / `np` を手動で実行しない
- `CHANGELOG.md` を手で編集しない（release-please が生成・追記する）
- `.release-please-manifest.json` が最終リリースバージョンの正。手で触らない

## CI 構成

- **PR・push 検証**: GitHub Actions（`.github/workflows/ci.yml`）—
  check / typecheck / test / build（Node 22, 24）
- **公開**: CircleCI（上記の release パイプライン。publish には provenance が付かない
  CircleCI の既知の制約あり）

## トラブルシューティング

| 症状 | 確認先 |
| --- | --- |
| publish が走らない | マージしたコミットが `feat:`/`fix:` 系か。manifest のバージョンが最新タグと一致するか |
| release-please が GitHub API 403 | `github` Context の `GITHUB_TOKEN`（fine-grained PAT）に `contents:write` + `pull_requests:read` があり、対象リポジトリがスコープに含まれるか |
| npm publish が ENEEDAUTH | npmjs.com の Trusted Publisher（CircleCI）登録（Org/Project/Pipeline definition ID、Context IDs = npm-publish-guard）。CircleCI では npm >= 11.11.0 が必要（cimg/node:24.21 で充足） |

## セットアップ参照情報（再設定用）

- CircleCI プロジェクト: `gh/hideokamoto/textlint-rule-preset-hidetaka`
- Contexts: `github`（GITHUB_TOKEN）、`npm-publish-guard`（restricted context、シークレット不要）
- npm Trusted Publisher は `npm trust list textlint-rule-preset-hidetaka` で確認できる
