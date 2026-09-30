/**
 * 「において」が記事全体で閾値（既定 3）以上ある場合に、最初の出現位置で 1 回だけ報告する。
 * プリセットの既定は warning。引用・コードは数えない。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { countAcrossDocument } from "../util/document-count";

const PHRASE = "において";

type Options = { threshold?: number };

const reporter: TextlintRuleReporter<Options> = (context, options = {}) => {
  const threshold = options.threshold ?? 3;
  return countAcrossDocument(
    context,
    (text) => {
      const found: { index: number; length: number; pattern: string }[] = [];
      for (let index = text.indexOf(PHRASE); index !== -1; index = text.indexOf(PHRASE, index + PHRASE.length)) {
        found.push({ index, length: PHRASE.length, pattern: PHRASE });
      }
      return found;
    },
    (occurrences) =>
      occurrences.length < threshold
        ? null
        : `「${PHRASE}」が記事全体で ${occurrences.length} 件あります（閾値 ${threshold}）。「で」「では」などに言い換えられないか確認してください。`,
  );
};

export default reporter;
