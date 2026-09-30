/**
 * 「〜は次を参照。」「〜を参照してください。」のような中身のない参照の文の直後に、
 * URL だけの行を置く書き方を検出する。
 * 例（検出）: 「Getting startedガイドは次を参照。」の次の行に https://… だけを置く
 * 例（許可）: 「導入手順は[Getting started](https://…)にまとまっています。」
 *
 * 参照の文と URL の行は、同じ段落の連続する行でも、続く段落でもよい。
 * 参照の文にすでに Markdown のリンクがある場合と、箇条書きの項目・引用・インラインコードは対象外。
 */
import type { TextlintRuleReporter } from "@textlint/types";
import { RuleHelper } from "textlint-rule-helper";
import { maskedSource, nextSibling, splitLines } from "../util/prose";

const BARE_URL = /^\s*https?:\/\/\S+\s*$/;
const HAS_MD_LINK = /\[[^\]]*\]\(\s*https?:\/\//;
const POINTER =
  /(?:次を参照(?:してください)?|次の(?:ブログ|ガイド|ドキュメント|リソース|公式|Changelog)|を参照してください)\s*[。.]?\s*$/u;

const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource, locator } = context;
  const helper = new RuleHelper(context);
  return {
    [Syntax.Paragraph](node) {
      if (helper.isChildNode(node, [Syntax.ListItem, Syntax.BlockQuote])) {
        return;
      }
      const lines = splitLines(maskedSource(node, getSource(node)));
      lines.forEach((line, index) => {
        const text = line.text.trim();
        if (!text || HAS_MD_LINK.test(text) || !POINTER.test(text)) {
          return;
        }
        const sibling = nextSibling(node);
        const following =
          index < lines.length - 1
            ? lines[index + 1]?.text
            : sibling?.type === Syntax.Paragraph
              ? getSource(sibling).split("\n")[0]
              : undefined;
        if (following === undefined || !BARE_URL.test(following)) {
          return;
        }
        const start = line.start + line.text.indexOf(text);
        report(
          node,
          new RuleError(
            "参照を促す文の直後に URL だけを置いています。リンク先の内容が分かる文言で [リンクテキスト](URL) を文中に埋め込んでください。",
            { padding: locator.range([start, start + text.length]) },
          ),
        );
      });
    },
  };
};

export default reporter;
