import type { VocabEntry } from "../../types";

export interface VocabGroup {
  name: string;
  entries: VocabEntry[];
}

export function groupVocab(vocab: VocabEntry[]): VocabGroup[] {
  const groups = new Map<string, VocabEntry[]>();
  for (const v of [...vocab].sort((a, b) => a.order - b.order)) {
    const list = groups.get(v.groupName);
    if (list) list.push(v);
    else groups.set(v.groupName, [v]);
  }
  return [...groups].map(([name, entries]) => ({ name, entries }));
}
