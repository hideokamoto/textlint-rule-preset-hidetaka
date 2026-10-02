import { describe, expect, it } from "vitest";
import maxBoldDensity from "../src/rules/max-bold-density";
import maxListRatio from "../src/rules/max-list-ratio";
import { lint } from "./helpers";

// 300 字を超える地の文を用意するための行。
const PROSE = "あ".repeat(120);

describe("max-list-ratio", () => {
  it("箇条書き比率が閾値を超えると 1 回報告する", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n- 項目1\n- 項目2\n- 項目3\n- 項目4\n`;
    const messages = await lint(maxListRatio, markdown);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("箇条書きが地の文の 57% を占めています（閾値 25%）");
  });

  it("箇条書きが少なければ報告しない", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n- 項目1\n`;
    expect(await lint(maxListRatio, markdown)).toHaveLength(0);
  });

  it("参照リンクだけの箇条書きは数えない", async () => {
    const links = [
      "- [a](https://example.com/a)",
      "- [b](https://example.com/b)",
      "- [c](https://example.com/c)",
      "- [d](https://example.com/d)",
    ].join("\n");
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n${links}\n`;
    expect(await lint(maxListRatio, markdown)).toHaveLength(0);
  });

  it("短い文書は判定しない", async () => {
    const markdown = "短い文です。\n\n- 項目1\n- 項目2\n- 項目3\n";
    expect(await lint(maxListRatio, markdown)).toHaveLength(0);
  });

  it("コードブロックと引用の中の箇条書きは数えない", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n\`\`\`\n- a\n- b\n- c\n- d\n\`\`\`\n\n> - 引用内の項目\n`;
    expect(await lint(maxListRatio, markdown)).toHaveLength(0);
  });

  it("1) 形式の番号付きリストも数える", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n1) 項目1\n2) 項目2\n3) 項目3\n4) 項目4\n`;
    expect(await lint(maxListRatio, markdown)).toHaveLength(1);
  });

  it.each(["* * *", "- - -", "_ _ _", "***", "---", "___", "*\t*\t*", "   - - - -", "* * *\r"])(
    "区切り線 %j は箇条書きとして数えない",
    async (rule) => {
      const markdown = `${PROSE}\n\n${rule}\n\n${PROSE}\n\n${rule}\n\n${PROSE}\n`;
      expect(await lint(maxListRatio, markdown)).toHaveLength(0);
    },
  );

  it("区切り線は母数にも含めず、本物の箇条書きは数える", async () => {
    const markdown = `${PROSE}\n\n* * *\n\n${PROSE}\n\n- - -\n\n${PROSE}\n\n* 項目1\n* 項目2\n- 項目3\n- 項目4\n`;
    const messages = await lint(maxListRatio, markdown);
    expect(messages).toHaveLength(1);
    // 区切り線を母数に含めると 4 / 9 = 44% になる。地の文 3 行と箇条書き 4 行だけで 4 / 7 = 57%。
    expect(messages[0]?.message).toContain("箇条書きが地の文の 57% を占めています");
    expect(messages[0]?.line).toBe(11);
  });

  it("区切り線と紛らわしい箇条書きは数える", async () => {
    const items = ["- a", "* item", "- -", "* * x"].join("\n");
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n${items}\n`;
    const messages = await lint(maxListRatio, markdown);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("箇条書きが地の文の 57% を占めています");
  });

  it("フロントマターの --- は従来どおり無視する", async () => {
    const markdown = `---\ntitle: テスト\n---\n\n${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n- 項目1\n- 項目2\n- 項目3\n- 項目4\n`;
    const messages = await lint(maxListRatio, markdown);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("箇条書きが地の文の 57% を占めています");
  });

  it("インデントされた参照リンクの箇条書きも数えない", async () => {
    const links = [
      "- 参考資料",
      "  - [a](https://example.com/a)",
      "  - [b](https://example.com/b)",
      "  - [c](https://example.com/c)",
      "  - [d](https://example.com/d)",
    ].join("\n");
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n${links}\n`;
    expect(await lint(maxListRatio, markdown)).toHaveLength(0);
  });

  it("インデント形式のコードブロック内の箇条書きは数えない", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n    - a\n    - b\n    - c\n    - d\n`;
    expect(await lint(maxListRatio, markdown)).toHaveLength(0);
  });

  it("長いフェンスの中にある短いフェンスでコードブロックを閉じない", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n\`\`\`\`md\n\`\`\`\n- a\n- b\n- c\n- d\n\`\`\`\n\`\`\`\`\n`;
    expect(await lint(maxListRatio, markdown)).toHaveLength(0);
  });

  it("threshold をオプションで変えられる", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n- 項目1\n- 項目2\n`;
    expect(await lint(maxListRatio, markdown, { threshold: 0.1 })).toHaveLength(1);
    expect(await lint(maxListRatio, markdown, { threshold: 0.5 })).toHaveLength(0);
  });

  it("複数行の HTML コメント内の箇条書きは数えない", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n<!--\n- a\n- b\n- c\n- d\n-->\n`;
    expect(await lint(maxListRatio, markdown)).toHaveLength(0);
  });

  it("複数行の HTML ブロック内の箇条書きは数えない", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n<div>\n- a\n- b\n- c\n- d\n</div>\n`;
    expect(await lint(maxListRatio, markdown)).toHaveLength(0);
  });
});

describe("max-bold-density", () => {
  it("太字密度が閾値を超えると最初の太字の位置で報告する", async () => {
    // 360 字の地の文に太字 4 個 → 11.1 個/千字（閾値 3）
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n**a** **b** **c** **d**\n`;
    const messages = await lint(maxBoldDensity, markdown);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("太字が多すぎます");
    expect(messages[0]?.line).toBe(7);
  });

  it("インラインコード内のアスタリスクは太字として数えない", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n\`**a** **b** **c** **d**\` は太字の記法です。\n`;
    expect(await lint(maxBoldDensity, markdown)).toHaveLength(0);
  });

  it("インデント形式のコードブロック内の太字は数えない", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n    **a** **b** **c** **d**\n`;
    expect(await lint(maxBoldDensity, markdown)).toHaveLength(0);
  });

  it("太字が少なければ報告しない", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n**a** だけです。\n`;
    expect(await lint(maxBoldDensity, markdown)).toHaveLength(0);
  });

  it("引用とコードブロックの中の太字は数えない", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n> **a** **b**\n\n\`\`\`\n**c** **d**\n\`\`\`\n`;
    expect(await lint(maxBoldDensity, markdown)).toHaveLength(0);
  });

  it("短い文書は判定しない", async () => {
    const markdown = "短い文です。**強調**です。\n";
    expect(await lint(maxBoldDensity, markdown)).toHaveLength(0);
  });

  it("threshold をオプションで変えられる", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n**a** **b**\n`;
    expect(await lint(maxBoldDensity, markdown, { threshold: 1 })).toHaveLength(1);
    expect(await lint(maxBoldDensity, markdown, { threshold: 20 })).toHaveLength(0);
  });

  it("複数行の HTML コメント内の太字は数えない", async () => {
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n<!--\n**a** **b** **c** **d**\n-->\n`;
    expect(await lint(maxBoldDensity, markdown)).toHaveLength(0);
  });

  it("空行で区切られた <details> 内の Markdown の太字は数える", async () => {
    // <details> と </details> の行は Html ノードになり除かれるが、空行で区切った中身は段落として描画される。
    const markdown = `${PROSE}\n\n${PROSE}\n\n${PROSE}\n\n<details>\n<summary>補足</summary>\n\n**a** **b** **c** **d**\n\n</details>\n`;
    const messages = await lint(maxBoldDensity, markdown);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.line).toBe(10);
  });
});
