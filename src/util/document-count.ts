/**
 * 記事全体での出現回数が閾値に達した表現を、最初の出現位置で 1 回だけ報告するルールを作る。
 * 本文の段落と見出しを数え、引用・コードブロック・インラインコードは数えない。
 */
import type { TxtNode } from "@textlint/ast-node-types";
import type { TextlintRuleContext, TextlintRuleReportHandler } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { maskedSource } from "./prose";

export type Occurrence = { node: TxtNode; index: number; length: number; pattern: string };

/** 段落・見出し 1 つ分のテキストから出現箇所を探す関数。index は text 内の位置。 */
export type Finder = (text: string) => { index: number; length: number; pattern: string }[];

/**
 * finder で出現箇所を集め、文書の末尾で buildMessage が返す文言を報告する。
 * buildMessage が null を返したときは報告しない。
 */
export function countAcrossDocument(
  context: TextlintRuleContext,
  finder: Finder,
  buildMessage: (occurrences: Occurrence[]) => string | null,
): TextlintRuleReportHandler {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  const occurrences: Occurrence[] = [];
  const collect = (node: TxtNode) => {
    if (helper.isChildNode(node, [Syntax.BlockQuote])) {
      return;
    }
    for (const found of finder(maskedSource(node, getSource(node)))) {
      occurrences.push({ node, ...found });
    }
  };
  return {
    [Syntax.Paragraph]: collect,
    [Syntax.Header]: collect,
    [Syntax.DocumentExit]() {
      const first = occurrences[0];
      const message = buildMessage(occurrences);
      if (!first || message === null) {
        return;
      }
      report(first.node, new RuleError(message, { padding: locator.range([first.index, first.index + first.length]) }));
    },
  };
}
