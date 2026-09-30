/**
 * 段落を 1 行ずつ検査するルールを作る。
 * 引用の中は対象外。見出しと表は段落ではないため対象外になる。
 * インラインコードと HTML は空白に置き換えてから判定する。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { maskedSource, splitLines } from "./prose";

/** 行の本文（前後の空白を除いたもの）を受け取り、違反なら報告する文言を、違反でなければ null を返す。 */
export type LineCheck = (line: string) => string | null;

export function createLineRule(check: LineCheck): TextlintRuleReporter {
  return (context) => {
    const { Syntax, RuleError, report, getSource, locator } = context;
    const helper = new RuleHelper(context);
    return {
      [Syntax.Paragraph](node) {
        if (helper.isChildNode(node, [Syntax.BlockQuote])) {
          return;
        }
        for (const line of splitLines(maskedSource(node, getSource(node)))) {
          const text = line.text.trim();
          const message = text ? check(text) : null;
          if (message === null) {
            continue;
          }
          const start = line.start + line.text.indexOf(text);
          report(node, new RuleError(message, { padding: locator.range([start, start + text.length]) }));
        }
      },
    };
  };
}
