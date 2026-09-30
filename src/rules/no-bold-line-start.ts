/**
 * 行頭が太字（`**`）で始まる本文の行を検出する。
 * 太字の語句で始まり句点で終わる行は、それとわかる文言で区別して報告する。
 *
 * 見出し・箇条書きの項目・引用・表・インラインコードは対象外。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { maskedSource, splitLines } from "../util/prose";

const BOLD_START = /^\*\*[^*]/;
const BOLD_SENTENCE = /^\*\*[^*]+\*\*[^\n]*。$/;

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  return {
    [Syntax.Paragraph](node) {
      if (helper.isChildNode(node, [Syntax.ListItem, Syntax.BlockQuote])) {
        return;
      }
      for (const line of splitLines(maskedSource(node, getSource(node)))) {
        const text = line.text.trim();
        if (!BOLD_START.test(text)) {
          continue;
        }
        const message = BOLD_SENTENCE.test(text)
          ? "太字の語句で始まり句点で終わる行です。見出しにするか、太字を外して文にしてください。"
          : "行頭が太字で始まっています。見出しにするか、太字を外してください。";
        const start = line.start + line.text.indexOf(text);
        report(node, new RuleError(message, { padding: locator.range([start, start + text.length]) }));
      }
    },
  };
};

export default reporter;
