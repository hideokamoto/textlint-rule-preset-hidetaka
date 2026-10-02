/**
 * 箇条書きの行が文書の行数に占める比率が閾値（既定 0.25）を超えた場合に、
 * 最初の箇条書きの位置で 1 回だけ報告する。プリセットの既定は warning。
 *
 * フロントマター・コード・引用・表・画像・HTML の行は母数に含めない。
 * 複数行の HTML ブロックや HTML コメントは、内側の行も含めて除く。
 * 「- [タイトル](https://…)」のような参照リンクの列は並列データのため数えない。
 * 「* * *」「- - -」「___」のような区切り線（thematic break）は箇条書きではなく、
 * 地の文でもないため、分子と母数のどちらにも含めない。
 * 地の文が 300 字に満たない短い文書は判定しない。
 *
 * 比率の考え方は yomiyasu（https://github.com/nanaism/yomiyasu）を参考にした。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { MIN_PLAIN_CHARS, metricsExcludedRanges, plainLines } from "../util/plain-lines";

const LIST_ITEM = /^\s*([-*+]|\d{1,9}[.)])\s/;
const LINK_ITEM = /^\s*[-*+]\s+\[.*?\]\(https?:\/\//;
/** CommonMark の区切り線。0〜3 個の空白に続けて、同じ記号（-・*・_）が 3 個以上並ぶ行。記号の間には空白とタブを置ける。末尾の \r は CRLF の改行のため許す。 */
const THEMATIC_BREAK = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t\r]*$/;

type Options = { threshold?: number };

const reporter: TextlintRuleReporter<Options> = (context, options = {}) => {
  const threshold = options.threshold ?? 0.25;
  const { Syntax, RuleError, report, getSource, locator } = context;
  return {
    [Syntax.Document](node) {
      const nonEmpty = plainLines(getSource(node), metricsExcludedRanges(node)).filter(
        (line) => line.text.trim().length > 0 && !THEMATIC_BREAK.test(line.text),
      );
      const chars = nonEmpty.reduce((sum, line) => sum + line.text.replace(/\s+/g, "").length, 0);
      const listLines = nonEmpty.filter((line) => LIST_ITEM.test(line.text) && !LINK_ITEM.test(line.text));
      const ratio = listLines.length / nonEmpty.length;
      const first = listLines[0];
      if (chars < MIN_PLAIN_CHARS || ratio <= threshold || first === undefined) {
        return;
      }
      const start = first.index + (first.text.length - first.text.trimStart().length);
      report(
        node,
        new RuleError(
          `箇条書きが地の文の ${Math.round(ratio * 100)}% を占めています（閾値 ${Math.round(threshold * 100)}%）。思考や論理展開は地の文で書いてください。`,
          { padding: locator.range([start, start + 1]) },
        ),
      );
    },
  };
};

export default reporter;
