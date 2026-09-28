/**
 * 見出し内のコロンによる「ラベル: 説明」形式を検出する。
 *
 * 「注意:」「Tips:」「例:」「ユースケース1:」のような AI が書きがちな
 * ラベル付き見出しを禁止する。全角コロン「：」は常に禁止。
 * 半角コロン「:」は、ファイル名・slug のような
 * /^[a-z0-9._-]+:/ にマッチする場合のみ許可する（例: "next.config.js: 設定変更"）。
 * 空白を含む前置き（"npm run build:" など）は、"step one:" のようなラベルと字面で
 * 区別できないため許可しない。コマンドはコロンまでインラインコードで囲めば対象外になる。
 */
import type { TextlintRuleReporter } from "@textlint/types";

const FULLWIDTH_COLON = "：";
const HALFWIDTH_COLON = ":";
const ALLOWED_PREFIX = /^[a-z0-9._-]+:/;

type Violation = { index: number; matched: string };

/**
 * 見出しテキストから、最初の違反コロンの位置を返す。違反がなければ null。
 *
 * 許可されたプレフィックス（コマンドや slug）をスキップした後も、
 * 残りのテキストに含まれる追加のコロンを見逃さないよう繰り返しチェックする。
 * 例: "next.config.js: 設定: 詳細" -> 1つ目のコロンは許可されるが、
 * 2つ目の「設定: 詳細」部分のコロンは違反として検出する。
 */
function findViolation(text: string): Violation | null {
  let offset = 0;
  let remaining = text;

  while (remaining.length > 0) {
    const fullwidthIndex = remaining.indexOf(FULLWIDTH_COLON);
    const halfwidthIndex = remaining.indexOf(HALFWIDTH_COLON);

    if (fullwidthIndex === -1 && halfwidthIndex === -1) {
      return null;
    }

    if (fullwidthIndex !== -1 && (halfwidthIndex === -1 || fullwidthIndex < halfwidthIndex)) {
      return { index: offset + fullwidthIndex, matched: FULLWIDTH_COLON };
    }

    const allowedMatch = remaining.match(ALLOWED_PREFIX);
    if (allowedMatch) {
      offset += allowedMatch[0].length;
      remaining = remaining.slice(allowedMatch[0].length);
      continue;
    }

    return { index: offset + halfwidthIndex, matched: HALFWIDTH_COLON };
  }

  return null;
}

/** Header ノードを検査し、違反があれば最初の 1 箇所だけを報告する。 */
const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  return {
    [Syntax.Header](node) {
      const rawText = getSource(node);
      const prefixLength = rawText.match(/^#+\s*/)?.[0].length ?? 0;
      // Markdownリンクの URL 部分( `](https://...)` )とインラインコード
      // ( `` `foo:bar` `` )には正当なコロンが含まれうるため、
      // 文字数を保ったまま空白に置き換えてラベル判定の対象から外す。
      const text = rawText
        .slice(prefixLength)
        .replace(/\]\([^)]*\)/g, (match) => `](${" ".repeat(match.length - 3)})`)
        .replace(/`[^`]*`/g, (match) => " ".repeat(match.length));
      const violation = findViolation(text);
      if (!violation) {
        return;
      }
      const index = prefixLength + violation.index;
      report(
        node,
        new RuleError(
          `見出しに「ラベル${violation.matched} 説明」形式のコロンが使われています。見出しとして書き直してください。`,
          { padding: locator.range([index, index + 1]) },
        ),
      );
    },
  };
};

export default reporter;
