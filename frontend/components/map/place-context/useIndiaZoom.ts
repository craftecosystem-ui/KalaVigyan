"use client";

import { useEffect, type RefObject } from "react";

export type IndiaPlace = { name: string; at: readonly [number, number]; state: string; district?: boolean };
type Geo = readonly [number, number, number, number, number, number, number, number];
export type IndiaZoom = { geo: Geo; place: readonly IndiaPlace[]; homeName: string; loose: true };
export type StateZoom = { geo: Geo; states: readonly string[]; least: number; loose: true };

type KitMap = { attach: (stage: Element, options: IndiaZoom | StateZoom) => Promise<unknown> };

declare global {
  interface Window {
    KVMap?: KitMap;
  }
}

const SCRIPT = "/monographs/kit/map.js";
const NEAR = "1200px 0px";

let asked: Promise<KitMap> | null = null;

function kitMap(): Promise<KitMap> {
  if (window.KVMap) return Promise.resolve(window.KVMap);
  asked ??= new Promise<KitMap>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => (window.KVMap ? resolve(window.KVMap) : reject(new Error("the map script holds no map")));
    script.onerror = () => {
      asked = null;
      script.remove();
      reject(new Error("the map script did not load"));
    };
    document.head.append(script);
  });
  return asked;
}

export function zoomWhenNear(map: Element, zoom: IndiaZoom | StateZoom, margin = NEAR): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      kitMap()
        .then((kit) => (map.isConnected ? kit.attach(map, zoom) : null))
        .catch((cause: unknown) => console.error("The map of India did not load", cause));
    },
    { rootMargin: margin }
  );
  near.observe(map);
  return () => near.disconnect();
}

export function useIndiaZoom(target: RefObject<SVGSVGElement | null>, zoom: IndiaZoom | null): void {
  useEffect(() => (target.current && zoom ? zoomWhenNear(target.current, zoom) : undefined), [target, zoom]);
}
