import { describe, expect, it } from "vitest";
import noBoldLineStart from "../src/rules/no-bold-line-start";
import noCodeBlockAfterIntro from "../src/rules/no-code-block-after-intro";
import noEnglishBoilerplate from "../src/rules/no-english-boilerplate";
import noSubNumbering from "../src/rules/no-sub-numbering";
import { lint } from "./helpers";

describe("no-bold-line-start", () => {
  it("太字の語句で始まり句点で終わる行を検出する", async () => {
    const messages = await lint(noBoldLineStart, "**太字で始まる書き出し**。\n");
    expect(messages[0]?.message).toContain("句点で終わる行です");
  });

  it("行頭が太字の行を検出する", async () => {
    const messages = await lint(noBoldLineStart, "**太字で始まる書き出し。**\n");
    expect(messages[0]?.message).toContain("行頭が太字で始まっています");
  });

  it("箇条書きの項目は検出しない", async () => {
    expect(await lint(noBoldLineStart, "- **項目**。\n")).toHaveLength(0);
  });

  it("文中の太字は検出しない", async () => {
    expect(await lint(noBoldLineStart, "ここは**太字**です。\n")).toHaveLength(0);
  });
});

describe("no-sub-numbering", () => {
  it("本文の行頭の枝番を検出する", async () => {
    const messages = await lint(noSubNumbering, "1-1. 機械的な小見出し\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("「1-1」");
    expect(messages[0]?.column).toBe(1);
  });

  it("見出しの枝番を検出し、位置は枝番を指す", async () => {
    const messages = await lint(noSubNumbering, "## 2-3 手順\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.column).toBe(4);
  });

  it("「2024-01」のような年月は検出しない", async () => {
    expect(await lint(noSubNumbering, "2024-01 のリリースで変わりました。\n")).toHaveLength(0);
  });
});

describe("no-english-boilerplate", () => {
  it("英語の定型句を検出し、該当する文言を示す", async () => {
    const messages = await lint(noEnglishBoilerplate, "It's important to note that the gate must pass.\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("「It's important to note」");
  });

  it("インラインコード内は検出しない", async () => {
    expect(await lint(noEnglishBoilerplate, "`It is important to note` という定型です。\n")).toHaveLength(0);
  });
});

describe("no-code-block-after-intro", () => {
  it("「本記事では〜紹介します。」の直後のコードブロックを検出する", async () => {
    const markdown = "---\ntitle: d\n---\n本記事では、設定手順を紹介します。\n\n```yaml\nx\n```\n";
    const messages = await lint(noCodeBlockAfterIntro, markdown);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.line).toBe(4);
    expect(messages[0]?.message).toContain("コードブロック（6 行目）");
  });

  it("引用の中は検出しない", async () => {
    const markdown = "> 本記事では、設定手順を紹介します。\n>\n> ```yaml\n> x\n> ```\n";
    expect(await lint(noCodeBlockAfterIntro, markdown)).toHaveLength(0);
  });

  it("間に説明の段落があれば検出しない", async () => {
    const markdown = "本記事では、設定手順を紹介します。\n\n次の設定を使います。\n\n```yaml\nx\n```\n";
    expect(await lint(noCodeBlockAfterIntro, markdown)).toHaveLength(0);
  });
});
