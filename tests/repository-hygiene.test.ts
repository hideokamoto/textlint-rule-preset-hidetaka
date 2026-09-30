import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// 公開リポジトリとして、追跡しているファイルに課題番号やコミットハッシュのような
// このリポジトリの外を指す識別子を残さない。lockfile は依存のハッシュを含むため対象外。
// このファイル自身は検査用の正規表現を含むため対象外。
const REPO_ROOT = path.resolve(__dirname, "..");
const EXCLUDED = new Set(["package-lock.json", "tests/repository-hygiene.test.ts"]);

// -z を付けると、日本語や改行を含むファイル名も引用符なしで NUL 区切りで出力される。
const trackedFiles = execFileSync("git", ["ls-files", "-z"], { cwd: REPO_ROOT, encoding: "utf8" })
  .split("\0")
  .filter((file) => file !== "" && !EXCLUDED.has(file));

// ABC-123 のような課題番号
const ISSUE_KEY = /\b[A-Z][A-Z0-9]+-\d+\b/;
// 1a2b のような、数字と a〜f を両方含む 4〜40 桁の 16 進数（コミットハッシュの短縮形など）
const HEX_ID = /\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{4,40}\b/;

describe("追跡しているファイルに外部の識別子を残さない", () => {
  it.each(trackedFiles)("%s", (file) => {
    const text = fs.readFileSync(path.join(REPO_ROOT, file), "utf8");
    expect(text).not.toMatch(ISSUE_KEY);
    expect(text).not.toMatch(HEX_ID);
  });
});
