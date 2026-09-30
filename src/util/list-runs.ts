/**
 * 箇条書きの項目のうち、条件に合う項目が連続する区間を取り出す。
 */
import type { TxtNode } from "@textlint/ast-node-types";
import { isParentNode, maskedSource } from "./prose";

/** 項目の先頭の段落の 1 行目（インラインコードは空白に置き換え済み）。先頭が段落でない項目は null。 */
export function itemFirstLine(item: TxtNode, getSource: (node: TxtNode) => string): string | null {
  const first = isParentNode(item) ? item.children[0] : undefined;
  if (first?.type !== "Paragraph") {
    return null;
  }
  return maskedSource(first, getSource(first)).split("\n")[0]?.trim() ?? null;
}

/** list の直下の項目を先頭から見て、matches が真になる項目の連続区間を返す。 */
export function matchingRuns(list: TxtNode, matches: (item: TxtNode) => boolean): TxtNode[][] {
  const runs: TxtNode[][] = [];
  let current: TxtNode[] = [];
  for (const item of isParentNode(list) ? list.children : []) {
    if (item.type === "ListItem" && matches(item)) {
      current.push(item);
      continue;
    }
    if (current.length > 0) {
      runs.push(current);
    }
    current = [];
  }
  if (current.length > 0) {
    runs.push(current);
  }
  return runs;
}
