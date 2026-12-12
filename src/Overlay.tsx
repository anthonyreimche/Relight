// The lights on the photo, while a Relight panel shows and the lights are
// being placed (store.ts: from choosing or adding one until Done or Escape).
// Each light is core's dot at its ground position, showing its colour, placed through the canvas's
// own source-UV mapping, so it stays on the same spot of the photo through
// zoom, pan, crop, straighten and flip. A drag writes the light live and
// commits once on release. The chosen light also shows its falloff, dashed:
// the distance its light halves over on a flat surface.
//
// The photo's lights are drawn in the develop-canvas-overlay slot: only the
// handles take the pointer, and the rest of the canvas pans and zooms as
// always. A mask's lights are placed while the Masking panel edits the mask,
// and its tool holds the canvas with an overlay stacked above that slot, so
// they are drawn by a canvas tool of Relight's own, taken while they're placed.

import type { KeyboardEvent, PointerEvent } from "react";
import { falloffRadius } from "./model";
import { REMOVE_KEYS, editing, removeLight, setLight } from "./edit";
import { longEdgeToHeightFraction, readMapping, type Point } from "./mapping";
import { React, api } from "./rt";
import type { CanvasTool } from "./safelight";
import { store } from "./store";
import { lightCss } from "./styles";

interface Drag {
  index: number;
  pointerId: number;
  /** Pointer less handle centre at the press, so the handle doesn't jump. */
  grab: Point;
  moved: boolean;
}

const MASK_LIGHTS: CanvasTool = {
  overlay: LightHandles,
  zoomable: true,
  onEscape: () => store().getState().place(false),
};

export function RelightOverlay() {
  const overlay = api.develop.useDevelopOverlay();
  const mapping = readMapping(overlay);
  const shown = store()((s) => s.placing && s.panels > 0);
  const inMask = store()((s) => s.scope !== null);
  // The Colour field's eyedropper takes the canvas while it is armed.
  const picking = api.develop.usePickDragHeld();
  const onTool = shown && inMask && !picking;
  const held = api.develop.useCanvasToolHeld();
  const took = React.useRef(false);

  // A new light lands a third of the way into the view from its top left, where a key light usually stands.
  React.useEffect(() => {
    const m = mapping;
    if (!m) return;
    const at = m.toImage(m.rect.x + m.rect.w / 3, m.rect.y + m.rect.h / 3);
    store().getState().setSpawn({ u: at.x, v: at.y });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overlay.nonce, mapping?.rect.x, mapping?.rect.y, mapping?.rect.w, mapping?.rect.h]);

  // Escape is held only while the lights are on the photo and the eyedropper
  // isn't armed, so it reaches whatever is under this (an on-image tool, the
  // pick tool) the rest of the time.
  const holdsEscape = shown && !picking;
  React.useEffect(() => (holdsEscape ? api.ui.onEscape(() => store().getState().place(false)) : undefined), [holdsEscape]);

  React.useEffect(() => {
    if (!onTool) return;
    api.develop.setCanvasTool(MASK_LIGHTS);
    return () => api.develop.setCanvasTool(null);
  }, [onTool]);

  // Another tool took the canvas: the mask's lights leave the photo.
  React.useEffect(() => {
    if (!onTool) {
      took.current = false;
      return;
    }
    if (held) took.current = true;
    else if (took.current) {
      took.current = false;
      store().getState().place(false);
    }
  }, [onTool, held]);

  return onTool ? null : <LightHandles />;
}

function LightHandles() {
  const overlay = api.develop.useDevelopOverlay();
  const t = api.i18n.useT();
  const mapping = readMapping(overlay);
  // Read for the redraw: the lights come from the scope being edited.
  api.stores.useDevelopStore((s) => s.paramBag);
  api.stores.useDevelopStore((s) => s.params.masks);
  store()((s) => s.scope);
  const photoId = api.stores.useDevelopStore((s) => s.photoId);
  const shown = store()((s) => s.placing && s.panels > 0);
  const selected = store()((s) => s.selected);
  const root = React.useRef<HTMLDivElement | null>(null);
  const drag = React.useRef<Drag | null>(null);
  React.useEffect(() => {
    drag.current = null;
  }, [photoId]);

  const target = editing();
  const lights = target.read().lights;
  if (!mapping || !shown || !photoId || lights.length === 0) return null;
  const m = mapping;

  const pointer = (e: PointerEvent<SVGElement>): Point | null =>
    root.current ? api.develop.framePoint(root.current, e.clientX, e.clientY) : null;

  const onDown = (i: number) => (e: PointerEvent<SVGElement>) => {
    if (e.button !== 0) return;
    const at = pointer(e);
    if (!at) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus();
    store().getState().select(i);
    const centre = m.toScreen(lights[i].u, lights[i].v);
    drag.current = { index: i, pointerId: e.pointerId, grab: { x: at.x - centre.x, y: at.y - centre.y }, moved: false };
  };

  const onMove = (e: PointerEvent<SVGElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const at = pointer(e);
    if (!at) return;
    const uv = m.toImage(at.x - d.grab.x, at.y - d.grab.y);
    d.moved = true;
    setLight(target, d.index, { u: uv.x, v: uv.y });
  };

  const onUp = (e: PointerEvent<SVGElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (d.moved) target.commit("move light", `Light ${d.index + 1}`);
  };

  const onKey = (i: number) => (e: KeyboardEvent<SVGElement>) => {
    if (!REMOVE_KEYS.includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    removeLight(target, i);
    store().getState().select(-1);
  };

  const chosen = selected >= 0 && selected < lights.length ? lights[selected] : null;
  const { HandleDot, HandleRing } = api.develop;

  return (
    <div ref={root} style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {chosen ? (
          <HandleRing
            data-relight-ring=""
            at={m.toScreen(chosen.u, chosen.v)}
            radius={m.radiusToScreen(longEdgeToHeightFraction(falloffRadius(chosen.falloff), m.imageAspect))}
            dashed
          />
        ) : null}
        {lights.map((l, i) => {
          const dot = (
            <HandleDot
              key={i}
              data-relight-light={i}
              data-own-keys={REMOVE_KEYS.join(" ")}
              at={m.toScreen(l.u, l.v)}
              swatch={lightCss(l)}
              selected={i === selected}
              label={t("Light {n}", { n: i + 1 })}
              title={t("Light {n}: drag to move, Delete to remove", { n: i + 1 })}
              onPointerDown={onDown(i)}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onKeyDown={onKey(i)}
            />
          );
          return l.intensity > 0 ? (
            dot
          ) : (
            <g key={i} data-relight-dim="" opacity={0.5}>
              {dot}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
