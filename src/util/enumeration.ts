/**
 * no-enumeration-with-evaluation / no-inline-enumeration / no-empty-evaluation が共有する、
 * 列挙・対比と評価の締めの判定パターン。
 *
 * 同じ問題を 2 つのルールが報告しないように、列挙・対比と評価の締めが同じ行にある場合
 * （「特に効く」を含む）は no-enumeration-with-evaluation だけが報告し、
 * hasInlineEnumeration と findEvaluation はその行を対象外にする。
 * ここにある語句は prh 辞書（dict/）に載せない（tests/no-duplicate-reports.test.ts で検査する）。
 */

// 1 行の中で中黒「・」で 3 つ以上を並べる列挙。インラインコードは事前に空白へ置き換えている。
const NAKAGURO_ENUMERATION = /[^`\n]{0,40}・[^`\n]{0,40}・/;
const CONTRAST = /ではなく|と言っても/;
const KIKU = "(?:が|は|も|に)効(?:きます|いている|いています)|(?:が|は|も)効く(?!と|ほど|か)|同じ方針が効";
const TOKUNI_KIKU = /特に効(?:く|きます|いている|いています)/;
// 「のは当然です」「基準は明確です」のように、理由を書かずに評価だけで言い切る締め。
const ASSERTIVE =
  "のは当然です|点に集約され|悪くない方法|(?:基準|結論)は明確です|の重要性です|というのが大きい|の役割は終了です|(?:不安|迷い|恐怖|恐れ)(?:は|が)(?:消え|解消でき)";
const EVALUATION = new RegExp(
  `という構造です|ということです|が重要です|が大事です|が鍵です|の方が単純です|効果的です|有効です|${ASSERTIVE}|${KIKU}`,
);

export type EnumerationEvaluation = "enumeration-with-evaluation" | "tokuni-kiku";

/** 列挙・対比と評価の締めが同じ行にある、または「特に効く」がある場合に種別を返す。 */
export function enumerationWithEvaluation(line: string): EnumerationEvaluation | null {
  const hasEnumeration = NAKAGURO_ENUMERATION.test(line) || CONTRAST.test(line);
  if (TOKUNI_KIKU.test(line)) {
    return hasEnumeration ? "enumeration-with-evaluation" : "tokuni-kiku";
  }
  return hasEnumeration && EVALUATION.test(line) ? "enumeration-with-evaluation" : null;
}

/**
 * 中黒「・」で 3 つ以上を並べた列挙、または「ではなく」「と言っても」の対比があるかどうか。
 * 評価の締めと同じ行にある場合は no-enumeration-with-evaluation が報告するため false を返す。
 */
export function hasInlineEnumeration(line: string): boolean {
  if (enumerationWithEvaluation(line) !== null) {
    return false;
  }
  return NAKAGURO_ENUMERATION.test(line) || CONTRAST.test(line);
}

/**
 * 「が重要です」「効果的です」のような評価の締めがあれば、その文字列を返す。
 * 列挙・対比と同じ行にある場合や「特に効く」は no-enumeration-with-evaluation が報告するため null を返す。
 */
export function findEvaluation(line: string): string | null {
  if (enumerationWithEvaluation(line) !== null) {
    return null;
  }
  return line.match(EVALUATION)?.[0] ?? null;
}
