// The panel's spacing, a light's swatch in the list and the editor under the
// list, matching the Masking panel's. Plain CSS, because the app's Tailwind
// build never scans an extension. `:where()` drops every rule to zero
// specificity, so a stylesheet that restyles the panel wins over them.

import { lightDisplayRgb, type Light } from "./model";
import type { UITokens } from "./safelight";

const P = "safelight-relight";

export const STYLESHEET_ID = `relight.styles`;

export const cls = {
  panel: `${P}-panel`,
  swatch: `${P}-swatch`,
  editor: `${P}-editor`,
} as const;

/** A light's colour for a swatch or handle, brightest channel at full. */
export function lightCss({ hue, saturation }: Pick<Light, "hue" | "saturation">): string {
  const [r, g, b] = lightDisplayRgb(hue, saturation).map((v) => Math.round(255 * v));
  return `rgb(${r}, ${g}, ${b})`;
}

export function relightCss(t: UITokens): string {
  return `
:where(.${cls.panel} > :not(:last-child)) { margin-block: 0 0.5rem; }
:where(.${cls.swatch}) { height: 0.625rem; width: 0.625rem; flex-shrink: 0; border-radius: 9999px; border: 1px solid ${t.borderSubtle}; }
:where(.${cls.editor}) { border-top: 1px solid ${t.borderSubtle}; padding-top: 0.5rem; }
`;
}
