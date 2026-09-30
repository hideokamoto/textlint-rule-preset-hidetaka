/**
 * 「ラベル: 説明」形式（ラベルは 16 文字以内）の項目が続く箇条書きを検出する。
 * 連続数の下限はオプション minRun（既定 3）。プリセットの既定は warning。
 * 引用の中の箇条書きは対象外。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { itemFirstLine, matchingRuns } from "../util/list-runs";

const LABELED_ITEM = /^.{1,16}?[:：]\s*\S/;

type Options = { minRun?: number };

const reporter: TextlintRuleReporter<Options> = (context, options = {}) => {
  const { Syntax, RuleError, report, getSource } = context;
  const helper = new RuleHelper(context);
  const minRun = options.minRun ?? 3;
  return {
    [Syntax.List](node) {
      if (helper.isChildNode(node, [Syntax.BlockQuote])) {
        return;
      }
      const runs = matchingRuns(node, (item) => LABELED_ITEM.test(itemFirstLine(item, getSource) ?? ""));
      for (const run of runs.filter((items) => items.length >= minRun)) {
        const first = run[0];
        const last = run.at(-1);
        if (!first || !last) {
          continue;
        }
        report(
          first,
          new RuleError(
            `「ラベル: 説明」形式の項目が ${run.length} 項目続いています（${first.loc.start.line}〜${last.loc.start.line} 行目）。文章で説明できないか確認してください。`,
          ),
        );
      }
    },
  };
};

export default reporter;
