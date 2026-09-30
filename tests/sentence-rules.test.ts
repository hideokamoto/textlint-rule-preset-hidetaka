import { describe, expect, it } from "vitest";
import noBareUrlReference from "../src/rules/no-bare-url-reference";
import noPlainStyleEnding from "../src/rules/no-plain-style-ending";
import noRepeatedSentenceOpening from "../src/rules/no-repeated-sentence-opening";
import { lint } from "./helpers";

describe("no-plain-style-ending", () => {
  it.each([
    ["この設定を入れるのは、動作を確かめられるからだ。", "常体の「だ」"],
    ["キャッシュを共有するためだ。", "常体の「だ」"],
    ["前回の結果は失敗だった。", "常体の「だった」"],
    ["バージョンは 20 以上にすること。", "「すること」止め"],
    ["実行すると、次のような行が出る。", "動詞の終止形「出る」"],
  ])("「%s」を検出する", async (text, description) => {
    const messages = await lint(noPlainStyleEnding, `${text}\n`);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain(`文末が${description}です`);
  });

  it("検出位置は文末表現の先頭を指す", async () => {
    const messages = await lint(noPlainStyleEnding, "前回の結果は失敗だった。\n");
    expect(messages[0]?.column).toBe(9);
  });

  it("です・ます調の文は検出しない", async () => {
    expect(await lint(noPlainStyleEnding, "設定を確かめられます。追加インストールは不要です。\n")).toHaveLength(0);
  });

  it("「である」は検出しない（文体混在ルールに任せる）", async () => {
    expect(await lint(noPlainStyleEnding, "digest は不変である。\n")).toHaveLength(0);
  });

  it("引用・箇条書き・見出しは検出しない", async () => {
    const markdown = "> 引用ではこうだ。\n\n- 項目にすること。\n\n## 見出しだ。\n";
    expect(await lint(noPlainStyleEnding, markdown)).toHaveLength(0);
  });
});

describe("no-repeated-sentence-opening", () => {
  it("連続する文が同じ「〜は、」で始まる箇所を検出する", async () => {
    const markdown = "このツールでは、設定を確認します。\nこのツールでは、結果を記録します。\n";
    const messages = await lint(noRepeatedSentenceOpening, markdown);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.line).toBe(2);
    expect(messages[0]?.message).toContain("「このツールでは、」");
  });

  it("同じ行の中で続く文も検出する", async () => {
    const markdown = "このツールでは、設定を確認します。このツールでは、結果を記録します。\n";
    expect(await lint(noRepeatedSentenceOpening, markdown)).toHaveLength(1);
  });

  it("段落が分かれていれば検出しない", async () => {
    const markdown = "このツールでは、設定を確認します。\n\nこのツールでは、結果を記録します。\n";
    expect(await lint(noRepeatedSentenceOpening, markdown)).toHaveLength(0);
  });
});

describe("no-bare-url-reference", () => {
  it("「次を参照。」の後の段落が URL だけなら検出する", async () => {
    const markdown = "導入ガイドは次を参照。\n\nhttps://example.com/docs/getting-started/\n";
    const messages = await lint(noBareUrlReference, markdown);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.line).toBe(1);
  });

  it("「参照してください。」の次の行が URL だけなら検出する", async () => {
    const markdown = "キーの詳細はリファレンスを参照してください。\nhttps://example.com/docs/reference/\n";
    expect(await lint(noBareUrlReference, markdown)).toHaveLength(1);
  });

  it("文中に Markdown のリンクを埋め込んだ文は検出しない", async () => {
    const markdown = "導入手順は[導入ガイド](https://example.com/docs/)にまとまっています。\n";
    expect(await lint(noBareUrlReference, markdown)).toHaveLength(0);
  });

  it("参照の文の後がコードブロックなら検出しない", async () => {
    expect(await lint(noBareUrlReference, "正は次のとおりです。\n\n```bash\necho ok\n```\n")).toHaveLength(0);
  });
});
