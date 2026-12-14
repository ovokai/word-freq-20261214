# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun competition](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/ovokai/word-freq-20261214/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/ovokai/word-freq-20261214/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun competition above: read the single `/input/<id>.in`
(lowercase words separated by whitespace), write the 10 most frequent words
to `/output/<id>.out` as `<word> <count>` lines, sorted by count descending
then word ascending. Lowest total CPU time wins.

## Approach

One pass over the raw bytes. Words of up to 10 letters are packed exactly
into a base-27 number (digits 1-26, so the packing is unique and encodes the
length) and counted in an open-addressing hash table over typed arrays — no
string is allocated for counting, and a repeat word costs one float compare.
Longer words fall back to exact byte comparison. The table is sized to the
input and doubles past 50% load. Benchmarked against split+Map (~4-6x
slower) and a plain FNV byte-hash table (~1.5x slower) on 0.8-4 MB inputs
with vocabularies from 50 to 500k words; verified against a brute-force
reference on the public examples and randomized cases (ties, fewer than 10
distinct words, empty input, long words).

## Run

```sh
node main.ts
```

Reads `/input/<id>.in`, writes `/output/<id>.out`. For local runs,
`MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR` override those directories.
Node.js 22+, standard library only, no dependencies.
