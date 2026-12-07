# makefun-token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/gavinyu1031-eng/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/gavinyu1031-eng/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar over a sealed DefiLlama snapshot (758 protocols, frozen 2026-11-14). Every pre-token protocol is priced by a peer-multiple model derived from the snapshot itself: each category's base multiple is the median market-cap/TVL of that category's own live-token protocols, adjusted by 7-day TVL growth, time tokenless, and chain breadth — every factor printed next to every row. The board ranks all 40 watchlist protocols and 158 further strictly pre-token protocols (198 rows), each with a concrete farm plan (steps, costs, durations) from per-category playbooks. The static dashboard re-derives every implied value in-page from the raw figures, so the code the reader sees is the model: search, chain/category/watchlist filters, five sort keys, per-protocol detail views with a factor waterfall, a live-tokens view, and a model panel.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Reads the sealed snapshot, writes `board.json`, `data.js`, the static `dashboard/` and `dossier.json` into the output directory. Deterministic: two runs are byte-identical.

---
<sub>Entered on [make.fun](https://make.fun/?ref=wd4r8r3h&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
