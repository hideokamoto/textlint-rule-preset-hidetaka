/**
 * 地の文 1,000 字あたりの太字（`**`）の数が閾値（既定 3）を超えた場合に、
 * 最初の太字の位置で 1 回だけ報告する。プリセットの既定は warning。
 *
 * フロントマター・コード・引用・表・画像・HTML の行は母数に含めない。
 * 複数行の HTML ブロックや HTML コメントは、内側の行も含めて除く。
 * 地の文が 300 字に満たない短い文書は判定しない。
 * 行頭の太字は no-bold-line-start が検出する。
 *
 * 密度の考え方は yomiyasu（https://github.com/nanaism/yomiyasu）を参考にした。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { MIN_PLAIN_CHARS, metricsExcludedRanges, plainLines } from "../util/plain-lines";

const BOLD = /\*\*[^*\n]+\*\*/g;

type Options = { threshold?: number };

const reporter: TextlintRuleReporter<Options> = (context, options = {}) => {
  const threshold = options.threshold ?? 3;
  const { Syntax, RuleError, report, getSource, locator } = context;
  return {
    [Syntax.Document](node) {
      const lines = plainLines(getSource(node), metricsExcludedRanges(node)).filter(
        (line) => line.text.trim().length > 0,
      );
      const chars = lines.reduce((sum, line) => sum + line.text.replace(/\s+/g, "").length, 0);
      let bolds = 0;
      let first: { index: number; length: number } | undefined;
      for (const line of lines) {
        for (const match of line.text.matchAll(BOLD)) {
          bolds += 1;
          first ??= { index: line.index + match.index, length: match[0].length };
        }
      }
      const density = (bolds / chars) * 1000;
      if (chars < MIN_PLAIN_CHARS || density <= threshold || first === undefined) {
        return;
      }
      report(
        node,
        new RuleError(
          `太字が多すぎます（地の文 1,000 字あたり ${density.toFixed(1)} 個、閾値 ${threshold}）。強調は要点に絞ってください。`,
          { padding: locator.range([first.index, first.index + first.length]) },
        ),
      );
    },
  };
};

export default reporter;
