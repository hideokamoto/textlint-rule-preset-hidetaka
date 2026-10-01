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

// 絵文字をシーケンス単位で検出する。RGI_Emoji は国旗・ZWJ 結合・肌色修飾・異体字セレクター付きの
// 絵文字を 1 つの単位として扱う。異体字セレクターのない単独の絵記号は、絵文字のブロックに属する
// Extended_Pictographic だけを拾う（⌈ のような数学記号や漢字の拡張領域は含まない）。
// v フラグはリテラルだとコンパイル対象（es2022）の構文検査（TS1501）を通らないため、文字列から組み立てる。
// biome-ignore lint/complexity/useRegexLiterals: v フラグのリテラルは TS1501 になる
const EMOJI = new RegExp(
  "\\p{RGI_Emoji}|[\\p{Extended_Pictographic}&&[\\u{1F300}-\\u{1FAFF}\\u2600-\\u27BF\\u2300-\\u23FF\\u2B50-\\u2B55]]",
  "gv",
);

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
