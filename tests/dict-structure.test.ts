import fs from "node:fs";
import path from "node:path";
import { fromYAMLFilePath } from "prh";
import { describe, expect, it } from "vitest";
import preset from "../src/index";
import { fix, lint } from "./helpers";

// 辞書そのものの約束事を検査する。辞書に語を足したときに、
// 「--fix で本文が指示文に置き換わる」「2 つの辞書で二重に報告する」「社内の参照が紛れ込む」
// といった失敗が再発しないようにする。

const REPO_ROOT = path.resolve(__dirname, "..");
const DICT_DIR = path.join(REPO_ROOT, "dict");
const DICTS = [
  { ruleName: "prh-style-rules", file: "style-rules.yml" },
  { ruleName: "prh-meta-patterns", file: "meta-patterns.yml" },
] as const;

type RawRule = {
  prh?: string;
  expected: string;
  fixable?: boolean;
  pattern?: string | string[];
  patterns?: string | string[];
  specs?: { from: string; to: string }[];
};

/** dict/ の辞書を prh で読み込み、各ルールの YAML 上の定義を返す。 */
function rawRules(file: string): RawRule[] {
  return fromYAMLFilePath(path.join(DICT_DIR, file)).rules.map((rule) => rule.raw as RawRule);
}

/** 正規表現（/.../）ではない、文字どおりのパターン。 */
function literalPatterns(rule: RawRule): string[] {
  const patterns = rule.patterns ?? rule.pattern ?? [];
  return (Array.isArray(patterns) ? patterns : [patterns]).filter((p) => !/^\/.*\/[a-z]*$/.test(p));
}

/** 辞書の各ルールが検出するはずの文字列（文字どおりのパターンと specs の from）。 */
function samples(rule: RawRule): string[] {
  return [...literalPatterns(rule), ...(rule.specs ?? []).filter((s) => s.from !== s.to).map((s) => s.from)];
}

// 「（具体的な内容を書く）」のような、書き直しを促す指示文の置換先。
const INSTRUCTION = /（[^）]*(?:書く|残す|明示する|列挙する)）/;

describe.each(DICTS)("$file", ({ ruleName, file }) => {
  const rule = preset.rules[ruleName];
  const options = preset.rulesConfig[ruleName];

  it.each(rawRules(file).map((raw) => [raw.prh ?? raw.expected, raw] as const))(
    "%s: fixable: true でなければ --fix で書き換えない",
    async (_name, raw) => {
      for (const sample of samples(raw)) {
        const fixed = await fix(rule, `${sample}\n`, options);
        if (raw.fixable) {
          expect(fixed, sample).not.toBe(`${sample}\n`);
        } else {
          expect(fixed, sample).toBe(`${sample}\n`);
        }
      }
    },
  );

  // 正規表現には文字どおりのサンプルがないため、specs の from を重複検査のサンプルにする。
  it("正規表現のパターンには、それに一致する specs がある", () => {
    for (const raw of rawRules(file)) {
      const patterns = raw.patterns ?? raw.pattern ?? [];
      for (const pattern of Array.isArray(patterns) ? patterns : [patterns]) {
        const literal = /^\/(.*)\/([a-z]*)$/.exec(pattern);
        if (literal === null) {
          continue;
        }
        const regexp = new RegExp(literal[1] ?? "", literal[2]);
        const matched = (raw.specs ?? []).some((spec) => spec.from !== spec.to && regexp.test(spec.from));
        expect(matched, `${raw.prh}: ${pattern}`).toBe(true);
      }
    }
  });

  it("fixable: true のルールは置換先が指示文ではなく、specs で置換結果を固定している", () => {
    for (const raw of rawRules(file).filter((r) => r.fixable)) {
      expect(raw.expected, raw.prh).not.toMatch(INSTRUCTION);
      expect(
        (raw.specs ?? []).some((s) => s.from !== s.to),
        raw.prh,
      ).toBe(true);
    }
  });

  // 辞書は npm パッケージに同梱されるため、このリポジトリにないファイルへの参照を残さない。
  it("参照するファイルは dict/ かリポジトリに実在する", () => {
    const text = fs.readFileSync(path.join(DICT_DIR, file), "utf8");
    for (const [ref] of text.matchAll(/[\w./-]+\.(?:ya?ml|json|md|py|ts|js)\b/g)) {
      const exists = [DICT_DIR, REPO_ROOT].some((dir) => fs.existsSync(path.join(dir, ref)));
      expect(exists, ref).toBe(true);
    }
  });

  it("利用者に表示するメッセージとコメントに、辞書を作ったときの作業環境（AI エージェント名）を書かない", () => {
    const text = fs.readFileSync(path.join(DICT_DIR, file), "utf8");
    expect(text).not.toMatch(/Claude/i);
  });
});

describe("2 つの辞書が同じ語を重ねて検出しない", () => {
  it.each([
    [DICTS[0].file, DICTS[0], DICTS[1]],
    [DICTS[1].file, DICTS[1], DICTS[0]],
  ] as const)("%s の語を、もう一方の辞書は検出しない", async (_file, from, to) => {
    const overlaps: string[] = [];
    for (const raw of rawRules(from.file)) {
      for (const sample of samples(raw)) {
        const messages = await lint(preset.rules[to.ruleName], `${sample}\n`, preset.rulesConfig[to.ruleName]);
        if (messages.length > 0) {
          overlaps.push(sample);
        }
      }
    }
    expect(overlaps).toEqual([]);
  });
});
