/**
 * 「感想」「対応」のような、2 文字以下の見出しを検出する。プリセットの既定は warning。
 *
 * 2 文字の見出しは、目次だけを見ても何についての節かがわからない。
 * 文字数は読者に見える文字で数える。リンクの URL と強調の記号は含めず、インラインコードは中身を数える。
 * 絵文字は数えない（no-emoji が報告する）。絵文字や画像だけの見出しは対象外。
 * 深さ 2〜3 の見出しに装飾も絵文字もなしで書いた「前提」は、prh-style-rules が「事前準備」への書き換えとして報告するため対象外。
 *
 * オプション: `{ maxLength: number }`（既定 2）。この文字数以下の見出しを報告する。
 */
import type { TxtNode } from "@textlint/ast-node-types";
import type { TextlintRuleReporter } from "@textlint/types";
import { removeEmoji } from "../util/heading-text";

type Options = { maxLength?: number };

const DEFAULT_MAX_LENGTH = 2;

// 異体字セレクターや結合文字を 1 文字に含めて、見た目どおりに数える。
const GRAPHEMES = new Intl.Segmenter("ja", { granularity: "grapheme" });

/** ノードの子孫にある本文とインラインコードの文字を、出現順につなげて返す。 */
function visibleText(node: TxtNode): string {
  if (node.type === "Str" || node.type === "Code") {
    return (node as { value?: string }).value ?? "";
  }
  return ((node as { children?: TxtNode[] }).children ?? []).map(visibleText).join("");
}

const reporter: TextlintRuleReporter<Options> = (context, options = {}) => {
  const { Syntax, RuleError, report, locator } = context;
  const maxLength = options.maxLength ?? DEFAULT_MAX_LENGTH;
  return {
    [Syntax.Header](node) {
      const first = node.children[0];
      const last = node.children.at(-1);
      if (first === undefined || last === undefined) {
        report(node, new RuleError("見出しが空です。内容がわかる見出しを書いてください。"));
        return;
      }
      const text = removeEmoji(visibleText(node)).trim();
      const length = [...GRAPHEMES.segment(text)].length;
      if (length === 0 || length > maxLength) {
        return;
      }
      const isPlainPrerequisite =
        first === last && first.type === Syntax.Str && (first as { value?: string }).value?.trim() === "前提";
      if (isPlainPrerequisite && (node.depth === 2 || node.depth === 3)) {
        return;
      }
      report(
        node,
        new RuleError(
          `見出しが「${text}」の ${length} 文字だけです。何についての節かがわかる見出しに書き直してください。`,
          { padding: locator.range([first.range[0] - node.range[0], last.range[1] - node.range[0]]) },
        ),
      );
    },
  };
};

export default reporter;
