import type { CSSProperties } from "react";

import type { StagePlayerSpec } from "@/lib/componentSpecsSciencePlayers";

const FILES = "/monographs/kutch-ajrakh/drawings";
const BAND_ENDS = [7.1, 14.3, 22.9, 28.6, 37.6, 46.7, 55.2, 68.1, 75.2, 85.2, 100];
const LIGHT_BANDS_FROM = 7;

export const STAR_LABEL = "kutch-ajrakh/process/cloth-after-each-stage";
export const VAT_LABEL = "shared/chemistry/indigo-vat-dip";
export const RIVER_LABEL = "kutch-ajrakh/geography/suran-earthquake-ajrakhpur-cards";
export const CLOTH_LABEL = "kutch-ajrakh/design/indigo-ground-specimen";

type Place = { x: number; y: number; phoneX: number; phoneY: number };

function placed({ x, y, phoneX, phoneY }: Place): CSSProperties {
  return { "--x": x, "--y": y, "--phone-x": phoneX, "--phone-y": phoneY } as CSSProperties;
}

export function StarDrawing({ stages }: { stages: StagePlayerSpec["stages"] }) {
  return (
    <div className="fig-stage bleed aj-star" data-drawing="star">
      <div className="fig-art">
        <picture>
          <source media="(max-width: 767px)" srcSet={`${FILES}/star-phone-760.webp`} />
          <img
            src={`${FILES}/star-desk-1440.webp`}
            srcSet={`${FILES}/star-desk-1440.webp 1440w, ${FILES}/star-desk-2560.webp 2560w`}
            sizes="100vw"
            width={2560}
            height={1600}
            alt="One eight-pointed star on a cloth, on a narrow screen its left half, read from the top downwards: each of eleven bands shows the cloth after one more stage, from bright white to deep blue, red and black."
            loading="lazy"
            decoding="async"
          />
        </picture>
        <ol className="aj-stages" aria-hidden="true">
          {stages.map((stage, index) => (
            <li
              key={stage.name}
              className={index >= LIGHT_BANDS_FROM ? "art-lab on-dark" : "art-lab"}
              style={{ top: `${index ? BAND_ENDS[index - 1] : 0}%`, height: `${BAND_ENDS[index] - (index ? BAND_ENDS[index - 1] : 0)}%` }}
            >
              <b>{index + 1}</b>
              <span>
                <i>{stage.name}</i>
                <small>{stage.after}</small>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function VatDrawing() {
  return (
    <div className="fig-stage bleed aj-vat" data-drawing="vat" aria-hidden="true">
      <div className="aj-hang">
        <div className="aj-rod" />
        <div className="aj-cloth" data-vat-cloth="">
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn in fixed widths for this place, nothing for next/image to optimise */}
          <img
            src={`${FILES}/vat-cloth-640.webp`}
            srcSet={`${FILES}/vat-cloth-640.webp 640w, ${FILES}/vat-cloth-1200.webp 1200w`}
            sizes="(min-width: 1200px) 42vw, 84vw"
            width={1200}
            height={1131}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        </div>
      </div>
      <div className="aj-liquor">
        <svg viewBox="0 0 1440 34" preserveAspectRatio="none">
          <path d="M0 18C90 6 170 27 280 17S470 8 590 19S800 27 930 15S1180 9 1290 20S1400 22 1440 16V34H0Z" />
        </svg>
        <p className="aj-note">
          Drawn for this page. <span>Pull the cloth down into the vat, or press the button.</span>
        </p>
      </div>
    </div>
  );
}

const PLACES: readonly (Place & { name: string; look?: string })[] = [
  { name: "Khavda", x: 30.6, y: 2.6, phoneX: 18.5, phoneY: 2.7 },
  { name: "The Rann", x: 50, y: 14, phoneX: 62, phoneY: 13, look: "on-salt" },
  { name: "Bhuj", x: 20.4, y: 60.6, phoneX: 2, phoneY: 51 },
  { name: "Ajrakhpur", x: 35.8, y: 61.4, phoneX: 28.5, phoneY: 55 },
  { name: "Dhamadka", x: 56, y: 52.4, phoneX: 73, phoneY: 49.5 },
  { name: "Suran, dry", x: 44.9, y: 46.8, phoneX: 57, phoneY: 36.5 },
  { name: "Dam at Tapar", x: 52.6, y: 57.6, phoneX: 64, phoneY: 52.5 },
  { name: "40 km", x: 37, y: 50.6, phoneX: 32, phoneY: 43.9, look: "on-line" },
  { name: "20 km to the epicentre", x: 67, y: 52.4, phoneX: 42, phoneY: 28.6, look: "on-line" },
  { name: "Map and depth, each to its own scale", x: 67, y: 66.4, phoneX: 5, phoneY: 92, look: "aj-scale" }
];

export function RiverDrawing() {
  return (
    <div className="fig-stage bleed aj-river" data-drawing="river">
      <div className="fig-art">
        <picture>
          <source media="(max-width: 1023px)" srcSet={`${FILES}/river-and-well-phone.svg`} />
          <img
            src={`${FILES}/river-and-well.svg`}
            width={1440}
            height={900}
            alt="Map of Kachchh above a cut through the ground, each to its own scale. The Suran, which once ran past Dhamadka, lies dry below the dam at Tapar. A dotted circle marks 20 km from Dhamadka, the distance to the epicentre of the earthquake. A line leads 40 km to Ajrakhpur, where a shaft goes down from the ground: water once rose at 200 feet, and a later borewell had to go to 450."
            loading="lazy"
            decoding="async"
          />
        </picture>
        {PLACES.map((place) => (
          <p key={place.name} className={place.look ? `art-lab ${place.look}` : "art-lab"} style={placed(place)} aria-hidden="true">
            {place.name}
          </p>
        ))}
        <p className="art-lab aj-depth aj-above" style={placed({ x: 10, y: 79.5, phoneX: 42, phoneY: 71.7 })} aria-hidden="true">
          <b>200 feet</b>
          <span>where water once rose</span>
        </p>
        <p className="art-lab aj-depth" style={placed({ x: 42.4, y: 97.8, phoneX: 42, phoneY: 88.4 })} aria-hidden="true">
          <b>450 feet</b>
          <span>where a later borewell had to go</span>
        </p>
      </div>
    </div>
  );
}

export function ClothDrawing() {
  return (
    <div className="wrap" data-drawing="cloth">
      <figure className="kv-fig aj-whole" data-cloth="">
        <div className="fig-stage">
          <div className="aj-window" data-cloth-window="" role="group" aria-label="The whole cloth. When you have gone in, drag it or use the arrow keys">
            {/* eslint-disable-next-line @next/next/no-img-element -- drawn in fixed widths for this place, nothing for next/image to optimise */}
            <img
              src={`${FILES}/whole-cloth-1440.webp`}
              srcSet={`${FILES}/whole-cloth-760.webp 760w, ${FILES}/whole-cloth-1440.webp 1440w, ${FILES}/whole-cloth-2560.webp 2560w`}
              sizes="(min-width: 1200px) 74vw, 100vw"
              width={2560}
              height={1980}
              alt="The whole ajrakh that two people hold up in the photograph: a field of small rounds on indigo, framed by border inside border in rose, black and blue."
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </div>
          <button className="btn aj-go" type="button" data-cloth-go="" data-back="See the whole cloth" hidden>
            Go into the cloth
          </button>
        </div>
        <figcaption className="fig-foot">
          <p className="fig-cap">The cloth held up in the photograph at the head of this page, straightened along its own edges.</p>
          <p className="credit">
            Photo:{" "}
            <a href="https://commons.wikimedia.org/wiki/File:Ajrak_Craft.jpeg" rel="noopener" target="_blank">
              Visdaviva, CC BY-SA 3.0, via Wikimedia Commons
            </a>
            , straightened along the edges of the cloth, cropped
          </p>
        </figcaption>
      </figure>
    </div>
  );
}
