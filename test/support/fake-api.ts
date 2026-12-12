// A stand-in Safelight API for unit tests, over real React and zustand. It has
// only what this extension uses: reading any other member throws, naming it,
// so a test shows what to add here when the extension starts using more.
//
// The develop store is a real zustand store holding the photo's param bag,
// with setDynParams and commitEdit, so the panel and the overlay re-render
// when it changes. Core's Slider is a stub that keeps the props it was last
// drawn with, so a test can drive a drag and its release. The canvas mapping
// is a plain rectangle (no crop or rotation): source UV (u, v) sits at
// (x + u·w, y + v·h).

import * as React from "react";
import { create } from "zustand";
import { gradients } from "./gradients";
import type {
  BadgeProps,
  ButtonProps,
  CanvasTool,
  ColourFieldProps,
  DevelopOverlayState,
  HandleDotProps,
  HandleRingProps,
  ListProps,
  ListRowProps,
  Mask,
  PanelContribution,
  ParamScope,
  ProcessingStageContribution,
  SafelightAPI,
  SectionProps,
  SegmentedControlProps,
  SliderProps,
  SlotContribution,
  StackProps,
  StylesheetContribution,
  ToggleProps,
} from "../../src/safelight";
import { EXT_ID } from "../../src/params";

export interface FakeDevelop {
  photoId: string | null;
  paramBag: Record<string, unknown>;
  params: { masks: Mask[] };
  setDynParams(patch: Record<string, unknown>): void;
  setParam(key: "masks", value: Mask[]): void;
  commitEdit(label: string, options?: { detail?: string }): Promise<void>;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Rig {
  api: SafelightAPI;
  panels: PanelContribution[];
  stages: ProcessingStageContribution[];
  slots: SlotContribution[];
  stylesheets: StylesheetContribution[];
  unregistered: string[];
  /** The photo's param bag, without defaults. */
  params(): Readonly<Record<string, unknown>>;
  /** Undo steps, in order. */
  commits: string[];
  /** The detail each undo step was committed with, by commit. */
  details: (string | undefined)[];
  /** Every setViewValues call, in order. */
  viewValues: (Record<string, unknown> | null)[];
  sliders(root: ParentNode): SliderProps[];
  /** The props every ColourField under `root` was last drawn with. */
  colourFields(root: ParentNode): ColourFieldProps[];
  /** Replaces the bag from outside, as an undo or a preset would. */
  replace(bag: Record<string, unknown>): void;
  /** The photo's masks, and a way to replace them from outside. */
  masks(): readonly Mask[];
  setMasks(masks: Mask[]): void;
  /** Binds its children's useParamScope to mask `maskId`, as the Masking
   *  panel's sub-panels are bound. */
  MaskScope(props: { maskId: string; children?: React.ReactNode }): React.ReactElement;
  /** Presses Escape as core's key hook does: the newest taker of
   *  api.ui.onEscape gets it, then the held canvas tool, then the pick-drag
   *  tool. Whether anyone took it. */
  escape(): boolean;
  /** Lays out the canvas with the image at `rect` (null: not yet). */
  setImageRect(rect: Rect | null, imageAspect?: number): void;
  /** The Interface-scale zoom framePoint takes out of a pointer. */
  setFrameZoom(zoom: number): void;
  /** Whether this extension holds the canvas's pick-drag tool, as its ColourField's eyedropper does while armed.
   *  Arming it lets a held canvas tool go, as core does. */
  setPickDragHeld(held: boolean): void;
  /** The canvas tool this extension holds, or null. */
  canvasTool(): CanvasTool | null;
  /** Another extension takes the canvas, as Masking's mask tool does when armed. */
  takeCanvas(): void;
  /** Draws the held canvas tool's overlay, as core's view does over the slot layer. */
  CanvasToolHost(): React.ReactElement | null;
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

export function fakeApi(
  initial: Record<string, unknown> = {},
  { language = "en", messages = {} as Record<string, string> } = {},
): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  const panels: PanelContribution[] = [];
  const stages: ProcessingStageContribution[] = [];
  const slots: SlotContribution[] = [];
  const stylesheets: StylesheetContribution[] = [];
  const unregistered: string[] = [];
  const commits: string[] = [];
  const details: (string | undefined)[] = [];
  const viewValues: (Record<string, unknown> | null)[] = [];
  const sliderProps = new Map<number, SliderProps>();
  let nextSlider = 0;
  const fieldProps = new Map<number, ColourFieldProps>();
  let nextField = 0;
  let frameZoom = 1;

  const develop = create<FakeDevelop>()((set) => ({
    photoId: "photo-1",
    paramBag: { ...initial },
    params: { masks: [] },
    setDynParams: (patch) => set((s) => ({ paramBag: { ...s.paramBag, ...patch } })),
    setParam: (_key, masks) => set((s) => ({ params: { ...s.params, masks } })),
    commitEdit: async (label, options) => void (commits.push(label), details.push(options?.detail)),
  }));

  // Core's scope: the photo's bag outside a mask sub-panel, the mask's inside.
  const MaskContext = React.createContext<string | null>(null);
  function useParamScope(): ParamScope {
    const maskId = React.useContext(MaskContext);
    develop((s) => (maskId === null ? s.paramBag : s.params.masks));
    const bagOf = (): Record<string, unknown> =>
      maskId === null
        ? develop.getState().paramBag
        : (develop.getState().params.masks.find((m) => m.id === maskId)?.bag ?? {});
    return {
      maskId,
      getParam: (k) => bagOf()[k],
      getParams: bagOf,
      setParams: (patch) => {
        if (maskId === null) {
          develop.getState().setDynParams(patch);
          return;
        }
        const masks = develop.getState().params.masks.map((m) => {
          if (m.id !== maskId) return m;
          const bag = { ...m.bag };
          for (const [k, v] of Object.entries(patch)) {
            if (v === undefined) delete bag[k];
            else bag[k] = v;
          }
          return { ...m, bag };
        });
        develop.getState().setParam("masks", masks);
      },
      commit: (label, options) => void (commits.push(label), details.push(options?.detail)),
    };
  }
  function MaskScope({ maskId, children }: { maskId: string; children?: React.ReactNode }) {
    return React.createElement(MaskContext.Provider, { value: maskId }, children);
  }

  const pickDrag = create<{ held: boolean }>()(() => ({ held: false }));
  // "other": a tool of another extension holds the canvas.
  const canvas = create<{ held: CanvasTool | "other" | null }>()(() => ({ held: null }));
  const ownTool = (): CanvasTool | null => {
    const { held } = canvas.getState();
    return held === "other" ? null : held;
  };
  function CanvasToolHost() {
    const held = canvas((s) => s.held);
    if (!held || held === "other") return null;
    const Overlay = held.overlay;
    return React.createElement(Overlay, { rect: layout.getState().rect ?? { x: 0, y: 0, w: 0, h: 0 } });
  }

  const layout = create<{ rect: Rect | null; aspect: number; nonce: number }>()(() => ({ rect: null, aspect: 1.5, nonce: 0 }));

  function useDevelopOverlay(): DevelopOverlayState {
    const { rect, aspect, nonce } = layout();
    if (!rect) {
      return {
        rect: null,
        imageRect: null,
        nonce,
        toScreen: null,
        toImage: null,
        radiusToScreen: null,
        radiusToImage: null,
        region: null,
        imageAspect: aspect,
        zoomScale: 1,
      };
    }
    return {
      rect,
      imageRect: rect,
      nonce,
      toScreen: (u, v) => ({ x: rect.x + u * rect.w, y: rect.y + v * rect.h }),
      toImage: (x, y) => ({ x: (x - rect.x) / rect.w, y: (y - rect.y) / rect.h }),
      radiusToScreen: (r) => r * rect.h,
      radiusToImage: (px) => px / rect.h,
      region: { x: 0, y: 0, width: 1, height: 1 },
      imageAspect: aspect,
      zoomScale: 1,
    };
  }

  function Slider(props: SliderProps) {
    const id = React.useRef(nextSlider++).current;
    sliderProps.set(id, props);
    return React.createElement("div", { "data-slider": id, title: props.title }, `${props.label} ${props.value}`);
  }

  function ColourField(props: ColourFieldProps) {
    const id = React.useRef(nextField++).current;
    fieldProps.set(id, props);
    return React.createElement("div", { "data-colour-field": id }, `${props.label} ${props.hue} ${props.saturation ?? ""}`);
  }

  const escapeTakers: (() => void)[] = [];
  const e = React.createElement;

  // Core's handles, drawn as plain marks that keep what they were given, with
  // core's default cursor. While a pick-drag tool is held a grab gives way, as
  // core's does: it takes no pointer, so its events never reach it. A label
  // makes the grab focusable.
  const useGrab = (kind: string, { hot, selected, cursor, title, label, ...rest }: Omit<HandleDotProps, "at">, area: string, fallback: string) => {
    const picking = pickDrag((s) => s.held);
    const grabs = rest.onPointerDown !== undefined && !picking;
    const data = Object.fromEntries(Object.entries(rest).filter(([k]) => k.startsWith("data-")));
    return {
      props: {
        "data-handle": kind,
        "data-hot": String(hot === true),
        "data-selected": String(selected === true),
        "data-cursor": cursor ?? fallback,
        "pointer-events": grabs ? area : "none",
        ...(label ? { tabIndex: 0, role: "button", "aria-label": label } : {}),
        ...(grabs ? rest : data),
      },
      title: title ? e("title", null, title) : null,
    };
  };
  const HandleDot = ({ at, swatch, glyph, ...props }: HandleDotProps) => {
    const g = useGrab("dot", props, "all", "crop-move");
    return e("circle", { cx: at.x, cy: at.y, "data-swatch": swatch, "data-glyph": glyph, ...g.props }, g.title);
  };
  const HandleRing = ({ at, radius, dashed, ...props }: HandleRingProps) => {
    const g = useGrab("ring", props, "stroke", "crop-resize-ew");
    return e("circle", { cx: at.x, cy: at.y, r: radius, "data-dashed": String(dashed === true), ...g.props }, g.title);
  };
  const tokens = new Proxy({}, { get: (_t, k) => `var(--${String(k)})` });
  const ui = {
    SegmentedControl: (props: SegmentedControlProps) =>
      e(
        "div",
        { role: "tablist" },
        ...props.options.map((o) =>
          e("button", { key: o.value, role: "tab", "aria-selected": o.value === props.value, onClick: () => props.onChange(o.value) }, o.label),
        ),
      ),
    Toggle: (props: ToggleProps) =>
      e(
        "label",
        { title: props.title },
        props.label,
        e("input", { type: "checkbox", checked: props.checked, onChange: (ev: React.ChangeEvent<HTMLInputElement>) => props.onChange(ev.target.checked) }),
      ),
    ColourField,
    Section: ({ title, titleTip, right, children }: SectionProps) =>
      e("section", { "data-kit": "section" }, e("header", null, e("span", { title: titleTip }, title), right), children),
    List: ({ ariaLabel, children }: ListProps) => e("ol", { "data-kit": "list", "aria-label": ariaLabel }, children),
    ListRow: ({ label, leading, selected, onRemove, removeLabel, detail, current, dimmed, visible, onToggleVisible, onRename, renaming, onRenamingChange, actions, ...rest }: ListRowProps) =>
      e(
        "li",
        { "data-kit": "list-row", "data-selected": selected === true },
        e("button", { type: "button", ...rest }, leading, label),
        onRemove ? e("button", { type: "button", "aria-label": removeLabel, onClick: onRemove }, "✕") : null,
      ),
    Stack: ({ gap, style, children }: StackProps) => e("div", { "data-kit": "stack", "data-gap": gap, style }, children),
    Badge: ({ children }: BadgeProps) => e("span", { "data-kit": "badge" }, children),
    Button: ({ active, variant, size, full, ...rest }: ButtonProps) =>
      e("button", { type: "button", "aria-pressed": active === true, "data-kit": "button", "data-variant": variant, "data-size": size, "data-full": full, ...rest }),
    onEscape: (handler: () => void) => {
      escapeTakers.push(handler);
      return () => {
        const i = escapeTakers.lastIndexOf(handler);
        if (i >= 0) escapeTakers.splice(i, 1);
      };
    },
    tokens,
    gradients,
  };

  const members = {
    version: 1,
    extensionId: EXT_ID,
    react: React,
    registerPanel: (c: PanelContribution) => void panels.push(c),
    registerProcessingStage: (c: ProcessingStageContribution) => void stages.push(c),
    unregisterProcessingStage: (id: string) => void unregistered.push(id),
    registerSlot: (c: SlotContribution) => void slots.push(c),
    registerStylesheet: (c: StylesheetContribution) => void stylesheets.push(c),
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
    components: { Slider },
    cursors: { resolve: (token: string) => token },
    develop: {
      useDevelopOverlay,
      useParamScope,
      usePickDragHeld: () => pickDrag((s) => s.held),
      HandleDot,
      HandleRing,
      setCanvasTool: (tool: CanvasTool | null) => {
        if (tool) {
          pickDrag.setState({ held: false });
          canvas.setState({ held: tool });
        } else if (ownTool()) canvas.setState({ held: null });
      },
      useCanvasToolHeld: () => canvas((s) => s.held !== null && s.held !== "other"),
      setViewValues: (values: Record<string, unknown> | null) => void viewValues.push(values),
      framePoint: (el: Element, clientX: number, clientY: number) => {
        const r = el.getBoundingClientRect();
        return { x: (clientX - r.left) / frameZoom, y: (clientY - r.top) / frameZoom };
      },
    },
    ui,
    stores: { create, useDevelopStore: develop },
  };

  return {
    // The fake implements only what the extension reads; the strict proxy
    // throws, naming the member, on anything else.
    api: strict(members, "api") as unknown as SafelightAPI,
    panels,
    stages,
    slots,
    stylesheets,
    unregistered,
    params: () => develop.getState().paramBag,
    commits,
    details,
    viewValues,
    replace: (bag) => develop.setState({ paramBag: { ...bag } }),
    masks: () => develop.getState().params.masks,
    setMasks: (masks) => develop.setState({ params: { masks } }),
    MaskScope,
    escape: () => {
      const top = escapeTakers.at(-1);
      if (top) {
        top();
        return true;
      }
      const tool = ownTool();
      if (tool) {
        tool.onEscape?.();
        canvas.setState({ held: null });
        return true;
      }
      if (pickDrag.getState().held) {
        pickDrag.setState({ held: false });
        return true;
      }
      return false;
    },
    setFrameZoom: (zoom) => {
      frameZoom = zoom;
    },
    setPickDragHeld: (held) => {
      if (held) canvas.setState((s) => (s.held === "other" ? s : { held: null }));
      pickDrag.setState({ held });
    },
    canvasTool: ownTool,
    takeCanvas: () => canvas.setState({ held: "other" }),
    CanvasToolHost,
    setImageRect: (rect, aspect = 1.5) => layout.setState((s) => ({ rect, aspect, nonce: s.nonce + 1 })),
    asked,
    sliders: (root) =>
      [...root.querySelectorAll("[data-slider]")].map((el) => {
        const props = sliderProps.get(Number(el.getAttribute("data-slider")));
        if (!props) throw new Error("a slider without props");
        return props;
      }),
    colourFields: (root) =>
      [...root.querySelectorAll("[data-colour-field]")].map((el) => {
        const props = fieldProps.get(Number(el.getAttribute("data-colour-field")));
        if (!props) throw new Error("a colour field without props");
        return props;
      }),
  };
}

/** Wraps a plain object so reading a member it lacks throws, naming the member. */
function strict<T extends object>(target: T, path: string): T {
  return new Proxy(target, {
    get(obj, key, receiver) {
      if (typeof key === "symbol" || key === "then" || key === "toJSON") return Reflect.get(obj, key, receiver);
      if (!(key in obj)) throw new Error(`The fake API has no ${path}.${key}. Add it to test/support/fake-api.ts.`);
      const value: unknown = Reflect.get(obj, key, receiver);
      const isPlainObject = typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
      return isPlainObject && key !== "react" && key !== "tokens" ? strict(value, `${path}.${key}`) : value;
    },
  });
}
