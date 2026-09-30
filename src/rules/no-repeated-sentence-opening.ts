/**
 * 同じ段落の中で、連続する文が同じ「〜は、」の書き出し（6〜24 文字＋「は、」）で始まる箇所を検出する。
 * 例: 「このツールでは、設定を確認します。このツールでは、結果を記録します。」
 *
 * プリセットの既定は warning。引用とインラインコードは対象外。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { maskedSource, splitSentences } from "../util/prose";

const PREFIX = /^(.{6,24}?は[、，])/;

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  return {
    [Syntax.Paragraph](node) {
      if (helper.isChildNode(node, [Syntax.BlockQuote])) {
        return;
      }
      let previous: string | null = null;
      for (const sentence of splitSentences(maskedSource(node, getSource(node)))) {
        const prefix = sentence.text.match(PREFIX)?.[1] ?? null;
        if (prefix !== null && prefix === previous) {
          report(
            node,
            new RuleError(`前の文と同じ「${prefix}」で始まっています。書き出しを変えるか、文をまとめてください。`, {
              padding: locator.range([sentence.start, sentence.start + prefix.length]),
            }),
          );
        }
        previous = prefix;
      }
    },
  };
};

export default reporter;
