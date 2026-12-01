export { describe, type Description } from "./describe";
export { tMeanInference } from "./t-mean";
export { zPropInference } from "./z-prop";
export { meanChecks, propChecks, MIN_N_MEAN, MIN_EXPECTED_COUNT, OUTLIER_SD } from "./checks";
export { interpret, type MeanContext, type ProportionContext } from "./interpret";
export { formatLevel, formatP, formatPct, formatPP, formatStat } from "./format";
export { tCritical, zCritical, tCdf, zCdf } from "./distributions";
export type {
  Alt,
  Check,
  TMeanOptions,
  TMeanResult,
  ZPropOptions,
  ZPropResult,
} from "./types";
