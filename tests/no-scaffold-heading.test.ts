import { describe, expect, it } from "vitest";
import rule from "../src/rules/no-scaffold-heading";
import { lint } from "./helpers";

describe("no-scaffold-heading", () => {
  it.each(["# まとめ\n", "## まとめ\n", "### まとめ\n"])("語だけの見出し「%s」を検出する", async (markdown) => {
    expect(await lint(rule, markdown)).toHaveLength(1);
  });

  it("「まとめ：〜」のように語に続くラベル見出しも検出する", async () => {
    expect(await lint(rule, "## まとめ：実行結果\n")).toHaveLength(1);
  });

  it("見出しの前後に絵文字があっても検出する", async () => {
    expect(await lint(rule, "## 📝 まとめ\n")).toHaveLength(1);
  });

  it.each(["## 👋🏻 まとめ\n", "## 👩‍💻 まとめ\n"])(
    "肌色修飾や ZWJ 結合の絵文字があっても検出する:「%s」",
    async (markdown) => {
      expect(await lint(rule, markdown)).toHaveLength(1);
    },
  );

  it("インラインコードの外にある語の位置を報告する", async () => {
    const messages = await lint(rule, "## `まとめ` まとめ\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.column).toBe(10);
  });

  it("検出位置は見出し内の語を指す", async () => {
    const messages = await lint(rule, "## 📝 まとめ\n");
    expect(messages[0]?.column).toBe(7);
  });

  it.each([
    "## まとめと今後\n",
    "## まとめ方\n",
    "## 実装のまとめ\n",
    "## まとめサイトを作る\n",
    "まとめ\n",
    "本文にまとめと書く。\n",
    "## `まとめ`\n",
    "## ``まとめ`x``\n",
  ])("語だけでない・本文・コード内は検出しない:「%s」", async (markdown) => {
    expect(await lint(rule, markdown)).toHaveLength(0);
  });

  it("words オプションで対象語を変えられる", async () => {
    expect(await lint(rule, "## おわりに\n", { words: ["おわりに"] })).toHaveLength(1);
    expect(await lint(rule, "## まとめ\n", { words: ["おわりに"] })).toHaveLength(0);
  });
});
