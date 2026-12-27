# Questions are made once and stored as a question bank

Quiz questions could be made fresh by the AI for every quiz run. Instead, AI call 2 makes them once per word and stores them, and every run draws and shuffles from that bank with no AI call. This costs one AI call per lesson instead of one per run, lets the automatic checks run once, and keeps answers comparable over time (the same question answered wrong last week is the one asked first today).

**Consequences:** editing a word must mark its questions stale and make new ones; runs vary by drawing and shuffling, not by new wording.
