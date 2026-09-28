import { describe, expect, it } from "vitest";
import rule from "../src/rules/no-heading-colon-label";
import { lint } from "./helpers";

describe("no-heading-colon-label", () => {
  it("「注意:」のようなラベル付き見出しを検出する", async () => {
    const messages = await lint(rule, "# 注意: これは重要です\n");
    expect(messages).toHaveLength(1);
  });

  it("検出位置はコロンを指す", async () => {
    const messages = await lint(rule, "# 注意: これは重要です\n");
    expect(messages[0]?.column).toBe(5);
  });

  it("全角コロンのラベル見出しを検出する", async () => {
    const messages = await lint(rule, "## 見出し：ラベル\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("：");
  });

  it("コマンド/slug 形式の許可プレフィックスは検出しない", async () => {
    const messages = await lint(rule, "## next.config.js: 設定変更\n");
    expect(messages).toHaveLength(0);
  });

  it("許可プレフィックスの後に続く追加のコロンは検出する", async () => {
    const messages = await lint(rule, "## next.config.js: 設定変更: 詳細\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.column).toBe(24);
  });

  it("リンクの URL に含まれるコロンは検出しない", async () => {
    const messages = await lint(rule, "## [公式ドキュメント](https://example.com)を読む\n");
    expect(messages).toHaveLength(0);
  });

  it("インラインコード内のコロンは検出しない", async () => {
    const messages = await lint(rule, "## `npm run build:prod` を実行する\n");
    expect(messages).toHaveLength(0);
  });

  it("インラインコードやリンクより後ろのコロンも正しい位置で報告する", async () => {
    const messages = await lint(rule, "## `npm run build:prod` の結果：成功\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.column).toBe(28);
  });

  // 空白区切りの英小文字の並びは、コマンド（npm run build）とラベル（step one）を字面で区別できない。
  // そのため空白を含む前置きは許可せず、コマンドはインラインコードで囲んでもらう。
  it("空白を含む前置き（npm run build:）はラベルとして検出する", async () => {
    const messages = await lint(rule, "## npm run build: 本番ビルド\n");
    expect(messages).toHaveLength(1);
  });

  it("コロンまでインラインコードで囲んだコマンドは検出しない", async () => {
    const messages = await lint(rule, "## `npm run build:` 本番ビルド\n");
    expect(messages).toHaveLength(0);
  });

  it("インラインコードの直後に置いたコロンはラベルとして検出する", async () => {
    const messages = await lint(rule, "## `npm run build`: 本番ビルド\n");
    expect(messages).toHaveLength(1);
  });

  it("英小文字の単語を並べたラベル（step one:）は検出する", async () => {
    const messages = await lint(rule, "## step one: setup\n");
    expect(messages).toHaveLength(1);
  });

  it("本文中のコロンは検出しない", async () => {
    const messages = await lint(rule, "注意: これは本文です。\n");
    expect(messages).toHaveLength(0);
  });
});
