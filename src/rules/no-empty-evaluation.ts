/**
 * 「が重要です」「が鍵です」「の方が単純です」「ということです」「効果的です」「が効きます」
 * 「のは当然です」のような評価の締めがある行を検出する。
 * 列挙・対比を伴う行と「特に効く」は no-enumeration-with-evaluation だけが報告するため、このルールは検出しない。
 * プリセットの既定は warning。
 *
 * 行単位で判定する。引用・見出し・表・インラインコードは対象外。
 */
import { findEvaluation } from "../util/enumeration";
import { createLineRule } from "../util/line-rule";

export default createLineRule((line) => {
  const evaluation = findEvaluation(line);
  return evaluation === null
    ? null
    : `「${evaluation}」という評価の締めがあります。何がどう良いのかを具体的に書けないか確認してください。`;
});
