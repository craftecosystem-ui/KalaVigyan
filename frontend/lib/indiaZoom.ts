import type { IndiaPlace, IndiaZoom } from "@/components/map/place-context/useIndiaZoom";
import type { Box, FrameView } from "@/lib/groundFrame";

const HOME_NAME = "The ground around";

export function indiaZoom(frame: Box, view: FrameView, places: readonly IndiaPlace[]): IndiaZoom | null {
  if (!places.length) return null;
  return { geo: [frame.west, frame.north, 0, 0, frame.east, frame.south, view.width, view.height], place: places, homeName: HOME_NAME, loose: true };
}
