/**
 * 見出し内の絵文字を検出する。
 *
 * Qiita 記事約7万件の分析では、絵文字を含む見出しを持つ記事が AI 以前の0.9%から
 * 2026年には5.9%に増えている（https://nyosegawa.com/posts/qiita-writing-before-after-ai/）。
 * インラインコード内の絵文字は対象外。
 */
import type { TextlintRuleReporter } from "@textlint/types";

const EMOJI = /\p{Extended_Pictographic}\uFE0F?/gu;

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  return {
    [Syntax.Header](node) {
      const rawText = getSource(node);
      const prefixLength = rawText.match(/^#+\s*/)?.[0].length ?? 0;
      // インラインコード内の絵文字は文字数を保ったまま空白に置き換えて対象から外す。
      const text = rawText.slice(prefixLength).replace(/`[^`]*`/g, (match) => " ".repeat(match.length));
      for (const match of text.matchAll(EMOJI)) {
        const index = prefixLength + match.index;
        report(
          node,
          new RuleError(`見出しに絵文字「${match[0]}」が使われています。テキストのみの見出しを検討してください。`, {
            padding: locator.range([index, index + match[0].length]),
          }),
        );
      }
    },
  };
};

export default reporter;
