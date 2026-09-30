/**
 * 中黒「・」の列挙や「ではなく」「と言っても」の対比と、
 * 「が重要です」「の方が単純です」「が効きます」のような評価の締めが同じ行にある文を検出する。
 * 「特に効く」は列挙がなくても、何にどう効くのかが伝わらない評価として検出する。
 *
 * 行単位で判定する。引用・見出し・表・インラインコードは対象外。
 */
import { enumerationWithEvaluation } from "../util/enumeration";
import { createLineRule } from "../util/line-rule";

export default createLineRule((line) => {
  switch (enumerationWithEvaluation(line)) {
    case "enumeration-with-evaluation":
      return "列挙や対比と、「重要です」「効きます」のような評価の締めが同じ行にあります。何がなぜそうなのかを具体的に書いてください。";
    case "tokuni-kiku":
      return "「特に効く」では何にどう効くのかが伝わりません。効果を具体的に書いてください。";
    default:
      return null;
  }
});
