/**
 * 「が重要です」「が大事です」「効果的です」「有効です」「が効きます」のような評価の締めがある行を検出する。
 * 列挙を伴う場合は no-enumeration-with-evaluation も検出する。プリセットの既定は warning。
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
