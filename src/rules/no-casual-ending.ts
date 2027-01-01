/**
 * 「ですね」「ますよね」「だったんです」「なんですよ」「みましょうか」等の
 * 話し言葉的な文末表現を検出する。
 *
 * これらは技術記事において馴れ馴れしい・冗長な印象を与えるため、
 * 「です・ます」調に統一する（例:「〜ですね」->「〜です」）。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";

const CASUAL_ENDINGS = [
  "ですね",
  "ですよね",
  "でしたね",
  "ますね",
  "ますよね",
  "ましたね",
  "だったんです",
  "なんですよ",
  "なんです",
  "ですよ",
  "ますよ",
  "みましょうか",
];

// 文中に埋め込まれた引用・言い回し（例:「〜ですねという感じ」）まで誤検出しないよう、
// 一致箇所の直後が文末の句読点・改行・文書の終端の場合だけ「文末表現」として扱う。
const SENTENCE_END_CHARS = ["。", "！", "？", "\n"];
// 一致箇所が Str ノードの末尾にある場合、文書全体で次に来る文字を見て文末かどうかを決める。
// 強調・打ち消し線の閉じ記号（「**便利ですね**。」の「**」）は読み飛ばす。
const INLINE_CLOSERS = /^[*_~]+/;
const FOLLOWING_LOOKAHEAD = 8;

type CasualEnding = { matched: string; index: number };

/**
 * text の endIndex の位置が文末かどうかを返す。
 * endIndex が text の末尾に達したときは、following（Str ノードの後に続く文書の残り）で判定する。
 * リンク・インラインコードなどが続く場合は文が続いているので文末ではない。
 */
function isSentenceEnd(text: string, endIndex: number, following: string): boolean {
  if (endIndex < text.length) {
    return SENTENCE_END_CHARS.includes(text.charAt(endIndex));
  }
  const rest = following.replace(INLINE_CLOSERS, "");
  return rest.length === 0 || SENTENCE_END_CHARS.includes(rest.charAt(0));
}

/**
 * text に含まれる、文末に置かれた話し言葉的な表現を出現順に返す。
 * 「なんですよ」は「ですよ」にも一致するため、同じ位置で終わる一致は最も長いものだけを残す。
 */
function findCasualEndings(text: string, following: string): CasualEnding[] {
  const longestByEnd = new Map<number, CasualEnding>();
  for (const ending of CASUAL_ENDINGS) {
    let index = text.indexOf(ending);
    while (index !== -1) {
      const endIndex = index + ending.length;
      const found = longestByEnd.get(endIndex);
      if (isSentenceEnd(text, endIndex, following) && (found === undefined || found.matched.length < ending.length)) {
        longestByEnd.set(endIndex, { matched: ending, index });
      }
      index = text.indexOf(ending, endIndex);
    }
  }
  return [...longestByEnd.values()].sort((a, b) => a.index - b.index);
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
      // 判定には閉じ記号の後の 1 文字があれば足りるため、直後の数文字だけを切り出す。
      const following = getSource().slice(node.range[1], node.range[1] + FOLLOWING_LOOKAHEAD);
      for (const { matched, index } of findCasualEndings(getSource(node), following)) {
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
