/**
 * 英語の文章で内容の乏しい定型句（"It's important to note" など）を検出する。
 *
 * 行単位で判定し、1 行につき 1 件だけ報告する。引用・見出し・表・インラインコードは対象外。
 */
import { createLineRule } from "../util/line-rule";

const PATTERNS = [
  /Here'?s a quick summary/i,
  /It'?s important to note/i,
  /It is important to note/i,
  /In today'?s fast-paced/i,
  /Whether you'?re a beginner/i,
];

export default createLineRule((line) => {
  const matched = PATTERNS.map((pattern) => line.match(pattern)?.[0]).find((found) => found !== undefined);
  return matched === undefined
    ? null
    : `定型句「${matched}」が使われています。前置きを省いて内容を直接書いてください。`;
});
