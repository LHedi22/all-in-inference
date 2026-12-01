# All-In Inference

**All-In Inference is a poker decision game that measures how well students judge probability, then runs live confidence intervals and hypothesis tests on their answers and uses simulation to show why those methods work.**

---

## The Concept

Poker is probability. All-In Inference turns that into a study: players are dealt a few Texas Hold'em situations, estimate their chances of winning, and decide whether to call or fold. Their answers become the data for the MATH244 inferential statistics project, analysed live in front of an audience.

The question it answers: **Do students actually know their odds, or are they overconfident?**

---

## The Player Experience

1. Scan a QR code on any phone.
2. Get dealt **5 Texas Hold'em spots**, the same five for every player, e.g.:
   *"You hold A♥ K♥. Board: Q♥ 7♣ 2♥. One opponent goes all-in."*
   The opponent's two cards are **completely random**: they go all-in whatever they hold. This is stated on every spot (not only in the tutorial), because the true odds are computed against a random hand.
3. For each spot:
   - **Estimate your chance of winning** (0–100%); a tie (split pot) counts as half a win, and the screen says so.
   - **Decide: call or fold**, with the pot odds shown.
4. See a result card comparing your guesses with the true odds, plus a player profile (e.g. *"Overconfident Shark"*, *"Calibrated Pro"*, *"Cautious Rock"*).

Points only, no stakes. It's a probability game, not gambling.

---

## The Two Variables

### Numerical: Estimation Error
- For each player: **error = estimated win chance − true win chance**, averaged over the 5 hands (one value per person).
- **Confidence interval for μ:** how far off students are on average.
- **Hypothesis test:** H₀: μ = 0 (calibrated) vs. H₁: μ > 0 (overconfident).

### Categorical: Correct Decision
- Every player faces the same key spot, where calling or folding is either mathematically correct or not.
- **Confidence interval for p:** the proportion of students who make the right call.
- **Hypothesis test:** H₀: p = 0.5 (no better than a coin flip) vs. H₁: p > 0.5.

---

## The Three Parts of the Platform

### 1. The Game
The mobile poker experience that collects the data.

### 2. The Live Inference Dashboard
Projected on screen and updating as people play:
- the distribution of estimation errors around a zero line
- live confidence intervals that narrow as more people play
- hypothesis tests with test statistics, p-values and decisions
- assumption checks (sample size, success/failure counts)
- a plain-language interpretation of every result

### 3. The Simulation Lab: "Why does this work?"
- **Where the true odds come from:** each hand is simulated thousands of times. The win probability is itself an estimated proportion, and its confidence interval visibly shrinks as more hands are simulated.
- **Confidence interval coverage:** draw many samples and see that about 95% of the intervals capture the true value.
- **Type I error:** simulate perfectly calibrated players and watch about 5% of tests wrongly flag them as overconfident.

---

## The Presentation

1. **Title & motivation:** "Do students know their odds?"
2. **The data:** the game, the hands, the sample, how the true odds are computed
3. **The mean:** overconfidence interval and test
4. **The proportion:** correct-decision interval and test
5. **Interpretation & conclusion:** what it reveals about intuition and risk, plus limitations
6. **Live demo:** the audience plays one hand and the results are analysed on the spot

---

## Why It Stands Out

- **Real data, collected by the platform itself.** The tool and the study are one project.
- **Tests a real cognitive bias** (overconfidence) instead of a generic survey question.
- **Probability inside statistics:** the "true odds" are themselves a Monte Carlo estimate.
- **Interactive presentation:** the audience becomes the sample.
- **Reusable:** clubs, lecturers or events can run their own sessions afterwards.
