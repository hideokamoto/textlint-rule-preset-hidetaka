import { describe, expect, it } from "vitest";
import rule from "../src/rules/no-consecutive-same-ending";
import { lint } from "./helpers";

describe("no-consecutive-same-ending", () => {
  it("同一セクション内で「です。」が3文連続したら検出する", async () => {
    const messages = await lint(rule, "これは便利です。これは安全です。これは高速です。\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("「です。」");
  });

  it("「です。」が2文までなら検出しない", async () => {
    const messages = await lint(rule, "これは便利です。これは安全です。\n");
    expect(messages).toHaveLength(0);
  });

  it("4文以上連続しても1つの連続につき1回だけ報告する", async () => {
    const messages = await lint(rule, "Aです。Bです。Cです。Dです。\n");
    expect(messages).toHaveLength(1);
  });

  it("別の文末を挟むとカウントがリセットされる", async () => {
    const messages = await lint(rule, "Aです。Bです。Cでした。Dです。Eです。\n");
    expect(messages).toHaveLength(0);
  });

  it("見出しをまたぐとカウントがリセットされる", async () => {
    const messages = await lint(rule, "これは便利です。これは安全です。\n\n## 次のセクション\n\nこれは高速です。\n");
    expect(messages).toHaveLength(0);
  });

  it("「します。」が3文連続したら検出する", async () => {
    const messages = await lint(rule, "設定を追加します。ビルドを実行します。結果を確認します。\n");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("「します。」");
  });

  it("「います。」が段落をまたいで3文連続したら検出する", async () => {
    const messages = await lint(rule, "データを作成しています。\n\n状態を区別しています。値が設定されています。\n");
    expect(messages).toHaveLength(1);
  });

  it("「できます」「なります」「します」は別の文末として扱う", async () => {
    const messages = await lint(rule, "データを削除できます。管理が容易になります。結果を確認します。\n");
    expect(messages).toHaveLength(0);
  });

  it("閉じ括弧・閉じかぎ括弧の直前の「です」も文末として数える", async () => {
    const messages = await lint(rule, "これは便利です。（これは安全です）。これは「高速です」。\n");
    expect(messages).toHaveLength(1);
  });

  it("「。」で閉じていない段落末尾の断片は文として数えない", async () => {
    const messages = await lint(rule, "これは便利です。これは安全です。\n\n画像の説明です\n\nこれは高速です。\n");
    expect(messages).toHaveLength(0);
  });

  it("段落末尾が強調記号（**）で閉じられていても連続を途切れさせない", async () => {
    const messages = await lint(rule, "**これは仕様です。**\n\n**これは安全です。**\n\n**これは高速です。**\n");
    expect(messages).toHaveLength(1);
  });

  it("箇条書きの項目は検出しない", async () => {
    const messages = await lint(
      rule,
      "- `--name`: 名前の指定です。\n- `--email`: メールアドレスの指定です。\n- `--phone`: 電話番号の指定です。\n",
    );
    expect(messages).toHaveLength(0);
  });
});
