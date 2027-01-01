import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import preset from "../src/index";

const RULE_NAMES = [
  "max-bold-density",
  "max-list-ratio",
  "max-ni-oite",
  "max-sentence-initial-conjunction",
  "no-bare-url-reference",
  "no-bold-line-start",
  "no-casual-ending",
  "no-code-block-after-intro",
  "no-consecutive-same-ending",
  "no-count-preview",
  "no-em-dash",
  "no-emoji",
  "no-empty-evaluation",
  "no-english-boilerplate",
  "no-enumeration-with-evaluation",
  "no-fragment-run",
  "no-heading-bracket-label",
  "no-heading-colon-label",
  "no-inline-enumeration",
  "no-koto-ending-list",
  "no-label-colon-list",
  "no-plain-style-ending",
  "no-repeated-sentence-opening",
  "no-scaffold-heading",
  "no-short-heading",
  "no-sub-numbering",
  "no-trailing-colon",
  "prh-meta-patterns",
  "prh-style-rules",
];
const WARNING_RULES = [
  "max-bold-density",
  "max-list-ratio",
  "max-ni-oite",
  "max-sentence-initial-conjunction",
  "no-count-preview",
  "no-empty-evaluation",
  "no-fragment-run",
  "no-label-colon-list",
  "no-repeated-sentence-opening",
  "no-scaffold-heading",
  "no-short-heading",
];
// 技術的な言い分け（「text() ではなく json() で」）も修辞的な対比と区別できないため、既定では無効にする。
const DISABLED_RULES = ["no-inline-enumeration"];

describe("preset の構造", () => {
  it("全ルールを rules に持つ", () => {
    expect(Object.keys(preset.rules).sort()).toEqual(RULE_NAMES);
  });

  it("既定で無効にするルール以外は、rulesConfig で既定有効にする", () => {
    expect(Object.keys(preset.rulesConfig).sort()).toEqual(RULE_NAMES);
    const disabledRules = Object.entries(preset.rulesConfig)
      .filter(([, config]) => config === false)
      .map(([name]) => name);
    expect(disabledRules.sort()).toEqual(DISABLED_RULES);
  });

  it("warning 扱いのルールだけ severity を warning にする", () => {
    const warningRules = Object.entries(preset.rulesConfig)
      .filter(([, config]) => typeof config === "object" && "severity" in config && config.severity === "warning")
      .map(([name]) => name);
    expect(warningRules.sort()).toEqual(WARNING_RULES);
  });

  it("prh ルールは同梱の dict/ にある辞書を絶対パスで指定する", () => {
    const repoRoot = path.resolve(__dirname, "..");
    expect(preset.rulesConfig["prh-style-rules"]).toEqual({
      rulePaths: [path.join(repoRoot, "dict/style-rules.yml")],
    });
    expect(preset.rulesConfig["prh-meta-patterns"]).toEqual({
      rulePaths: [path.join(repoRoot, "dict/meta-patterns.yml")],
    });
  });
});

// ビルド済みの lib/ を、利用者と同じく node_modules 経由で textlint CLI から読み込めるかを検査する。
// textlint は既定で自身（@textlint/config-loader）の位置からモジュールを解決するため、
// --rules-base-directory で一時ディレクトリの node_modules を解決の起点に指定する。
describe("textlint CLI から preset として読み込める", () => {
  const repoRoot = path.resolve(__dirname, "..");
  const textlintBin = path.join(repoRoot, "node_modules/.bin/textlint");
  let workDir: string;

  beforeAll(() => {
    execFileSync(path.join(repoRoot, "node_modules/.bin/tsc"), ["-p", "tsconfig.build.json"], { cwd: repoRoot });
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), "preset-hidetaka-"));
    fs.mkdirSync(path.join(workDir, "node_modules"));
    fs.symlinkSync(repoRoot, path.join(workDir, "node_modules/textlint-rule-preset-hidetaka"), "dir");
    fs.writeFileSync(path.join(workDir, ".textlintrc.json"), JSON.stringify({ rules: { "preset-hidetaka": true } }));
  }, 60_000);

  type Reported = { ruleId: string; severity: number };

  function lintWithCli(markdown: string): Reported[] {
    const file = path.join(workDir, "sample.md");
    fs.writeFileSync(file, markdown);
    let stdout: string;
    try {
      stdout = execFileSync(
        textlintBin,
        ["--rules-base-directory", path.join(workDir, "node_modules"), "--format", "json", file],
        { cwd: workDir, encoding: "utf8" },
      );
    } catch (error) {
      // textlint は error の指摘があると終了コード 1 を返す。ただし preset が見つからない場合も
      // 「No rules found」をテキストで出力して 1 で終了する（textlint 15.8.0 で確認）。
      // 1 以外の終了コードは、textlint 自身の診断を隠さないよう stderr と stdout ごと投げ直す。
      const failure = error as { status: number | null; stdout: string; stderr: string };
      if (failure.status !== 1) {
        throw new Error(
          `textlint が異常終了しました\nstatus=${failure.status}\nstderr:\n${failure.stderr}\nstdout:\n${failure.stdout}`,
        );
      }
      stdout = failure.stdout;
    }
    // warning だけの場合は終了コード 0 でも指摘が出力されるため、どちらの場合も JSON を読む。
    // JSON にならない出力は textlint 自身の診断なので、そのまま投げ直す。
    let results: { messages: Reported[] }[];
    try {
      results = JSON.parse(stdout);
    } catch {
      throw new Error(`textlint の出力を JSON として解釈できませんでした\nstdout:\n${stdout}`);
    }
    return results.flatMap((result) => result.messages.map(({ ruleId, severity }) => ({ ruleId, severity })));
  }

  it("各ルールが「hidetaka/ルール名」の ruleId で報告される", () => {
    const ruleIds = lintWithCli("# 注意: 見出し\n\nAです。Bです。Cです。便利ですね。\n").map(({ ruleId }) => ruleId);
    expect(ruleIds.sort()).toEqual(
      ["hidetaka/no-casual-ending", "hidetaka/no-consecutive-same-ending", "hidetaka/no-heading-colon-label"].sort(),
    );
  });

  it("ビルド済みの lib/ から同梱の prh 辞書を読み込める", () => {
    const ruleIds = lintWithCli("本稿で説明します。要するに、APIを叩く。\n").map(({ ruleId }) => ruleId);
    expect(ruleIds.sort()).toEqual([
      "hidetaka/prh-meta-patterns",
      "hidetaka/prh-style-rules",
      "hidetaka/prh-style-rules",
    ]);
  });

  it("textlint --fix は置換先が実際の語のルールだけを書き換え、指示文では本文を書き換えない", () => {
    const file = path.join(workDir, "fix.md");
    fs.writeFileSync(file, "本稿で説明します。APIを叩く。\n");
    try {
      execFileSync(textlintBin, ["--rules-base-directory", path.join(workDir, "node_modules"), "--fix", file], {
        cwd: workDir,
        encoding: "utf8",
      });
    } catch (error) {
      // 修正できない指摘（「叩く」）が残るため、textlint は終了コード 1 で終わる。
      const { status, stdout, stderr } = error as { status: number | null; stdout: string; stderr: string };
      if (status !== 1) {
        throw new Error(`textlint が異常終了しました\nstatus=${status}\nstderr:\n${stderr}\nstdout:\n${stdout}`);
      }
    }
    expect(fs.readFileSync(file, "utf8")).toBe("本記事で説明します。APIを叩く。\n");
  });

  it("利用者の .textlintrc でルールを個別に無効化できる", () => {
    fs.writeFileSync(
      path.join(workDir, ".textlintrc.json"),
      JSON.stringify({ rules: { "preset-hidetaka": { "no-casual-ending": false } } }),
    );
    const ruleIds = lintWithCli("# 注意: 見出し\n\nこれは便利ですね。\n").map(({ ruleId }) => ruleId);
    expect(ruleIds).toEqual(["hidetaka/no-heading-colon-label"]);
  });

  it("rulesConfig の severity が CLI の報告に反映される", () => {
    fs.writeFileSync(path.join(workDir, ".textlintrc.json"), JSON.stringify({ rules: { "preset-hidetaka": true } }));
    // textlint の JSON 出力では severity 1 が warning、2 が error。
    const reported = lintWithCli("完了の判断を自己申告に委ねないことが重要です。\n\n前回の結果は失敗だった。\n");
    expect(reported).toEqual([
      { ruleId: "hidetaka/no-empty-evaluation", severity: 1 },
      { ruleId: "hidetaka/no-plain-style-ending", severity: 2 },
    ]);
  });

  it("既定で無効のルールは報告せず、利用者の .textlintrc で有効にできる", () => {
    const markdown = "設定ではなく実装を直します。\n";
    fs.writeFileSync(path.join(workDir, ".textlintrc.json"), JSON.stringify({ rules: { "preset-hidetaka": true } }));
    expect(lintWithCli(markdown)).toEqual([]);
    fs.writeFileSync(
      path.join(workDir, ".textlintrc.json"),
      JSON.stringify({ rules: { "preset-hidetaka": { "no-inline-enumeration": { severity: "warning" } } } }),
    );
    expect(lintWithCli(markdown)).toEqual([{ ruleId: "hidetaka/no-inline-enumeration", severity: 1 }]);
  });
});
