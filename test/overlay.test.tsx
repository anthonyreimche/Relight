// The lights on the canvas: drawn through the canvas mapping while a panel
// shows, dragged live with one undo step, removed with Delete.

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate, deactivate } from "../src/index";
import { DEFAULT_PARAMS, NEW_LIGHT, falloffRadius, type Light } from "../src/model";
import { RelightOverlay } from "../src/Overlay";
import { deriveAll, readParams } from "../src/params";
import { React } from "../src/rt";
import { store } from "../src/store";
import { lightCss } from "../src/styles";
import { fakeApi } from "./support/fake-api";

const light = (over: Partial<Light> = {}): Light => ({ u: 0.25, v: 0.5, ...NEW_LIGHT, ...over });
const RECT = { x: 100, y: 50, w: 600, h: 400 };

function setup(lights: Light[] = [light()]) {
  const rig = fakeApi(deriveAll({ ...DEFAULT_PARAMS, lights }));
  activate(rig.api);
  act(() => rig.setImageRect(RECT));
  act(() => store().getState().panelShown(true));
  act(() => store().getState().place(true));
  const view = render(<RelightOverlay />);
  const handle = (i: number) => {
    const el = view.container.querySelector<SVGElement>(`[data-relight-light="${i}"]`);
    if (!el) throw new Error(`no handle ${i}`);
    return el;
  };
  return { rig, view, handle, params: () => readParams(rig.params()) };
}

afterEach(() => {
  cleanup();
  deactivate();
});

// jsdom has no pointer capture.
const captured = new Set<number>();
Object.assign(Element.prototype, {
  setPointerCapture: (id: number) => void captured.add(id),
  releasePointerCapture: (id: number) => void captured.delete(id),
  hasPointerCapture: (id: number) => captured.has(id),
});

// jsdom lays nothing out: the overlay root sits at the origin, unzoomed.
const press = (el: Element, x: number, y: number, type: "pointerDown" | "pointerMove" | "pointerUp") =>
  fireEvent[type](el, { clientX: x, clientY: y, pointerId: 1, button: 0 });

describe("RelightOverlay", () => {
  it("leaves the canvas tool alone while it places the photo's lights", () => {
    const { rig, handle } = setup();
    expect(handle(0)).toBeTruthy();
    expect(rig.canvasTool()).toBeNull();
  });

  it("draws each light at its place on the photo", () => {
    const { handle } = setup([light(), light({ u: 0.75, v: 0.25 })]);
    expect(handle(0).getAttribute("cx")).toBe(`${100 + 0.25 * 600}`);
    expect(handle(0).getAttribute("cy")).toBe(`${50 + 0.5 * 400}`);
    expect(handle(1).getAttribute("cx")).toBe(`${100 + 0.75 * 600}`);
  });

  it("draws each light as core's dot showing its colour, the chosen one at full strength", () => {
    const warm = light({ hue: 30, saturation: 60 });
    const { handle } = setup([warm, light({ u: 0.75 })]);
    act(() => store().getState().select(1));
    expect(handle(0).getAttribute("data-handle")).toBe("dot");
    expect(handle(0).getAttribute("data-swatch")).toBe(lightCss(warm));
    expect(handle(0).getAttribute("data-cursor")).toBe("crop-move");
    expect(handle(0).getAttribute("aria-label")).toBe("Light 1");
    expect(handle(0).querySelector("title")?.textContent).toBe("Light 1: drag to move, Delete to remove");
    expect(handle(0).getAttribute("data-selected")).toBe("false");
    expect(handle(1).getAttribute("data-selected")).toBe("true");
  });

  it("dims a light that gives none", () => {
    const { handle } = setup([light(), light({ intensity: 0 })]);
    expect(handle(0).closest("[data-relight-dim]")).toBeNull();
    expect(handle(1).closest("[data-relight-dim]")?.getAttribute("opacity")).toBe("0.5");
  });

  it("draws no colour of its own but the lights'", () => {
    const { view } = setup();
    act(() => store().getState().select(0));
    const html = view.container.innerHTML.replaceAll(lightCss(light()), "");
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|var\(--color-accent/i);
  });

  it("draws nothing while no panel shows or before the canvas lays out", () => {
    const { view } = setup();
    act(() => store().getState().panelShown(false));
    expect(view.container.querySelector("[data-relight-light]")).toBeNull();
  });

  it("draws nothing until the lights are being placed", () => {
    const { view } = setup();
    act(() => store().getState().place(false));
    expect(view.container.querySelector("[data-relight-light]")).toBeNull();
    act(() => store().getState().select(0));
    expect(view.container.querySelector("[data-relight-light]")).not.toBeNull();
  });

  it("leaves on Escape: the handles and the ring go, no light stays chosen, and the key is given back", () => {
    const { rig, view } = setup();
    act(() => store().getState().select(0));
    expect(view.container.querySelector("[data-relight-ring]")).not.toBeNull();
    let taken = false;
    act(() => {
      taken = rig.escape();
    });
    expect(taken).toBe(true);
    expect(view.container.querySelector("[data-relight-light]")).toBeNull();
    expect(view.container.querySelector("[data-relight-ring]")).toBeNull();
    expect(store().getState()).toMatchObject({ placing: false, selected: -1 });
    expect(rig.escape()).toBe(false);
  });

  it("doesn't take Escape while no panel shows", () => {
    const { rig } = setup();
    act(() => store().getState().panelShown(false));
    expect(rig.escape()).toBe(false);
  });

  it("places a new light's spawn a third into the view", () => {
    setup();
    const spawn = store().getState().spawn;
    expect(spawn?.u).toBeCloseTo(1 / 3, 12);
    expect(spawn?.v).toBeCloseTo(1 / 3, 12);
  });

  it("moves a light with the pointer, without a jump at the press, and commits once", () => {
    const { rig, handle, params } = setup();
    const x0 = 100 + 0.25 * 600;
    const y0 = 50 + 0.5 * 400;
    press(handle(0), x0 + 3, y0 - 2, "pointerDown");
    expect(store().getState().selected).toBe(0);
    press(handle(0), x0 + 3 + 60, y0 - 2 + 40, "pointerMove");
    expect(params().lights[0].u).toBeCloseTo(0.25 + 60 / 600, 10);
    expect(params().lights[0].v).toBeCloseTo(0.5 + 40 / 400, 10);
    expect(rig.commits).toEqual([]);
    press(handle(0), x0 + 63, y0 + 38, "pointerUp");
    expect(rig.commits).toEqual(["Relight move light"]);
    expect(rig.details).toEqual(["Light 1"]);
  });

  it("moves a light by the pointer in layout px under Interface scale, as core's framePoint gives it", () => {
    const { rig, handle, params } = setup();
    rig.setFrameZoom(2);
    const x0 = 2 * (100 + 0.25 * 600);
    const y0 = 2 * (50 + 0.5 * 400);
    press(handle(0), x0, y0, "pointerDown");
    press(handle(0), x0 + 120, y0 + 80, "pointerMove");
    expect(params().lights[0].u).toBeCloseTo(0.25 + 60 / 600, 10);
    expect(params().lights[0].v).toBeCloseTo(0.5 + 40 / 400, 10);
  });

  it("keeps a light dragged far off the photo within reach", () => {
    const { handle, params } = setup();
    press(handle(0), 250, 250, "pointerDown");
    press(handle(0), -5000, 9000, "pointerMove");
    expect(params().lights[0]).toMatchObject({ u: -0.5, v: 1.5 });
  });

  it("lets a press through to the photo while its Colour eyedropper holds the pick-drag tool", () => {
    const { rig, handle, params } = setup();
    expect(handle(0).getAttribute("pointer-events")).toBe("all");
    act(() => rig.setPickDragHeld(true));
    expect(handle(0).getAttribute("pointer-events")).toBe("none");
    press(handle(0), 250, 250, "pointerDown");
    press(handle(0), 310, 290, "pointerMove");
    expect(store().getState().selected).toBe(-1);
    expect(params().lights[0]).toMatchObject({ u: 0.25, v: 0.5 });
    act(() => rig.setPickDragHeld(false));
    expect(handle(0).getAttribute("pointer-events")).toBe("all");
  });

  it("lets Escape close only the Colour eyedropper while it is armed, keeping the lights and the chosen one", () => {
    const { rig, view } = setup();
    act(() => store().getState().select(0));
    act(() => rig.setPickDragHeld(true));
    act(() => void rig.escape());
    expect(store().getState()).toMatchObject({ placing: true, selected: 0 });
    expect(view.container.querySelector("[data-relight-light]")).not.toBeNull();
    let taken = false;
    act(() => {
      taken = rig.escape();
    });
    expect(taken).toBe(true);
    expect(store().getState()).toMatchObject({ placing: false, selected: -1 });
  });

  it("a click without a move is no undo step", () => {
    const { rig, handle } = setup();
    press(handle(0), 250, 250, "pointerDown");
    press(handle(0), 250, 250, "pointerUp");
    expect(rig.commits).toEqual([]);
  });

  it("rings the chosen light's falloff with core's dashed ring, a mark the pointer passes through", () => {
    const { view } = setup([light({ falloff: 80 })]);
    act(() => store().getState().select(0));
    const ring = view.container.querySelector("[data-relight-ring]");
    // Long edges to the host's UV radius (a fraction of the height) at aspect 1.5, then to pixels.
    expect(Number(ring?.getAttribute("r"))).toBeCloseTo(falloffRadius(80) * 1.5 * 400, 9);
    expect([ring?.getAttribute("cx"), ring?.getAttribute("cy")]).toEqual([`${100 + 0.25 * 600}`, `${50 + 0.5 * 400}`]);
    expect(ring?.getAttribute("data-handle")).toBe("ring");
    expect(ring?.getAttribute("data-dashed")).toBe("true");
    expect(ring?.getAttribute("pointer-events")).toBe("none");
  });

  it("focuses a light on its press, so Delete reaches it", () => {
    const { handle } = setup();
    press(handle(0), 250, 250, "pointerDown");
    expect(document.activeElement).toBe(handle(0));
  });

  it("removes the focused light with Delete", () => {
    const { rig, handle, params } = setup([light(), light({ u: 0.9 })]);
    expect(handle(0).getAttribute("data-own-keys")?.split(" ")).toEqual(["Delete", "Backspace"]);
    fireEvent.keyDown(handle(0), { key: "Delete" });
    expect(params().lights.map((l) => l.u)).toEqual([0.9]);
    expect(rig.commits).toEqual(["Relight remove light"]);
    expect(rig.details).toEqual(["Light 1"]);
  });
});
