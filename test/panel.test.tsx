// The panel: surface sliders, the preview, the light list and the chosen
// light's sliders, each writing the photo's bag live and committing once.

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate, deactivate } from "../src/index";
import { DEFAULT_PARAMS, MAX_LIGHTS, NEW_LIGHT, lightDisplayRgb, type Light } from "../src/model";
import { RelightPanel, resetRelight } from "../src/Panel";
import { deriveAll, key, readParams } from "../src/params";
import { React } from "../src/rt";
import { store } from "../src/store";
import { cls } from "../src/styles";
import { fakeApi } from "./support/fake-api";

const light = (over: Partial<Light> = {}): Light => ({ u: 0.4, v: 0.3, ...NEW_LIGHT, ...over });

function setup(bag: Record<string, unknown> = {}) {
  const rig = fakeApi(bag);
  activate(rig.api);
  const view = render(<RelightPanel />);
  const slider = (label: string) => {
    const s = rig.sliders(view.container).find((p) => p.label === label);
    if (!s) throw new Error(`no ${label} slider`);
    return s;
  };
  return { rig, view, slider, params: () => readParams(rig.params()) };
}

/** The Hue and Saturation tracks as the panel drew them before they came from api.ui.gradients. */
const legacyCss = (hue: number, saturation: number) => {
  const [r, g, b] = lightDisplayRgb(hue, saturation).map((v) => Math.round(255 * v));
  return `rgb(${r}, ${g}, ${b})`;
};
const LEGACY_HUE_TRACK = `linear-gradient(to right, ${[0, 60, 120, 180, 240, 300, 360].map((hue) => legacyCss(hue, 100)).join(", ")})`;
const legacySaturationTrack = (hue: number) => `linear-gradient(to right, ${legacyCss(hue, 0)}, ${legacyCss(hue, 100)})`;
const rgbStops = (css: string) => css.match(/rgb\(\d+, \d+, \d+\)/g) ?? [];

afterEach(() => {
  cleanup();
  deactivate();
});

describe("RelightPanel", () => {
  it("shows the surface and ambient sliders at their defaults, and no light editor", () => {
    const { rig, view, slider } = setup();
    expect(slider("Depth")).toMatchObject({ value: 50, min: 0, max: 100, defaultValue: 50 });
    expect(slider("Detail")).toMatchObject({ value: 50 });
    expect(slider("Ambient")).toMatchObject({ value: 100, defaultValue: 100 });
    expect(rig.sliders(view.container).map((s) => s.label)).toEqual(["Depth", "Detail", "Ambient"]);
  });

  it("explains the surface controls in tooltips (#268)", () => {
    const { view } = setup();
    const tip = (el: Element | null) => el?.closest("[title]")?.getAttribute("title") ?? "";
    expect(tip(view.getByText("Surface"))).toMatch(/lights/i);
    for (const label of ["Depth", "Detail"]) {
      const el = [...view.container.querySelectorAll("[data-slider]")].find((s) => s.textContent?.startsWith(`${label} `)) ?? null;
      expect(tip(el)).not.toBe("");
    }
    expect(view.getByText("Invert").textContent).toBe("Invert");
    expect(tip(view.getByText("Invert"))).toMatch(/darker is nearer/i);
  });

  it("gives the kit's Slider, Toggle and Section their tooltips through their own props, with no wrapper of its own", () => {
    const { view, slider } = setup();
    expect(slider("Depth").title).toMatch(/deep/i);
    expect(slider("Detail").title).toMatch(/fine texture/i);
    for (const el of view.container.querySelectorAll("[data-slider]")) expect(el.parentElement?.hasAttribute("title")).toBe(false);
    const invert = view.getByRole("checkbox").closest("label");
    expect(invert?.title).toMatch(/darker is nearer/i);
    expect(invert?.parentElement?.hasAttribute("title")).toBe(false);
    expect(view.getByText("Surface").title).toMatch(/lights/i);
  });

  it("lists the lights in the kit's List and ListRow, each with its colour swatch, and has no row style of its own", () => {
    const { rig, view } = setup(deriveAll({ ...DEFAULT_PARAMS, lights: [light(), light({ hue: 200, saturation: 60 })] }));
    act(() => store().getState().select(1));
    const rows = [...view.container.querySelectorAll("[data-kit='list'] > [data-kit='list-row']")];
    expect(rows.map((r) => r.textContent?.replace("✕", ""))).toEqual(["Light 1", "Light 2"]);
    expect(rows.map((r) => r.getAttribute("data-selected"))).toEqual(["false", "true"]);
    expect(view.getByText("Light 2").closest("button")?.title).toBe("Edit this light");
    expect(rows[1].querySelector(`.${cls.swatch}`)?.getAttribute("style")).toContain("rgb(");
    for (const gone of ["list", "row", "on", "name", "remove", "reveal"]) expect(Object.keys(cls)).not.toContain(gone);
    const css = rig.stylesheets.map((s) => s.css).join("");
    expect(css).not.toContain("sl-larger-text");
    expect(css).not.toContain("labelRed");
  });

  it("heads Surface and Lights with the kit's Section, the light count in a Badge, and no header style of its own", () => {
    const { view } = setup(deriveAll({ ...DEFAULT_PARAMS, lights: [light()] }));
    const heads = [...view.container.querySelectorAll("[data-kit='section'] > header")].map((h) => h.textContent);
    expect(heads).toEqual(["Surface", `Lights1/${MAX_LIGHTS}`]);
    expect(view.getByText(`1/${MAX_LIGHTS}`).dataset.kit).toBe("badge");
    expect(view.getByText("Lights").title).toBe("");
    for (const gone of ["head", "caption", "hint"]) expect(Object.keys(cls)).not.toContain(gone);
  });

  it("groups the surface sliders and the light editor's controls in the kit's Stack, gap 2", () => {
    const { rig, view } = setup(deriveAll({ ...DEFAULT_PARAMS, lights: [light()] }));
    act(() => store().getState().select(0));
    const stackOf = (label: string) =>
      [...view.container.querySelectorAll("[data-slider]")].find((s) => s.textContent?.startsWith(`${label} `))?.closest("[data-kit='stack']");
    for (const label of ["Depth", "Detail", "Intensity", "Hue"]) expect(stackOf(label)?.getAttribute("data-gap")).toBe("2");
    expect(view.getByRole("checkbox").closest("[data-kit='stack']")).toBe(stackOf("Depth"));
    expect(view.container.querySelector("[data-colour-field]")?.closest("[data-kit='stack']")).toBe(stackOf("Hue"));
    expect(rig.stylesheets.map((s) => s.css).join("")).not.toContain(`${cls.editor} > `);
  });

  it("shows slider and colour values snapped to their step", () => {
    const { rig, view, slider, params } = setup(
      deriveAll({ ...DEFAULT_PARAMS, depth: 37.4, detail: 62.6, ambient: 80.5, lights: [light({ hue: 37.2549, saturation: 41.8, intensity: 79.6 })] }),
    );
    act(() => store().getState().select(0));
    expect(slider("Depth").value).toBe(37);
    expect(slider("Detail").value).toBe(63);
    expect(slider("Ambient").value).toBe(81);
    expect(slider("Intensity").value).toBe(80);
    expect(slider("Hue").value).toBe(37);
    expect(slider("Saturation").value).toBe(42);
    expect(rig.colourFields(view.container)[0]).toMatchObject({ hue: 37, saturation: 42 });
    act(() => rig.colourFields(view.container)[0].onChange({ hue: 120.4, saturation: 33.6 }));
    expect(params().lights[0]).toMatchObject({ hue: 120, saturation: 34 });
  });

  it("writes Depth live with the derived keys and commits on release", () => {
    const { rig, slider } = setup();
    act(() => slider("Depth").onChange(70));
    expect(rig.params()[key("depth")]).toBe(70);
    expect(rig.params()[key("on")]).toBe(0);
    expect(rig.commits).toEqual([]);
    act(() => slider("Depth").onCommit?.());
    expect(rig.commits).toEqual(["Relight depth"]);
  });

  it("switches the stage on as Ambient drops", () => {
    const { rig, slider } = setup();
    act(() => slider("Ambient").onChange(60));
    expect(rig.params()[key("on")]).toBe(1);
    expect(rig.params()[key("levels")]).toBe(0);
  });

  it("inverts with one undo step", () => {
    const { rig, view, params } = setup();
    fireEvent.click(view.getByRole("checkbox"));
    expect(params().invert).toBe(true);
    expect(rig.commits).toEqual(["Relight invert"]);
  });

  it("adds a light where the canvas says, chooses it and shows its sliders", () => {
    const { rig, view, slider, params } = setup();
    act(() => store().getState().setSpawn({ u: 0.2, v: 0.25 }));
    fireEvent.click(view.getByText("+ Add Light"));
    expect(params().lights).toEqual([light({ u: 0.2, v: 0.25 })]);
    expect(rig.commits).toEqual(["Relight add light"]);
    expect(rig.details).toEqual(["Light 1"]);
    expect(store().getState().selected).toBe(0);
    expect(slider("Intensity")).toMatchObject({ value: 80, max: 200 });
    expect(slider("Hue")).toMatchObject({ value: NEW_LIGHT.hue, min: 0, max: 360, defaultValue: NEW_LIGHT.hue });
    expect(slider("Saturation")).toMatchObject({ value: 0, min: 0, max: 100, defaultValue: 0 });
    act(() => slider("Hue").onChange(200));
    expect(params().lights[0].hue).toBe(200);
    act(() => slider("Hue").onCommit?.());
    expect(rig.commits.at(-1)).toBe("Relight light hue");
    expect(rig.details.at(-1)).toBe("Light 1 hue 200");
    act(() => slider("Saturation").onChange(60));
    act(() => slider("Saturation").onCommit?.());
    expect(params().lights[0]).toMatchObject({ hue: 200, saturation: 60 });
    expect(rig.commits.at(-1)).toBe("Relight light saturation");
    expect(rig.details.at(-1)).toBe("Light 1 saturation 60");
    const { gradients } = rig.api.ui;
    expect(slider("Hue").trackBackground).toBe(gradients.hue({ toRgb: lightDisplayRgb }));
    expect(slider("Saturation").trackBackground).toBe(gradients.saturation(200, { toRgb: lightDisplayRgb }));
    expect(rgbStops(slider("Hue").trackBackground!).filter((_, n) => n % 2 === 0)).toEqual(rgbStops(LEGACY_HUE_TRACK));
    const saturation = rgbStops(slider("Saturation").trackBackground!);
    expect([saturation[0], saturation.at(-1)]).toEqual(rgbStops(legacySaturationTrack(200)));
  });

  it("sets the chosen light's colour from a Colour field above its Hue and Saturation sliders, one undo step per drag", () => {
    const { rig, view, params } = setup(deriveAll({ ...DEFAULT_PARAMS, lights: [light({ hue: 200, saturation: 60 })] }));
    act(() => store().getState().select(0));
    const field = () => rig.colourFields(view.container)[0];
    expect(rig.colourFields(view.container)).toHaveLength(1);
    expect(field()).toMatchObject({ label: "Colour", hue: 200, saturation: 60 });
    expect(field().lightness).toBeUndefined();
    expect(field().pick).toEqual({ paramBag: { [key("on")]: 0 } });
    const text = view.container.textContent ?? "";
    expect(text.indexOf("Colour")).toBeGreaterThan(text.indexOf("Falloff"));
    expect(text.indexOf("Colour")).toBeLessThan(text.indexOf("Hue"));

    const before = rig.commits.length;
    act(() => field().onChange({ hue: 120, saturation: 40 }));
    act(() => field().onChange({ hue: 130, saturation: 45 }));
    expect(params().lights[0]).toMatchObject({ hue: 130, saturation: 45 });
    expect(rig.commits).toHaveLength(before);
    act(() => field().onCommit?.());
    expect(rig.commits.slice(before)).toEqual(["Relight light colour"]);
    expect(rig.details.at(-1)).toBe("Light 1 colour 130° · 45%");
  });

  it("shows the light's displayed colour in the field and reads a colour back as hue and saturation", () => {
    const { rig, view } = setup(deriveAll({ ...DEFAULT_PARAMS, lights: [light({ hue: 200, saturation: 60 })] }));
    act(() => store().getState().select(0));
    const field = rig.colourFields(view.container)[0];
    const rgb = field.toRgb?.(200, 60, 50);
    expect(rgb).toEqual(lightDisplayRgb(200, 60));
    expect(field.fromRgb?.(rgb ?? [0, 0, 0])).toMatchObject({ hue: 200, saturation: 60 });
  });

  it("adds lights with the kit's small full-width button, and has no button style of its own", () => {
    const { view } = setup();
    expect(view.getByText("+ Add Light").dataset).toMatchObject({ kit: "button", size: "sm", full: "true" });
    expect(Object.keys(cls)).not.toContain("create");
  });

  it("keeps its how-to in tooltips, not in the panel", () => {
    const { view } = setup();
    expect(view.getByText("+ Add Light").title).toMatch(/Lower Ambient/);
    expect(view.queryByText(/Lower Ambient/)).toBeNull();
    act(() => store().getState().setSpawn({ u: 0.2, v: 0.25 }));
    fireEvent.click(view.getByText("+ Add Light"));
    expect(view.queryByText(/Drag the light on the photo/)).toBeNull();
  });

  it("stops adding at the light limit", () => {
    const lights = Array.from({ length: MAX_LIGHTS }, () => light());
    const { view } = setup(deriveAll({ ...DEFAULT_PARAMS, lights }));
    expect((view.getByText("+ Add Light") as HTMLButtonElement).disabled).toBe(true);
    expect(view.getByText(`${MAX_LIGHTS}/${MAX_LIGHTS}`)).toBeTruthy();
  });

  it("chooses a light from the list and deletes one, keeping the choice on the same light", () => {
    const { rig, view, params } = setup(deriveAll({ ...DEFAULT_PARAMS, lights: [light({ u: 0.1 }), light({ u: 0.5 }), light({ u: 0.9 })] }));
    fireEvent.click(view.getByText("Light 3"));
    expect(store().getState().selected).toBe(2);
    fireEvent.click(view.getByLabelText("Delete Light 1"));
    expect(params().lights.map((l) => l.u)).toEqual([0.5, 0.9]);
    expect(store().getState().selected).toBe(1);
    expect(rig.commits).toEqual(["Relight remove light"]);
  });

  it("removes a chosen light with Delete or Backspace on its row, and keeps those keys from core's photo shortcuts", () => {
    const { rig, view, params } = setup(deriveAll({ ...DEFAULT_PARAMS, lights: [light({ u: 0.1 }), light({ u: 0.5 }), light({ u: 0.9 })] }));
    const row = (label: string) => {
      const el = view.getByText(label).closest("button");
      if (!el) throw new Error(`no ${label} row`);
      return el;
    };
    for (const label of ["Light 1", "Light 2", "Light 3"]) expect(row(label).dataset.ownKeys?.split(" ")).toEqual(["Delete", "Backspace"]);
    fireEvent.click(row("Light 2"));
    fireEvent.keyDown(row("Light 2"), { key: "Delete" });
    expect(params().lights.map((l) => l.u)).toEqual([0.1, 0.9]);
    expect(store().getState().selected).toBe(-1);
    fireEvent.click(row("Light 2"));
    fireEvent.keyDown(row("Light 1"), { key: "Backspace" });
    expect(params().lights.map((l) => l.u)).toEqual([0.9]);
    expect(store().getState().selected).toBe(0);
    fireEvent.keyDown(row("Light 1"), { key: "a" });
    expect(rig.commits).toEqual(["Relight remove light", "Relight remove light"]);
  });

  it("pads its body as core's panels do", () => {
    const { view } = setup();
    expect(view.container.querySelector<HTMLElement>(`.${cls.panel}`)?.style.padding).toBe("12px");
  });

  describe("placing the lights", () => {
    const lit = () => setup(deriveAll({ ...DEFAULT_PARAMS, lights: [light(), light({ u: 0.8 })] }));

    it("starts with the lights off the photo, and no Done to press", () => {
      const { view } = lit();
      expect(store().getState().placing).toBe(false);
      expect(view.queryByText("Done")).toBeNull();
      expect(view.getByText("Edit Lights")).toBeTruthy();
    });

    it("puts them on the photo when a light is chosen or added", () => {
      const { view } = lit();
      fireEvent.click(view.getByText("Light 2"));
      expect(store().getState().placing).toBe(true);
      fireEvent.click(view.getByText("Done"));
      fireEvent.click(view.getByText("+ Add Light"));
      expect(store().getState()).toMatchObject({ placing: true, selected: 2 });
    });

    it("takes them off the photo on Done, and lets go of the chosen light", () => {
      const { rig, view } = lit();
      fireEvent.click(view.getByText("Light 1"));
      expect(rig.sliders(view.container).map((s) => s.label)).toContain("Intensity");
      fireEvent.click(view.getByText("Done"));
      expect(store().getState()).toMatchObject({ placing: false, selected: -1 });
      expect(rig.sliders(view.container).map((s) => s.label)).not.toContain("Intensity");
      expect(rig.commits).toEqual([]);
    });

    it("brings them back with Edit Lights, none chosen", () => {
      const { view } = lit();
      fireEvent.click(view.getByText("Edit Lights"));
      expect(store().getState()).toMatchObject({ placing: true, selected: -1 });
      expect(view.getByText("Done").getAttribute("aria-pressed")).toBe("true");
    });

    it("offers neither while there is no light to place", () => {
      const { view } = setup();
      expect(view.queryByText("Edit Lights")).toBeNull();
      expect(view.queryByText("Done")).toBeNull();
    });

    it("ends when the panel closes", () => {
      const { view } = lit();
      fireEvent.click(view.getByText("Light 1"));
      view.unmount();
      expect(store().getState()).toMatchObject({ placing: false, selected: -1, panels: 0 });
    });
  });

  it("switches the canvas preview", () => {
    const { view } = setup();
    fireEvent.click(view.getByText("Normals"));
    expect(store().getState().view).toBe(1);
    fireEvent.click(view.getByText("Photo"));
    expect(store().getState().view).toBe(0);
  });

  it("resets everything, lights included, as one step", () => {
    const { rig, params } = setup(deriveAll({ ambient: 30, detail: 10, depth: 90, invert: true, lights: [light()] }));
    act(() => resetRelight());
    expect(params()).toEqual(DEFAULT_PARAMS);
    expect(rig.params()[key("on")]).toBe(0);
    expect(rig.commits).toEqual(["Relight reset"]);
  });
});
