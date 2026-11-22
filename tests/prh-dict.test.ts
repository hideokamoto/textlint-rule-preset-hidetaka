import { describe, expect, it } from "vitest";
import preset from "../src/index";
import { fix, lint, lintWithRules } from "./helpers";

type PrhRuleName = "prh-style-rules" | "prh-meta-patterns";

/** プリセットと同じ設定で prh ルールを 1 本だけ有効にして検査し、メッセージの 1 行目（「語 => 置換先」）を返す。 */
async function lintWith(ruleName: PrhRuleName, markdown: string): Promise<string[]> {
  const messages = await lint(preset.rules[ruleName], markdown, preset.rulesConfig[ruleName]);
  return messages.map((message) => message.message.split("\n")[0] ?? "");
}

/** プリセットと同じ設定で prh ルールを 1 本だけ有効にして --fix 相当の修正を行い、修正後の Markdown を返す。 */
function fixWith(ruleName: PrhRuleName, markdown: string): Promise<string> {
  return fix(preset.rules[ruleName], markdown, preset.rulesConfig[ruleName]);
}

/** 2 つの prh ルールを同時に有効にしたときの報告件数を返す。 */
async function countWithBothRules(markdown: string): Promise<number> {
  const names: PrhRuleName[] = ["prh-style-rules", "prh-meta-patterns"];
  const messages = await lintWithRules(
    names.map((name) => ({ ruleId: name, rule: preset.rules[name], options: preset.rulesConfig[name] })),
    markdown,
  );
  return messages.length;
}

describe("prh-style-rules（dict/style-rules.yml）", () => {
  it.each([
    ["本稿で説明します。", "本稿 => 本記事"],
    ["APIを叩く。", "叩く => （エンジニアスラングを避け、普通の動詞で書く）"],
    ["処理を回す。", "回す => （エンジニアスラングを避け、普通の動詞で書く）"],
    ["CIが緑になる。", "CIが緑 => （成功・失敗など状態語で書く）"],
    ["remote のブランチです。", "remote の => リモートの"],
    ["## 前提条件", "前提条件 => 事前準備"],
    ["想定用途ではありません。", "想定用途ではありません => （用途説教を避け、検証事実を書く）"],
    ["想定用途ではない使い方です。", "想定用途ではな => （用途説教を避け、検証事実を書く）"],
    ["実害はありません。", "実害 => （対象の違い・事実を具体的に書く）"],
    ["警告を塞ぐ。", "を塞 => （エンジニアスラングを避け、普通の動詞で書く）"],
    ["エラーを逃がす。", "を逃が => （エンジニアスラングを避け、普通の動詞で書く）"],
    ["結論から言うと、この設定は使えます。", "結論から言うと => （前置きを削り、本題から書く）"],
    ["安全側に倒します。", "側に倒し => （客観的な表現で書く）"],
    ["データが静かに壊れる。", "静かに壊れ => （客観的な表現で書く）"],
    ["この記事はいかがでしたか。", "いかがでしたか => （本文の内容で締める）"],
    ["Vitest の導入手順はいかがでしたでしょうか。", "いかがでしたでしょうか => （本文の内容で締める）"],
    ["ぜひ試してみてください。", "ぜひ試してみてください => （本文の内容で締める）"],
    ["設定例をぜひ参考にしてください。", "ぜひ参考にしてください => （本文の内容で締める）"],
    ["導入時の参考になれば幸いです。", "参考になれば幸いです => （本文の内容で締める）"],
  ])("「%s」を検出する", async (markdown, expected) => {
    expect(await lintWith("prh-style-rules", markdown)).toEqual([expected]);
  });

  it.each([
    "後回しにする。毎回すべて見る。言い回しを直す。",
    "見落として落とし穴にはまる。",
    "チャンスを見逃がす。",
    "エラーは赤く表示される。ブルーグリーンデプロイを使う。",
    "この機能はPreview版として提供される。",
    "`APIを叩く`",
    "> APIを叩く。",
    "[APIを叩く](https://example.com)",
  ])("辞書が除外する語と、コード・引用・リンクの中は検出しない:「%s」", async (markdown) => {
    expect(await lintWith("prh-style-rules", markdown)).toEqual([]);
  });
});

describe("AI 生成文の引用の装置語と抽象語", () => {
  it.each([
    ["ドラッカーの一節を引きました。", "一節を引き => 一節を引用し"],
    ["この一節を引いておきます。", "一節を引い => 一節を引用し"],
    ["この一節を引くと分かります。", "一節を引く => 一節を引用する"],
    ["ここで本を引いた。", "本を引い => 本から引用し"],
    ["この本を引くと分かります。", "本を引く => 本から引用する"],
    ["因果の連鎖をたどります。", "因果の連鎖 => 流れ"],
    ["読み書きの負荷が非対称です。", "非対称 => 差"],
    ["情報の流量が増えます。", "流量 => 量"],
    ["判断を留保します。", "判断を留保 => 判断を保留"],
    ["結論を留保します。", "結論を留保 => 結論を保留"],
    ["いくつか留保があります。", "留保 => 注意点"],
  ])("「%s」を検出する", async (markdown, expected) => {
    expect(await lintWith("prh-style-rules", markdown)).toEqual([expected]);
  });

  it.each([
    ["ドラッカーの一節を引きました。", "ドラッカーの一節を引用しました。"],
    ["この一節を引いておきます。", "この一節を引用しておきます。"],
    ["この一節を引くと分かります。", "この一節を引用すると分かります。"],
    ["ここで本を引いた。", "ここで本から引用した。"],
    ["この本を引くと分かります。", "この本から引用すると分かります。"],
    ["判断を留保します。", "判断を保留します。"],
    ["結論を留保します。", "結論を保留します。"],
  ])("「%s」は --fix で「%s」に直る", async (markdown, expected) => {
    expect(await fixWith("prh-style-rules", `${markdown}\n`)).toBe(`${expected}\n`);
  });

  it.each([
    "因果の連鎖をたどります。",
    "読み書きの負荷が非対称です。",
    "いくつか留保があります。",
    "情報の流量が増えます。",
  ])("文脈によって意味か文法が変わる「%s」は --fix で書き換えない", async (markdown) => {
    expect(await fixWith("prh-style-rules", `${markdown}\n`)).toBe(`${markdown}\n`);
  });

  it.each([
    "この一節を引用します。",
    "書籍の本を引用します。",
    "一節を引き合いに出します。",
    "資本を引き揚げる。",
    "見本を引き出す。",
    "非対称暗号を使います。",
    "非対称鍵で署名します。",
    "TCP の流量制御を設定します。",
    "流量計を設置します。",
    "著作者はすべての権利を留保します。",
    "債権者は請求権を留保します。",
    "留保金を支払います。",
    "内部留保が増えます。",
    "非対称行列を計算します。",
  ])("引用・技術用語・法律用語は検出しない:「%s」", async (markdown) => {
    expect(await lintWith("prh-style-rules", markdown)).toEqual([]);
  });
});

describe("見出しだけを対象にする「前提」のパターン", () => {
  it.each(["## 前提", "### 前提", "## 前提：Node.js", "## 前提: Node.js"])("「%s」を検出する", async (markdown) => {
    expect(await lintWith("prh-style-rules", markdown)).toEqual(["前提 => 事前準備"]);
  });

  it("見出しの「前提」は --fix で「事前準備」に直る", async () => {
    expect(await fixWith("prh-style-rules", "## 前提\n")).toBe("## 事前準備\n");
  });

  it.each(["# 前提", "#### 前提", "## 前提チェック", "前提：Node.js が必要です。", "これは前提として必要です。"])(
    "見出しの深さが違う・語が続く・本文の場合は検出しない:「%s」",
    async (markdown) => {
      expect(await lintWith("prh-style-rules", markdown)).toEqual([]);
    },
  );
});

describe("prh-meta-patterns（dict/meta-patterns.yml）", () => {
  it.each([
    ["まとめると、設定は 2 つです。", "まとめると => （具体的な内容を書く）"],
    ["この設計は robust です。", "robust => （自然な日本語で書く）"],
    ["手順（１）を実行します。", "（１） => （新しい情報を書く）"],
    ["この手順は以下の通りです。", "以下の => （具体的に列挙する）"],
    ["結果をまとめます。", "まとめます => （読者の状況に直接書く）"],
    ["（以降MCP）と呼びます。", "（以降MCP） => （以下MCP）"],
    ["この設定は地味に効きます。", "地味に => （具体的な内容を書く）"],
    ["素朴な疑問があります。", "素朴 => （具体的な内容を書く）"],
    ["単なる設定ミスです。", "単なる => （具体的な内容を書く）"],
    ["時刻を取り違えると失敗します。", "取り違え => （具体的な内容を書く）"],
    ["非同期処理の主役はキューです。", "の主役は => （具体的な内容を書く）"],
    ["今回の主役はCLIです。", "今回の主役 => （具体的な内容を書く）"],
    ["# React 徹底解説", "徹底解説 => （内容がわかるタイトルにする）"],
    ["温度感のある説明です。", "温度感 => （客観的な事実を書く）"],
    ["実行した瞬間に落ちます。", "した瞬間に => （自然な日本語で書く）"],
    ["議論の解像度を上げる。", "解像度を上げ => （調べた範囲・根拠を具体的に書く）"],
    ["要件の解像度が低いまま進めた。", "解像度が低 => （調べた範囲・根拠を具体的に書く）"],
    ["説明を聞いて腹落ちした。", "腹落ち => （調べた範囲・根拠を具体的に書く）"],
    ["この表は設計判断の羅針盤になります。", "羅針盤 => （ふだん使う言葉で書く）"],
    ["重要なのは設定ファイルの場所です。", "重要なのは => （本題から直接書く）"],
    ["## AIコーディングエージェント導入で得られる3つの示唆", "示唆 => （ふだん使う言葉で書く）"],
    ["3つの示唆が得られる。", "示唆 => （ふだん使う言葉で書く）"],
    ["この結果は方針の見直しを示唆する。", "示唆 => （ふだん使う言葉で書く）"],
    ["一気通貫でコードを書き上げる。", "一気通貫 => （ふだん使う言葉で書く）"],
    ["AIエージェントは即戦力になる。", "即戦力 => （ふだん使う言葉で書く）"],
    ["その速度が、人間より圧倒的に速い。", "圧倒的 => （ふだん使う言葉で書く）"],
    ["この言葉が、Minionsの本質を表している。", "本質 => （ふだん使う言葉で書く）"],
    ["チーム構造の再定義を引き起こしている。", "再定義 => （ふだん使う言葉で書く）"],
    [
      "興味深いことに、このフレームワークは財務オペレーションチームから生まれた。",
      "興味深いことに => （本題から直接書く）",
    ],
    ["ここで1つの疑問が湧く。", "疑問が湧 => （本題から直接書く）"],
    ["ここで1つの疑問が湧きます。", "疑問が湧 => （本題から直接書く）"],
    ["答えは単純だ。", "答えは単純 => （本題から直接書く）"],
  ])("「%s」を検出する", async (markdown, expected) => {
    expect(await lintWith("prh-meta-patterns", markdown)).toEqual([expected]);
  });

  it.each([
    ["本質的な違いはありません。", "本質的 => （調べた範囲・根拠を具体的に書く）"],
    ["ログは設定の誤りが原因を示唆している。", "を示唆している => （自然な日本語で書く）"],
    ["この結果は設定の誤りを示唆します。", "を示唆します => （自然な日本語で書く）"],
  ])("既存のルールが拾う「%s」は、足した語と二重に報告しない", async (markdown, expected) => {
    expect(await lintWith("prh-meta-patterns", markdown)).toEqual([expected]);
  });

  it.each([
    "業界を再定義する製品です。",
    "`一気通貫` と `即戦力`",
    "```\n3つの示唆と本質、圧倒的な再定義\n```",
    "> 興味深いことに、答えは単純だ。疑問が湧く。",
    "[本質を示唆する記事](https://example.com)",
    "疑問があります。答えは次の節に書きます。興味深い結果です。",
  ])("足した語は、もう一方の辞書が拾う形と、コード・引用・リンクの中では検出しない:「%s」", async (markdown) => {
    expect(await lintWith("prh-meta-patterns", markdown)).toEqual([]);
  });

  it("半角括弧の番号は検出しない", async () => {
    expect(await lintWith("prh-meta-patterns", "手順(1)を実行します。")).toEqual([]);
  });

  it.each(["## React 徹底解説", "本文中の完全ガイドという言葉", "### 完全ガイドまとめ"])(
    "タイトルの釣り語は H1 だけを対象にする:「%s」",
    async (markdown) => {
      expect(await lintWith("prh-meta-patterns", markdown)).toEqual([]);
    },
  );
});

describe("--fix で書き換えるのは、置換先が実際の語のルールだけ", () => {
  it.each([
    ["prh-style-rules", "APIを叩く。\n"],
    ["prh-style-rules", "判断材料をまとめます。\n"],
    ["prh-style-rules", "請求の正本を見る。\n"],
    ["prh-meta-patterns", "要するに、速い。\n"],
    ["prh-meta-patterns", "この手順は以下の通りです。\n"],
  ] as const)("%s は「%s」を書き換えない（報告だけする）", async (ruleName, markdown) => {
    expect(await fixWith(ruleName, markdown)).toBe(markdown);
    expect(await lintWith(ruleName, markdown)).toHaveLength(1);
  });

  it.each([
    ["prh-style-rules", "本稿で説明します。\n", "本記事で説明します。\n"],
    ["prh-style-rules", "remote のブランチです。\n", "リモートのブランチです。\n"],
    ["prh-style-rules", "## 前提条件\n", "## 事前準備\n"],
    ["prh-meta-patterns", "（以降sidecar）と呼びます。\n", "（以下sidecar）と呼びます。\n"],
  ] as const)("%s は「%s」を書き換える", async (ruleName, markdown, expected) => {
    expect(await fixWith(ruleName, markdown)).toBe(expected);
  });
});

describe("2 つの辞書を同時に有効にしても、同じ箇所を二重に報告しない", () => {
  it.each([
    "（以降sidecar）と呼びます。",
    "想定用途ではない使い方です。",
    "判断材料をまとめます。",
    "業界を再定義する製品です。",
    "チーム構造の再定義を引き起こしている。",
    "本質的な違いはありません。",
    "ログは原因を示唆している。",
  ])("「%s」は 1 件だけ報告する", async (markdown) => {
    expect(await countWithBothRules(markdown)).toBe(1);
  });
});
