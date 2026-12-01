---
description: Check the stats engine against a worked example
argument-hint: <paste a textbook/course example, or leave empty to use the fixtures>
---

Verify `lib/stats` against: $ARGUMENTS

1. If an example was given, extract the data, H₀, H₁, α and confidence level. Compute the answer by hand step by step (show x̄ or p̂, SE, critical value, CI, test statistic, p-value, decision).
2. Run the same inputs through `tMeanInference` / `zPropInference`.
3. Compare to 4 decimals. If they differ, find whether the engine or the hand calculation is wrong, and explain.
4. If the engine was right, add the example as a new test fixture. If it was wrong, fix it with a failing test first.
5. Check the `interpret()` text for this example uses correct wording (no "95% chance μ is…", no "accept H₀").
