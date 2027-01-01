/**
 * 「重要なポイントは3つです」「理由は三つあります」のような、続く項目の数だけを先に告げる予告を検出する。
 * 項目を読めば数は分かるため、予告の文は中身とまとめるか削る。数に合わせて項目を足したり削ったりはしない。
 * プリセットの既定は warning。
 *
 * 対象は「ポイント・理由・観点・コツ・方法・原則」が「3つです」「3つあります」と続く形。
 * 「以下の3つの観点」の形は、prh-meta-patterns が「以下の」を報告するため、このルールでは検出しない（1 つの問題を 2 つのルールが報告しないため）。
 * 判定式は yomiyasu（https://github.com/nanaism/yomiyasu、MIT License）の count_declaration を移したもので、
 * 数は 3（3・三・３）に限る。「対処方法は2つあります」のような技術文書の案内を誤検出しないため、ほかの数には広げない。
 * 段落と箇条書きの行が対象。引用・見出し・表・インラインコード・コードブロックは対象外。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { maskedSource, splitLines } from "../util/prose";

const COUNT_PREVIEW = /(?:ポイント|理由|観点|コツ|方法|原則)は(?:3|三|３)つ(?:です|あります)/g;

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  return {
    [Syntax.Paragraph](node) {
      if (helper.isChildNode(node, [Syntax.BlockQuote])) {
        return;
      }
      for (const line of splitLines(maskedSource(node, getSource(node)))) {
        for (const match of line.text.matchAll(COUNT_PREVIEW)) {
          const start = line.start + (match.index ?? 0);
          report(
            node,
            new RuleError(
              `「${match[0]}」は、続く項目の数を先に告げる予告です。数が項目と合っていれば、予告の文を中身とまとめるか削ってください。数に合わせて項目を足したり削ったりはしないでください。`,
              { padding: locator.range([start, start + match[0].length]) },
            ),
          );
        }
      }
    },
  };
};

export default reporter;
