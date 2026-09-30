/**
 * 文頭の接続表現（既定は「さらに」「また」「加えて」）が記事全体で閾値（既定 4）以上ある場合に、
 * 最初の出現位置で 1 回だけ報告する。プリセットの既定は warning。
 *
 * 文頭（段落・見出しの先頭か「。」「！」「？」の直後）に置かれたものだけを数える。
 * 「または」「さらに速い」のような文中の語は接続表現ではないため数えない。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { countAcrossDocument } from "../util/document-count";

const DEFAULT_PATTERNS = ["さらに", "また", "加えて"];
// 直前にこれらの文字しかなければ文頭とみなす（見出し記号・空白・改行を含む）。
const SENTENCE_BOUNDARY = /(?:^|[。！？])[\s#]*$/;

type Options = { threshold?: number; patterns?: string[] };

const reporter: TextlintRuleReporter<Options> = (context, options = {}) => {
  const threshold = options.threshold ?? 4;
  const patterns = options.patterns ?? DEFAULT_PATTERNS;
  return countAcrossDocument(
    context,
    (text) =>
      patterns.flatMap((pattern) => {
        const found: { index: number; length: number; pattern: string }[] = [];
        for (let index = text.indexOf(pattern); index !== -1; index = text.indexOf(pattern, index + pattern.length)) {
          const next = text.charAt(index + pattern.length);
          // 「また」の直後が「は」「も」なら「または」「またも」なので接続表現ではない。
          if (pattern === "また" && (next === "は" || next === "も")) {
            continue;
          }
          if (SENTENCE_BOUNDARY.test(text.slice(0, index))) {
            found.push({ index, length: pattern.length, pattern });
          }
        }
        return found;
      }),
    (occurrences) => {
      if (occurrences.length < threshold) {
        return null;
      }
      const counts = new Map<string, number>();
      for (const { pattern } of occurrences) {
        counts.set(pattern, (counts.get(pattern) ?? 0) + 1);
      }
      const detail = [...counts].map(([pattern, count]) => `${pattern}: ${count}`).join(", ");
      return `文頭の接続表現が記事全体で ${occurrences.length} 件あります（閾値 ${threshold}、${detail}）。接続表現がなくても文がつながるか確認してください。`;
    },
  );
};

export default reporter;
