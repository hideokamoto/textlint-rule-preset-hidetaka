/**
 * 段落と箇条書きの項目の行末にあるコロン（：・:）を検出する。
 * 「結果は以下の通り：」のような英語直訳の記法を避け、句点で閉じるか前置きを省くよう促す。
 *
 * 見出しのコロンは no-heading-colon-label が、「ラベル: 説明」形式の箇条書きは
 * no-label-colon-list が検出する。引用の中は対象外。
 * コロンのみの行（::: などのコンテナ記法）は検出しない。
 */
import { createLineRule } from "../util/line-rule";

// 行末のコロン。直後の閉じ括弧・強調記号は許容し、直前がコロンのもの（:: など）は除く。
const TRAILING_COLON = /[^:：\s][：:][*_~\s）)]*$/;

export default createLineRule((line) =>
  TRAILING_COLON.test(line)
    ? "行末にコロンが使われています。句点（。）で閉じるか、前置きを省いて直接書いてください。"
    : null,
);
