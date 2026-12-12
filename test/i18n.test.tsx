// Relight in the interface's language (Safelight 3.2.11, #326). Its text is
// keyed by the English: the panel and the lights on the photo read it through
// api.i18n, and what it registers (the panel's title) Safelight translates
// under the same key. Every locale file translates every key the extension
// shows.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate, deactivate } from "../src/index";
import { DEFAULT_PARAMS, MAX_LIGHTS, NEW_LIGHT, type Light } from "../src/model";
import { RelightOverlay } from "../src/Overlay";
import { RelightPanel } from "../src/Panel";
import { deriveAll } from "../src/params";
import { React } from "../src/rt";
import type { Mask } from "../src/safelight";
import { store } from "../src/store";
import manifest from "../safelight.json";
import { fakeApi, type Rig } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const light = (over: Partial<Light> = {}): Light => ({ u: 0.4, v: 0.3, ...NEW_LIGHT, ...over });
const lit = (count: number) => deriveAll({ ...DEFAULT_PARAMS, lights: Array.from({ length: count }, () => light()) });
const RECT = { x: 100, y: 50, w: 600, h: 400 };

afterEach(() => {
  cleanup();
  deactivate();
});

function started(bag: Record<string, unknown> = {}, options: { language?: string; messages?: Record<string, string> } = {}): Rig {
  deactivate();
  const rig = fakeApi(bag, options);
  activate(rig.api);
  return rig;
}

/** Every key Relight shows: what it registers, and what its panel (the
 *  photo's and a mask's) and the lights on the photo ask for in every state
 *  they have. */
function shownKeys(): Set<string> {
  const keys = new Set<string>([manifest.name]);
  const rigs: Rig[] = [];

  const empty = started();
  rigs.push(empty);
  for (const p of empty.panels) keys.add(p.title);
  render(<RelightPanel />);
  cleanup();

  const full = started(lit(MAX_LIGHTS));
  rigs.push(full);
  render(<RelightPanel />);
  act(() => store().getState().select(0));
  act(() => store().getState().place(true));
  act(() => full.setImageRect(RECT));
  render(<RelightOverlay />);
  cleanup();

  const masked = started(lit(1));
  rigs.push(masked);
  const mask: Mask = { id: "m1", name: "m1", visible: true, invert: false, opacity: 100, adj: {} as Mask["adj"], panels: [], components: [], bag: lit(1) };
  masked.setMasks([mask]);
  render(
    <masked.MaskScope maskId="m1">
      <RelightPanel />
    </masked.MaskScope>,
  );

  for (const rig of rigs) for (const k of rig.asked) keys.add(k);
  return keys;
}

describe("Relight in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels the panel and the lights in the language in use, and keeps Undo's step names in English", () => {
    const fr = locale("fr");
    const rig = started(lit(1), { language: "fr", messages: fr });
    const view = render(<RelightPanel />);
    expect(view.getByText(fr.Surface)).toBeTruthy();
    expect(view.getByText(fr["+ Add Light"])).toBeTruthy();
    act(() => store().getState().select(0));
    const labels = rig.sliders(view.container).map((s) => s.label);
    expect(labels).toEqual([fr.Depth, fr.Detail, fr.Ambient, fr.Intensity, fr.Height, fr.Falloff, fr.Hue, fr.Saturation]);
    act(() => rig.sliders(view.container)[3].onChange(50));
    rig.sliders(view.container)[3].onCommit?.();
    expect(rig.commits).toEqual(["Relight light intensity"]);
    expect(rig.details).toEqual(["Light 1 intensity 50"]);
  });
});
