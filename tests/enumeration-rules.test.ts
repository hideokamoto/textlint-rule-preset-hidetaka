import { describe, expect, it } from "vitest";
import noEmptyEvaluation from "../src/rules/no-empty-evaluation";
import noEnumerationWithEvaluation from "../src/rules/no-enumeration-with-evaluation";
import noInlineEnumeration from "../src/rules/no-inline-enumeration";
import { lint } from "./helpers";

describe("no-enumeration-with-evaluation", () => {
  it("中黒の列挙と評価の締めが同じ行にある文を検出する", async () => {
    const messages = await lint(
      noEnumerationWithEvaluation,
      "lint・型検査・テストでは、手作業より自動化の方が単純です。\n",
    );
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("評価の締めが同じ行にあります");
  });

  it("「特に効く」は列挙がなくても検出する", async () => {
    const messages = await lint(noEnumerationWithEvaluation, "この設定は特に効きます。\n");
    expect(messages[0]?.message).toContain("「特に効く」");
  });

  it("列挙だけで評価の締めがない行は検出しない", async () => {
    expect(await lint(noEnumerationWithEvaluation, "lint・型検査・テストを順に設定します。\n")).toHaveLength(0);
  });

  it("検出位置は行の先頭を指す", async () => {
    const messages = await lint(noEnumerationWithEvaluation, "前置きです。\nlint・型検査・テストが重要です。\n");
    expect(messages[0]?.line).toBe(2);
    expect(messages[0]?.column).toBe(1);
  });
});

describe("no-inline-enumeration", () => {
  it("中黒で 3 つ以上を並べた行を検出する", async () => {
    const messages = await lint(noInlineEnumeration, "テスト・ビルド・リントが検出できる範囲に限られます。\n");
    expect(messages).toHaveLength(1);
  });

  it("「と言っても」の対比を検出する", async () => {
    expect(await lint(noInlineEnumeration, "自動化と言っても範囲はさまざまです。\n")).toHaveLength(1);
  });

  it("インラインコード内の中黒は検出しない", async () => {
    expect(await lint(noInlineEnumeration, "`const a = b・c・d` を使えます。\n")).toHaveLength(0);
  });

  it("引用内は検出しない", async () => {
    expect(await lint(noInlineEnumeration, "> テスト・ビルド・リントの順です。\n")).toHaveLength(0);
  });

  it("表のセルは検出しない", async () => {
    expect(await lint(noInlineEnumeration, "| a・b・c |\n| --- |\n| x |\n")).toHaveLength(0);
  });
});

describe("no-empty-evaluation", () => {
  it("「が重要です」の締めを検出し、該当する文言を示す", async () => {
    const messages = await lint(noEmptyEvaluation, "完了の判断を自己申告に委ねないことが重要です。\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("「が重要です」");
  });

  it.each([
    ["ビルドが遅くなるのは当然です。", "のは当然です"],
    ["原因はこの 1 点に集約されます。", "点に集約され"],
    ["手作業も悪くない方法です。", "悪くない方法"],
    ["選ぶ基準は明確です。", "基準は明確です"],
    ["示しているのは確認の重要性です。", "の重要性です"],
    ["手間が減るというのが大きいです。", "というのが大きい"],
    ["これで変換処理の役割は終了です。", "の役割は終了です"],
    ["更新への不安は消えます。", "不安は消え"],
  ])("「%s」の「%s」を検出する", async (markdown, evaluation) => {
    const messages = await lint(noEmptyEvaluation, `${markdown}\n`);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain(`「${evaluation}」`);
  });

  it.each(["当然ですが、設定が要ります。", "ログはサーバー側に集約されます。", "答えは明確です。"])(
    "「%s」は評価の締めとみなさない",
    async (markdown) => {
      expect(await lint(noEmptyEvaluation, `${markdown}\n`)).toHaveLength(0);
    },
  );

  it("「効くと」「効くほど」は評価の締めとみなさない", async () => {
    expect(await lint(noEmptyEvaluation, "キャッシュが効くと速くなります。\n")).toHaveLength(0);
  });
});
