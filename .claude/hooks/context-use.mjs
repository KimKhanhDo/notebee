// The transcript's format is not documented, so nothing in it is taken for granted.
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

export function reminderStep(tokens, size, lastStep) {
  if (!tokens || !size) return null;
  const step = Math.floor((tokens / size) * 10) * 10;
  return step >= 50 && step > (lastStep ?? 0) ? step : null;
}
