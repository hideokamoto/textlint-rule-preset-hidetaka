/**
 * 見出しや本文の行頭に置いた「1-1.」「2-3 」のような枝番を検出する。
 *
 * 枝番の各数字は 1〜2 桁に限る。「2024-01 のリリース」のような年月を枝番とみなさないため。
 * 箇条書きの項目・引用・インラインコードは対象外。
 */
import type { TxtNode } from "@textlint/ast-node-types";
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { maskedSource, splitLines } from "../util/prose";

const SUBNUMBER = /^(\d{1,2}-\d{1,2})(?:[.\s　:：]|$)/;
const HEADING_MARK = /^#{1,6}\s*/;

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  const check = (node: TxtNode) => {
    if (helper.isChildNode(node, [Syntax.ListItem, Syntax.BlockQuote])) {
      return;
    }
    for (const line of splitLines(maskedSource(node, getSource(node)))) {
      const indent = line.text.length - line.text.trimStart().length;
      const mark = node.type === Syntax.Header ? (line.text.slice(indent).match(HEADING_MARK)?.[0].length ?? 0) : 0;
      const start = line.start + indent + mark;
      const matched = line.text.slice(indent + mark).match(SUBNUMBER)?.[1];
      if (matched === undefined) {
        continue;
      }
      report(
        node,
        new RuleError(`「${matched}」のような枝番が使われています。番号ではなく見出しの階層で構造を表してください。`, {
          padding: locator.range([start, start + matched.length]),
        }),
      );
    }
  };
  return {
    [Syntax.Paragraph]: check,
    [Syntax.Header]: check,
  };
};

export default reporter;
