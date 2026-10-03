<!--
PR タイトルは必ず Conventional Commits 形式にしてください。
squash マージのコミット subject = PR タイトルになり、semantic-release は
これを見てバージョンアップ・リリースを判定します（main へのマージで即リリース）。

形式: <type>(<scope>): <subject>  （例: feat: add no-xxx rule）

- feat : minor / fix・perf : patch としてリリースされる
- feat! や本文の BREAKING CHANGE: : major としてリリースされる（意図せず書かないこと）
- chore / docs / ci / test / style / build / refactor / revert : リリースされない

形式でないタイトルのままマージすると、エラーも出ず静かにリリースがスキップされます。
-->

## 概要

<!-- この PR で何を・なぜ変えるか -->

## チェックリスト

- [ ] PR タイトルが Conventional Commits 形式になっている
- [ ] `pnpm run check` / `pnpm run typecheck` / `pnpm test` がローカルで通る
