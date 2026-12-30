import type * as ThreeDmolModule from "3dmol";

type ThreeDmol = typeof ThreeDmolModule;
type GLViewer = ThreeDmolModule.GLViewer;

export type MoleculeScene = {
  turn: (degrees: number, milliseconds: number) => void;
  tilt: (degrees: number, milliseconds: number) => void;
  zoom: (factor: number, milliseconds: number) => void;
  spin: (on: boolean) => void;
  dispose: () => void;
};
export type MoleculeViewer = { show: (element: HTMLElement, sdf: string) => MoleculeScene | null };
export type SceneViewer = Pick<GLViewer, "rotate" | "zoom" | "spin" | "getCanvas" | "clear" | "destroy">;
export type DrawnViewer = Pick<GLViewer, "resize" | "getRenderer">;
export type HeldListener = { target: EventTarget; type: string; listener: EventListenerOrEventListenerObject; options: boolean | EventListenerOptions | undefined };
type Adding = EventTarget["addEventListener"];

export const MOLECULE_STYLE = { stick: { radius: 0.14 }, sphere: { scale: 0.24 } } as const;
export const VIEWER_SPEC = { backgroundAlpha: 0, antialias: true, autoDestroy: false } as const;
export const TURN_AXIS = "y";
export const TILT_AXIS = "x";
export const TURN_DEGREES_PER_SECOND = 15;
export const SPIN_STEPS_PER_SECOND = 40;
export const SPIN_SPEED = TURN_DEGREES_PER_SECOND / SPIN_STEPS_PER_SECOND;

let loading: Promise<MoleculeViewer> | null = null;
let lastTurn: Promise<void> = Promise.resolve();

function nextTask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export function inTurn<T>(draw: () => T, rest: () => Promise<void> = nextTask): Promise<T> {
  const drawn = lastTurn.then(rest).then(draw);
  lastTurn = drawn.then(
    () => undefined,
    () => undefined
  );
  return drawn;
}

export function withoutDrawing(viewer: Pick<DrawnViewer, "getRenderer">, change: () => void): void {
  const renderer: { render?: unknown } = viewer.getRenderer();
  const own = Object.getOwnPropertyDescriptor(renderer, "render");
  Object.defineProperty(renderer, "render", { value: () => undefined, configurable: true, writable: true });
  try {
    change();
  } finally {
    if (own) Object.defineProperty(renderer, "render", own);
    else delete renderer.render;
  }
}

function drawnSize(element: HTMLElement): string {
  return `${element.offsetWidth}x${element.offsetHeight}@${window.devicePixelRatio}`;
}

export function resizesOnlyWhenChanged(viewer: DrawnViewer, element: HTMLElement, size: (element: HTMLElement) => string = drawnSize): void {
  const resize = viewer.resize.bind(viewer);
  let drawn = size(element);
  viewer.resize = () => {
    const now = size(element);
    if (now === drawn && !viewer.getRenderer().isLost()) return viewer as GLViewer;
    drawn = now;
    return resize();
  };
}

function contextOf(canvas: HTMLCanvasElement): WebGLRenderingContext | WebGL2RenderingContext | null {
  return canvas.getContext("webgl2") ?? canvas.getContext("webgl");
}

function release(canvas: HTMLCanvasElement): void {
  contextOf(canvas)?.getExtension("WEBGL_lose_context")?.loseContext();
}

export function webglAvailable(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    if (!contextOf(canvas)) return false;
    release(canvas);
    return true;
  } catch (cause) {
    console.warn(cause);
    return false;
  }
}

export function heldListeners<T>(targets: readonly EventTarget[], make: () => T): { made: T; held: HeldListener[] } {
  const held: HeldListener[] = [];
  const own = targets.map((target) => Object.getOwnPropertyDescriptor(target, "addEventListener"));
  for (const target of targets) {
    const adding: Adding = target.addEventListener;
    const watching: Adding = (type, listener, options) => {
      if (listener) held.push({ target, type, listener, options: typeof options === "object" ? { capture: options.capture } : options });
      adding.call(target, type, listener, options);
    };
    Object.defineProperty(target, "addEventListener", { value: watching, configurable: true, writable: true });
  }
  try {
    return { made: make(), held };
  } finally {
    targets.forEach((target, at) => {
      const kept = own[at];
      if (kept) Object.defineProperty(target, "addEventListener", kept);
      else delete (target as { addEventListener?: Adding }).addEventListener;
    });
  }
}

export function releaseListeners(held: readonly HeldListener[]): void {
  for (const { target, type, listener, options } of held) target.removeEventListener(type, listener, options);
}

export function moleculeScene(viewer: SceneViewer, element: HTMLElement, held: readonly HeldListener[] = []): MoleculeScene {
  return {
    turn(degrees, milliseconds) {
      viewer.rotate(degrees, TURN_AXIS, milliseconds);
    },
    tilt(degrees, milliseconds) {
      viewer.rotate(degrees, TILT_AXIS, milliseconds);
    },
    zoom(factor, milliseconds) {
      viewer.zoom(factor, milliseconds);
    },
    spin(on) {
      viewer.spin(on ? TURN_AXIS : false, SPIN_SPEED);
    },
    dispose() {
      viewer.spin(false);
      const canvas = viewer.getCanvas();
      viewer.clear();
      viewer.destroy();
      release(canvas);
      releaseListeners(held);
      element.replaceChildren();
    }
  };
}

function created(api: ThreeDmol, element: HTMLElement): { viewer: GLViewer; held: HeldListener[] } | null {
  try {
    const { made, held } = heldListeners([document.body, window], () => api.createViewer(element, { ...VIEWER_SPEC }));
    if (made) return { viewer: made, held };
    releaseListeners(held);
    return null;
  } catch (cause) {
    console.warn(cause);
    return null;
  }
}

function viewerOf(module: ThreeDmol & { default?: ThreeDmol }): MoleculeViewer {
  const api = typeof module.createViewer === "function" ? module : module.default;
  if (!api || typeof api.createViewer !== "function") throw new Error("3Dmol.js loaded without createViewer");
  return {
    show(element, sdf) {
      const found = created(api, element);
      if (!found) return null;
      const { viewer, held } = found;
      viewer.addModel(sdf, "sdf");
      viewer.setStyle({}, { stick: { ...MOLECULE_STYLE.stick }, sphere: { ...MOLECULE_STYLE.sphere } });
      withoutDrawing(viewer, () => viewer.zoomTo());
      viewer.render();
      resizesOnlyWhenChanged(viewer, element);
      return moleculeScene(viewer, element, held);
    }
  };
}

export function loadMoleculeViewer(): Promise<MoleculeViewer> {
  loading ??= import("3dmol").then(viewerOf).catch((cause: unknown) => {
    loading = null;
    throw cause;
  });
  return loading;
}
