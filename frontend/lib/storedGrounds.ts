import type { IndiaPlace, IndiaZoom } from "@/components/map/place-context/useIndiaZoom";
import { frameView, type Box } from "@/lib/groundFrame";
import { indiaZoom } from "@/lib/indiaZoom";

export type StoredGround = { frame: Box; places: readonly IndiaPlace[] };

const STORED: Readonly<Record<string, StoredGround>> = {
  "Kutch-Ajrakh": {
    frame: { west: 68.585, south: 22.752, east: 72.771, north: 26.556 },
    places: [
      { name: "Kachchh district", at: [69.843, 23.464], state: "Gujarat", district: true },
      { name: "Barmer district", at: [71.513, 25.844], state: "Rajasthan", district: true }
    ]
  }
};

export function storedGround(slug: string): StoredGround | null {
  return Object.hasOwn(STORED, slug) ? STORED[slug] : null;
}

export function storedViewBox({ frame }: StoredGround): string {
  const view = frameView(frame);
  return `0 0 ${view.width} ${view.height.toFixed(1)}`;
}

export function storedZoom({ frame, places }: StoredGround): IndiaZoom | null {
  return indiaZoom(frame, frameView(frame), places);
}
