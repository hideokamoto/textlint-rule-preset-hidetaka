/**
 * 複数のルールで共有する、段落テキストの取り出しと分割の補助関数。
 */
import type { TxtNode, TxtParentNode } from "@textlint/ast-node-types";

export type Line = { text: string; start: number };
export type Sentence = { text: string; start: number; terminated: boolean };

// インラインコードと HTML の中身は文章として判定しない。
const MASKED_TYPES = new Set(["Code", "Html"]);

/** 子ノードを持つノードかどうかを判定する型ガード。 */
export function isParentNode(node: TxtNode): node is TxtParentNode {
  return Array.isArray((node as TxtParentNode).children);
}

/**
 * node の原文（source）から、子孫のインラインコードと HTML を同じ長さの空白に置き換えて返す。
 * 文字数と改行を保つため、返り値の添字はそのまま node 内の位置として report に使える。
 */
export function maskedSource(node: TxtNode, source: string): string {
  const base = node.range[0];
  let text = source;
  const visit = (current: TxtNode) => {
    if (MASKED_TYPES.has(current.type)) {
      const start = current.range[0] - base;
      const end = current.range[1] - base;
      text = text.slice(0, start) + text.slice(start, end).replace(/[^\n]/g, " ") + text.slice(end);
      return;
    }
    if (isParentNode(current)) {
      current.children.forEach(visit);
    }
  };
  if (isParentNode(node)) {
    node.children.forEach(visit);
  }
  return text;
}

/** text を行に分割する。start は text 内での行頭の位置。 */
export function splitLines(text: string): Line[] {
  const lines: Line[] = [];
  let start = 0;
  for (const line of text.split("\n")) {
    lines.push({ text: line, start });
    start += line.length + 1;
  }
  return lines;
}

/**
 * text を「。」で文に分割する。text は「。」を含まない文の本体で、先頭の空白と改行は除く。
 * start は text 内での文頭の位置、terminated は「。」で閉じた文かどうか。
 */
export function splitSentences(text: string): Sentence[] {
  const sentences: Sentence[] = [];
  let from = 0;
  while (from < text.length) {
    const period = text.indexOf("。", from);
    const end = period === -1 ? text.length : period;
    const raw = text.slice(from, end);
    const leading = raw.length - raw.trimStart().length;
    if (raw.trim().length > 0) {
      sentences.push({ text: raw.slice(leading), start: from + leading, terminated: period !== -1 });
    }
    if (period === -1) {
      break;
    }
    from = period + 1;
  }
  return sentences;
}

/** parent.children の中で node の直後にある兄弟ノードを返す。 */
export function nextSibling(node: TxtNode): TxtNode | undefined {
  const parent = (node as TxtNode & { parent?: TxtParentNode }).parent;
  if (!parent) {
    return undefined;
  }
  return parent.children[parent.children.indexOf(node as TxtParentNode["children"][number]) + 1];
}
