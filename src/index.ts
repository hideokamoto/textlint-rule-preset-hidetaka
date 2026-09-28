import noCasualEnding from "./rules/no-casual-ending";
import noConsecutiveSameEnding from "./rules/no-consecutive-same-ending";
import noHeadingColonLabel from "./rules/no-heading-colon-label";

const preset = {
  rules: {
    "no-casual-ending": noCasualEnding,
    "no-consecutive-same-ending": noConsecutiveSameEnding,
    "no-heading-colon-label": noHeadingColonLabel,
  },
  rulesConfig: {
    "no-casual-ending": true,
    "no-consecutive-same-ending": true,
    "no-heading-colon-label": true,
  },
};

export default preset;
