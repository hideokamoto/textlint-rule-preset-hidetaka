/**
 * 中黒「・」で 3 つ以上を並べた列挙、または「ではなく」「と言っても」の対比がある行を検出する。
 * 評価の締めを伴う行は no-enumeration-with-evaluation だけが報告するため、このルールは検出しない。
 * プリセットの既定は無効。技術的な言い分け（「text() ではなく json() で」）と
 * 修辞的な対比を区別できないため、利用者が有効にした場合だけ検出する。
 *
 * 行単位で判定する。引用・見出し・表・インラインコードは対象外。
 */
import { hasInlineEnumeration } from "../util/enumeration";
import { createLineRule } from "../util/line-rule";

export default createLineRule((line) =>
  hasInlineEnumeration(line)
    ? "中黒「・」で 3 つ以上を並べた列挙、または「ではなく」「と言っても」の対比があります。並べた項目をそれぞれ説明する必要がないか、対比が必要かを確認してください。"
    : null,
);
