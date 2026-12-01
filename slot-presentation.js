(function (root) {
  "use strict";
  const LOCK_TIMES = [1.4, 2.05, 2.75];
  function grade(outcome) {
    if (!outcome || outcome.kind === "empty") return "empty";
    return outcome.wholePrize || ["gold", "dragon", "golden_dragon", "whole"].includes(outcome.tier) ? "jackpot" : "win";
  }
  function soundGrade(outcome) {
    if (!outcome || outcome.kind === "empty") return "empty";
    return outcome.wholePrize || ["golden_dragon", "whole"].includes(outcome.tier) ? "jackpot" : "win";
  }
  function create(result, items, reducedMotion = false) {
    const outcomes = result.outcomes || [];
    const rank = o => !o || o.kind === "empty" ? 0 : o.wholePrize || o.tier === "whole" ? 6 : ({golden_dragon:5,gold:3,wing:2,normal:1}[o.tier] || 1);
    // Batch draws show their best actual outcome, with the complete batch totals below.
    const outcome = outcomes.reduce((best, o) => !best || rank(o) >= rank(best) ? o : best, null);
    const parts = outcome?.parts || result.lastParts;
    const lockTimes = LOCK_TIMES.map(t => reducedMotion ? t * .25 : t);
    const strips = parts.map((target, i) => [
      ...Array.from({length:11}, (_, j) => items[(j * 7 + i * 13) % items.length]), target
    ]);
    return {outcome, parts, strips, lockTimes, grade:grade(outcome), soundGrade:soundGrade(outcome), reducedMotion};
  }
  function reelAt(presentation, index, time) {
    const strip = presentation.strips[index];
    const progress = Math.max(0, Math.min(1, time / presentation.lockTimes[index]));
    const end = strip.length * (2 + index) + strip.length - 1;
    // The target is already on the strip. Ease into its exact center without swapping icons.
    const position = end * (1 - Math.pow(1 - progress, 3));
    const base = Math.floor(position);
    return {position, fraction:position-base, current:strip[base % strip.length],
      next:strip[(base+1) % strip.length], locked:progress === 1};
  }
  const api = {LOCK_TIMES, create, reelAt, grade, soundGrade};
  root.SlotPresentation = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
}(typeof window !== "undefined" ? window : globalThis));
