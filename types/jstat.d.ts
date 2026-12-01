// Minimal typings for the parts of jStat we use (no @types/jstat package exists).
declare module "jstat" {
  interface ContinuousDistribution {
    cdf(x: number, ...params: number[]): number;
    inv(p: number, ...params: number[]): number;
  }
  export const jStat: {
    studentt: ContinuousDistribution;
    normal: ContinuousDistribution;
  };
}
