import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import preset from "../src/index";

const RULE_NAMES = ["no-casual-ending", "no-consecutive-same-ending", "no-heading-colon-label"];

describe("preset の構造", () => {
  it("全ルールを rules に持つ", () => {
    expect(Object.keys(preset.rules).sort()).toEqual(RULE_NAMES);
  });

  it("全ルールを rulesConfig で既定有効にする", () => {
    expect(preset.rulesConfig).toEqual(Object.fromEntries(RULE_NAMES.map((name) => [name, true])));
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

  function lintWithCli(markdown: string): string[] {
    const file = path.join(workDir, "sample.md");
    fs.writeFileSync(file, markdown);
    try {
      execFileSync(
        textlintBin,
        ["--rules-base-directory", path.join(workDir, "node_modules"), "--format", "json", file],
        { cwd: workDir, encoding: "utf8" },
      );
      return [];
    } catch (error) {
      // textlint は指摘があると終了コード 1 を返す。ただし preset が見つからない場合も
      // 「No rules found」をテキストで出力して 1 で終了する（textlint 15.8.0 で確認）。
      // 1 以外の終了コードや JSON にならない出力は、textlint 自身の診断を隠さないよう stderr と stdout ごと投げ直す。
      const { status, stdout, stderr } = error as { status: number | null; stdout: string; stderr: string };
      const diagnostic = `status=${status}\nstderr:\n${stderr}\nstdout:\n${stdout}`;
      if (status !== 1) {
        throw new Error(`textlint が異常終了しました\n${diagnostic}`);
      }
      let results: { messages: { ruleId: string }[] }[];
      try {
        results = JSON.parse(stdout);
      } catch {
        throw new Error(`textlint の出力を JSON として解釈できませんでした\n${diagnostic}`);
      }
      return results.flatMap((result) => result.messages.map((message) => message.ruleId));
    }
  }

  it("各ルールが「hidetaka/ルール名」の ruleId で報告される", () => {
    const ruleIds = lintWithCli("# 注意: 見出し\n\nAです。Bです。Cです。便利ですね。\n");
    expect(ruleIds.sort()).toEqual(
      ["hidetaka/no-casual-ending", "hidetaka/no-consecutive-same-ending", "hidetaka/no-heading-colon-label"].sort(),
    );
  });

  it("利用者の .textlintrc でルールを個別に無効化できる", () => {
    fs.writeFileSync(
      path.join(workDir, ".textlintrc.json"),
      JSON.stringify({ rules: { "preset-hidetaka": { "no-casual-ending": false } } }),
    );
    const ruleIds = lintWithCli("# 注意: 見出し\n\nこれは便利ですね。\n");
    expect(ruleIds).toEqual(["hidetaka/no-heading-colon-label"]);
  });
});
