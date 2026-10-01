/**
 * 「## まとめ」のような、語だけを置いた中身のない見出しを検出する。
 *
 * Qiita 記事約7万件の分析では、「まとめ」を見出しに持つ記事が AI 以前の12%から
 * 2026年には52%に増えている（https://nyosegawa.com/posts/qiita-writing-before-after-ai/）。
 * 「まとめ：実行結果」のように語に続くラベル形式も対象。
 * 「まとめ方」「まとめサイト」のように語がそのまま続く見出しは対象外。
 *
 * オプション: `{ words: string[] }`（既定 `["まとめ"]`）。「はじめに」「おわりに」などを追加できる。
 */
import type { TextlintRuleReporter } from "@textlint/types";

type Options = { words?: string[] };

const DEFAULT_WORDS = ["まとめ"];

// 語の直後に来たらラベル使いとみなす区切り文字。
const DELIMITER = /^[：:、。\s（(！!…　]/u;

const EMOJI = /\p{Extended_Pictographic}\uFE0F?/gu;

const reporter: TextlintRuleReporter<Options> = (context, options = {}) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const words = options.words ?? DEFAULT_WORDS;
  return {
    [Syntax.Header](node) {
      const rawText = getSource(node);
      const prefixLength = rawText.match(/^#+\s*/)?.[0].length ?? 0;
      // インラインコードと絵文字は文字数を保ったまま空白に置き換え、判定の対象から外す。
      const text = rawText
        .slice(prefixLength)
        .replace(/`[^`]*`/g, (match) => " ".repeat(match.length))
        .replace(EMOJI, " ")
        .trim();
      for (const word of words) {
        if (text !== word && !(text.startsWith(word) && DELIMITER.test(text.slice(word.length)))) {
          continue;
        }
        const index = rawText.indexOf(word);
        report(
          node,
          new RuleError(`見出しが「${word}」だけになっています。記事の結論や要点がわかる見出しに書き直してください。`, {
            padding: locator.range([index, index + word.length]),
          }),
        );
        return;
      }
    },
  };
};

export default reporter;
