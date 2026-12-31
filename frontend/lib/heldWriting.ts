const WRITING = /[\p{L}\p{N}]/u;
const SPACE = /\s/u;
const LONG_RUN = /([\p{L}\uFFFD])\1{11,}/gu;
const UNCLEAR = "[unclear]";
const JUDGED_FROM = 8;
const MOST = 0.5;

export function holdsWriting(text: string): boolean {
  if (!WRITING.test(text)) return false;
  const signs = [...text].filter((sign) => !SPACE.test(sign));
  if (signs.length < JUDGED_FROM) return true;
  const counts = new Map<string, number>();
  for (const sign of signs) counts.set(sign, (counts.get(sign) ?? 0) + 1);
  return Math.max(...counts.values()) <= signs.length * MOST;
}

export function shownWords(text: string | null): string | null {
  if (text === null || !holdsWriting(text.replace(LONG_RUN, " "))) return null;
  return text.replace(LONG_RUN, UNCLEAR);
}
