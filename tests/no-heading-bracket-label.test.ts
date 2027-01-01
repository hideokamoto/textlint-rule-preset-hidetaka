import { describe, expect, it } from "vitest";
import rule from "../src/rules/no-heading-bracket-label";
import { lint } from "./helpers";

describe("no-heading-bracket-label", () => {
  it.each(["## [付録] 設定の一覧\n", "## [Appendix] Settings\n", "## [付録]設定の一覧\n"])(
    "見出しの先頭の角括弧ラベルを検出する: %s",
    async (markdown) => {
      const messages = await lint(rule, markdown);
      expect(messages).toHaveLength(1);
      expect(messages[0]?.column).toBe(4);
    },
  );

  it("メッセージにラベルを含める", async () => {
    const messages = await lint(rule, "## [付録] 設定の一覧\n");
    expect(messages[0]?.message).toContain("「[付録]」");
  });

  it("下線で書いた見出し（Setext）も検出する", async () => {
    const messages = await lint(rule, "[付録] 設定の一覧\n---\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.column).toBe(1);
  });

  it.each(["## [保存]を押す\n", "## [設定]から権限を変える\n", "## [A]または[B]を選ぶ\n"])(
    "直後に助詞が続く画面上の名称は検出しない: %s",
    async (markdown) => {
      expect(await lint(rule, markdown)).toHaveLength(0);
    },
  );

  it("見出しの先頭のリンクは検出しない", async () => {
    expect(await lint(rule, "## [公式ドキュメント](https://example.com) の読み方\n")).toHaveLength(0);
  });

  it("参照形式のリンクは検出しない", async () => {
    expect(
      await lint(rule, "## [公式ドキュメント] の読み方\n\n[公式ドキュメント]: https://example.com\n"),
    ).toHaveLength(0);
  });

  it("見出しの途中の角括弧は検出しない", async () => {
    expect(await lint(rule, "## 設定の一覧 [付録]\n")).toHaveLength(0);
  });

  it("先頭のインラインコードは検出しない", async () => {
    expect(await lint(rule, "## `[default]` の書き方\n")).toHaveLength(0);
  });

  it("コロンが続くラベルは no-heading-colon-label に任せる", async () => {
    expect(await lint(rule, "## [補足]: 設定の一覧\n")).toHaveLength(0);
    expect(await lint(rule, "## [補足]：設定の一覧\n")).toHaveLength(0);
    expect(await lint(rule, "## [補足] : 設定の一覧\n")).toHaveLength(0);
  });

  it("本文の角括弧は検出しない", async () => {
    expect(await lint(rule, "[付録] 設定の一覧です。\n")).toHaveLength(0);
  });
});
