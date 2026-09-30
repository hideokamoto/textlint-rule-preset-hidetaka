/**
 * 「この記事では〜紹介します。」「本記事では〜紹介します。」の定型文の直後に、
 * 説明を挟まずコードブロックが始まる箇所を検出する。
 *
 * 定型文は段落の最後の行にあるものだけを対象にする。引用とインラインコードは対象外。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { maskedSource, nextSibling, splitLines } from "../util/prose";

const TEIKEI = /(この記事では|本記事では).+紹介します。/;

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  return {
    [Syntax.Paragraph](node) {
      if (helper.isChildNode(node, [Syntax.BlockQuote])) {
        return;
      }
      const fence = nextSibling(node);
      if (fence?.type !== Syntax.CodeBlock) {
        return;
      }
      const last = splitLines(maskedSource(node, getSource(node))).at(-1);
      if (!last || !TEIKEI.test(last.text)) {
        return;
      }
      const text = last.text.trim();
      const start = last.start + last.text.indexOf(text);
      report(
        node,
        new RuleError(
          `「本記事では〜紹介します。」の直後にコードブロック（${fence.loc.start.line} 行目）が続いています。何のコードかを説明する文を先に置いてください。`,
          {
            padding: locator.range([start, start + text.length]),
          },
        ),
      );
    },
  };
};

export default reporter;
