/**
 * 「ですね」「ですよね」「だったんです」「なんですよ」等の
 * 話し言葉的な文末表現を検出する。
 *
 * これらは技術記事において馴れ馴れしい・冗長な印象を与えるため、
 * 「です・ます」調に統一する（例:「〜ですね」->「〜です」）。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";

const CASUAL_ENDINGS = ["ですね", "ですよね", "だったんです", "なんですよ"];

// 文中に埋め込まれた引用・言い回し（例:「〜ですねという感じ」）まで誤検出しないよう、
// 一致箇所の直後が文末の句読点か文字列の終端の場合だけ「文末表現」として扱う。
const SENTENCE_END_CHARS = ["。", "！", "？", "\n"];

type CasualEnding = { matched: string; index: number };

/** text の endIndex の位置が文末（句読点・改行・文字列の終端）かどうかを返す。 */
function isSentenceEnd(text: string, endIndex: number): boolean {
  return endIndex >= text.length || SENTENCE_END_CHARS.includes(text.charAt(endIndex));
}

/** text に含まれる、文末に置かれた話し言葉的な表現を出現順に返す。 */
function findCasualEndings(text: string): CasualEnding[] {
  const results: CasualEnding[] = [];
  for (const ending of CASUAL_ENDINGS) {
    let index = text.indexOf(ending);
    while (index !== -1) {
      const endIndex = index + ending.length;
      if (isSentenceEnd(text, endIndex)) {
        results.push({ matched: ending, index });
      }
      index = text.indexOf(ending, endIndex);
    }
  }
  return results.sort((a, b) => a.index - b.index);
}

/** 本文の Str ノードを検査する。リンク・画像・引用・コードの中は対象外。 */
const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  return {
    [Syntax.Str](node) {
      if (helper.isChildNode(node, [Syntax.Link, Syntax.Image, Syntax.BlockQuote, Syntax.Code])) {
        return;
      }
      for (const { matched, index } of findCasualEndings(getSource(node))) {
        report(
          node,
          new RuleError(`話し言葉的な文末表現「${matched}」が使われています。「です・ます」調に統一してください。`, {
            padding: locator.range([index, index + matched.length]),
          }),
        );
      }
    },
  };
};

export default reporter;
