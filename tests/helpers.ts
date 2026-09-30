import { TextlintKernel } from "@textlint/kernel";
import markdownPlugin from "@textlint/textlint-plugin-markdown";
import type { TextlintMessage, TextlintRuleModule } from "@textlint/types";

const kernel = new TextlintKernel();

/**
 * 1 本のルールだけを有効にして Markdown を検査し、報告されたメッセージを返す。
 * options はルールに渡すオプション（省略時は既定値）。
 */
export async function lint(
  rule: TextlintRuleModule,
  markdown: string,
  options?: Record<string, unknown>,
): Promise<TextlintMessage[]> {
  const result = await kernel.lintText(markdown, {
    ext: ".md",
    filePath: "test.md",
    plugins: [{ pluginId: "markdown", plugin: markdownPlugin }],
    rules: [{ ruleId: "target", rule, options }],
  });
  return result.messages;
}
