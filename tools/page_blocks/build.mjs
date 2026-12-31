import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { groundMap } from "./ground_map.mjs";

const [slug, file] = process.argv.slice(2);
if (!slug || !file) {
  console.error("node tools/page_blocks/build.mjs <page slug> <blocks.json>");
  process.exit(2);
}

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const list = (value) => (Array.isArray(value) ? value : value == null ? [] : [value]);
const attr = (text) => String(text).replace(/<[^>]*>/g, "").replace(/&(?![a-z#0-9]+;)/gi, "&amp;").replace(/"/g, "&quot;").trim();
const said = (item) => (typeof item === "string" ? item : item.src ? `<span class="s" data-src="${item.src}">${item.t}</span>` : item.t);
const prose = (items) => list(items).map(said).join(" ");
const factsIn = (html) => [...new Set([...html.matchAll(/data-src="([^"]+)"/g)].flatMap(([, ids]) => ids.split(/\s+/)))];
const number = (value, places) => value.toLocaleString("en-IN", { minimumFractionDigits: places, maximumFractionDigits: places });

function figure(block, body, data = "") {
  const dek = block.dek ? `<p class="chart-dek">${prose(block.dek)}</p>\n` : "";
  const facts = factsIn(dek + body + list(block.cap).map(said).join(""));
  const cap = block.cap ? `<p class="fig-cap">${prose(block.cap)}</p>` : "";
  const sources = facts.length ? `<p class="src-line" data-src-line></p>` : "";
  return `<figure class="kv-fig wide kv-made" id="${block.id}"${facts.length ? ` data-facts="${facts.join(" ")}"` : ""} aria-labelledby="${block.id}-t">
<p class="fig-no">Fig. <b data-fig-no></b></p>
<h3 class="chart-title" id="${block.id}-t">${block.title}</h3>
${dek}${body}
<div class="fig-foot">${cap}${data ? `<p class="mk-data">${data}</p>` : ""}${sources}</div>
</figure>`;
}

function comparison(block, heads, rows) {
  const open = `<div class="fig-body"><table class="mk-cmp" role="table" style="--mk-n:${heads.length}"><caption class="vh">${block.title}</caption>`;
  const head = `<thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="vh">${block.corner ?? "Compared"}</span></th>${heads.map((one) => `<th scope="col" role="columnheader">${one.href ? `<a href="${one.href}">${one.name}</a>` : one.name}${one.note ? `<span class="mk-note">${prose(one.note)}</span>` : ""}</th>`).join("")}</tr></thead>`;
  const body = rows.map((row) => `<tr role="row"><th scope="row" role="rowheader">${row.name}${row.unit ? `<span class="mk-note">${row.unit}</span>` : ""}</th>${row.cells.map((cell, at) => `<td role="cell" data-of="${attr(heads[at].name)}">${cell}</td>`).join("")}</tr>`).join("\n");
  return `${open}\n${head}\n<tbody role="rowgroup">\n${body}\n</tbody></table></div>`;
}

const KINDS = {
  kin(block) {
    const rows = block.rows.map((row) => {
      if (row.cells.length !== block.crafts.length) fail(`${block.id}: the row "${row.name}" has ${row.cells.length} cells for ${block.crafts.length} crafts`);
      return { ...row, cells: row.cells.map((cell) => (list(cell).length ? prose(cell) : `<span class="mk-none">Not told here</span>`)) };
    });
    return figure(block, comparison(block, block.crafts, rows));
  },

  ground(block) {
    const rows = block.rows.map((row) => {
      if (row.values.length !== block.places.length) fail(`${block.id}: the row "${row.name}" has ${row.values.length} values for ${block.places.length} places`);
      const most = row.max ?? Math.max(...row.values.filter(Number.isFinite));
      const cells = row.values.map((value) => {
        if (value == null) return `<span class="mk-none">No value</span>`;
        if (!Number.isFinite(value)) return prose(value);
        const bar = row.bar === false ? "" : `<i class="mk-bar" aria-hidden="true" style="--v:${(value / most).toFixed(3)}"></i>`;
        return `<span class="mk-num">${number(value, row.places ?? 0)}</span>${bar}`;
      });
      return { ...row, cells };
    });
    return figure(block, comparison(block, block.places, rows), prose(block.data));
  },

  groundmap(block) {
    return groundMap(block, file, figure);
  },

  climate(block) {
    const first = block.first;
    const kinds = { rain: { name: "Rain", unit: "mm", mean: "a year", places: 0, change: 0, tone: "rain" }, warmth: { name: "Warmth", unit: "°C", mean: "through the year", places: 1, change: 2, tone: "heat" } };
    const panel = (place, key) => {
      const one = place[key];
      if (!one) return "";
      const kind = kinds[key];
      const values = one.values;
      const last = first + values.length - 1;
      const low = Math.min(...values);
      const high = Math.max(...values);
      const step = key === "rain" ? (high > 3000 ? 1000 : high > 1500 ? 500 : 250) : 1;
      const bottom = key === "rain" ? 0 : Math.floor(low);
      const top = Math.ceil(high / step) * step;
      const x = (at) => 42 + (at * 278) / (values.length - 1);
      const y = (value) => 112 - ((value - bottom) * 100) / (top - bottom);
      const ticks = [];
      for (let value = bottom; value <= top; value += (top - bottom) / step > 4 ? step * 2 : step) ticks.push(value);
      const years = [];
      for (let year = first; year <= last; year += 1) if (year === first || (year % 10 === 0 && year - first > 5 && last - year > 7) || year === last) years.push(year);
      const mean = one.mean ?? values.reduce((sum, value) => sum + value, 0) / values.length;
      const marks = key === "rain" ? values.map((value, at) => `<rect x="${(x(at) - 2).toFixed(1)}" y="${y(value).toFixed(1)}" width="4" height="${(112 - y(value)).toFixed(1)}"/>`).join("") : `<path d="M${values.map((value, at) => `${x(at).toFixed(1)} ${y(value).toFixed(1)}`).join("L")}"/>`;
      const sign = one.change >= 0 ? "+" : "−";
      const trend = one.trend ? `a trend that stands out from the ups and downs (p ${one.p})` : `no certain trend (p ${one.p})`;
      const words = `${kind.name} averaged ${number(mean, kind.places)} ${kind.unit} ${kind.mean}. Change in ten years: ${sign}${number(Math.abs(one.change), kind.change)} ${kind.unit}, ${trend}.`;
      const ends = `Lowest ${number(low, kind.places)} ${kind.unit} in ${first + values.indexOf(low)}, highest ${number(high, kind.places)} ${kind.unit} in ${first + values.indexOf(high)}.`;
      return `<div class="mk-cl mk-${kind.tone}"><h5>${kind.name}, ${kind.unit}</h5><svg data-fit viewBox="0 0 328 134" role="img" aria-label="${attr(`${place.name}. ${words} ${ends}`)}"><g class="mk-grid">${ticks.map((value) => `<path d="M42 ${y(value).toFixed(1)}H322"/>`).join("")}</g>${ticks.map((value) => `<text class="ax" x="36" y="${(y(value) + 4).toFixed(1)}" text-anchor="end">${number(value, 0)}</text>`).join("")}<g class="mk-marks">${marks}</g><path class="mk-mean" d="M42 ${y(mean).toFixed(1)}H322"/>${years.map((year) => `<text class="ax" x="${x(year - first).toFixed(1)}" y="130" text-anchor="${year === last ? "end" : year === first ? "start" : "middle"}">${year}</text>`).join("")}</svg><p>${words} ${ends}</p></div>`;
    };
    const places = block.places.map((place) => `<div class="mk-place" role="group" aria-labelledby="${block.id}-${place.key}"><h4 id="${block.id}-${place.key}">${place.name}</h4>${panel(place, "rain")}${panel(place, "warmth")}</div>`).join("\n");
    const columns = block.places.flatMap((place) => ["rain", "warmth"].filter((key) => place[key]).map((key) => ({ head: `${place.name}, ${key === "rain" ? "rain in mm" : "mean °C"}`, values: place[key].values, places: kinds[key].places })));
    const caption = `Rain and warmth, year by year, ${first} to ${first + columns[0].values.length - 1}`;
    const table = `<details class="fig-table"><summary>${caption}</summary><div class="fig-scroll" role="region" aria-label="${caption}" tabindex="0"><table><caption>${caption}</caption><thead><tr><th scope="col">Year</th>${columns.map((column) => `<th scope="col">${column.head}</th>`).join("")}</tr></thead><tbody>${columns[0].values.map((_, at) => `<tr><th scope="row">${first + at}</th>${columns.map((column) => `<td>${number(column.values[at], column.places)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
    return figure(block, `<div class="fig-body"><div class="mk-climate">${places}</div>\n${table}</div>`, prose(block.data));
  },

  quiz(block) {
    const questions = block.questions.map((question, at) => {
      const name = `${block.id}-${at + 1}`;
      if (question.options.filter((option) => option.right).length !== 1) fail(`${block.id}: question ${at + 1} needs exactly one right answer`);
      const options = question.options.map((option, which) => `<div class="mk-opt${option.right ? " mk-right" : ""}"><input type="radio" name="${name}" id="${name}-${which + 1}"><label for="${name}-${which + 1}">${option.t}</label><div class="mk-say" role="status"><p><b>${option.right ? "Yes." : "No."}</b> ${prose(option.why)}</p></div></div>`).join("");
      return `<li><details name="${block.id}"${at ? "" : " open"}><summary><span class="mk-q">${at + 1} of ${block.questions.length}</span><span>${question.ask}</span></summary><fieldset><legend class="vh">${attr(question.ask)}</legend>${options}</fieldset></details></li>`;
    });
    return `<figure class="wide kv-made mk-quiz" id="${block.id}" role="group" aria-labelledby="${block.id}-t">
<h3 class="chart-title" id="${block.id}-t">${block.title}</h3>
<p class="chart-dek">${block.dek ?? "Choose an answer. The reason shows at once, with its source."}</p>
<ol>
${questions.join("\n")}
</ol>
</figure>`;
  },

  card(block) {
    const cards = block.cards.map((card) => `<li><h4>${card.name}</h4>${card.note ? `<p class="mk-note">${prose(card.note)}</p>` : ""}<dl>${card.rows.map((row) => `<div><dt>${row.name}</dt><dd>${prose(row.is)}</dd></div>`).join("")}</dl></li>`);
    return `<div class="wide kv-made mk-cards" id="${block.id}" role="group" aria-labelledby="${block.id}-t">
<h3 class="chart-title" id="${block.id}-t">${block.title}</h3>
<ul>${cards.join("\n")}</ul>
</div>`;
  },

  open(block) {
    return `<div class="main kv-made mk-open" id="${block.id}">
<h3 class="chart-title">${block.title}</h3>
${list(block.p).map((one) => `<p>${prose(one)}</p>`).join("\n")}
${block.plate ?? ""}</div>`;
  },

  ask(block) {
    const arrow = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M2.5 8 H13 M9 4 L13 8 L9 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const asked = block.questions.map((question) => `<li><a href="/ask?q=${encodeURIComponent(question).replace(/%20/g, "+")}&amp;craft=${block.craft}"><span>${question}</span><span class="mk-go">Ask${arrow}</span></a></li>`);
    return `<div class="main kv-made mk-ask" id="${block.id}">
<h3 class="chart-title">${block.title ?? "Ask next"}</h3>
<p class="chart-dek">${block.dek ?? "Each starts a new answer on KalaVigyan, drawn from cited sources as this page is."}</p>
<ul>${asked.join("\n")}</ul>
</div>`;
  },

  close(block) {
    const { src, srcset, width, height, alt, credit } = block.picture;
    if (!block.quote?.src) fail(`${block.id}: the closing words need the fact that holds them, in "src"`);
    if (!src || !width || !height || !alt || !credit) fail(`${block.id}: the picture needs src, width, height, alt and credit`);
    const facts = block.quote.src.split(/\s+/).join(" ");
    return `<figure class="kv-fig full kv-made mk-close" id="${block.id}" data-facts="${facts}" aria-labelledby="${block.id}-t">
<p class="fig-no">Fig. <b data-fig-no></b></p>
<h3 class="chart-title" id="${block.id}-t">${block.title}</h3>
<div class="fig-stage bleed"><img src="${src}"${srcset ? ` srcset="${srcset}"` : ""} sizes="100vw" width="${width}" height="${height}" alt="${attr(alt)}" loading="lazy" decoding="async"></div>
<blockquote class="mk-last"><p>${said(block.quote)}</p><footer>${prose(block.by)}</footer></blockquote>
<div class="fig-foot">${block.cap ? `<p class="fig-cap">${prose(block.cap)}</p>` : ""}<p class="credit" data-credit="${credit}"></p><p class="src-line" data-src-line></p></div>
</figure>`;
  },

  more(block) {
    const groups = block.groups.map((group) => `<div class="mk-group">${group.title ? `<h4>${group.title}</h4>` : ""}${list(group.p).map((one) => `<p>${prose(one)}</p>`).join("\n")}</div>`);
    return `<figure class="wide kv-made mk-more" id="${block.id}"><details><summary>${block.title}</summary>
<div class="mk-body">${groups.join("\n")}</div></details></figure>`;
  },
};

const blocks = JSON.parse(readFileSync(resolve(file), "utf8"));
const folder = join("frontend/public/monographs", slug, "chapters");
const chapters = new Map(readdirSync(folder).filter((name) => name.endsWith(".html")).map((name) => [name, readFileSync(join(folder, name), "utf8")]));

for (const block of blocks) {
  if (!KINDS[block.kind]) fail(`${block.id}: there is no kind "${block.kind}"; the kinds are ${Object.keys(KINDS).join(", ")}`);
  const made = `<div class="spread" data-made="${block.id}">\n${KINDS[block.kind](block)}\n</div>`;
  const start = `<div class="spread" data-made="${block.id}">`;
  const held = [...chapters].filter(([, html]) => html.includes(start));
  if (held.length) {
    const [name, html] = held[0];
    const open = html.indexOf(start);
    let depth = 0;
    let end = -1;
    for (const tag of html.slice(open).matchAll(/<(\/?)div\b[^>]*>/g)) {
      depth += tag[1] ? -1 : 1;
      if (!depth) {
        end = open + tag.index + tag[0].length;
        break;
      }
    }
    if (end < 0) fail(`${name}: the block ${block.id} is never closed`);
    chapters.set(name, html.slice(0, open) + made + html.slice(end));
    continue;
  }
  if (!block.chapter) fail(`${block.id} stands nowhere yet; give it a "chapter" to be put at the end of`);
  const name = [...chapters.keys()].find((one) => one === `${block.chapter}.html`);
  if (!name) fail(`${block.id}: there is no chapter ${block.chapter}.html`);
  const html = chapters.get(name);
  const at = block.before ? html.indexOf(block.before) : html.search(/<\/div>\s*<\/section>\s*$/);
  if (at < 0) fail(`${name}: no place found for ${block.id}`);
  chapters.set(name, `${html.slice(0, at)}${made}\n${html.slice(at)}`);
}

for (const [name, html] of chapters) if (html !== readFileSync(join(folder, name), "utf8")) writeFileSync(join(folder, name), html);
console.log(`${slug}: ${blocks.length} blocks written; now run the craft's stitch.mjs`);
