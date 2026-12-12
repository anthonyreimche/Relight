// The Develop panel. Surface: what the photo's relief is read as (Depth,
// Detail, Invert) and a preview of it on the canvas. Lights: the ambient
// level, the list of lights and the chosen light's sliders. Lights are placed
// and moved on the photo itself, where they show from choosing or adding one
// (or Edit Lights) until Done or Escape. Sliders write live and commit on
// release, one undo step per drag.
//
// The same component is a mask's sub-panel in the Masking panel: there it
// edits the mask's Ambient and lights, on the photo's surface, and while it
// shows the lights on the canvas are the mask's.

import { DEFAULT_PARAMS, MAX_LIGHTS, NEW_LIGHT, RANGE, lightDisplayRgb, lightFromRgb, type Light, type Params } from "./model";
import { REMOVE_KEYS, addLight, maskTarget, photoTarget, removeLight, setLight, setParams, type Target } from "./edit";
import { key, readParams, type ViewMode } from "./params";
import { React, api } from "./rt";
import type { ParamScope } from "./safelight";
import { store } from "./store";
import { cls, lightCss } from "./styles";

const SURFACE_TIP =
  "The shape Relight reads from the photo: brighter parts stand nearer. Lights fall across this shape, so they model the subject instead of laying a flat glow on it.";

const VIEW_OPTIONS: { value: string; label: string; title: string }[] = [
  { value: "0", label: "Photo", title: "Show the photo" },
  { value: "1", label: "Normals", title: "Preview which way each part of the surface faces, as colours" },
  { value: "2", label: "Height", title: "Preview the surface's height: lighter is nearer" },
];

/** The eyedropper samples the photo with Relight off, so it picks the colour a light would be given. */
const NO_RELIGHT = { paramBag: { [key("on")]: 0 } };

const MASK_LIGHTS_TIP = "Lit on the photo's surface: Depth, Detail and Invert are set in the Relight panel.";

const toView = (v: string): ViewMode => (v === "1" ? 1 : v === "2" ? 2 : 0);

/** Core's Slider prints its value as given, so a value between steps shows every digit. */
const snap = (v: number, step: number) => Math.round(v / step) * step;

interface SliderSpec<T> {
  label: string;
  range: { min: number; max: number; step: number };
  defaultValue: number;
  read(v: T): number;
  track?(v: T): string;
}

const SURFACE: (SliderSpec<Params> & { key: "depth" | "detail"; tip: string })[] = [
  {
    key: "depth",
    label: "Depth",
    range: RANGE.depth,
    defaultValue: 50,
    read: (p) => p.depth,
    tip: "How deep the surface is: higher makes lights model the shapes more strongly",
  },
  {
    key: "detail",
    label: "Detail",
    range: RANGE.detail,
    defaultValue: 50,
    read: (p) => p.detail,
    tip: "Higher follows fine texture, lower follows broad shapes",
  },
];

const LIGHT: (SliderSpec<Light> & { key: "intensity" | "height" | "falloff" | "hue" | "saturation" })[] = [
  { key: "intensity", label: "Intensity", range: RANGE.intensity, defaultValue: 80, read: (l) => l.intensity },
  { key: "height", label: "Height", range: RANGE.height, defaultValue: 40, read: (l) => l.height },
  { key: "falloff", label: "Falloff", range: RANGE.falloff, defaultValue: 50, read: (l) => l.falloff },
  { key: "hue", label: "Hue", range: RANGE.hue, defaultValue: NEW_LIGHT.hue, read: (l) => l.hue, track: () => api.ui.gradients.hue({ toRgb: lightDisplayRgb }) },
  {
    key: "saturation",
    label: "Saturation",
    range: RANGE.saturation,
    defaultValue: NEW_LIGHT.saturation,
    read: (l) => l.saturation,
    track: (l) => api.ui.gradients.saturation(l.hue, { toRgb: lightDisplayRgb }),
  },
];

export function RelightPanel() {
  const scope = api.develop.useParamScope();
  return scope.maskId === null ? <PhotoPanel /> : <MaskPanel scope={scope} />;
}

function PhotoPanel() {
  const { Slider } = api.components;
  const { SegmentedControl, Section, Stack, Toggle } = api.ui;
  const bag = api.stores.useDevelopStore((s) => s.paramBag);
  const view = store()((s) => s.view);
  const t = api.i18n.useT();
  const p = readParams(bag);

  return (
    <div className={cls.panel} style={{ padding: 12 }}>
      <Section title={t("Surface")} titleTip={t(SURFACE_TIP)}>
        <SegmentedControl
          size="sm"
          value={String(view)}
          options={VIEW_OPTIONS.map((o) => ({ ...o, label: t(o.label), title: t(o.title) }))}
          onChange={(v) => store().getState().setView(toView(v))}
        />
        <Stack gap={2}>
          {SURFACE.map((s) => (
            <Slider
              key={s.key}
              label={t(s.label)}
              title={t(s.tip)}
              value={snap(s.read(p), s.range.step)}
              min={s.range.min}
              max={s.range.max}
              step={s.range.step}
              defaultValue={s.defaultValue}
              onChange={(v) => setParams(photoTarget, { [s.key]: v })}
              onCommit={() => photoTarget.commit(s.label.toLowerCase(), String(snap(s.read(p), s.range.step)))}
            />
          ))}
          <Toggle
            label={t("Invert")}
            title={t("Darker is nearer: for photos where the subject is darker than what's behind it")}
            checked={p.invert}
            onChange={(invert) => {
              setParams(photoTarget, { invert });
              photoTarget.commit("invert");
            }}
          />
        </Stack>
      </Section>
      <Lights target={photoTarget} p={p} scope={null} />
    </div>
  );
}

function MaskPanel({ scope }: { scope: ParamScope }) {
  const { maskId } = scope;
  // The mask's bag lives in the photo's masks, so any change there redraws it.
  api.stores.useDevelopStore((s) => s.params.masks);
  const target = maskTarget(scope);

  // While this shows, the lights on the canvas are this mask's.
  React.useEffect(() => {
    if (maskId === null) return;
    store().getState().editScope(scope);
    return () => store().getState().leaveMask(maskId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maskId]);

  // The Masking panel's card pads its sub-panels.
  return (
    <div className={cls.panel}>
      <Lights target={target} p={target.read()} scope={scope} />
    </div>
  );
}

/** The lights of `scope` (null: the photo's). The chosen light is the canvas's,
 *  so a list chooses one only while the canvas edits its scope, and choosing or
 *  adding one hands the canvas to it. */
function Lights({ target, p, scope }: { target: Target; p: Params; scope: ParamScope | null }) {
  const { Slider } = api.components;
  const { Badge, Button, ColourField, List, ListRow, Section, Stack } = api.ui;
  const ours = store()((s) => (s.scope?.maskId ?? null) === (scope?.maskId ?? null));
  const selected = store()((s) => s.selected);
  const placing = store()((s) => s.placing) && ours;
  const t = api.i18n.useT();
  const chosen = ours && selected >= 0 && selected < p.lights.length ? selected : -1;
  const take = () => {
    if (!ours) store().getState().editScope(scope);
  };

  // The overlay draws the lights while a Relight panel shows; the preview
  // goes off with the last one.
  React.useEffect(() => {
    store().getState().panelShown(true);
    return () => store().getState().panelShown(false);
  }, []);

  const add = () => {
    const at = store().getState().spawn ?? { u: 0.5, v: 0.5 };
    const i = addLight(target, at.u, at.v);
    take();
    if (i >= 0) store().getState().select(i);
  };

  const remove = (i: number) => {
    removeLight(target, i);
    if (!ours) return;
    const s = store().getState();
    if (s.selected === i) s.select(-1);
    else if (s.selected > i) s.select(s.selected - 1);
  };

  const atCap = p.lights.length >= MAX_LIGHTS;
  const editing = chosen >= 0 ? p.lights[chosen] : null;

  return (
    <Section
      title={t("Lights")}
      titleTip={scope ? t(MASK_LIGHTS_TIP) : undefined}
      right={<Badge>{`${p.lights.length}/${MAX_LIGHTS}`}</Badge>}
    >
      <Slider
        label={t("Ambient")}
        value={snap(p.ambient, RANGE.ambient.step)}
        min={RANGE.ambient.min}
        max={RANGE.ambient.max}
        step={RANGE.ambient.step}
        defaultValue={100}
        onChange={(ambient) => setParams(target, { ambient })}
        onCommit={() => target.commit("ambient", String(snap(p.ambient, RANGE.ambient.step)))}
      />
      <Button
        size="sm"
        full
        disabled={atCap}
        title={
          atCap
            ? t("Light limit reached ({max})", { max: MAX_LIGHTS })
            : t("Add a light, then drag it on the photo. Lower Ambient to deepen the shadows the lights bring back.")
        }
        onClick={add}
      >
        {t("+ Add Light")}
      </Button>
      {p.lights.length > 0 ? (
        <Button
          size="sm"
          full
          active={placing}
          title={placing ? t("Take the lights off the photo (Esc)") : t("Show the lights on the photo, to choose and move them")}
          onClick={() => {
            if (placing) return store().getState().place(false);
            take();
            store().getState().place(true);
          }}
        >
          {placing ? t("Done") : t("Edit Lights")}
        </Button>
      ) : null}
      {p.lights.length > 0 ? (
        <List ariaLabel={t("Lights")}>
          {p.lights.map((l, i) => (
            <ListRow
              key={i}
              label={t("Light {n}", { n: i + 1 })}
              leading={<span className={cls.swatch} style={{ background: lightCss(l) }} />}
              selected={i === chosen}
              title={t("Edit this light")}
              onClick={() => {
                take();
                store().getState().select(i);
              }}
              data-own-keys={REMOVE_KEYS.join(" ")}
              onKeyDown={(e) => {
                if (!REMOVE_KEYS.includes(e.key)) return;
                e.preventDefault();
                remove(i);
              }}
              onRemove={() => remove(i)}
              removeLabel={t("Delete Light {n}", { n: i + 1 })}
            />
          ))}
        </List>
      ) : null}
      {editing ? (
        <div className={cls.editor}>
          <Stack gap={2}>
            {LIGHT.map((s) => (
              <React.Fragment key={s.key}>
                {s.key === "hue" ? (
                  <ColourField
                    label={t("Colour")}
                    title={t("The light's colour. The eyedropper takes it from the photo as it is without Relight.")}
                    hue={Math.round(editing.hue)}
                    saturation={Math.round(editing.saturation)}
                    toRgb={lightDisplayRgb}
                    fromRgb={lightFromRgb}
                    pick={NO_RELIGHT}
                    onChange={(c) =>
                      setLight(target, chosen, { hue: Math.round(c.hue), saturation: Math.round(c.saturation ?? editing.saturation) })
                    }
                    onCommit={() => target.commit("light colour", `Light ${chosen + 1} colour ${Math.round(editing.hue)}° · ${Math.round(editing.saturation)}%`)}
                  />
                ) : null}
                <Slider
                  label={t(s.label)}
                  value={snap(s.read(editing), s.range.step)}
                  min={s.range.min}
                  max={s.range.max}
                  step={s.range.step}
                  defaultValue={s.defaultValue}
                  trackBackground={s.track?.(editing)}
                  onChange={(v) => setLight(target, chosen, { [s.key]: v })}
                  onCommit={() => target.commit(`light ${s.label.toLowerCase()}`, `Light ${chosen + 1} ${s.label.toLowerCase()} ${snap(s.read(editing), s.range.step)}`)}
                />
              </React.Fragment>
            ))}
          </Stack>
        </div>
      ) : null}
    </Section>
  );
}

/** The panel header's reset: the photo's Relight back to its defaults, lights included. */
export function resetRelight(): void {
  photoTarget.write(DEFAULT_PARAMS);
  photoTarget.commit("reset");
  store().getState().select(-1);
}
