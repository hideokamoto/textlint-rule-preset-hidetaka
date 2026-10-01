/**
 * em ダッシュ「—」（U+2014）とホリゾンタルバー「―」（U+2015）を検出する。
 * 「A――B」のような挿入は英語の思考様式由来の記法のため、助詞や句読点への置き換えを促す。
 * 引用とコード（ブロック・インライン）の中は対象外。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";

const DASH = /[—―]/gu;

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  return {
    [Syntax.Str](node) {
      if (helper.isChildNode(node, [Syntax.BlockQuote])) {
        return;
      }
      for (const match of getSource(node).matchAll(DASH)) {
        report(
          node,
          new RuleError(
            `ダッシュ記号「${match[0]}」が使われています。英語直訳の記法を避け、句読点や助詞で接続してください。`,
            { padding: locator.range([match.index, match.index + match[0].length]) },
          ),
        );
        return;
      }
    },
  };
};

export default reporter;
