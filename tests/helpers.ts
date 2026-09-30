import { TextlintKernel } from "@textlint/kernel";
import markdownPlugin from "@textlint/textlint-plugin-markdown";
import type { TextlintMessage, TextlintRuleModule, TextlintRuleOptions } from "@textlint/types";

const kernel = new TextlintKernel();

type RuleEntry = { ruleId: string; rule: TextlintRuleModule; options?: TextlintRuleOptions };

/** Markdown として検査するための TextlintKernel のオプションを組み立てる。 */
function kernelOptions(rules: RuleEntry[]) {
  return {
    ext: ".md",
    filePath: "test.md",
    plugins: [{ pluginId: "markdown", plugin: markdownPlugin }],
    rules,
  };
}

/**
 * 1 本のルールだけを有効にして Markdown を検査し、報告されたメッセージを返す。
 * options はルールに渡すオプション（.textlintrc でルール名に指定する値）。
 */
export async function lint(
  rule: TextlintRuleModule,
  markdown: string,
  options?: TextlintRuleOptions,
): Promise<TextlintMessage[]> {
  return lintWithRules([{ ruleId: "target", rule, options }], markdown);
}

/** 複数のルールを同時に有効にして Markdown を検査し、報告されたメッセージを返す。 */
export async function lintWithRules(rules: RuleEntry[], markdown: string): Promise<TextlintMessage[]> {
  const result = await kernel.lintText(markdown, kernelOptions(rules));
  return result.messages;
}

/** 1 本のルールだけを有効にして textlint --fix 相当の修正を行い、修正後の Markdown を返す。 */
export async function fix(rule: TextlintRuleModule, markdown: string, options?: TextlintRuleOptions): Promise<string> {
  const result = await kernel.fixText(markdown, kernelOptions([{ ruleId: "target", rule, options }]));
  return result.output;
}
