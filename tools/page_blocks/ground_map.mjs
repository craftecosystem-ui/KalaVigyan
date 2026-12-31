import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const WIDTH = 328;
const MARGIN = 6;
const TOLERANCE = 0.4;
const SMALLEST = 3;
const KM_PER_DEGREE = (Math.PI * 6371.0088) / 180;
const RADIUS_KM = 6371.0088;
const BREAKS = [100, 300, 600, 1000, 2000, 4000];
const ROLES = { PRACTISED: "practised here", ORIGIN: "named as its origin", HISTORIC_CENTRE: "a historic centre", MATERIAL_SOURCE: "a source of its material", MARKET: "a market", MIGRATED_FROM: "makers came from here", MIGRATED_TO: "makers came here" };
const WORDS = { Aluminum: "aluminium" };
const SHAPES = [
  [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]],
  [[0, -1.15], [1.15, 0], [0, 1.15], [-1.15, 0]],
  [[0, -1.15], [1.05, 0.8], [-1.05, 0.8]],
  [[-1.05, -0.8], [1.05, -0.8], [0, 1.15]],
  [[0.5, -0.9], [1, 0], [0.5, 0.9], [-0.5, 0.9], [-1, 0], [-0.5, -0.9]],
  [[-0.35, -1], [0.35, -1], [0.35, -0.35], [1, -0.35], [1, 0.35], [0.35, 0.35], [0.35, 1], [-0.35, 1], [-0.35, 0.35], [-1, 0.35], [-1, -0.35], [-0.35, -0.35]],
];

const module = (path) => import(pathToFileURL(path).href);
const { decodePolyline, indiaRings } = await module("frontend/components/map/indiaGeometry.ts");
const { RANN_RINGS } = await module("frontend/components/map/rannGeometry.ts");
const boundary = (name) => JSON.parse(readFileSync(join("frontend/public/boundaries", name), "utf8"));
const rings = (encoded) => encoded.map((ring) => decodePolyline(ring, false)[0]?.points ?? []).filter((ring) => ring.length > 2);

const escape = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;").replace(/\s+/g, " ").trim();
const figures = (value, places = 1) => value.toLocaleString("en-IN", { maximumFractionDigits: places });
const listed = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
const metal = (name) => WORDS[name] ?? name.toLowerCase();
const kilometres = ([a, b], [c, d]) => {
  const rad = Math.PI / 180;
  const h = Math.sin(((d - b) * rad) / 2) ** 2 + Math.cos(b * rad) * Math.cos(d * rad) * Math.sin(((c - a) * rad) / 2) ** 2;
  return 2 * RADIUS_KM * Math.asin(Math.sqrt(h));
};

function viewOf({ west, south, east, north }) {
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const scale = WIDTH / ((east - west) * squeeze);
  return { width: WIDTH, height: (north - south) * scale, scale, at: ([lon, lat]) => [(lon - west) * squeeze * scale, (north - lat) * scale] };
}

function clipped(ring, view, margin = MARGIN) {
  const edges = [
    [(p) => p[0] >= -margin, 0, -margin],
    [(p) => p[0] <= view.width + margin, 0, view.width + margin],
    [(p) => p[1] >= -margin, 1, -margin],
    [(p) => p[1] <= view.height + margin, 1, view.height + margin],
  ];
  return edges.reduce((points, [inside, axis, limit]) => {
    const kept = [];
    points.forEach((point, at) => {
      const before = points.at(at - 1);
      if (inside(point) !== inside(before)) {
        const share = (limit - before[axis]) / (point[axis] - before[axis]);
        const cross = [0, 1].map((one) => before[one] + share * (point[one] - before[one]));
        kept.push(cross);
      }
      if (inside(point)) kept.push(point);
    });
    return kept;
  }, ring);
}

function runs(line, view) {
  const near = ([x, y]) => x >= -MARGIN && x <= view.width + MARGIN && y >= -MARGIN && y <= view.height + MARGIN;
  const out = [];
  let run = null;
  line.forEach((point, at) => {
    if (at && (near(point) || near(line[at - 1]))) (run ??= [line[at - 1]]).push(point);
    else if (run) {
      out.push(run);
      run = null;
    }
  });
  return run ? [...out, run] : out;
}

function simpler(points) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const long = Math.hypot(dx, dy);
  let most = 0;
  let where = 0;
  for (let at = 1; at < points.length - 1; at += 1) {
    const [x, y] = [points[at][0] - a[0], points[at][1] - a[1]];
    const off = long ? Math.abs(dx * y - dy * x) / long : Math.hypot(x, y);
    if (off > most) [most, where] = [off, at];
  }
  return most <= TOLERANCE ? [a, b] : [...simpler(points.slice(0, where + 1)).slice(0, -1), ...simpler(points.slice(where))];
}

const short = (tenths) => String(tenths / 10).replace(/^(-?)0\./, "$1.");
function drawn(points) {
  let [px, py] = [0, 0];
  const steps = points.map(([x, y], at) => {
    const [nx, ny] = [Math.round(x * 10), Math.round(y * 10)];
    const step = at ? [nx - px, ny - py] : [nx, ny];
    [px, py] = [nx, ny];
    return step;
  });
  const [first, ...rest] = steps;
  const moved = rest.filter(([dx, dy]) => dx || dy).map(([dx, dy]) => `${short(dx)}${dy < 0 ? "" : " "}${short(dy)}`);
  return `M${short(first[0])} ${short(first[1])}${moved.length ? `l${moved.join(" ").replace(/ -/g, "-")}` : ""}`;
}
const signed = (points) => points.reduce((sum, [x, y], at) => sum + points.at(at - 1)[0] * y - x * points.at(at - 1)[1], 0) / 2;
const area = (points) => Math.abs(signed(points));

const areas = (list, view, smallest = SMALLEST) =>
  list
    .map((ring) => clipped(ring.map(view.at), view))
    .filter((ring) => ring.length > 2 && area(ring) >= smallest)
    .map((ring) => {
      const half = ring.length >> 1;
      return `${drawn([...simpler(ring.slice(0, half + 1)).slice(0, -1), ...simpler([...ring.slice(half), ring[0]]).slice(0, -1)])}Z`;
    })
    .join("");
const covers = (list, view) => Math.abs(list.map((ring) => clipped(ring.map(view.at), view, 0)).reduce((sum, ring) => sum + (ring.length > 2 ? signed(ring) : 0), 0)) > view.width * view.height * 0.998;
const lines = (list, view) => list.flatMap((line) => runs(line.map(view.at), view)).map((run) => drawn(simpler(run))).join("");

const step = (low) => (low === null ? 1 : BREAKS.indexOf(low) + 2);
const height = ({ lowM, highM }) => (lowM === null ? `below ${figures(highM ?? 100, 0)} m` : highM === null ? `above ${figures(lowM, 0)} m` : `${figures(lowM, 0)} to ${figures(highM, 0)} m`);
const riverWidth = (rank) => (rank <= 3 ? 1.9 : rank <= 6 ? 1.35 : rank <= 8 ? 0.95 : 0.7);
const symbol = (index, x, y, size) => `${SHAPES[index].map(([dx, dy], at) => `${at ? "L" : "M"}${(x + dx * size).toFixed(1)} ${(y + dy * size).toFixed(1)}`).join("")}Z`;

function districtsOf(block, ground) {
  const held = new Map();
  for (const place of ground.places) {
    const key = `${place.district}|${place.state}`;
    held.set(key, { ...(held.get(key) ?? place), places: [...(held.get(key)?.places ?? []), place] });
  }
  const practised = (one) => one.places.filter((place) => place.roles.includes("PRACTISED")).length;
  const rank = (one) => (one.district === block.first ? Infinity : practised(one));
  return [...held.values()].sort((a, b) => (rank(a) === rank(b) ? b.places.length - a.places.length : rank(b) - rank(a)));
}

const outlineOf = (shapes, { longitude, latitude }) => rings(shapes.find(({ centroid }) => Math.abs(centroid[0] - longitude) < 0.0011 && Math.abs(centroid[1] - latitude) < 0.0011)?.rings ?? []);

function map(block, ground, districts) {
  const view = viewOf(ground.frame);
  const shapes = boundary("district-shapes.json").districts;
  const abroad = boundary("neighbours.json").countries.flatMap((country) => rings(country.rings));
  const india = areas(indiaRings().flat(), view);
  const salt = areas(rings(RANN_RINGS), view);
  const foreign = areas(abroad, view);
  const reach = (ground.radiusKm / KM_PER_DEGREE) * view.scale;
  const id = block.id;
  const ranks = [...new Set(ground.frame.rivers.map((line) => line.rank))].sort((a, b) => b - a);
  const middles = districts.map((one) => view.at([one.longitude, one.latitude]));
  const beside = { right: [9, 4, "start"], left: [-9, 4, "end"], above: [0, -10, "middle"], below: [0, 19, "middle"], under: [-14, 19, "start"] };
  const signs = districts.map((one, at) => {
    const [dx, dy, anchor] = beside[block.beside?.[one.district] ?? "right"];
    const long = one.district.length * 7.4;
    const left = middles[at][0] + dx - { start: 0, middle: long / 2, end: long }[anchor];
    return [left, middles[at][1] + dy - 11, left + long, middles[at][1] + dy + 3];
  });
  const mark = districts.map((one, at) => {
    const [x, y] = middles[at];
    const [dx, dy, anchor] = beside[block.beside?.[one.district] ?? "right"];
    const outline = areas(outlineOf(shapes, one), view, 0);
    if (!outline) throw new Error(`${id}: no outline for ${one.district}`);
    return {
      area: `<path class="mk-gm-d" data-at="${at + 1}" d="${outline}"/>`,
      ring: `<circle class="mk-gm-r" data-at="${at + 1}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${reach.toFixed(1)}"/>`,
      pin: `<g class="mk-gm-p" data-at="${at + 1}" style="--x:${x.toFixed(1)}px;--y:${y.toFixed(1)}px"><path d="M-5 0H5M0 -5V5"/><path d="M-5 0H5M0 -5V5"/><text class="lab" x="${dx}" y="${dy}" text-anchor="${anchor}">${one.district}</text></g>`,
    };
  });
  const sites = [...ground.deposits].sort((a, b) => Number(a.matched) - Number(b.matched) || b.latitude - a.latitude).map((site) => {
    const [x, y] = view.at([site.longitude, site.latitude]);
    return `<path class="mk-gm-m" d="${symbol(site.classIndex, x, y, site.matched ? 4.6 : 3.4)}" fill="var(--mk-m${site.classIndex + 1})"><title>${escape(site.name)}: ${escape(site.commodities.split(", ").map(metal).join(", "))}</title></path>`;
  });
  const names = [...ground.frame.labels, ...(ground.named ?? []).map(({ name, label }) => ({ text: name, longitude: label[0], latitude: label[1], angle: label[2] ?? 0 }))].map(({ text, longitude, latitude, angle }) => {
    const [x, y] = view.at([longitude, latitude]);
    const turn = (angle * Math.PI) / 180;
    const half = text.length * 3.3;
    const [wide, tall] = [half * Math.abs(Math.cos(turn)) + 5 * Math.abs(Math.sin(turn)), half * Math.abs(Math.sin(turn)) + 5 * Math.abs(Math.cos(turn))];
    const [cx, cy] = [x + 9 * Math.sin(turn), y - 9 * Math.cos(turn)];
    const cut = cx - wide < 0 || cx + wide > view.width || cy - tall < 0 || cy + tall > view.height;
    const met = signs.some(([left, top, right, bottom]) => cx - wide < right && cx + wide > left && cy - tall < bottom && cy + tall > top);
    return `<text class="lab mk-gm-w${cut || met ? " mk-gm-roomy" : ""}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${angle} ${x.toFixed(1)} ${y.toFixed(1)})" text-anchor="middle" dy="-0.35em">${text}</text>`;
  });
  const [topX, topY] = [...middles].sort((a, b) => a[1] - b[1])[0];
  const states = lines(decodePolyline(boundary("state-borders.json").lines, false).map(({ points }) => points), view);
  const spots = districts.length > 1 ? middles.map(([x, y], at) => `<label class="mk-gm-spot" for="${id}-${at + 1}" title="${escape(districts[at].district)} district" style="left:${((x / view.width) * 100).toFixed(2)}%;top:${((y / view.height) * 100).toFixed(2)}%"><span class="vh">${districts[at].district} district</span></label>`).join("") : "";
  const labelled = `The land in bands of height, the large rivers and lakes, ${ground.deposits.length ? "the mineral deposits on record" : "no mineral deposit on record"}, and a dashed ring of ${ground.radiusKm} km round the middle of ${listed(districts.map((one) => `${one.district} district`))}.`;
  return `<div class="mk-gm-map"><svg viewBox="0 0 ${view.width} ${view.height.toFixed(1)}" data-fit role="img" aria-labelledby="${id}-st ${id}-sd"><title id="${id}-st">${escape(block.title)}</title><desc id="${id}-sd">${labelled}</desc><defs><pattern id="${id}-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" class="mk-gm-h"/></pattern><pattern id="${id}-s" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" class="mk-gm-s"/><circle cx="1" cy="1.2" r="0.5"/><circle cx="3.1" cy="3" r="0.5"/></pattern></defs>
<g data-testid="ground-land"><rect class="mk-gm-sea" width="${view.width}" height="${view.height.toFixed(1)}"/>${foreign ? `<path class="mk-gm-f" d="${foreign}"/>` : ""}<path class="mk-gm-1" d="${india}"/>${ground.frame.bands.map((band) => `<path class="mk-gm-${step(band.lowM)} mk-gm-b" d="${areas(band.rings, view)}"/>`).join("")}${salt ? `<path fill="url(#${id}-s)" d="${salt}"/>` : ""}<path class="mk-gm-c" d="${india}"/>${states ? `<path class="mk-gm-st" d="${states}"/>` : ""}</g>
<g class="mk-gm-ds" style="--mk-hatch:url(#${id}-h)">${mark.map((one) => one.area).join("")}</g>
<g data-testid="ground-water">${ranks.map((rank) => `<path class="mk-gm-riv" stroke-width="${riverWidth(rank)}" d="${lines(ground.frame.rivers.filter((line) => line.rank === rank).map((line) => line.points), view)}"/>`).join("")}${ground.frame.lakes.length ? `<path class="mk-gm-lake" d="${areas(ground.frame.lakes, view, 0.2)}"/>` : ""}${(ground.named ?? []).map((river) => `<path class="mk-gm-riv mk-gm-nr" d="${lines(river.lines, view)}"/>`).join("")}</g>
<g>${mark.map((one) => one.ring).join("")}${reach > 25 ? `<text class="lab mk-gm-km" x="${topX.toFixed(1)}" y="${Math.max(topY - reach, 18).toFixed(1)}" dy="-0.4em" text-anchor="middle">${ground.radiusKm} km</text>` : ""}</g>
<g data-testid="ground-deposits">${sites.join("")}</g>
<g>${names.join("")}</g>
<g data-testid="ground-pins">${mark.map((one) => one.pin).join("")}</g></svg>${spots}</div>`;
}

function legend(ground) {
  const swatch = (inner) => `<svg viewBox="0 0 22 14" aria-hidden="true" focusable="false">${inner}</svg>`;
  const view = viewOf(ground.frame);
  const lows = [...(covers(ground.frame.bands[0]?.rings ?? [], view) ? [] : [null]), ...ground.frame.bands.map((band) => band.lowM)];
  const sea = ground.frame.lakes.length || !covers([...indiaRings().flat(), ...boundary("neighbours.json").countries.flatMap((country) => rings(country.rings))], view);
  const heights = lows.map((low) => `<li>${swatch(`<rect class="mk-gm-${step(low)} mk-gm-b" x="1" y="1" width="20" height="12"/>`)}${height({ lowM: low, highM: BREAKS[step(low) - 1] ?? null })}</li>`);
  const kinds = [...new Set(ground.deposits.map((site) => site.classIndex))].sort().map((index) => `<li>${swatch(`<path class="mk-gm-m" d="${symbol(index, 11, 7, 5)}" fill="var(--mk-m${index + 1})"/>`)}${ground.classes[index].label}, a deposit on record</li>`);
  const marks = [
    `<li>${swatch(`<path class="mk-gm-d mk-gm-key" d="M1 1H21V13H1Z"/>`)}A district named here; the cross is its middle</li>`,
    `<li>${swatch(`<path class="mk-gm-r" d="M1 7H21"/>`)}${ground.radiusKm} km from that middle</li>`,
    `<li>${swatch(`<path class="mk-gm-riv" stroke-width="1.9" d="M1 7H21"/>`)}Large river</li>`,
    ...(ground.named ?? []).map((river) => `<li>${swatch(`<path class="mk-gm-riv mk-gm-nr" d="M1 7H21"/>`)}${river.name}, a river the sources name</li>`),
    ...(sea ? [`<li>${swatch(`<rect class="mk-gm-sea mk-gm-b" x="1" y="1" width="20" height="12"/>`)}Sea, large lake or reservoir</li>`] : []),
    ...(ground.salt ? [`<li>${swatch(`<rect class="mk-gm-s mk-gm-b" x="1" y="1" width="20" height="12"/><circle cx="6" cy="5" r="0.8"/><circle cx="11" cy="9" r="0.8"/><circle cx="16" cy="5" r="0.8"/>`)}Salt flat</li>`] : []),
  ];
  return `<ul class="mk-gm-legend">${[...heights, ...marks, ...kinds].join("")}</ul>`;
}

function readings({ readings: values }) {
  const said = { annual_precipitation: ["Rain in a year", (v) => `${figures(v, 0)} mm`], clay: ["Clay in the topsoil", (v) => `${figures(v)} %`], phh2o: ["pH of the topsoil", (v) => figures(v, 2)], landcover_tree_cover: ["Under trees", (v) => `${figures(v * 100)} %`], landcover_cropland: ["Under crops", (v) => `${figures(v * 100)} %`] };
  return values.map((one) => [said[one.variable][0], `${said[one.variable][1](one.value)}, the whole district`]);
}

function districts(block, ground, held) {
  const source = (id) => {
    const found = ground.sources.find((one) => one.id === id);
    const title = escape([found.title, found.year].filter(Boolean).join(", "));
    return found.url ? `<a href="${escape(found.url)}" rel="noopener" target="_blank">${title}</a>` : title;
  };
  const many = held.length > 1;
  const items = held.map((one, at) => {
    const near = ground.deposits.map((site) => ({ ...site, km: kilometres([one.longitude, one.latitude], [site.longitude, site.latitude]) })).filter((site) => site.km <= ground.radiusKm).sort((a, b) => a.km - b.km);
    const counted = near.length ? `${near.length}: ${near.map((site) => `${escape(site.name)} (${escape(site.commodities.split(", ").map(metal).join(", "))}, ${figures(site.km)} km)`).join("; ")}` : "None recorded";
    const rows = [
      ["Height", height(one.ground.elevation)],
      ["Nearest large river", `${figures(one.ground.river.distanceKm)} km`],
      ["Nearest large lake or reservoir", `${figures(one.ground.lake.distanceKm)} km`],
      [`Mineral deposits within ${ground.radiusKm} km`, counted],
      ...one.materials.map((match) => [match.material, `${match.count} recorded ${listed(match.commodities.map(metal))} ${match.count === 1 ? "deposit" : "deposits"} within ${ground.radiusKm} km, the nearest ${figures(match.nearestKm)} km away`]),
      ...(block.readings ? readings(one.ground) : []),
    ];
    const places = one.places.map((place) => `<li><b>${escape(place.name)}</b>, ${block.said?.[place.name] ?? place.roles.map((role) => ROLES[role]).join("; ")}. <span class="mk-gm-by">Placed by ${source(place.sourceId)}</span></li>`).join("");
    const name = `${one.district} district<span class="mk-note">${one.state}</span>`;
    const head = many ? `<input type="radio" name="${block.id}" id="${block.id}-${at + 1}" value="${at + 1}"${at ? "" : " checked"}><label for="${block.id}-${at + 1}">${name}</label>` : `<h4>${name}</h4>`;
    return `<li>${head}<div class="mk-gm-body"><ul>${places}</ul><dl>${rows.map(([term, is]) => `<div><dt>${term}</dt><dd>${is}</dd></div>`).join("")}</dl></div></li>`;
  });
  const list = `<ol class="mk-gm-list">${items.join("\n")}</ol>`;
  return many ? `<fieldset class="mk-gm-pick"><legend>Press a district, here or on the map</legend>${list}</fieldset>` : list;
}

function table(ground) {
  if (!ground.deposits.length) return "";
  const caption = ground.deposits.length === 1 ? "The deposit on record" : `All ${ground.deposits.length} deposits on record`;
  const rows = [...ground.deposits].sort((a, b) => a.nearestKm - b.nearestKm).map((site) => `<tr><td>${escape(site.name)}</td><td>${escape(site.commodities.split(", ").map(metal).join(", "))}</td><td>${escape(ground.classes[site.classIndex].label)}</td><td>${escape(site.status ?? "")}</td><td>${figures(site.nearestKm)}</td></tr>`).join("");
  return `<details class="fig-table"><summary>${caption}</summary><div class="fig-scroll" role="region" aria-label="${caption}" tabindex="0"><table><caption>${caption}</caption><thead><tr><th scope="col">Site</th><th scope="col">What is there</th><th scope="col">Class</th><th scope="col">Status</th><th scope="col">km from the nearest middle of a district</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
}

function credits(block, ground) {
  const link = (href, words) => `<a href="${escape(href)}" rel="noopener" target="_blank">${escape(words)}</a>`;
  const layers = ground.layers.map((layer) => `${link(layer.url, layer.title)}, ${escape(layer.publisher)}, ${/^\d/.test(layer.edition) ? `version ${escape(layer.edition)}` : escape(layer.edition)}, ${escape(layer.licence)}.${layer.citation ? ` ${escape(layer.citation)}` : ""}`);
  const sets = block.readings ? ground.datasets : [];
  const more = [...sets, ...(ground.named ?? []).flatMap((river) => river.datasets)].map((set) => `${link(set.landingUrl, set.title)}, ${escape(set.publisher)}, ${escape(set.licence)}. ${escape(set.attribution).replace(/\.$/, "")}. ${escape(set.citation)}`);
  return [...layers, ...more, `District and state lines: KalaVigyan’s boundaries, version ${boundary("district-shapes.json").version}; the outline of India as depicted by Survey of India; district lines are indicative.`, "Land beyond India: Natural Earth 1:10m, public domain."].map((one) => `<span class="mk-gm-cr">${one}</span>`).join(" ");
}

export function groundMap(block, file, figure) {
  const ground = JSON.parse(readFileSync(join(dirname(file), "ground.json"), "utf8"));
  ground.salt = Boolean(areas(rings(RANN_RINGS), viewOf(ground.frame)));
  const held = districtsOf(block, ground);
  const count = ground.places.length;
  const middle = held.length === 1 ? "the middle of the district" : `the middle of each of the ${held.length} districts`;
  const dek = `Relief in elevation bands, large rivers and lakes, and every mineral deposit on record within ${ground.radiusKm} km of ${middle} named below. The ${count} places are known here by the district only, not by points of their own.${ground.deposits.length ? "" : " No deposit is on record there."}`;
  const soils = ground.soilMaterials.length ? `<p class="mk-gm-soil">Clays and earths the craft works: ${escape(listed(ground.soilMaterials))}.</p>` : "";
  const html = figure({ ...block, dek }, `<div class="fig-body"><div class="mk-gm">${map(block, ground, held)}<div class="mk-gm-side">${districts(block, ground, held)}${soils}</div>${legend(ground)}</div>
${table(ground)}</div>`, credits(block, ground));
  return html.replace("<figure ", `<figure data-testid="why-here" data-places="${count}" `);
}
