import { describe, expect, it } from "vitest";
import noKotoEndingList from "../src/rules/no-koto-ending-list";
import noLabelColonList from "../src/rules/no-label-colon-list";
import { lint } from "./helpers";

describe("no-koto-ending-list", () => {
  it("「〜すること。」の項目が 3 つ続くと各項目を報告する", async () => {
    const messages = await lint(noKotoEndingList, "- 検証すること。\n- 記録すること。\n- 公開すること。\n");
    expect(messages.map((message) => message.line)).toEqual([1, 2, 3]);
  });

  it("2 項目までは検出しない", async () => {
    expect(await lint(noKotoEndingList, "- 検証すること。\n- 記録すること。\n- 公開します。\n")).toHaveLength(0);
  });
});

describe("no-label-colon-list", () => {
  it("「ラベル: 説明」の項目が 3 つ続く箇条書きを 1 回報告する", async () => {
    const messages = await lint(noLabelColonList, "- key: one\n- key: two\n- key: three\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("3 項目続いています（1〜3 行目）");
  });

  it("minRun オプションで連続数の下限を変えられる", async () => {
    const markdown = "- key: one\n- key: two\n- key: three\n";
    expect(await lint(noLabelColonList, markdown, { minRun: 4 })).toHaveLength(0);
  });

  it("途中に「ラベル: 説明」でない項目があれば連続が途切れる", async () => {
    expect(await lint(noLabelColonList, "- key: one\n- 説明だけの項目\n- key: two\n- key: three\n")).toHaveLength(0);
  });

  it.each([
    ["URL だけの項目", "- https://example.com/a\n- https://example.com/b\n- https://example.com/c\n"],
    [
      "リンクの項目",
      "- [公式](https://example.com/a)\n- [仕様](https://example.com/b)\n- [記事](https://example.com/c)\n",
    ],
    ["URL を含む項目", "- 公式 https://example.com/a\n- 仕様 https://example.com/b\n- 記事 https://example.com/c\n"],
  ])("URL のスキームのコロンをラベルの区切りとみなさない（%s）", async (_, markdown) => {
    expect(await lint(noLabelColonList, markdown)).toHaveLength(0);
  });

  it("説明が URL の「ラベル: URL」の項目は検出する", async () => {
    const markdown = "- 公式: https://example.com/a\n- 仕様: https://example.com/b\n- 記事: https://example.com/c\n";
    expect(await lint(noLabelColonList, markdown)).toHaveLength(1);
  });
});

describe("引用の中の箇条書き", () => {
  it("no-koto-ending-list は検出しない", async () => {
    expect(await lint(noKotoEndingList, "> - 検証すること。\n> - 記録すること。\n> - 公開すること。\n")).toHaveLength(
      0,
    );
  });

  it("no-label-colon-list は検出しない", async () => {
    expect(await lint(noLabelColonList, "> - key: one\n> - key: two\n> - key: three\n")).toHaveLength(0);
  });
});
