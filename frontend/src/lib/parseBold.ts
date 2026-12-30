export interface TextPart {
  text: string;
  bold: boolean;
}

// A "**" with no partner stays as plain text.
export function parseBold(text: string): TextPart[] {
  const parts: TextPart[] = [];
  const push = (t: string, bold: boolean) => {
    if (!t) return;
    const last = parts[parts.length - 1];
    if (last && last.bold === bold) last.text += t;
    else parts.push({ text: t, bold });
  };
  let rest = text;
  for (;;) {
    const open = rest.indexOf("**");
    const close = open < 0 ? -1 : rest.indexOf("**", open + 2);
    if (close < 0) {
      push(rest, false);
      return parts;
    }
    push(rest.slice(0, open), false);
    push(rest.slice(open + 2, close), true);
    rest = rest.slice(close + 2);
  }
}
