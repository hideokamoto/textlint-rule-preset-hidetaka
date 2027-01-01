import { describe, expect, it } from "vitest";
import noCountPreview from "../src/rules/no-count-preview";
import noFragmentRun from "../src/rules/no-fragment-run";
import { lint } from "./helpers";

describe("no-count-preview", () => {
  it.each([
    ["重要なポイントは3つです。", "ポイントは3つです"],
    ["設計の原則は3つあります。", "原則は3つあります"],
    ["押さえる観点は三つあります。", "観点は三つあります"],
    ["続けられた理由は３つです。", "理由は３つです"],
  ])("「%s」を検出する", async (text, matched) => {
    const messages = await lint(noCountPreview, `${text}\n`);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain(`「${matched}」`);
  });

  it("検出位置は予告の語句の先頭を指す", async () => {
    const messages = await lint(noCountPreview, "重要なポイントは3つです。\n");
    expect(messages[0]?.column).toBe(4);
  });

  it.each([
    ["対処方法は2つあります。"],
    ["設定項目は5つです。"],
    ["ポイントは 3 つのファイルに分かれています。"],
    ["`ポイントは3つです`という書き方を避けます。"],
    ["以下の3つの観点で比べます。"],
  ])("数の予告に当たらない「%s」は検出しない", async (text) => {
    expect(await lint(noCountPreview, `${text}\n`)).toHaveLength(0);
  });

  it("引用・見出し・コードブロックは検出しない", async () => {
    const markdown =
      "> 重要なポイントは3つです。\n\n## 重要なポイントは3つです\n\n```\n重要なポイントは3つです。\n```\n";
    expect(await lint(noCountPreview, markdown)).toHaveLength(0);
  });
});

describe("no-fragment-run", () => {
  it.each([
    ["寒い。暗い。遠い。"],
    ["最初の一週間は眠かった。寒い。暗い。遠い。それでも外に出た。"],
    ["速い。軽い。安い！"],
  ])("「%s」を検出する", async (text) => {
    const messages = await lint(noFragmentRun, `${text}\n`);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("短い文が 3 つ以上続いています");
  });

  it("検出位置は短い文の連続の先頭を指す", async () => {
    const messages = await lint(noFragmentRun, "最初の一週間は眠かった。寒い。暗い。遠い。\n");
    expect(messages[0]?.column).toBe(13);
  });

  it.each([
    ["寒い。暗い。それでも外に出た。", "短い文が 2 つだけ"],
    ["便利です。簡単です。安全です。", "です・ます の文末（no-consecutive-same-ending が受け持つ）"],
    ["1位は「田中」。2位は「佐藤」。3位は「鈴木」。", "かぎかっこの中は伏せて数える"],
    ["設定を確かめました。結果を記録しました。差分を見ました。", "長い文の連続"],
  ])("「%s」は検出しない（%s）", async (text) => {
    expect(await lint(noFragmentRun, `${text}\n`)).toHaveLength(0);
  });

  it("引用・見出し・コードブロックは検出しない", async () => {
    const markdown = "> 寒い。暗い。遠い。\n\n## 寒い。暗い。遠い。\n\n```\n寒い。暗い。遠い。\n```\n";
    expect(await lint(noFragmentRun, markdown)).toHaveLength(0);
  });
});
