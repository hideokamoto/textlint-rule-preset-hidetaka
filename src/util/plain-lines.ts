/**
 * 文書全体の原文から、構造メトリクス用の行を取り出す。
 * フロントマター・コードフェンス・引用・表・画像・HTML の行は除き、
 * 見出しと箇条書きの行は含める。箇条書き比率や太字密度のように、
 * 文書の体裁を測るルールの母数に使う。
 */
export type PlainLine = { text: string; index: number };

/** 判定に必要な最小の文字数。これ未満の短い文書ではメトリクスを判定しない。 */
export const MIN_PLAIN_CHARS = 300;

/** コードフェンスの開始・終了行。 */
const CODE_FENCE = /^(`{3,}|~{3,})/;

export function plainLines(text: string): PlainLine[] {
  const lines = text.split("\n");
  const result: PlainLine[] = [];
  let inCodeFence = false;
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
    if (CODE_FENCE.test(trimmed)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (
      inCodeFence ||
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
