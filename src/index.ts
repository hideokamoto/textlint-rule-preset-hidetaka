import path from "node:path";
import maxBoldDensity from "./rules/max-bold-density";
import maxListRatio from "./rules/max-list-ratio";
import maxNiOite from "./rules/max-ni-oite";
import maxSentenceInitialConjunction from "./rules/max-sentence-initial-conjunction";
import noBareUrlReference from "./rules/no-bare-url-reference";
import noBoldLineStart from "./rules/no-bold-line-start";
import noCasualEnding from "./rules/no-casual-ending";
import noCodeBlockAfterIntro from "./rules/no-code-block-after-intro";
import noConsecutiveSameEnding from "./rules/no-consecutive-same-ending";
import noEmDash from "./rules/no-em-dash";
import noEmoji from "./rules/no-emoji";
import noEmojiInHeading from "./rules/no-emoji-in-heading";
import noEmptyEvaluation from "./rules/no-empty-evaluation";
import noEnglishBoilerplate from "./rules/no-english-boilerplate";
import noEnumerationWithEvaluation from "./rules/no-enumeration-with-evaluation";
import noHeadingColonLabel from "./rules/no-heading-colon-label";
import noInlineEnumeration from "./rules/no-inline-enumeration";
import noKotoEndingList from "./rules/no-koto-ending-list";
import noLabelColonList from "./rules/no-label-colon-list";
import noPlainStyleEnding from "./rules/no-plain-style-ending";
import noRepeatedSentenceOpening from "./rules/no-repeated-sentence-opening";
import noScaffoldHeading from "./rules/no-scaffold-heading";
import noSubNumbering from "./rules/no-sub-numbering";
import noTrailingColon from "./rules/no-trailing-colon";
import prh from "./rules/prh";

// prh 辞書はパッケージに同梱する dict/ に置く。src/ と lib/ のどちらから読み込まれても
// 1 つ上の階層が dict/ の親になるため、__dirname 基準の絶対パスで渡す。
// rulePaths は .textlintrc の位置から path.resolve されるが、絶対パスはそのまま使われる。
const dictPath = (name: string) => path.join(__dirname, "..", "dict", name);

const preset = {
  rules: {
    "max-bold-density": maxBoldDensity,
    "max-list-ratio": maxListRatio,
    "max-ni-oite": maxNiOite,
    "max-sentence-initial-conjunction": maxSentenceInitialConjunction,
    "no-bare-url-reference": noBareUrlReference,
    "no-bold-line-start": noBoldLineStart,
    "no-casual-ending": noCasualEnding,
    "no-code-block-after-intro": noCodeBlockAfterIntro,
    "no-consecutive-same-ending": noConsecutiveSameEnding,
    "no-em-dash": noEmDash,
    "no-emoji": noEmoji,
    "no-emoji-in-heading": noEmojiInHeading,
    "no-empty-evaluation": noEmptyEvaluation,
    "no-english-boilerplate": noEnglishBoilerplate,
    "no-enumeration-with-evaluation": noEnumerationWithEvaluation,
    "no-heading-colon-label": noHeadingColonLabel,
    "no-inline-enumeration": noInlineEnumeration,
    "no-koto-ending-list": noKotoEndingList,
    "no-label-colon-list": noLabelColonList,
    "no-plain-style-ending": noPlainStyleEnding,
    "no-repeated-sentence-opening": noRepeatedSentenceOpening,
    "no-scaffold-heading": noScaffoldHeading,
    "no-sub-numbering": noSubNumbering,
    "no-trailing-colon": noTrailingColon,
    "prh-style-rules": prh,
    "prh-meta-patterns": prh,
  },
  rulesConfig: {
    "max-bold-density": { severity: "warning", threshold: 3 },
    "max-list-ratio": { severity: "warning", threshold: 0.25 },
    "max-ni-oite": { severity: "warning", threshold: 3 },
    "max-sentence-initial-conjunction": { severity: "warning", threshold: 4, patterns: ["さらに", "また", "加えて"] },
    "no-bare-url-reference": true,
    "no-bold-line-start": true,
    "no-casual-ending": true,
    "no-code-block-after-intro": true,
    "no-consecutive-same-ending": true,
    "no-em-dash": true,
    "no-emoji": true,
    "no-emoji-in-heading": { severity: "warning" },
    "no-empty-evaluation": { severity: "warning" },
    "no-english-boilerplate": true,
    "no-enumeration-with-evaluation": true,
    "no-heading-colon-label": true,
    "no-inline-enumeration": { severity: "warning" },
    "no-koto-ending-list": true,
    "no-label-colon-list": { severity: "warning", minRun: 3 },
    "no-plain-style-ending": true,
    "no-repeated-sentence-opening": { severity: "warning" },
    "no-scaffold-heading": { severity: "warning" },
    "no-sub-numbering": true,
    "no-trailing-colon": true,
    "prh-style-rules": { rulePaths: [dictPath("style-rules.yml")] },
    "prh-meta-patterns": { rulePaths: [dictPath("meta-patterns.yml")] },
  },
};

export default preset;
