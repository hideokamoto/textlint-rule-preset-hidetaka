import path from "node:path";
import { fromYAMLFilePath } from "prh";
import { describe, expect, it } from "vitest";
import preset from "../src/index";
import { enumerationWithEvaluation, findEvaluation, hasInlineEnumeration } from "../src/util/enumeration";
import { lintWithRules } from "./helpers";

// 1 つの語句（または同じ行の同じ問題）を、プリセットの 2 つ以上のルールが報告しないことを検査する。
// 評価の締め・列挙・対比は no-enumeration-with-evaluation / no-inline-enumeration / no-empty-evaluation が受け持ち、
// prh 辞書には同じ語句を載せない。列挙と評価の組み合わせを検出した行は、組み合わせのルールだけが報告する。

const allRules = Object.entries(preset.rules).map(([ruleId, rule]) => ({
  ruleId,
  rule,
  options: preset.rulesConfig[ruleId as keyof typeof preset.rulesConfig] as Record<string, unknown> | boolean,
}));

/**
 * プリセットの全ルールを既定の設定で有効にして検査し、報告したルール名を返す。
 * 既定で無効のルール（rulesConfig が false）も、利用者が有効にした場合に重複しないよう含めて検査する。
 */
async function reportingRules(markdown: string): Promise<string[]> {
  const rules = allRules.map(({ ruleId, rule, options }) => ({
    ruleId,
    rule,
    options: typeof options === "object" ? options : undefined,
  }));
  return (await lintWithRules(rules, `${markdown}\n`)).map((message) => message.ruleId);
}

describe("プリセット全体で、1 つの問題を 1 つのルールだけが報告する", () => {
  it.each([
    ["この場面でも同じ方針が効きます。", "no-empty-evaluation"],
    ["手作業より自動化の方が単純です。", "no-empty-evaluation"],
    ["これが設計の鍵です。それが鍵です。", "no-empty-evaluation"],
    ["入力と出力を分けるという構造です。", "no-empty-evaluation"],
    ["入力と出力を分けるということです。", "no-empty-evaluation"],
    ["問題なのは、設定が古いということです。", "no-empty-evaluation"],
    ["設定ではなく実装を直します。", "no-inline-enumeration"],
    ["ツールと言っても、CLI・API・SDK があります。", "no-inline-enumeration"],
    ["A ではなく B の方が単純です。", "no-enumeration-with-evaluation"],
    ["設定・実装・運用が鍵です。", "no-enumeration-with-evaluation"],
    ["設定・実装・運用という構造です。", "no-enumeration-with-evaluation"],
    ["設定・実装・運用ということです。", "no-enumeration-with-evaluation"],
    ["lint・型検査・テストが重要です。", "no-enumeration-with-evaluation"],
    ["この設定は特に効きます。", "no-enumeration-with-evaluation"],
    ["## 🚀 リリース手順", "no-emoji"],
    ["重要なポイントは3つです。", "no-count-preview"],
    ["以下の3つの観点で比べます。", "prh-meta-patterns"],
    ["寒い。暗い。遠い。", "no-fragment-run"],
    ["便利です。簡単です。安全です。", "no-consecutive-same-ending"],
    ["## [付録] 設定の一覧", "no-heading-bracket-label"],
    ["## [補足]: 設定の一覧", "no-heading-colon-label"],
    ["## [補足] : 設定の一覧", "no-heading-colon-label"],
    ["## 対応", "no-short-heading"],
    ["## 🚀", "no-emoji"],
    ["## 前提", "prh-style-rules"],
    ["# 前提", "no-short-heading"],
    ["## **前提**", "no-short-heading"],
    ["面白いことに、設定は不要でした。", "prh-style-rules"],
    ["第一に、設定を確認します。", "prh-style-rules"],
    ["原則は3つあります。", "no-count-preview"],
    ["ビルドが遅くなるのは当然です。", "no-empty-evaluation"],
    ["設定・実装・運用の基準は明確です。", "no-enumeration-with-evaluation"],
    ["設定を分けておく、という判断です。", "prh-style-rules"],
    ["遅延の真因を調べます。", "prh-meta-patterns"],
  ])("「%s」は %s だけが報告する", async (markdown, ruleId) => {
    expect(await reportingRules(markdown)).toEqual([ruleId]);
  });
});

type RawRule = { patterns?: string | string[]; specs?: { from: string; to: string }[] };

/** 辞書の各ルールが検出するはずの文字列（文字どおりのパターンと specs の from）。 */
function dictSamples(file: string): string[] {
  return fromYAMLFilePath(path.resolve(__dirname, "../dict", file)).rules.flatMap((rule) => {
    const raw = rule.raw as RawRule;
    const patterns = raw.patterns === undefined ? [] : Array.isArray(raw.patterns) ? raw.patterns : [raw.patterns];
    return [
      ...patterns.filter((pattern) => !/^\/.*\/[a-z]*$/.test(pattern)),
      ...(raw.specs ?? []).filter((spec) => spec.from !== spec.to).map((spec) => spec.from),
    ];
  });
}

describe.each(["style-rules.yml", "meta-patterns.yml"])(
  "%s に、評価・列挙・対比のルールが受け持つ語句を載せない",
  (file) => {
    it.each(dictSamples(file))("「%s」", (sample) => {
      expect(findEvaluation(sample)).toBeNull();
      expect(hasInlineEnumeration(sample)).toBe(false);
      // 列挙と並べたときに組み合わせとして検出されるなら、評価の締めか対比の語句である。
      expect(enumerationWithEvaluation(`設定・実装・運用${sample}`)).toBeNull();
    });
  },
);
