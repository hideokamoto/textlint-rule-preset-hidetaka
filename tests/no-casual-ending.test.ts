import { describe, expect, it } from "vitest";
import rule from "../src/rules/no-casual-ending";
import { lint } from "./helpers";

describe("no-casual-ending", () => {
  it.each(["ですね", "ですよね", "でしたね", "だったんです", "なんですよ", "なんです", "ですよ"])(
    "文末の「%s」を検出する",
    async (ending) => {
      const messages = await lint(rule, `これは便利${ending}。\n`);
      expect(messages).toHaveLength(1);
      expect(messages[0]?.message).toContain(`「${ending}」`);
    },
  );

  it.each([
    ["設定を変えるだけで直りますね。", "ますね"],
    ["設定を変えると直りますよね。", "ますよね"],
    ["設定を変えたら直りましたね。", "ましたね"],
    ["設定を変えると直りますよ。", "ますよ"],
    ["設定を変えてみましょうか。", "みましょうか"],
  ])("「%s」の文末を検出する", async (markdown, ending) => {
    const messages = await lint(rule, `${markdown}\n`);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain(`「${ending}」`);
  });

  it("「なんですよ」は「ですよ」としては報告せず、長い方だけを 1 件で報告する", async () => {
    const messages = await lint(rule, "これが原因なんですよ。\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("「なんですよ」");
    expect(messages[0]?.column).toBe(6);
  });

  it("同じ段落の別の文末は、それぞれ報告する", async () => {
    const messages = await lint(rule, "これが原因なんですよ。設定で直りますよ。\n");
    expect(messages.map((message) => message.column)).toEqual([6, 17]);
  });

  it.each(["そうですよと答えました。", "直りますよう調整します。", "試してみましょう。"])(
    "「%s」は検出しない",
    async (markdown) => {
      expect(await lint(rule, `${markdown}\n`)).toHaveLength(0);
    },
  );

  it("検出位置は文末表現の先頭を指す", async () => {
    const messages = await lint(rule, "これは便利ですね。\n");
    expect(messages[0]?.line).toBe(1);
    expect(messages[0]?.column).toBe(6);
  });

  it("「！」「？」で終わる文末も検出する", async () => {
    const messages = await lint(rule, "これは便利ですね！本当ですよね？\n");
    expect(messages).toHaveLength(2);
  });

  it("段落の末尾（句点なし）の文末も検出する", async () => {
    const messages = await lint(rule, "これは便利ですね\n");
    expect(messages).toHaveLength(1);
  });

  it("文中に埋め込まれた「ですね」（引用など）は検出しない", async () => {
    const messages = await lint(rule, "これは「便利ですね」という引用です。\n");
    expect(messages).toHaveLength(0);
  });

  it("リンクテキスト内の「ですね」は検出しない", async () => {
    const messages = await lint(rule, "[便利ですね](https://example.com)という記事です。\n");
    expect(messages).toHaveLength(0);
  });

  it("リンクに続いて文が続く「ですね」は検出しない", async () => {
    const messages = await lint(rule, "これは便利ですね[という話](https://example.com)です。\n");
    expect(messages).toHaveLength(0);
  });

  it("インラインコードに続いて文が続く「ですね」は検出しない", async () => {
    const messages = await lint(rule, "これは便利ですね`foo`です。\n");
    expect(messages).toHaveLength(0);
  });

  it("強調の中で終わっても、強調の後に文が続く「ですね」は検出しない", async () => {
    const messages = await lint(rule, "これは**便利ですね**という話です。\n");
    expect(messages).toHaveLength(0);
  });

  it("強調の中で終わり、強調の後が句点なら検出する", async () => {
    const messages = await lint(rule, "これは**便利ですね**。\n");
    expect(messages).toHaveLength(1);
  });

  it("リンクの直後が句点なら、リンク前の「ですね」は文末ではない", async () => {
    const messages = await lint(rule, "これは便利ですね[注](https://example.com)。\n");
    expect(messages).toHaveLength(0);
  });

  it("引用ブロック内の「ですね」は検出しない", async () => {
    const messages = await lint(rule, "> これは便利ですね。\n");
    expect(messages).toHaveLength(0);
  });

  it("コードブロック内の「ですね」は検出しない", async () => {
    const messages = await lint(rule, "```\nconst x = 'ですね';\n```\n");
    expect(messages).toHaveLength(0);
  });

  it("「ですます」調の通常の文末は検出しない", async () => {
    const messages = await lint(rule, "これは便利です。\n");
    expect(messages).toHaveLength(0);
  });
});
