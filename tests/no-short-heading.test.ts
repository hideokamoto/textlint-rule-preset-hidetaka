import { describe, expect, it } from "vitest";
import rule from "../src/rules/no-short-heading";
import { lint } from "./helpers";

describe("no-short-heading", () => {
  it.each(["## 感想\n", "## 対応\n", "### 例\n", "感想\n---\n"])(
    "2 文字以下の見出しを検出する: %s",
    async (markdown) => {
      expect(await lint(rule, markdown)).toHaveLength(1);
    },
  );

  it("メッセージに見出しと文字数を含める", async () => {
    const messages = await lint(rule, "## 感想\n");
    expect(messages[0]?.message).toContain("「感想」の 2 文字");
    expect(messages[0]?.column).toBe(4);
  });

  it.each(["## まとめ\n", "## 使い方\n", "## 導入した感想\n"])(
    "3 文字以上の見出しは検出しない: %s",
    async (markdown) => {
      expect(await lint(rule, markdown)).toHaveLength(0);
    },
  );

  it("リンクの URL は数えず、リンクの文字だけを数える", async () => {
    expect(await lint(rule, "## [参考](https://example.com)\n")).toHaveLength(1);
  });

  it("強調の記号は数えない", async () => {
    expect(await lint(rule, "## **対応**\n")).toHaveLength(1);
  });

  it("インラインコードは中身の文字を数える", async () => {
    expect(await lint(rule, "## `ls`\n")).toHaveLength(1);
    expect(await lint(rule, "## `grep`\n")).toHaveLength(0);
  });

  it("絵文字は数えない。絵文字だけの見出しは no-emoji に任せる", async () => {
    expect(await lint(rule, "## 🎉 感想\n")).toHaveLength(1);
    expect(await lint(rule, "## 感🎉想\n")).toHaveLength(1);
    expect(await lint(rule, "## 🎉\n")).toHaveLength(0);
  });

  it("no-emoji が対象外にするキーボード記号は、文字として数える", async () => {
    expect(await lint(rule, "## ⏏操作\n")).toHaveLength(0);
  });

  it("異体字セレクターのような見えない文字は数えない", async () => {
    expect(await lint(rule, "## ⏏\uFE0E操\n")).toHaveLength(1);
  });

  it("画像だけの見出しは検出しない", async () => {
    expect(await lint(rule, "## ![図](https://example.com/a.png)\n")).toHaveLength(0);
  });

  it("中身のない見出しを検出する", async () => {
    const messages = await lint(rule, "##\n\n本文です。\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("空");
  });

  it("maxLength で上限を変えられる", async () => {
    expect(await lint(rule, "## まとめ\n", { maxLength: 3 })).toHaveLength(1);
    expect(await lint(rule, "## 感想\n", { maxLength: 1 })).toHaveLength(0);
  });

  // 深さ 2〜3 の「前提」は prh-style-rules が「事前準備」への書き換えとして報告する。
  it("prh-style-rules が報告する見出しの「前提」は検出しない", async () => {
    expect(await lint(rule, "## 前提\n")).toHaveLength(0);
    expect(await lint(rule, "### 前提\n")).toHaveLength(0);
    expect(await lint(rule, "#### 前提\n")).toHaveLength(1);
    // 強調・コード・リンクの中は prh-style-rules が見出しの「前提」として照合しないため、ここで報告する。
    expect(await lint(rule, "## **前提**\n")).toHaveLength(1);
    expect(await lint(rule, "## `前提`\n")).toHaveLength(1);
    // 絵文字が付いた「前提」も prh-style-rules は照合しない。
    expect(await lint(rule, "## 前提🎉\n")).toHaveLength(1);
    expect(await lint(rule, "## 🎉 前提\n")).toHaveLength(1);
  });

  it("本文の短い段落は検出しない", async () => {
    expect(await lint(rule, "対応\n")).toHaveLength(0);
  });
});
