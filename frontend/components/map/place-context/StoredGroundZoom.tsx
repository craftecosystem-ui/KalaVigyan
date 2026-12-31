"use client";

import { useEffect } from "react";

import { zoomWhenNear, type IndiaZoom } from "@/components/map/place-context/useIndiaZoom";
import { whenShellComplete } from "@/components/monograph/kitGate";

const DRAWING = '#kv-main svg[data-testid="ground-map"]';

export function StoredGroundZoom({ zoom, viewBox }: { zoom: IndiaZoom | null; viewBox: string }) {
  useEffect(() => {
    let left = () => {};
    const waited = whenShellComplete(
      () => {
        const map = document.querySelector(DRAWING);
        if (zoom && map?.getAttribute("viewBox") === viewBox) left = zoomWhenNear(map, zoom);
      },
      window,
      document
    );
    return () => {
      waited();
      left();
    };
  }, [zoom, viewBox]);
  return null;
}
