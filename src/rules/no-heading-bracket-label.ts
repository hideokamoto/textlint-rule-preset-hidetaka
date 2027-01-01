/**
 * 見出しの先頭の「[付録]」「[Appendix]」のような角括弧ラベルを検出する。
 *
 * no-heading-colon-label と同じく、ラベルを外して内容がわかる見出しに書き直してもらう。
 * 次のものは対象外。
 * - 「[保存]を押す」のように直後に助詞が続く角括弧（画面上の名称を示す書き方）
 * - 見出しの先頭のリンクとインラインコード
 * - 「[補足]: 〜」のようにコロンが続くラベル（no-heading-colon-label が報告する）
 */
import type { TextlintRuleReporter } from "@textlint/types";

const LEADING_BRACKET = /^\[[^\]]+\]/;
const PARTICLE = /^(?:または|から|まで|[をにがはでとのもやへ])/;
const COLON = /^\s*[:：]/;

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  return {
    [Syntax.Header](node) {
      // リンクは Str にならないため、先頭が Str の見出しだけを調べる。
      const first = node.children[0];
      if (first?.type !== Syntax.Str) {
        return;
      }
      const start = first.range[0] - node.range[0];
      const text = getSource(node).slice(start);
      const label = text.match(LEADING_BRACKET)?.[0];
      if (label === undefined) {
        return;
      }
      const rest = text.slice(label.length);
      if (PARTICLE.test(rest) || COLON.test(rest)) {
        return;
      }
      report(
        node,
        new RuleError(
          `見出しの先頭に「${label}」形式のラベルが使われています。ラベルを外し、内容がわかる見出しに書き直してください。`,
          { padding: locator.range([start, start + label.length]) },
        ),
      );
    },
  };
};

export default reporter;
