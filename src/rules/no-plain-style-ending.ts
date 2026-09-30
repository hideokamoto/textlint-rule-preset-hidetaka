/**
 * です・ます調の文章に紛れ込んだ、常体（「だ」「だった」）・こと止め（「こと」「すること」）・
 * 動詞の終止形（「出る」「する」など）の文末を検出する。
 *
 * 「である」は textlint-rule-no-mix-dearu-desumasu などの文体混在ルールに任せ、ここでは検出しない。
 * 「。」で閉じた文だけを対象にする。見出し・箇条書きの項目・引用・表は対象外。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { maskedSource, splitSentences } from "../util/prose";

type PlainEnding = { suffix: string; description: string; skip?: boolean };

const VERB_SUFFIXES = [
  "通す",
  "出る",
  "揃える",
  "合わせる",
  "変わる",
  "見る",
  "書く",
  "行う",
  "使う",
  "置く",
  "作る",
  "なる",
  "ある",
  "いる",
  "する",
];

// 長い接尾辞から順に照合する。skip は文体混在ルールに任せる文末。
const PLAIN_ENDINGS: PlainEnding[] = [
  { suffix: "である", description: "「である」", skip: true },
  { suffix: "だった", description: "常体の「だった」" },
  { suffix: "すること", description: "「すること」止め" },
  { suffix: "こと", description: "「こと」止め" },
  { suffix: "だ", description: "常体の「だ」" },
  ...VERB_SUFFIXES.map((suffix) => ({ suffix, description: `動詞の終止形「${suffix}」` })),
];

function matchPlainEnding(sentence: string): PlainEnding | null {
  const entry = PLAIN_ENDINGS.find(({ suffix }) => sentence.endsWith(suffix));
  return entry && !entry.skip ? entry : null;
}

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  return {
    [Syntax.Paragraph](node) {
      if (helper.isChildNode(node, [Syntax.ListItem, Syntax.BlockQuote])) {
        return;
      }
      for (const sentence of splitSentences(maskedSource(node, getSource(node)))) {
        const body = sentence.text.trimEnd();
        const hit = sentence.terminated ? matchPlainEnding(body) : null;
        if (hit === null) {
          continue;
        }
        const start = sentence.start + body.length - hit.suffix.length;
        report(
          node,
          new RuleError(`文末が${hit.description}です。です・ます調に統一してください。`, {
            padding: locator.range([start, start + hit.suffix.length]),
          }),
        );
      }
    },
  };
};

export default reporter;
