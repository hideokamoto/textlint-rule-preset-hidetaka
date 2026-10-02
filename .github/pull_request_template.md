<!--
PR タイトルは必ず Conventional Commits 形式にしてください。
squash マージのコミット subject = PR タイトルになり、release-please は
これを見てバージョンアップ・リリースを判定します。

形式: <type>(<scope>): <subject>  （例: feat: add no-xxx rule）

- feat / fix / perf : リリースされる
- chore / docs / ci / test / style / build / refactor / revert : リリースされない

形式でないタイトルのままマージすると、エラーも出ず静かにリリースがスキップされます。
-->

## 概要

<!-- この PR で何を・なぜ変えるか -->

## チェックリスト

- [ ] PR タイトルが Conventional Commits 形式になっている
- [ ] `pnpm run check` / `pnpm run typecheck` / `pnpm test` がローカルで通る
