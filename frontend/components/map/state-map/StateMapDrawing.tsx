"use client";

import { memo, useEffect, useRef } from "react";

import { zoomWhenNear, type StateZoom } from "@/components/map/place-context/useIndiaZoom";

const CLOSE = "240px 0px";

export const StateMapDrawing = memo(function StateMapDrawing({ zoom, viewBox, title }: { zoom: StateZoom; viewBox: string; title: string }) {
  const drawing = useRef<SVGSVGElement>(null);
  useEffect(() => (drawing.current ? zoomWhenNear(drawing.current, zoom, CLOSE) : undefined), [zoom]);
  return <svg ref={drawing} viewBox={viewBox} role="img" aria-label={title} />;
});
