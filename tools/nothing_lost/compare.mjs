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
  let grown = 0;
  for (const figure of rest) {
    const now = take((other) => (figure.id ? other.id === figure.id : other.name === figure.name));
    if (!now) missing.push(figure);
    else if (lacking(figure.items, now.items).length) changed.push(figure);
    else grown += 1;
  }
  const named = ({ id, name }) => ({ id, name });
  return { same: same.length, grown, changed: changed.map(named), missing: missing.map(named), added: left.map(named) };
}

export function compareSeen(before, after) {
  if (before.length !== after.length) return { counts: [before.length, after.length], hidden: compareItems(before.filter((one) => one.shown).map((one) => one.name), after.filter((one) => one.shown).map((one) => one.name)).missing };
  return { counts: [before.length, after.length], hidden: before.filter((one, at) => one.shown && !after[at].shown).map((one) => one.name) };
}

export function lacking(before, after) {
  const held = new Map();
  for (const one of after) held.set(one, (held.get(one) ?? 0) + 1);
  return before.filter((one) => {
    const left = held.get(one) ?? 0;
    held.set(one, left - 1);
    return left < 1;
  });
}

export function compareUses(before, after) {
  const problems = [];
  const turn = () => {
    const met = new Map();
    return (name) => {
      met.set(name, (met.get(name) ?? 0) + 1);
      return `${met.get(name)} ${name}`;
    };
  };
  const [ofNow, ofBefore] = [turn(), turn()];
  const held = new Map(after.map((one) => [ofNow(one.name), one]));
  for (const one of before) {
    const now = held.get(ofBefore(one.name));
    if (!now) {
      problems.push(`"${one.name}" is gone`);
      continue;
    }
    if (one.skipped) continue;
    const words = (said) => said.split(" ").filter(Boolean);
    const [unsaid, unmarked] = now.skipped ? [[], []] : [lacking(words(one.words), words(now.words)), lacking(one.marks, now.marks)];
    if (now.skipped) problems.push(`"${one.name}" can no longer be used`);
    else if (one.reached && !now.reached) problems.push(`"${one.name}" is covered`);
    else if (one.lit.some((count, place) => (now.lit[place] ?? 0) < count)) problems.push(`"${one.name}" lights ${now.lit.join(", ")} sentences, ${one.lit.join(", ")} before`);
    else if (unsaid.length || unmarked.length || one.overlays !== now.overlays) problems.push(`"${one.name}" ends differently: ${[unsaid.length ? `not said now: ${unsaid.slice(0, 20).join(" ")}` : "", unmarked.length ? `not so now: ${unmarked.slice(0, 5).join(", ")}` : "", one.overlays === now.overlays ? "" : `${now.overlays} windows open, ${one.overlays} before`].filter(Boolean).join("; ")}`);
  }
  return problems;
}
