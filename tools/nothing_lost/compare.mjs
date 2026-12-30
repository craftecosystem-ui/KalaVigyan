export function compareItems(before, after) {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start += 1;
  let end = 0;
  while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end += 1;
  const a = before.slice(start, before.length - end);
  const b = after.slice(start, after.length - end);
  const wide = b.length + 1;
  const table = new Uint16Array((a.length + 1) * wide);
  for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) table[i * wide + j] = a[i] === b[j] ? table[(i + 1) * wide + j + 1] + 1 : Math.max(table[(i + 1) * wide + j], table[i * wide + j + 1]);
  const gone = [];
  const added = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i += 1;
      j += 1;
    } else if (j >= b.length || (i < a.length && table[(i + 1) * wide + j] >= table[i * wide + j + 1])) gone.push(a[i++]);
    else added.push(b[j++]);
  }
  const spare = new Map();
  for (const item of added) spare.set(item, (spare.get(item) ?? 0) + 1);
  const missing = [];
  const moved = [];
  for (const item of gone) {
    if (spare.get(item)) {
      spare.set(item, spare.get(item) - 1);
      moved.push(item);
    } else missing.push(item);
  }
  return { missing, moved, added: [...spare].flatMap(([item, times]) => Array(times).fill(item)) };
}

export function comparePages(was, is) {
  const items = compareItems(was.items, is.items);
  const quotes = new Set(is.quotes);
  items.missing.push(...was.quotes.filter((quote) => !quotes.has(quote)));
  return { items, figures: compareFigures(was.figures, is.figures), fallen: compareTallies(was.tallies, is.tallies) };
}

export function compareTallies(before, after) {
  const now = new Map(after);
  return before.filter(([name, counts]) => counts.some((count, at) => (now.get(name)?.[at] ?? 0) < count)).map(([name, counts]) => `${name}: ${counts.join(" and ")} before, ${(now.get(name) ?? []).join(" and ") || "none"} now`);
}

export function compareFigures(before, after) {
  const left = after.map((figure) => ({ ...figure }));
  const take = (test) => {
    const at = left.findIndex(test);
    return at < 0 ? null : left.splice(at, 1)[0];
  };
  const same = [];
  const changed = [];
  const missing = [];
  const rest = [];
  for (const figure of before) (take((other) => other.id === figure.id && other.mark === figure.mark) ? same : rest).push(figure);
  for (const figure of rest) (take((other) => (figure.id ? other.id === figure.id : other.name === figure.name)) ? changed : missing).push(figure);
  return { same: same.length, changed, missing, added: left };
}

export function compareSeen(before, after) {
  if (before.length !== after.length) return { counts: [before.length, after.length], hidden: compareItems(before.filter((one) => one.shown).map((one) => one.name), after.filter((one) => one.shown).map((one) => one.name)).missing };
  return { counts: [before.length, after.length], hidden: before.filter((one, at) => one.shown && !after[at].shown).map((one) => one.name) };
}

export function compareUses(before, after) {
  const problems = [];
  if (before.length !== after.length) problems.push(`controls ${before.length} before, ${after.length} now`);
  before.forEach((one, at) => {
    const now = after[at];
    if (!now) return;
    if (one.name !== now.name) problems.push(`"${one.name}" is now "${now.name}"`);
    else if (one.skipped) return;
    else if (now.skipped) problems.push(`"${one.name}" can no longer be used`);
    else if (one.reached && !now.reached) problems.push(`"${one.name}" is covered`);
    else if (one.lit.some((count, place) => (now.lit[place] ?? 0) < count)) problems.push(`"${one.name}" lights ${now.lit.join(", ")} sentences, ${one.lit.join(", ")} before`);
    else if (one.words !== now.words || one.marks !== now.marks || one.overlays !== now.overlays) problems.push(`"${one.name}" ends differently: ${firstDifference(one, now)}`);
  });
  return problems;
}

function firstDifference(one, now) {
  const [a, b] = one.words !== now.words ? [one.words, now.words] : [`${one.marks} ${one.overlays}`, `${now.marks} ${now.overlays}`];
  let at = 0;
  while (at < a.length && a[at] === b[at]) at += 1;
  return `"${a.slice(Math.max(0, at - 30), at + 50)}" is now "${b.slice(Math.max(0, at - 30), at + 50)}"`;
}
