/**
 * prh の辞書（YAML）で語を検査する。textlint-rule-prh と次の点が異なる。
 *
 * - `--fix` で書き換えるのは、辞書で `fixable: true` を指定したルールだけ。
 *   置換先（expected）が「（具体的な内容を書く）」のような書き直しの指示であるルールは、
 *   報告だけして本文を書き換えない。既定を「書き換えない」にして、指示文で本文を壊さないようにする。
 * - 見出しの先頭の Str は、Markdown の行と同じく「## 」を前に付けた文字列で照合する。
 *   `/(?<=^#{2,3} )前提/` のように見出しの深さを条件にするパターンを書けるようにするため。
 *
 * リンク・引用・強調（Emphasis）の中は textlint-rule-prh の既定と同じく検査しない。
 * コードの中は Str ノードを持たないため検査されない。
 *
 * オプション: `{ rulePaths: string[] }`。相対パスは .textlintrc のあるディレクトリから解決する。
 */
import path from "node:path";
import type { TxtHeaderNode, TxtNode } from "@textlint/ast-node-types";
import type { TextlintRuleContext, TextlintRuleReporter } from "@textlint/types";
import { type Engine, fromYAMLFilePath } from "prh";
import { RuleHelper } from "textlint-rule-helper";

type Options = { rulePaths?: string[] };

// 辞書の読み込みと specs の検証はファイルごとに走ると遅いため、パスの組ごとに 1 回だけ行う。
const engineCache = new Map<string, Engine>();

/** rulePaths の辞書を順に読み込んで 1 つにまとめた prh エンジンを返す。同じ組み合わせはキャッシュを使う。 */
function loadEngine(rulePaths: string[]): Engine {
  const key = rulePaths.join("\n");
  let engine = engineCache.get(key);
  if (!engine) {
    const [first, ...rest] = rulePaths;
    if (first === undefined) {
      throw new Error("rulePaths に prh 辞書のパスを 1 つ以上指定してください。");
    }
    engine = fromYAMLFilePath(first);
    for (const rulePath of rest) {
      engine.merge(fromYAMLFilePath(rulePath));
    }
    engineCache.set(key, engine);
  }
  return engine;
}

/** 相対パスの rulePaths を解決する起点（.textlintrc のあるディレクトリ）を返す。取得できなければカレントディレクトリ。 */
function configBaseDir(context: TextlintRuleContext): string {
  return context.getConfigBaseDir?.() ?? process.cwd();
}

/** 見出しの先頭の Str なら、Markdown の行と同じ「## 」などの前置きを返す。それ以外は空文字列。 */
function headingPrefix(node: TxtNode): string {
  const parent = node.parent as TxtHeaderNode | undefined;
  if (parent?.type !== "Header" || parent.children[0] !== node) {
    return "";
  }
  return `${"#".repeat(parent.depth)} `;
}

type Change = { start: number; end: number; actual: string; expected: string; message: string; fixable: boolean };

/** text に対する prh の置換を、text 上の位置で返す。置換しても変わらないもの（除外指定）は含めない。 */
function findChanges(engine: Engine, text: string): Change[] {
  const changes: Change[] = [];
  for (const diff of engine.makeChangeSet("", text).diffs) {
    const actual = diff.matches[0] ?? "";
    // newText は expected の $1 などを正規表現のキャプチャに置き換えた置換先。
    const expected = diff.newText;
    if (expected === null || actual === expected) {
      continue;
    }
    const raw = (diff.rule?.raw ?? {}) as { prh?: string; fixable?: boolean };
    changes.push({
      start: diff.index,
      end: diff.index + actual.length,
      actual,
      expected,
      message: raw.prh ?? "",
      fixable: raw.fixable === true,
    });
  }
  return changes;
}

/** 本文と見出しの Str ノードを辞書で照合し、一致を報告する。fixable: true のルールだけ修正を付ける。 */
const reporter: TextlintRuleReporter<Options> = (context, options = {}) => {
  const { Syntax, RuleError, report, fixer, getSource, locator } = context;
  const baseDir = configBaseDir(context);
  const engine = loadEngine((options.rulePaths ?? []).map((rulePath) => path.resolve(baseDir, rulePath)));
  const helper = new RuleHelper(context);
  return {
    [Syntax.Str](node) {
      if (helper.isChildNode(node, [Syntax.Link, Syntax.BlockQuote, Syntax.Emphasis])) {
        return;
      }
      const prefix = headingPrefix(node);
      for (const change of findChanges(engine, prefix + getSource(node))) {
        // 前置きは照合のためだけに付けたもので、本文ではない。前置きにかかる一致は捨てる。
        if (change.start < prefix.length) {
          continue;
        }
        const range = [change.start - prefix.length, change.end - prefix.length] as const;
        const message = `${change.actual} => ${change.expected}${change.message ? `\n${change.message}` : ""}`;
        report(
          node,
          new RuleError(message, {
            padding: locator.range(range),
            fix: change.fixable ? fixer.replaceTextRange(range, change.expected) : undefined,
          }),
        );
      }
    },
  };
};

export default { linter: reporter, fixer: reporter };
