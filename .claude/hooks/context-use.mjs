// How full the context of a session is, and when to remind Claude about it. Used by context-check.mjs.

// The tokens in use after Claude's last answer, or null when the transcript does not say.
// The transcript has one JSON object per line. Its format is not documented, so nothing about it is taken for granted.
export function tokensInUse(transcript) {
  for (const line of transcript.split("\n").reverse()) {
    if (!line.includes('"assistant"')) continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue; // half written: the line before it is good enough
    }
    if (entry?.type !== "assistant" || entry.isSidechain) continue; // helper agents have a context of their own
    const usage = entry.message?.usage;
    const total =
      (usage?.input_tokens ?? 0) +
      (usage?.cache_read_input_tokens ?? 0) +
      (usage?.cache_creation_input_tokens ?? 0) +
      (usage?.output_tokens ?? 0);
    if (Number.isFinite(total) && total > 0) return total;
  }
  return null;
}

// The step to remind at (50, 60, 70...), or null when there is nothing new to say.
// lastStep is the step of the reminder before, or null.
export function reminderStep(tokens, size, lastStep) {
  if (!tokens || !size) return null;
  const step = Math.floor((tokens / size) * 10) * 10;
  return step >= 50 && step > (lastStep ?? 0) ? step : null;
}
