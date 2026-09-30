/**
 * no-enumeration-with-evaluation / no-inline-enumeration / no-empty-evaluation が共有する、
 * 列挙・対比と評価の締めの判定パターン。
 */

// 1 行の中で中黒「・」で 3 つ以上を並べる列挙。インラインコードは事前に空白へ置き換えている。
const NAKAGURO_ENUMERATION = /[^`\n]{0,40}・[^`\n]{0,40}・/;
const CONTRAST = /ではなく|と言っても/;
const KIKU = "(?:が|は|も|に)効(?:きます|いている|いています)|(?:が|は|も)効く(?!と|ほど|か)|同じ方針が効";
const TOKUNI_KIKU = /特に効(?:く|きます|いている|いています)/;
const EVALUATIVE_ENDING = new RegExp(
  `という構造です|ということです|が重要です|が大事です|が鍵です|の方が単純です|効果的です|有効です|${KIKU}`,
);
const EVALUATION = new RegExp(`が重要です|が大事です|効果的です|有効です|${KIKU}`);

export type EnumerationEvaluation = "enumeration-with-evaluation" | "tokuni-kiku";

/** 列挙・対比と評価の締めが同じ行にある、または「特に効く」がある場合に種別を返す。 */
export function enumerationWithEvaluation(line: string): EnumerationEvaluation | null {
  const hasEnumeration = NAKAGURO_ENUMERATION.test(line) || CONTRAST.test(line);
  if (TOKUNI_KIKU.test(line)) {
    return hasEnumeration ? "enumeration-with-evaluation" : "tokuni-kiku";
  }
  return hasEnumeration && EVALUATIVE_ENDING.test(line) ? "enumeration-with-evaluation" : null;
}

/** 中黒「・」で 3 つ以上を並べた列挙、または「と言っても」の対比があるかどうか。 */
export function hasInlineEnumeration(line: string): boolean {
  return NAKAGURO_ENUMERATION.test(line) || line.includes("と言っても");
}

/** 「が重要です」「効果的です」のような評価の締めがあれば、その文字列を返す。 */
export function findEvaluation(line: string): string | null {
  return line.match(EVALUATION)?.[0] ?? null;
}
