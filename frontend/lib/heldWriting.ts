const WRITING = /[\p{L}\p{N}]/u;
const LONG_RUN = /([\p{L}\uFFFD])\1{11,}/gu;
const UNCLEAR = "[unclear]";

export function shownWords(text: string | null): string | null {
  if (text === null || !WRITING.test(text.replace(LONG_RUN, " "))) return null;
  return text.replace(LONG_RUN, UNCLEAR);
}
