const FIELDS = ["page", "figure", "was", "now", "reason"];

export function correctionsFor(list, name) {
  for (const one of list) for (const field of FIELDS) if (typeof one[field] !== "string" || !one[field].trim()) throw new Error(`a correction names no ${field}: ${JSON.stringify(one)}`);
  for (const one of list) if (one.was === one.now) throw new Error(`a correction changes nothing: ${JSON.stringify(one)}`);
  return list.filter((one) => one.page === name);
}

export function correctedIn(scope, list, side) {
  const placed = list.map((one) => {
    const root = [...scope.querySelectorAll("figure[id], section[id]")].find((figure) => figure.id === one.figure);
    if (!root) return { was: 0, now: 0, named: 1 };
    root.normalize();
    const walker = root.ownerDocument.createTreeWalker(root, 4);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const times = (text) => nodes.reduce((sum, node) => sum + node.data.split(text).length - 1, 0);
    return { nodes, was: times(one.was), now: times(one.now), named: list.filter((other) => other.figure === one.figure && other.was === one.was && other.now === one.now).length };
  });
  list.forEach((one, at) => {
    if (!placed[at].nodes || placed[at][side] !== placed[at].named) return;
    const node = placed[at].nodes.find((held) => held.data.includes(one[side]));
    if (node) node.data = node.data.replace(one[side], () => `[corrected: ${one.reason}]`);
  });
  return placed.map(({ was, now, named }) => ({ was, now, named }));
}

export function sortedCorrections(list, onMain, onPage) {
  const [made, idle, faults] = [[], [], []];
  list.forEach((one, at) => {
    const [main, page] = [onMain[at], onPage[at]];
    const named = `${one.figure}: "${one.was}" to "${one.now}"`;
    if (main.was === main.named && page.now === page.named) made.push(one);
    else if (main.was === main.named && page.was === page.named) idle.push(`${named}: not made on this page yet`);
    else if (main.now === main.named && page.now === page.named) idle.push(`${named}: main has it, take it out of the list`);
    else faults.push(`${named}: the old text stands ${main.was} times in that figure on main and the new text ${page.now} times now, not ${main.named}`);
  });
  return { made, idle, faults };
}
