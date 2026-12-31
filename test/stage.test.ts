// What the stages declare. Unit tests can't run GLSL (the GPU suite does);
// these pin the parts that keep a photo untouched at rest, the cost of each
// draw, and the keys the panel writes.

import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS, LEVELS, NEW_LIGHT } from "../src/model";
import { STAGE_ID, VIEW_STAGE_ID, allKeys, deriveAll, resetPatch } from "../src/params";
import { allStages, lightStage, viewStage } from "../src/stage";
import { fetchBudget, inlineFetches } from "./support/fetch-budget";

const MAX_FETCHES_PER_DRAW = 26;

describe("light stage", () => {
  const stage = lightStage(true);

  it("is a scene-linear stage that reads the source and sleeps while it does nothing", () => {
    expect(stage).toMatchObject({ id: STAGE_ID, phase: "scene-linear", dormantWhen: { on: 0 } });
    expect(stage.reads ?? "source").toBe("source");
    expect(stage.space).toBeUndefined();
  });

  it("declares every key the panel stores, at the defaults the reset writes", () => {
    const declared = new Map(stage.uniforms.map((u) => [`${STAGE_ID}.${u.key}`, u.default]));
    expect([...declared.keys()].sort()).toEqual(allKeys().sort());
    for (const [k, v] of Object.entries(resetPatch())) expect(declared.get(k)).toEqual(v);
  });

  it("flags the switches and draw counts the stage works out as computed, in the stage and its passes", () => {
    const computed = (us: readonly { key: string; computed?: boolean }[] | undefined) => (us ?? []).filter((u) => u.computed === true).map((u) => u.key).sort();
    expect(computed(stage.uniforms)).toEqual(["levels", "lit", "on", "shade"]);
    const [surface, shade] = stage.passes ?? [];
    expect(computed(surface.uniforms)).toEqual(["levels"]);
    expect(computed(shade.uniforms)).toEqual(["shade"]);
  });

  it("works the computed values out for a photo rendered from its stored edit", async () => {
    const bag = deriveAll({ ...DEFAULT_PARAMS, lights: [{ u: 0.5, v: 0.5, ...NEW_LIGHT }] });
    const stored = { ...bag, [`${STAGE_ID}.on`]: 0, [`${STAGE_ID}.lit`]: 0, [`${STAGE_ID}.levels`]: 0, [`${STAGE_ID}.shade`]: 0 };
    const input = { photo: {} as never, paramBag: stored, sourceSize: { width: 1, height: 1 }, readSourceSample: async () => null };
    expect(await stage.computeUniforms?.(input)).toEqual({ on: 1, lit: 1, levels: LEVELS, shade: 1 });
  });

  it("names Invert's two states as its toggle does", () => {
    expect(stage.uniforms.find((u) => u.key === "invert")?.display).toEqual({ options: ["Off", "On"] });
  });

  it("gates the inline on `on`, so a stage left in the program changes nothing", () => {
    expect(stage.glsl.trim()).toMatch(/^if \(on > 0\.5 /);
    expect(lightStage(false).glsl.trim().startsWith("if (on > 0.5) {")).toBe(true);
    // The one clamp is of a place, never of the photo's colour.
    expect(stage.glsl.replace("clamp(slPlaceUv, ", "")).not.toMatch(/clamp|min\(/);
    expect(lightStage(false).glsl).not.toMatch(/clamp|min\(/);
  });

  it("names where a pixel lies only for a Safelight that tells it", () => {
    expect(stage.glsl).toContain("slPlaceUv");
    expect(stage.edgeResult).toEqual({ as: "factor" });
    const { glsl, helpers = "" } = lightStage(false);
    expect(glsl + helpers).not.toContain("slPlaceUv");
  });

  it("counts its draws from the bag: none at rest, the surface's levels and one shading draw when lit", () => {
    const [surface, shade] = stage.passes ?? [];
    expect(surface.iterations).toEqual({ key: "levels", max: LEVELS });
    expect(shade.iterations).toEqual({ key: "shade", max: 1 });
    const lit = deriveAll({ ...DEFAULT_PARAMS, lights: [{ u: 0.5, v: 0.5, ...NEW_LIGHT }] });
    expect(lit[`${STAGE_ID}.levels`]).toBe(LEVELS);
    expect(lit[`${STAGE_ID}.shade`]).toBe(1);
  });

  it("keeps the surface between frames and gives it only the keys it reads, so a light's drag redraws one pass", () => {
    const [surface, shade] = stage.passes ?? [];
    expect(surface.keep).toBe(true);
    expect(surface.uniforms?.map((u) => u.key).sort()).toEqual(["detail", "levels"]);
    expect(shade.uniforms?.map((u) => u.key)).toContain("lightPlace");
  });

  it("stays within the per-draw fetch budget", () => {
    const [surface, shade] = stage.passes ?? [];
    expect(fetchBudget(surface.glsl, surface.helpers ?? "")).toBe(26);
    expect(fetchBudget(shade.glsl, shade.helpers ?? "")).toBe(1);
    for (const p of stage.passes ?? []) expect(fetchBudget(p.glsl, p.helpers ?? "")).toBeLessThanOrEqual(MAX_FETCHES_PER_DRAW);
    expect(inlineFetches(stage.glsl, stage.helpers ?? "")).toBe(0);
  });

  it("uses no const arrays or gradient ops in its passes", () => {
    for (const p of stage.passes ?? []) {
      const src = `${p.helpers ?? ""}\n${p.glsl}`;
      expect(src).not.toMatch(/const\s+\w+\s+\w+\s*\[/);
      expect(src).not.toMatch(/\b(texture|readPrev|readSource|dFdx|dFdy|fwidth)\s*\(/);
    }
  });
});

describe("view stage", () => {
  const stage = viewStage();

  it("runs last, in the display's own space, and sleeps unless a preview asks for it", () => {
    expect(stage).toMatchObject({
      id: VIEW_STAGE_ID,
      phase: "output-encode",
      space: { encoding: "perceptual", primaries: "rec709" },
      dormantWhen: { view: 0 },
      presetScope: "per-image",
    });
    expect(stage.uniforms.find((u) => u.key === "view")?.default).toBe(0);
    expect(stage.glsl.trim().startsWith("if (view > 0.5) {")).toBe(true);
  });

  it("builds the same surface from its perceptual input", () => {
    const [surface] = stage.passes ?? [];
    expect(surface.glsl).toBe(lightStage(true).passes?.[0].glsl);
    expect(surface.helpers).toContain("pow((a + 0.055) / 1.055");
    expect(lightStage(true).passes?.[0].helpers).toContain("vec3 rlInput(vec3 p) { return p; }");
  });

  it("stays within the per-draw fetch budget", () => {
    for (const p of stage.passes ?? []) expect(fetchBudget(p.glsl, p.helpers ?? "")).toBeLessThanOrEqual(MAX_FETCHES_PER_DRAW);
  });
});

describe("pass precision", () => {
  // A pass's ints are mediump unless its helpers say otherwise, and float(k)
  // of a mediump int is mediump too. Mesa radeonsi runs mediump as 16-bit
  // floats, where rlSigmaUnits' exp2(2k + 2) overflows from level 7 on (#268).
  it("makes every pass's ints, and the floats made from them, 32-bit", () => {
    for (const stage of allStages(true)) {
      for (const p of stage.passes ?? []) expect((p.helpers ?? "").trimStart()).toMatch(/^precision highp int;/);
    }
  });
});

describe("allStages", () => {
  it("is the light stage and the view stage", () => {
    expect(allStages(true).map((s) => s.id)).toEqual([STAGE_ID, VIEW_STAGE_ID]);
  });
});
