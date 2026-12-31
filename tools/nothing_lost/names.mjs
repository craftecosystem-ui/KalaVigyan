export function namesOf(page) {
  const flat = (text) => text.replace(/\s+/g, " ").trim();
  const cites = JSON.parse(page.querySelector("#kv-cites")?.textContent || "{}");
  const sources = new Map(Object.entries(cites.s ?? {}).map(([group, [, , title, by, year, , link]]) => [group, [title, by, year, link].filter(Boolean).join(" · ")]));
  const figures = new Map([...page.querySelectorAll("figure[id]")].flatMap((figure) => {
    const number = [...figure.querySelectorAll("[data-fig-no]")].find((mark) => mark.closest("figure[id]") === figure)?.textContent.trim();
    return number ? [[number, figure.id]] : [];
  }));
  const source = (number) => sources.get(`g${number}`) ?? `unknown source ${number}`;
  const known = sources.size > 0;
  const inOrder = (list) => [...list].sort();
  const ofAPaper = (words, at, end) => /[a-z]/i.test(words[end] ?? "") || /(paper’s|\([^()]*(et al\.|edition)[^()]*(\([^()]*\)[^()]*)*) ?$/.test(words.slice(0, at));
  const text = (words) => words.split(/(“[^”]*”)/).map((part, at) => (at % 2 ? part : ownText(part))).join("");
  const ownText = (words) => {
    let said = words.replace(/\b(Figs?\.) ?(\d+)/g, (whole, mark, number, at) => (figures.size && !ofAPaper(words, at, at + whole.length) ? `${mark} #${figures.get(number) ?? `unknown ${number}`}` : whole));
    if (known) said = said.replace(/(?<![’'])\bSources? (\d+(?:, ?\d+)*)(?!\d)/g, (_, numbers) => `Source ${inOrder(numbers.split(/, ?/).map(source)).join(" + ")}`);
    return said
      .replace(/Supports \d+ (sentence|figure)s?( and \d+ figures?)? here/g, "Supports … here")
      .replace(/lights \d+ sentences?/g, "lights … sentences")
      .replace(/Drawn from \d+ sources?(, and \d+ from kin monographs counted apart)?/g, "Drawn from … sources");
  };
  const groups = (el) => {
    const held = (el.getAttribute("data-g") ?? "").split(/\s+/).filter((group) => sources.has(group));
    if (held.length) el.setAttribute("data-g", inOrder(held.map((group) => sources.get(group))).join(" + "));
  };
  const resorted = (list) => list.append(...[...list.children].map((item) => [flat(item.textContent), item]).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, item]) => item));
  const rewritten = (root) => {
    if (known) {
      for (const mark of root.querySelectorAll(".kcite")) {
        const numbers = mark.textContent.trim();
        if (/^\d+(, ?\d+)*$/.test(numbers)) mark.textContent = inOrder(numbers.split(/, ?/).map(source)).join(" + ");
        if (mark.hasAttribute("aria-description")) mark.setAttribute("aria-description", inOrder(mark.getAttribute("aria-description").split("; ")).join("; "));
      }
      for (const line of root.querySelectorAll(".src-line")) {
        const named = [];
        let lead = "";
        for (const part of [...line.childNodes]) {
          if (part.nodeName === "B" && /^\d+$/.test(part.textContent.trim())) named.push([source(part.textContent.trim()), ""]);
          else if (named.length) named.at(-1)[1] += part.textContent;
          else lead += part.textContent;
        }
        if (named.length) line.replaceChildren(lead.replace("Sources:", "Source:"), ...inOrder(named.map(([name, title]) => `${name} = ${flat(title).replace(/;$/, "")}`)).map((words) => Object.assign(page.createElement("span"), { textContent: ` ${words} ` })));
      }
      for (const number of root.querySelectorAll("[data-notes] > li > b, .src > b")) if (/^\d+$/.test(number.textContent.trim())) number.textContent = `${source(number.textContent.trim())} = `;
      for (const el of root.querySelectorAll("[data-g]")) groups(el);
      for (const list of root.querySelectorAll("[data-notes], .kv-sources ul")) resorted(list);
    }
    for (const cite of root.querySelectorAll(".kv-cite")) {
      const walker = page.createTreeWalker(cite, 4);
      while (walker.nextNode()) walker.currentNode.data = walker.currentNode.data.replace(/Accessed \d{1,2} [A-Z][a-z]+ \d{4}/g, "Accessed on the day of reading").replace(/urldate = \{\d{4}-\d{2}-\d{2}\}/g, "urldate = {the day of reading}");
    }
    for (const mark of root.querySelectorAll("[data-fig-no], [data-ch-no]")) mark.textContent = "its own number";
    for (const said of root.querySelectorAll("[data-fig-status]")) said.textContent = said.textContent.replace(/([.!?])\d+(,\d+)*(?=\s|$)/g, "$1");
    for (const strip of root.querySelectorAll("#kv-provenance .rel-strip")) strip.replaceChildren();
    for (const strip of root.querySelectorAll("#kv-provenance .rel-strip")) strip.removeAttribute("aria-label");
    const quoted = (el) => Boolean(el?.closest("blockquote, q"));
    for (const el of root.querySelectorAll("[aria-label], [alt], [title]")) if (el.matches(".kcite") || !quoted(el)) for (const name of ["aria-label", "alt", "title"]) if (el.hasAttribute(name)) el.setAttribute(name, text(el.getAttribute(name)));
    root.normalize();
    const walker = page.createTreeWalker(root, 4);
    while (walker.nextNode()) if (/\d/.test(walker.currentNode.data) && !quoted(walker.currentNode.parentElement)) walker.currentNode.data = text(walker.currentNode.data);
    return root;
  };
  const numbersIn = (words, pattern) => Number(pattern.exec(words)?.[1] ?? 0);
  const tallies = () => {
    const found = [...page.querySelectorAll(".kv-sources .src[data-g]")].map((row) => {
      const words = flat(row.textContent);
      return [sources.get(row.getAttribute("data-g")) ?? row.getAttribute("data-g"), [numbersIn(words, /Supports (\d+) sentence/), numbersIn(words, /(\d+) figures? here/)]];
    });
    const drawn = page.querySelector("#kv-provenance");
    if (drawn) {
      const words = flat(drawn.textContent);
      found.push(["Drawn from", [numbersIn(words, /Drawn from (\d+)/), numbersIn(words, /and (\d+) from kin/)]]);
      for (const grade of drawn.querySelectorAll(".rs-g")) found.push([`Drawn from, graded ${flat(grade.textContent).charAt(0)}`, [numbersIn(grade.textContent, /(\d+)/)]]);
    }
    return found;
  };
  const quotes = () => Object.entries(cites.c ?? {}).flatMap(([mark, list]) => list.map(([group, place, quote]) => `quote | ${mark} | ${sources.get(group) ?? `unknown source ${group}`} | ${place} | ${quote}`));
  return { figures, quotes, rewritten, sourceIds: () => [...sources.values()], sourceOf: (group) => sources.get(group), tallies };
}
