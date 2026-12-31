import { StateMapDrawing } from "@/components/map/state-map/StateMapDrawing";
import { stateMapView } from "@/lib/stateMap";

export function StateMap({ craft, states }: { craft: string; states: readonly string[] }) {
  const view = stateMapView(craft, states);
  if (!view) return null;
  return (
    <figure className="kv-state-map" data-testid="state-map">
      <StateMapDrawing zoom={view.zoom} viewBox={view.viewBox} title={view.title} />
      <figcaption className="mt-3 font-ui text-label text-ink-2">{view.caption}</figcaption>
    </figure>
  );
}
