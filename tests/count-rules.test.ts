import { describe, expect, it } from "vitest";
import maxNiOite from "../src/rules/max-ni-oite";
import maxSentenceInitialConjunction from "../src/rules/max-sentence-initial-conjunction";
import { lint } from "./helpers";

describe("max-sentence-initial-conjunction", () => {
  it("文頭の接続表現が記事全体で 4 件あれば、最初の出現位置で 1 回報告する", async () => {
    const messages = await lint(maxSentenceInitialConjunction, "# t\n\nさらに A。\nまた B。\n加えて C。\nさらに D。\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("記事全体で 4 件あります（閾値 4、さらに: 2, また: 1, 加えて: 1）");
    expect(messages[0]?.line).toBe(3);
    expect(messages[0]?.column).toBe(1);
  });

  it("段落をまたいで数える", async () => {
    const messages = await lint(maxSentenceInitialConjunction, "さらに A。\n\nまた B。\n\n加えて C。\n\nまた D。\n");
    expect(messages).toHaveLength(1);
  });

  it("「または」は数えない", async () => {
    const markdown = "AまたはB。CまたはD。EまたはF。GまたはHを選べます。\n";
    expect(await lint(maxSentenceInitialConjunction, markdown)).toHaveLength(0);
  });

  it("文中の「さらに」は数えない", async () => {
    const markdown = "これでさらに速くなり、さらに軽くなり、さらに安く、さらに楽です。\n";
    expect(await lint(maxSentenceInitialConjunction, markdown)).toHaveLength(0);
  });

  it("threshold と patterns をオプションで変えられる", async () => {
    const options = { threshold: 2, patterns: ["なお"] };
    expect(await lint(maxSentenceInitialConjunction, "なお A。なお B。\n", options)).toHaveLength(1);
  });
});

describe("max-ni-oite", () => {
  it("「において」が 3 件あれば 1 回報告する", async () => {
    const messages = await lint(maxNiOite, "設定において重要。\n実行において確認。\n結果において問題なし。\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("記事全体で 3 件あります（閾値 3）");
    expect(messages[0]?.column).toBe(3);
  });

  it("コードブロック内は数えない", async () => {
    expect(await lint(maxNiOite, "設定において重要。\n\n```\nにおいて\nにおいて\n```\n")).toHaveLength(0);
  });
});
