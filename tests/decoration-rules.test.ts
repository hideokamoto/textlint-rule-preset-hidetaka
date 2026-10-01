import { describe, expect, it } from "vitest";
import noEmDash from "../src/rules/no-em-dash";
import noEmoji from "../src/rules/no-emoji";
import noTrailingColon from "../src/rules/no-trailing-colon";
import { lint } from "./helpers";

describe("no-emoji", () => {
  it("本文の絵文字を検出し、位置は絵文字を指す", async () => {
    const messages = await lint(noEmoji, "実装が完了しました🎉\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("絵文字「🎉」");
    expect(messages[0]?.column).toBe(10);
  });

  it("見出しと箇条書きの絵文字を検出する", async () => {
    const messages = await lint(noEmoji, "## 📦 機能一覧\n\n- 💡 ヒント\n");
    expect(messages).toHaveLength(2);
  });

  it("コードブロック・インラインコード・引用の中は検出しない", async () => {
    const markdown = "```\n🎉\n```\n\n`🎉` は例です。\n\n> 完了です🎉\n";
    expect(await lint(noEmoji, markdown)).toHaveLength(0);
  });

  it("国旗や ZWJ 結合の絵文字はシーケンス全体を 1 回報告する", async () => {
    const flag = await lint(noEmoji, "日本🇯🇵の話です。\n");
    expect(flag).toHaveLength(1);
    expect(flag[0]?.message).toContain("絵文字「🇯🇵」");
    const family = await lint(noEmoji, "家族👨‍👩‍👧の話です。\n");
    expect(family).toHaveLength(1);
    expect(family[0]?.message).toContain("絵文字「👨‍👩‍👧」");
  });

  it("⌈ のような数学記号は検出しない", async () => {
    expect(await lint(noEmoji, "中央値の位置は ⌈n/2⌉ です。\n")).toHaveLength(0);
  });

  it("⌘ などのキーボード記号は検出しない", async () => {
    expect(await lint(noEmoji, "⌘+C でコピーします。⌥ でオプションです。\n")).toHaveLength(0);
  });
});

describe("no-em-dash", () => {
  it("em ダッシュを検出し、位置は記号を指す", async () => {
    const messages = await lint(noEmDash, "重要な機能——とりわけ認証周り——は慎重に実装します。\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("ダッシュ記号「—」");
    expect(messages[0]?.column).toBe(6);
  });

  it("ホリゾンタルバー（―）を検出する", async () => {
    expect(await lint(noEmDash, "結果――確認します。\n")).toHaveLength(1);
  });

  it("ハイフンや長音符は検出しない", async () => {
    expect(await lint(noEmDash, "user-name やスーパーの商品です。\n")).toHaveLength(0);
  });

  it("コードと引用の中は検出しない", async () => {
    expect(await lint(noEmDash, "`a——b` を書く。\n\n> 例――です\n")).toHaveLength(0);
  });
});

describe("no-trailing-colon", () => {
  it("全角コロンで終わる行を検出する", async () => {
    const messages = await lint(noTrailingColon, "結果は以下の通り：\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("行末にコロン");
  });

  it("半角コロンで終わる行を検出する", async () => {
    expect(await lint(noTrailingColon, "手順は次の通り:\n")).toHaveLength(1);
  });

  it("コロンの後に閉じ括弧や強調記号が続く行末も検出する", async () => {
    expect(await lint(noTrailingColon, "**注意:**\n")).toHaveLength(1);
  });

  it("文中のコロンや、コロンのみの行は検出しない", async () => {
    expect(await lint(noTrailingColon, "注意: 内容を確認します。\n\n:::\n")).toHaveLength(0);
  });

  it("箇条書きの項目末尾のコロンを検出する", async () => {
    expect(await lint(noTrailingColon, "- 確認項目：\n- 手順です。\n")).toHaveLength(1);
  });

  it("引用とコードの中は検出しない", async () => {
    expect(await lint(noTrailingColon, "> 結果は以下の通り：\n\n```\nkey:\n```\n")).toHaveLength(0);
  });
});
