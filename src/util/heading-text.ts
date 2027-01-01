/**
 * 見出しの検査に使う原文を、文字位置を保ったまま整える。
 * インラインコード（AST の Code ノード）と絵文字シーケンスを同じ長さの空白に置き換えるため、
 * 置き換え後の文字列で見つけた位置をそのまま報告位置に使える。
 */
import type { TxtNode } from "@textlint/ast-node-types";
import { KEYBOARD_SYMBOLS } from "./keyboard-symbols";
import { codeRanges, maskRanges } from "./plain-lines";

// 絵文字をシーケンス単位で扱う。RGI_Emoji は国旗・キーキャップ・肌色修飾・ZWJ 結合を 1 つの単位として照合し、
// それ以外の単独の絵記号は Extended_Pictographic（異体字セレクター付きを含む）で拾う。
// v フラグはリテラルだとコンパイル対象（es2022）の構文検査（TS1501）を通らないため、文字列から組み立てる。
// biome-ignore lint/complexity/useRegexLiterals: v フラグのリテラルは TS1501 になる
const EMOJI_SEQUENCE = new RegExp("\\p{RGI_Emoji}|\\p{Extended_Pictographic}\\uFE0F?", "gv");

/** 見出しノードの原文から、インラインコードを空白で塗りつぶした文字列を返す。 */
export function headingSource(node: TxtNode, source: string): string {
  return maskRanges(source, codeRanges(node));
}

/** 文字列から絵文字シーケンスを取り除く。キーボード記号は残す。文字数を数えるときに使う（位置は保たない）。 */
export function removeEmoji(text: string): string {
  return text.replace(EMOJI_SEQUENCE, (match) => (KEYBOARD_SYMBOLS.has(match) ? match : ""));
}

/** 文字列内の絵文字シーケンスを、同じ長さの空白に置き換える。 */
export function maskEmoji(text: string): string {
  return text.replace(EMOJI_SEQUENCE, (match) => " ".repeat(match.length));
}
