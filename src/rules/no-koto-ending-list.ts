/**
 * 「〜すること。」で終わる短い項目（2〜40 文字）が 3 項目以上続く箇条書きを検出し、該当する各項目を報告する。
 * 引用の中の箇条書きは対象外。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { itemFirstLine, matchingRuns } from "../util/list-runs";

const KOTO_ITEM = /^.{2,40}すること。$/;
const MIN_RUN = 3;

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource } = context;
  const helper = new RuleHelper(context);
  return {
    [Syntax.List](node) {
      if (helper.isChildNode(node, [Syntax.BlockQuote])) {
        return;
      }
      const runs = matchingRuns(node, (item) => KOTO_ITEM.test(itemFirstLine(item, getSource) ?? ""));
      for (const run of runs.filter((items) => items.length >= MIN_RUN)) {
        for (const item of run) {
          report(item, new RuleError(`「〜すること。」で終わる同じ形の項目が ${MIN_RUN} 項目以上続いています。`));
        }
      }
    },
  };
};

export default reporter;
