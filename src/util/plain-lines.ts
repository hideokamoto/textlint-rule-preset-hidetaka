/**
 * 文書全体の原文から、構造メトリクス用の行を取り出す。
 * フロントマター・コードフェンス・引用・表・画像・HTML の行は除き、
 * 見出しと箇条書きの行は含める。箇条書き比率や太字密度のように、
 * 文書の体裁を測るルールの母数に使う。
 * インラインコード・コードブロック（フェンス形式・インデント形式）・HTML（複数行の HTML ブロックや
 * HTML コメントを含む）は、metricsExcludedRanges で AST から得た範囲を同じ長さの空白で塗りつぶして除く。
 * 報告位置のオフセットは変わらない。空行で区切られた <details> の中身のように Markdown として
 * 描画される部分は Html ノードに含まれないため、引き続き数える。
 */
import type { TxtNode } from "@textlint/ast-node-types";

export type PlainLine = { text: string; index: number };

/** 判定に必要な最小の文字数。これ未満の短い文書ではメトリクスを判定しない。 */
export const MIN_PLAIN_CHARS = 300;

/** コードフェンスの開始・終了行。 */
const CODE_FENCE = /^(`{3,}|~{3,})(.*)$/;

/** 文書ノードの子孫のうち、指定した種類のノードの範囲を文書の先頭からのオフセットで返す。 */
function nodeRanges(document: TxtNode, types: readonly string[]): [number, number][] {
  const base = document.range[0];
  const ranges: [number, number][] = [];
  const visit = (node: TxtNode) => {
    if (types.includes(node.type)) {
      ranges.push([node.range[0] - base, node.range[1] - base]);
      return;
    }
    for (const child of (node as { children?: TxtNode[] }).children ?? []) {
      visit(child);
    }
  };
  visit(document);
  return ranges;
}

/** 文書ノードの子孫にあるインラインコードとコードブロックの範囲を、文書の先頭からのオフセットで返す。 */
export function codeRanges(document: TxtNode): [number, number][] {
  return nodeRanges(document, ["Code", "CodeBlock"]);
}

/**
 * 文書メトリクス（箇条書き比率・太字密度）の母数から除く範囲を返す。
 * インラインコードとコードブロックに加え、HTML（Html ノード）の範囲全体を含む。
 * 複数行の HTML ブロックや HTML コメントは、内側の行も Markdown の地の文として解釈されないため、先頭行と合わせて除く。
 */
export function metricsExcludedRanges(document: TxtNode): [number, number][] {
  return nodeRanges(document, ["Code", "CodeBlock", "Html"]);
}

/** 指定範囲の文字を空白に置き換える。改行は残し、行の位置を保つ。 */
export function maskRanges(text: string, ranges: [number, number][]): string {
  const chars = text.split("");
  for (const [start, end] of ranges) {
    for (let i = start; i < end && i < chars.length; i++) {
      if (chars[i] !== "\n") {
        chars[i] = " ";
      }
    }
  }
  return chars.join("");
}

export function plainLines(text: string, excludeRanges: [number, number][] = []): PlainLine[] {
  const lines = maskRanges(text, excludeRanges).split("\n");
  const result: PlainLine[] = [];
  let codeFence: { marker: string; length: number } | undefined;
  let index = 0;

  // 先頭の --- から次の --- までをフロントマターとして除く。
  let startLine = 0;
  if (lines[0]?.trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i]?.trim() === "---") {
        startLine = i + 1;
        break;
      }
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const lineIndex = index;
    index += line.length + 1;
    if (i < startLine) {
      continue;
    }
    const trimmed = line.trim();
    // 開始フェンスと同じ文字で、開始時以上の長さを持ち、後続が空白だけの行でのみ閉じる。
    const fence = CODE_FENCE.exec(trimmed);
    if (fence?.[1] !== undefined) {
      const marker = fence[1].charAt(0);
      const length = fence[1].length;
      if (codeFence === undefined) {
        codeFence = { marker, length };
      } else if (marker === codeFence.marker && length >= codeFence.length && /^[ \t]*$/.test(fence[2] ?? "")) {
        codeFence = undefined;
      }
      continue;
    }
    if (
      codeFence !== undefined ||
      trimmed.startsWith(">") ||
      trimmed.startsWith("|") ||
      trimmed.startsWith("![") ||
      trimmed.startsWith("[![") ||
      trimmed.startsWith("<")
    ) {
      continue;
    }
    result.push({ text: line, index: lineIndex });
  }
  return result;
}
