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
import { headingSource, maskEmoji } from "../util/heading-text";

type Options = { words?: string[] };

const DEFAULT_WORDS = ["まとめ"];

// 語の直後に来たらラベル使いとみなす区切り文字。
const DELIMITER = /^[：:、。\s（(！!…　]/u;

const reporter: TextlintRuleReporter<Options> = (context, options = {}) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const words = options.words ?? DEFAULT_WORDS;
  return {
    [Syntax.Header](node) {
      // インラインコードと絵文字は文字数を保ったまま空白に置き換え、判定の対象から外す。
      // 置き換え後の文字列の位置は原文と一致するため、判定に使った語の位置をそのまま報告できる。
      const masked = maskEmoji(headingSource(node, getSource(node)));
      const prefixLength = masked.match(/^#+\s*/)?.[0].length ?? 0;
      const body = masked.slice(prefixLength);
      const start = prefixLength + (body.length - body.trimStart().length);
      const text = body.trim();
      for (const word of words) {
        if (text !== word && !(text.startsWith(word) && DELIMITER.test(text.slice(word.length)))) {
          continue;
        }
        report(
          node,
          new RuleError(`見出しが「${word}」だけになっています。記事の結論や要点がわかる見出しに書き直してください。`, {
            padding: locator.range([start, start + word.length]),
          }),
        );
        return;
      }
    },
  };
};

export default reporter;
