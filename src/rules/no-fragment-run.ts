/**
 * 「速い。軽い。安い。」「寒い。暗い。遠い。」のような、評価の語だけの短い文が 3 つ以上続く箇所を検出する。
 * 何がどうなのかが前後から分かるなら、対象と評価を述語までつないだ文にする。分からなければ主語や理由を作らない。
 * 書き手が意図した間や言葉遊び（「たぶん。きっと。おそらく。」）も同じ形になるため、プリセットの既定は warning。
 *
 * 短い文は、「。」か「！」で閉じた 1〜4 字の文で、読点・空白・かぎかっこを含まないもの。
 * かぎかっこの中は伏せてから数える（「1位は「田中」。」を短い文にしない）。
 * 判定式は yomiyasu（https://github.com/nanaism/yomiyasu、MIT License）の fragment_run を移したもの。
 * 「便利です。簡単です。安全です。」のように「です」「ます」で終わる文は no-consecutive-same-ending が受け持つため、
 * このルールでは短い文に数えない（1 つの問題を 2 つのルールが報告しないため）。
 * 段落と箇条書きの行が対象。引用・見出し・表・インラインコード・コードブロックは対象外。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { maskedSource, splitLines } from "../util/prose";

const MIN_RUN = 3;
const MAX_FRAGMENT_LENGTH = 4;
const QUOTED = /「[^「」]*」|『[^『』]*』/g;
const SENTENCE = /[^。！？]*[。！？]/g;
const NOT_IN_FRAGMENT = /[、\s「」『』]/;
const POLITE_ENDING = /(?:です|ます)$/;

type Fragment = { start: number; end: number; short: boolean };

/** かぎかっこの中身を同じ長さの空白に置き換える。位置を保つため、文字数は変えない。 */
function maskQuotes(text: string): string {
  return text.replace(QUOTED, (quoted) => `${quoted[0]}${" ".repeat(quoted.length - 2)}${quoted.at(-1)}`);
}

function isShortFragment(sentence: string): boolean {
  const terminator = sentence.at(-1);
  const body = sentence.slice(0, -1);
  return (
    (terminator === "。" || terminator === "！") &&
    body.length >= 1 &&
    body.length <= MAX_FRAGMENT_LENGTH &&
    !NOT_IN_FRAGMENT.test(body) &&
    !POLITE_ENDING.test(body)
  );
}

/** 行を「。」「！」「？」で区切った文に分け、短い文かどうかを付けて返す。 */
function fragments(text: string): Fragment[] {
  return [...maskQuotes(text).matchAll(SENTENCE)].map((match) => {
    const start = match.index ?? 0;
    return { start, end: start + match[0].length, short: isShortFragment(match[0]) };
  });
}

/** 短い文が MIN_RUN 個以上続く範囲を返す。 */
function shortRuns(text: string): { start: number; end: number }[] {
  const runs: { start: number; end: number }[] = [];
  let run: Fragment[] = [];
  const flush = () => {
    const first = run[0];
    const last = run.at(-1);
    if (run.length >= MIN_RUN && first && last) {
      runs.push({ start: first.start, end: last.end });
    }
    run = [];
  };
  for (const fragment of fragments(text)) {
    if (fragment.short) {
      run.push(fragment);
    } else {
      flush();
    }
  }
  flush();
  return runs;
}

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  return {
    [Syntax.Paragraph](node) {
      if (helper.isChildNode(node, [Syntax.BlockQuote])) {
        return;
      }
      for (const line of splitLines(maskedSource(node, getSource(node)))) {
        for (const { start, end } of shortRuns(line.text)) {
          report(
            node,
            new RuleError(
              "1〜4 字の短い文が 3 つ以上続いています。評価の語を並べただけなら、何がどうなのかを前後から読み取り、対象と評価を述語までつないだ文にしてください。読み取れないなら、主語や理由を作らずに書き手に確かめてください。書き手が意図した間や言葉遊び（「たぶん。きっと。おそらく。」など）なら、そのまま残してください。",
              { padding: locator.range([line.start + start, line.start + end]) },
            ),
          );
        }
      }
    },
  };
};

export default reporter;
