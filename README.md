# CereBio–RSI

Research website: https://cerebio-research.github.io/

**RSIP: A Recursive Research Framework for Antibody–Antigen Structure Prediction**  
CereBio Team · November 2026 · publication file updated 5 December 2026.

- [Research blog — homepage](https://cerebio-research.github.io/)
- [Research blog — alternate URL](https://cerebio-research.github.io/blog.html)
- [Four-scene research presentation](https://cerebio-research.github.io/presentation.html)
- [English/Chinese conversation](https://cerebio-research.github.io/chat.html)
- [Complete technical report and supplementary information (PDF)](RSIP_Technical_Report_Updated_20261205.pdf)
- [CereFold: models, inference code, data availability and references](https://github.com/cerebio-research/CereFold)

The CereBio–RSI agent improves Protenix-v2 and Mol-1 through targeted model refinement and inference optimization. The release scope includes Mol-1-RSI and inference acceleration code for both models. [Protenix-v2 and Mol-1 inference code](https://github.com/cerebio-research/CereFold/tree/main/inference) is available, with [usage and runtime instructions](https://github.com/cerebio-research/CereFold/blob/main/inference/README.md). Model weights and the [MSA/reference-structure data link](https://example.com/cerebio-rsi-data) remain pending.

The research blog is the default homepage (`index.html`); `blog.html` remains available as an alternate URL. The presentation is preserved at `presentation.html`. This repository contains the supplied static website, with a PDF download added. No build step or external runtime dependency is needed. GitHub Pages serves the `main` branch from the repository root; `.nojekyll` is retained.

Interactive figures distinguish benchmark, sampling and timing panels. Selected structural cases do not estimate population frequencies. The full technical report provides protocols, limitations, supplementary evaluations and references.

Copyright © 2026 CereBio. Bundled fonts retain their accompanying OFL notices.

[Benchmark inference, scoring and leaderboard code](https://github.com/cerebio-research/CereFold/tree/main/benchmark) covers the six evaluation panels. See [public model installation and image build instructions](https://github.com/cerebio-research/CereFold/blob/main/inference/ENVIRONMENT.md) and [FoldBench-based evaluation setup](https://github.com/cerebio-research/CereFold/blob/main/benchmark/ENVIRONMENT.md).
