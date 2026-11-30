# Fastest Top-10 Word Counter

[![make.fun · u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4](https://make.fun/badge/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4)
[![rank](https://make.fun/badge/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/95xp4qk8y5-code/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/rank.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4)
[![reward](https://make.fun/badge/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/95xp4qk8y5-code/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4/reward.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4?utm_source=github&utm_medium=readme&utm_campaign=u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4)

Built for the [Fastest Top-10 Word Counter bounty on make.fun](https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4) ([join via referral](https://make.fun/r/qh7nvfpg)).

## Architecture

- Zero ESM module-linker / TypeScript-strip overhead (`process.getBuiltinModule('node:fs')`).
- Single `Buffer.allocUnsafeSlow` read with NUL sentinel (`buf[got] = 0`) and read-only streaming byte scan.
- Branchless ASCII letter classification `((b | 32) - 97) >>> 0 < 26` with pure 32-bit Smi `Math.imul` hashing.
- Register-packed big-endian 4-byte prefixes (`be4`, `tail4`) for zero-indirection lookup on words `<= 8` bytes and O(1) monotonic lexicographical tie-breaking across 250,000+ tied words without sorting.

## Run

```sh
MAKEFUN_INPUT_DIR=/input MAKEFUN_OUTPUT_DIR=/output node main.ts
```
