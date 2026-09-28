/**
 * 同一セクション（見出し単位）内で、同じ敬体の文末で終わる文が
 * 3文以上連続した場合に検出する。
 *
 * 文末は「です」「でした」「ください」「でしょう」と、
 * 「ます」「ました」「ません」「ませんでした」にその直前の1文字を加えたもので比較する。
 * 「できます」「なります」「します」は別の文末として扱い、
 * 「します」「します」「します」のような同一文末の連続だけを検出する。
 *
 * 文末の直後にある閉じ括弧・閉じかぎ括弧・強調記号（「です）。」「です」。」「です**。」）は
 * 取り除いてから比較する。
 * 「。」で終わっていない断片（段落末尾の句点なしの行など）は文として数えず、連続を途切れさせる。
 *
 * 見出しをまたいだ連続はカウントをリセットする。
 * 箇条書きの項目は同じ文末で揃うのが自然なため対象外とする。
 * 体言止めの検出は別ルールで扱う。
 */
import type { TxtNode, TxtParentNode } from "@textlint/ast-node-types";
import type { TextlintRuleReporter } from "@textlint/types";

const CONSECUTIVE_LIMIT = 3;
const ENDING_PATTERN = /(?:.(?:ませんでした|ました|ません|ます)|でした|です|ください|でしょう)$/;
const TRAILING_CLOSERS = /[\s）)」』】"*_]+$/;
const CLOSERS_ONLY = /^[\s）)」』】"*_]+$/;

type Sentence = { text: string; terminated: boolean };

/** 文の末尾から比較用の文末表現を取り出す。敬体の文末でなければ null。 */
function sentenceEnding(sentence: string): string | null {
  return sentence.replace(TRAILING_CLOSERS, "").match(ENDING_PATTERN)?.[0] ?? null;
}

/**
 * 段落を「。」で分割する。
 * terminated は「。」で閉じた文かどうか（最後の「。」より後ろの断片は false）。
 *
 * 末尾の断片が閉じ括弧・強調記号のみ（「**」「」」など）の場合は、
 * 独立した未完了の文として扱わず、直前の文に結合する。
 * これをしないと、「です。**」のように文末の直後に強調記号が続くだけで
 * 未完了の断片とみなされ、連続カウントが途切れてしまう。
 */
function splitSentences(text: string): Sentence[] {
  const parts = text.split("。");
  const sentences = parts.map((part, index) => ({ text: part, terminated: index < parts.length - 1 }));

  const last = sentences.at(-1);
  const secondToLast = sentences.at(-2);
  if (last && secondToLast && CLOSERS_ONLY.test(last.text)) {
    secondToLast.text += last.text;
    sentences.pop();
  }

  return sentences.filter((sentence) => sentence.text.trim().length > 0);
}

/** 子ノードを持つノードかどうかを判定する型ガード。 */
function isParentNode(node: TxtNode): node is TxtParentNode {
  return Array.isArray((node as TxtParentNode).children);
}

/** Document 全体を先頭から走査し、見出し単位で文末の連続を数える。 */
const reporter: TextlintRuleReporter = (context) => {
  const { Syntax, RuleError, report, getSource } = context;

  return {
    [Syntax.Document](node) {
      let previousEnding: string | null = null;
      let consecutive = 0;
      let reported = false;

      const resetSection = () => {
        previousEnding = null;
        consecutive = 0;
        reported = false;
      };

      const processParagraph = (paragraph: TxtNode) => {
        for (const sentence of splitSentences(getSource(paragraph))) {
          const ending = sentence.terminated ? sentenceEnding(sentence.text) : null;
          if (ending === null) {
            resetSection();
            continue;
          }
          if (ending === previousEnding) {
            consecutive++;
          } else {
            previousEnding = ending;
            consecutive = 1;
            reported = false;
          }
          if (consecutive >= CONSECUTIVE_LIMIT && !reported) {
            report(
              paragraph,
              new RuleError(
                `同一セクション内で「${ending}。」で終わる文が${CONSECUTIVE_LIMIT}文以上連続しています。文末表現にバリエーションを持たせてください。`,
              ),
            );
            reported = true;
          }
        }
      };

      const walk = (current: TxtNode) => {
        if (current.type === Syntax.Header) {
          resetSection();
          return;
        }
        if (current.type === Syntax.List) {
          return;
        }
        if (current.type === Syntax.Paragraph) {
          processParagraph(current);
          return;
        }
        if (isParentNode(current)) {
          current.children.forEach(walk);
        }
      };

      node.children.forEach(walk);
    },
  };
};

export default reporter;
