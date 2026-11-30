# Fastest Top-10 Word Counter

[![make.fun · u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4](https://make.fun/badge/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4)
[![rank](https://make.fun/badge/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/95xp4qk8y5-code/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/rank.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4)
[![reward](https://make.fun/badge/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/95xp4qk8y5-code/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/reward.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4)

Built for the [Fastest Top-10 Word Counter bounty on make.fun](https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4) ([join via referral](https://make.fun/r/qh7nvfpg)).

## 4-Tier Radix-32 Smi Architecture

1. **Tier 1 (`1–2` letters, L1d-resident `702`-slot direct table):** Bypasses hashing and hash-table probing completely (`c12[c0]` and `c12[26 + c0 * 26 + c1]`), handling ~40% of English natural-text word tokens in 4 CPU instructions.
2. **Tier 2 (`3–6` letters, exact 30-bit Smi `key0` in cache-line-interleaved `[key0, count]` slots):** Packs up to 6 folded ASCII letters (`1..26` in 5-bit lanes) into a single order-preserving 30-bit V8 Small Integer (`key0`), eliminating `id` indirections, buffer re-reads, and string allocations.
3. **Tier 3 (`7–12` letters, exact `(key0, key1)` 30-bit Smi pair in `[key0, key1, count, 0]` slots):** Losslessly encodes words up to 12 letters in two 30-bit integers whose integer `<` order is identical to ASCII byte-lexicographical order.
4. **Tier 4 (`13–1000` letters):** Fuses `(key0, key1)` prefix filtering with midpoint/tail guards and flat open-addressed hashing.

## Run

```sh
MAKEFUN_INPUT_DIR=/input MAKEFUN_OUTPUT_DIR=/output node main.ts
```
