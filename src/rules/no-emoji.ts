/**
 * 本文・見出し・箇条書きに含まれる絵文字を検出する。
 * AI が装飾に使いがちなため、平文で書くよう促す。
 * 引用とコード（ブロック・インライン）の中は対象外。
 * ⌘ や ⌥ のようなキーボード記号は絵文字として扱わない。
 *
 * 検出する Unicode ブロックは yomiyasu（https://github.com/nanaism/yomiyasu）を参考にした。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";

// 絵文字の Unicode ブロック。漢字の拡張領域を含まない範囲に限定する。
const EMOJI =
  /[😀-🙏🌀-🗿🚀-🛿\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}☀-➿⌀-⏿⭐-⭕]/gu;

// Misc Technical（U+2300〜23FF）に含まれるキーボード記号は絵文字ではない。
const KEYBOARD_SYMBOLS = new Set(["⌘", "⌥", "⎋", "⌫", "⌦", "⏏", "⌅"]);

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  return {
    [Syntax.Str](node) {
      if (helper.isChildNode(node, [Syntax.BlockQuote])) {
        return;
      }
      for (const match of getSource(node).matchAll(EMOJI)) {
        if (KEYBOARD_SYMBOLS.has(match[0])) {
          continue;
        }
        report(
          node,
          new RuleError(`絵文字「${match[0]}」が使われています。装飾を排し、平文で書いてください。`, {
            padding: locator.range([match.index, match.index + match[0].length]),
          }),
        );
        return;
      }
    },
  };
};

export default reporter;
