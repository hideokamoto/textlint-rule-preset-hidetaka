import { describe, expect, it } from "vitest";
import rule from "../src/rules/no-emoji-in-heading";
import { lint } from "./helpers";

describe("no-emoji-in-heading", () => {
  it("見出しの絵文字を検出する", async () => {
    const messages = await lint(rule, "## 🚀 リリース手順\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("🚀");
  });

  it("検出位置は絵文字を指す", async () => {
    const messages = await lint(rule, "## 🚀 リリース手順\n");
    expect(messages[0]?.column).toBe(4);
  });

  it("複数の絵文字はそれぞれ報告する", async () => {
    const messages = await lint(rule, "## ✅ 確認項目 📝\n");
    expect(messages).toHaveLength(2);
  });

  it("VS16 付きの絵文字も検出する", async () => {
    const messages = await lint(rule, "## ⚠️ 注意\n");
    expect(messages).toHaveLength(1);
  });

  it.each([
    "## 環境構築\n",
    "## `setup.sh` を実行\n",
    "## `emoji: 🎉` を使う\n",
    "本文の絵文字 🚀 は対象外。\n",
    "- 🚀 箇条書きの絵文字は対象外\n",
  ])("見出し以外・コード内は検出しない:「%s」", async (markdown) => {
    expect(await lint(rule, markdown)).toHaveLength(0);
  });
});
