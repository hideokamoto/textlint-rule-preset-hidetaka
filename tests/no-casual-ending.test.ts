import { describe, expect, it } from "vitest";
import rule from "../src/rules/no-casual-ending";
import { lint } from "./helpers";

describe("no-casual-ending", () => {
  it.each(["ですね", "ですよね", "だったんです", "なんですよ"])("文末の「%s」を検出する", async (ending) => {
    const messages = await lint(rule, `これは便利${ending}。\n`);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain(`「${ending}」`);
  });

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
