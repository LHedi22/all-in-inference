export interface Profile {
  title: "Calibrated Pro" | "Overconfident Shark" | "Cautious Rock" | "Lucky Gambler";
  blurb: string;
}

/** Thresholds in percentage points. */
export const CALIBRATED_MAE = 10;
export const BIAS_PP = 5;

/** Player profile for the result card, from the mean signed and mean absolute error (pp). */
export function classifyProfile(meanError: number, meanAbsError: number): Profile {
  if (meanAbsError <= CALIBRATED_MAE) {
    return {
      title: "Calibrated Pro",
      blurb: "Your guesses sat close to the true odds. The house would like a word.",
    };
  }
  if (meanError >= BIAS_PP) {
    return {
      title: "Overconfident Shark",
      blurb: "On average, you rated your hands higher than they really were.",
    };
  }
  if (meanError <= -BIAS_PP) {
    return {
      title: "Cautious Rock",
      blurb: "On average, you gave your hands less credit than they deserved.",
    };
  }
  return {
    title: "Lucky Gambler",
    blurb: "Big misses in both directions that happened to cancel out on average.",
  };
}
